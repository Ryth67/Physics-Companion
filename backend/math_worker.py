"""Isolated symbolic worker. Never evaluate model-supplied Python or SymPy strings."""
import ast
import json
import re
import sys

import sympy as sp

PASS = "已通过符号验证"
DIM = "已通过量纲检查"
FAIL = "存在不一致"
UNKNOWN = "无法自动验证"
FUNCTIONS = {"sin": sp.sin, "cos": sp.cos, "exp": sp.exp, "ln": sp.log}


def require(ok):
    if not ok:
        raise ValueError("unsupported")


def scalar(text):
    """Subset of real scalar arithmetic. No implicit products except 2x."""
    for _ in range(4):
        text = re.sub(r"\\frac\{([^{}]+)\}\{([^{}]+)\}", r"((\1)/(\2))", text)
    text = re.sub(r"\^\{(-?\d+)\}", r"^\1", text)
    text = re.sub(r"\\(sin|cos|exp|ln)\b", r"\1", text)
    text = re.sub(r"(?<=\d)(?=[a-zA-Z])", "*", text)
    require(re.fullmatch(r"[a-zA-Z0-9()*/+^ -]+", text) and "**" not in text and "//" not in text)
    tree = ast.parse(text.strip().replace("^", "**"), mode="eval")
    require(len(list(ast.walk(tree))) <= 60)

    def build(node, depth=0):
        require(depth <= 11)
        if isinstance(node, ast.Name):
            require(len(node.id) == 1)
            return sp.Symbol(node.id, real=True)
        if isinstance(node, ast.Constant):
            require(type(node.value) is int and abs(node.value) <= 10000)
            return sp.Integer(node.value)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -build(node.operand, depth+1)
        if isinstance(node, ast.Call):
            require(isinstance(node.func, ast.Name) and node.func.id in FUNCTIONS and
                    len(node.args) == 1 and not node.keywords)
            return FUNCTIONS[node.func.id](build(node.args[0], depth+1))
        require(isinstance(node, ast.BinOp))
        if isinstance(node.op, ast.Pow):
            require(isinstance(node.right, ast.Constant) and type(node.right.value) is int
                    and 1 <= node.right.value <= 8 and not any(
                        isinstance(child, ast.Pow) for child in ast.walk(node.left)))
        a, b = build(node.left, depth+1), build(node.right, depth+1)
        if isinstance(node.op, ast.Add):
            return a + b
        if isinstance(node.op, ast.Sub):
            return a - b
        if isinstance(node.op, ast.Mult):
            return a * b
        if isinstance(node.op, ast.Div):
            require(b.is_zero is False)
            return a / b
        if isinstance(node.op, ast.Pow):
            return a ** b
        raise ValueError
    value = build(tree.body)
    require(not value.has(sp.zoo, sp.nan, sp.oo, -sp.oo, sp.I))
    return value


def equivalent(lhs, rhs, variable=None):
    difference = lhs-rhs
    require(len(difference.free_symbols) <= 5)
    if difference == 0 or sp.simplify(difference) == 0:
        return PASS
    if variable is not None and difference.free_symbols - {variable}:
        return UNKNOWN
    if difference.is_zero is False or difference.is_polynomial():
        return FAIL
    return UNKNOWN


def residual(eq):
    a, b = eq.split("=")
    return scalar(a)-scalar(b)


def matrix(text):
    match = re.fullmatch(r"\\begin\{([bp]matrix)\}(.+)\\end\{\1\}", text.strip())
    require(match)
    cells = [row.split("&") for row in match[2].split(r"\\")]
    require(1 <= len(cells) <= 4 and 1 <= len(cells[0]) <= 4)
    return sp.Matrix([[scalar(cell) for cell in row] for row in cells])


def units(text):
    # Explicit SI unit products only. Quantity names such as m or T are ambiguous.
    dims = {"kg": (1,0,0), "m": (0,1,0), "s": (0,0,1), "N": (1,1,-2),
            "J": (1,2,-2), "W": (1,2,-3), "Pa": (1,-1,-2), "Hz": (0,0,-1)}
    text = text.strip()
    require(text.startswith("[") and text.endswith("]"))
    result = [0]*3
    for part in re.split(r"(?=[*/])", text[1:-1].replace(" ", "")):
        m = re.fullmatch(r"([*/]?)([A-Za-z]+)(?:\^\{?(-?\d)\}?)?", part)
        require(m and m[2] in dims)
        power = int(m[3] or 1) * (-1 if m[1] == "/" else 1)
        result = [a+power*b for a,b in zip(result,dims[m[2]])]
    return result


def verify(expression):
    text = expression.replace("≡","=").replace("−","-").replace(r"\cdot","*").replace(r"\,"," ").strip()
    text = text.replace(r"\left(", "(").replace(r"\right)", ")")
    if r"\iff" in text or r"\Leftrightarrow" in text:
        left, right = re.split(r"\\(?:iff|Leftrightarrow)", text)
        a, b = residual(left), residual(right)
        variables = a.free_symbols | b.free_symbols
        require(len(variables)==1)
        x = next(iter(variables))
        require(all(v.is_polynomial(x) and sp.degree(v,x) <= 4 for v in (a,b)))
        roots = [sp.solveset(v,x,domain=sp.S.Reals) for v in (a,b)]
        require(all(isinstance(r,sp.FiniteSet) or r is sp.S.EmptySet for r in roots))
        return "方程等价", PASS if roots[0]==roots[1] else FAIL, "仅比较一元实多项式的实数解集"
    lhs, rhs = [v.strip() for v in text.rsplit("=",1)]
    if lhs.startswith("["):
        return "量纲", DIM if units(lhs)==units(rhs) else FAIL, "仅比较所列 SI 单位的质量、长度、时间指数"
    if "matrix" in text:
        a, b = re.split(r"(?<=\})\s*(?:\*|\\times)?\s*(?=\\begin)", lhs, maxsplit=1)
        product, result = matrix(a)*matrix(b), matrix(rhs)
        require(product.shape == result.shape)
        states = [equivalent(v,0) for v in product-result]
        return "矩阵乘法", FAIL if FAIL in states else UNKNOWN if UNKNOWN in states else PASS, "按给定矩阵逐项检查"
    m = re.fullmatch(r"\\frac\{d\}\{d([a-z])\}\s*(.+)", lhs)
    if m:
        require(m[2].startswith("(") and m[2].endswith(")"))
        x = scalar(m[1])
        return "微分", equivalent(sp.diff(scalar(m[2]),x),scalar(rhs),x), "按括号内函数求导，其他符号视为常量"
    m = re.fullmatch(r"\\int\s*(.+?)\s*d([a-z])", lhs)
    if m:
        x = scalar(m[2])
        return "不定积分", equivalent(scalar(m[1]),sp.diff(scalar(rhs),x),x), "反向求导检查，不判断积分常数完整性"
    m = re.fullmatch(r"\\lim_\{([a-z])\s*\\to\s*(-?\d{1,3})\}\s*(.+)",lhs)
    if m:
        x, point = scalar(m[1]), int(m[2])
        ratio = re.fullmatch(r"\\frac\{([^{}]+)\}\{([^{}]+)\}",m[3])
        if ratio:
            f,g = scalar(ratio[1]),scalar(ratio[2])
            require(g != 0)
            func = f/g
        else:
            func = scalar(m[3])
        require(func.free_symbols <= {x} and not func.has(sp.log))
        a,b = [sp.limit(func,x,point,dir=side) for side in ("-","+")]
        require(a==b and a.is_finite is True)
        return "极限", equivalent(a,scalar(rhs),x), "检查指定实数点的有限双侧极限"
    m = re.fullmatch(r"(.+?)\s*\|_\{([a-z])=(-?\d{1,3})\}",lhs)
    if m:
        x = scalar(m[2])
        return "边界代入", equivalent(scalar(m[1]).subs(x,int(m[3])),scalar(rhs),x), "仅核对显式给出的边界值"
    a,b = scalar(lhs),scalar(rhs)
    status = equivalent(a,b)
    if status == FAIL and (a.free_symbols or b.free_symbols) and "≡" not in expression:
        status = UNKNOWN
    return "代数恒等",status,"按实标量恒等式核对，不推测物理约束与定义域"


def check(expression):
    try:
        kind,status,detail = verify(expression)
    except Exception:
        kind,status,detail = "数学表达式",UNKNOWN,"超出支持范围或需要额外条件"
    return dict(expression=expression,kind=kind,status=status,detail=detail)


if __name__ == "__main__":
    print(json.dumps([check(s) for s in json.loads(sys.stdin.read())]))
