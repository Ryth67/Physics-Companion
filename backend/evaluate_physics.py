"""Run with python -m backend.evaluate_physics. No network unless --live HOST."""
import argparse
import asyncio

# Prompt, expected concept, boundary or diagnostic step. Answers never enter the request.
CASES = {
    "数理方法": [
        ("正变换核 exp(-ikx)，前因子为 1，逆变换的 2π 从哪来？", "逆变换系数 1/(2π)", "用 δ 函数归一化并说明约定"),
        ("正变换核 exp(-ikx)，乘 exp(iax) 后频谱怎么移？", "F(k-a)", "合并两个指数，a 正时右移"),
        ("上半平面从左到右绕开零点，1/z 的小半圆积分是多少？", "−iπ", "顺时针，从 π 到 0"),
        ("1/x 在 [-1,1] 的积分为零吗？", "柯西主值为零", "普通反常积分不存在"),
        ("绝热端为何写 u_x=0？", "法向热流为零", "傅里叶导热定律，导热系数非零"),
        ("X''+k²X=0，X'(0)=X(L)=0，允许哪些正 k？", "(n+1/2)π/L", "先排除正弦项，再用右端条件"),
        ("振动弦的张力为什么给出 u_xx？", "两端斜率差除以长度", "小斜率和均匀张力"),
        ("圆盘径向 Bessel 本征函数内积为何有 r？", "面积元 r dr dθ", "径向 Sturm–Liouville 权重"),
        ("球对称 Laplace 方程在原点正则时解为何为常数？", "通解 A+B/r", "无原点源，舍去奇异项"),
        ("傅里叶变换核 exp(-ikx)，导数变换为何乘 ik？", "分部积分", "边界项消失的条件"),
    ],
    "光学": [
        ("强度均为 I 的两束同偏振相干光反相叠加，强度是多少？", "零", "交叉项为 −2I"),
        ("正交线偏振的相干光直接叠加为什么看不到干涉条纹？", "电场点积为零", "检偏器投影后可能恢复干涉"),
        ("迈克耳孙干涉仪正入射，镜移 λ/4 相位改变量大小？", "π", "往返光程差改变 λ/2"),
        ("空气中杨氏双缝条纹间距如何随缝距改变？", "λL/d", "远场且近轴"),
        ("单缝宽度翻倍中央亮纹怎样变化？", "近轴宽度减半", "夫琅禾费第一暗纹条件"),
        ("光从玻璃到空气何时全反射？", "临界角正弦为折射率之比", "从高到低且入射角大于临界角"),
        ("四分之一波片何时把线偏振光变成圆偏振光？", "两轴分量等幅", "相位差为奇数倍 π/2"),
        ("迈克耳孙干涉仪的扩展光源何时能看到等倾条纹？", "等效平面平行", "无穷远或透镜焦面观察同倾角"),
        ("平面光栅正入射，所有整数级都存在吗？", "|mλ/d|≤1", "还需考虑单缝包络缺级"),
        ("布拉格条件中 θ 从何处量起？", "相对晶面", "相邻面路程差 2d sin θ"),
    ],
    "原子物理": [
        ("静止靶非相对论弹性散射，质心系可用动能是多少？", "E_lab M/(m+M)", "扣除质心平动，说明入射与靶质量"),
        ("同号点电荷正碰时最近距离如何求？", "质心系相对动能转为库仑能", "零角动量，忽略屏蔽和核力"),
        ("α 粒子小角散射何时需要考虑电子屏蔽？", "大碰撞参数", "与屏蔽长度比较"),
        ("卢瑟福微分截面随能量怎样变？", "固定角度时 E 的负二次方", "非相对论单次库仑散射"),
        ("氢原子从 n=2 到基态发射光子，能量符号如何？", "正 10.2 eV", "原子能量变化为负，忽略反冲"),
        ("光电效应中增强入射光能否提高最大初动能？", "单光子过程不能", "固定频率，hf 减逸出功"),
        ("氢样离子同 n 能级随核电荷数怎样变？", "负值且大小正比 Z²", "忽略约化质量变化与相对论修正"),
        ("康普顿散射何时波长变化最大？", "背散射", "自由静止电子，最大 2h/(mc)"),
        ("为什么 n=1 没有 p 轨道？", "l 只能为零", "0≤l≤n−1 而 p 需 l=1"),
        ("同质量粒子非相对论弹性正碰，靶静止，入射粒子末动能？", "零", "由动量与动能守恒交换速度"),
    ],
}


async def run(host, limit):
    if host:
        import httpx
        from .app import app, service_status
        status = service_status()
        if not status.get("configured") or status["host"] != host:
            raise SystemExit("未配置 Tutor 或主机与 --live 不一致")
        print("模型", status["model"], "接收主机", host)
    for subject, rows in CASES.items():
        score = answered = 0
        for question, concept, reasoning in rows[:limit]:
            print(subject, question)
            if host:
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://localhost") as client:
                    response = await client.post("/api/tutor", headers={
                        "Origin":"http://localhost", "X-Physics-Client":"workspace",
                        "X-Physics-Consent":"tutor:" + status["destination"]},
                        json={"question":question, "instruction":"给出关键推导与适用条件。"})
                if response.status_code != 200:
                    print("请求失败", response.status_code)
                    continue
                print(response.json()["answer"])
            print("核对", concept, "·", reasoning)
            if host:
                grade = input("人工评分 0 错误 / 1 结论正确 / 2 依据也完整 > ").strip()
                while grade not in ("0","1","2"):
                    grade = input("请输入 0、1 或 2 > ").strip()
                score += int(grade)
                answered += 1
        if host:
            print(subject, "有效回答", answered, "/", limit, "总分（失败计零）", score, "/", 2*limit)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", metavar="HOST", help="向指定的已配置 Tutor 主机发送测试题，可能产生费用")
    parser.add_argument("--limit", type=int, choices=range(1,11), default=10, help="每科题数")
    args = parser.parse_args()
    asyncio.run(run(args.live, args.limit))
