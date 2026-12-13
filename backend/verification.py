"""Bounded verification of actual answer spans, outside the request process."""
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

BLOCK = re.compile(
    r"\$\$([^$]{1,240})\$\$|(?<![\\$])\$([^$\n]{1,240})\$(?!\$)"
    r"|\\\[((?:(?!\\\]).){1,240})\\\]|\\\(((?:(?!\\\)).){1,240})\\\)",
    re.S,
)
gate = asyncio.Semaphore(2)


def calculate(expressions):
    try:
        output = subprocess.run(
            [sys.executable, "-B", str(Path(__file__).with_name("math_worker.py"))],
            input=json.dumps(expressions), text=True, capture_output=True,
            timeout=5, check=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
        )
        return json.loads(output.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        return [dict(kind="数学表达式", expression=e, status="无法自动验证",
                     detail="符号工具不可用或计算超时") for e in expressions]


async def review(result, job, attempt):
    # Never trust verification flags authored by the model itself.
    text = result["answer"]
    expressions = []
    for block in BLOCK.finditer(text[:16000]):
        expression = next(group for group in block.groups() if group is not None).strip()
        if ("=" in expression or "≡" in expression) and expression not in expressions:
            expressions.append(expression)
        if len(expressions) == 5:
            break
    paths = result.get("_construction", {}).get("paths", []) if job.construction else []
    if paths:
        # Round-robin samples across paths so an alternative is not starved.
        for steps in zip(*(p["steps"] for p in paths), strict=False):
            for step in steps:
                expr = step["formula"].strip()
                if len(expressions) < 5 and len(expr) <= 240 and ("=" in expr or "≡" in expr) and expr not in expressions:
                    expressions.append(expr)
        for path in paths:
            for step in path["steps"]:
                expr = step["formula"].strip()
                if len(expressions) < 5 and len(expr) <= 240 and ("=" in expr or "≡" in expr) and expr not in expressions:
                    expressions.append(expr)
    if expressions:
        async with gate:
            checks = await asyncio.to_thread(calculate, expressions)
    elif job.derivation:
        checks = [dict(kind="推导", expression="", status="无法自动验证",
                       detail="未提取到受支持的显式数学等式")]
    else:
        checks = []
    by_expression = {check["expression"]: check for check in checks}
    for path in paths:
        for step in path["steps"]:
            step["check"] = by_expression.get(step["formula"].strip())
    result["_verified"] = checks
    if attempt:
        return []
    return ["局部复算不一致，请核实条件或修正：" + check["expression"]
            for check in checks if check["status"] == "存在不一致"]
