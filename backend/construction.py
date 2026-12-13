from copy import deepcopy
import json
from pathlib import Path as FilePath
from typing import Literal
from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator
from typing_extensions import Annotated

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Explanation = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]


MODEL_IDS = frozenset(json.loads(
    (FilePath(__file__).resolve().parents[1] / "frontend" / "src" / "modelIds.json").read_text(encoding="utf-8")
))
RelationKind = Literal["推导得到", "依赖", "使用", "等价", "特殊情形", "应用", "结构类比"]
Confidence = Literal["有明确依据", "待核对", "启发性类比"]


class Step(BaseModel):
    phase: Literal["A", "B", "C"]
    kind: Literal["定义", "假设", "数学工具", "中间命题", "公式", "推导步骤", "结论", "应用", "理解方式"]
    goal: Short
    formula: str = Field(max_length=600)
    model: str | None = Field(default=None, max_length=40)
    operation: Explanation
    basis: Explanation
    meaning: Explanation
    conditions: Explanation
    citations: list[int] = Field(default_factory=list, max_length=4)


    @field_validator("kind", mode="before")
    @classmethod
    def normalize_kind(cls, value):
        # Normalize common labels without weakening relationship or evidence validation.
        aliases = {
            "基本假设": "假设", "已知条件": "假设", "数学变换": "推导步骤",
            "数学操作": "推导步骤", "中间结论": "中间命题", "最终结论": "结论",
            "极限": "应用", "极限情况": "应用", "特殊情形": "应用", "物理结论": "结论",
            "应用场景": "应用", "重要公式": "公式", "适用条件": "假设", "物理意义": "理解方式",
        }
        return aliases.get(value, value) if isinstance(value, str) else value


class Relation(BaseModel):
    start: int
    end: int
    kind: RelationKind
    basis: Explanation
    conditions: Explanation
    confidence: Confidence
    citations: list[int] = Field(default_factory=list, max_length=4)


class CrossRelation(Relation):
    start_path: int = Field(ge=1, le=3)
    end_path: int = Field(ge=1, le=3)


class Insight(BaseModel):
    dimension: Literal["数学结构", "推导方法", "共用工具", "特殊情形", "极限", "对称与守恒", "理论表述"]
    basis: Explanation
    confidence: Confidence
    exploration: Short
    title: Short
    connection: Explanation
    value: Explanation
    understanding: Explanation
    rigor: Literal["严格数学关系", "依赖条件", "启发性类比"]
    conditions: Explanation
    citations: list[int] = Field(default_factory=list, max_length=4)


class Path(BaseModel):
    title: Short
    entry: Short
    steps: list[Step] = Field(min_length=3, max_length=9)
    relations: list[Relation] = Field(default_factory=list, max_length=12)

    @model_validator(mode="after")
    def validate_order(self):
        phases = [step.phase for step in self.steps]
        if phases != sorted(phases) or set(phases) != {"A", "B", "C"}:
            raise ValueError("每条路径需要按 A、B、C 顺序提供完整步骤")
        seen = set()
        for r in self.relations:
            key = (r.start, r.end, r.kind)
            if not (1 <= r.start <= len(self.steps) and 1 <= r.end <= len(self.steps)) or r.start == r.end or key in seen:
                raise ValueError("关系必须指向路径内两个不同步骤")
            if r.kind == "推导得到" and r.start >= r.end:
                raise ValueError("推导方向须与步骤顺序相符")
            seen.add(key)
        return self


class Construction(BaseModel):
    topic: Short
    paths: list[Path] = Field(min_length=1, max_length=3)
    recommended: int = Field(ge=1, le=3)
    recommendation: Explanation
    insights: list[Insight] = Field(default_factory=list, max_length=3)
    model: str = Field(default="none", max_length=40)
    cross_relations: list[CrossRelation] = Field(default_factory=list, max_length=12)


def check_construction(raw, citations, raw_citations=()):
    # A provider sometimes returns a symbolic source label instead of an
    # index. Resolve it only when exactly one checked quote has that label.
    positions = {}
    for index, ref in enumerate(raw_citations, 1):
        if index <= len(citations) and isinstance(ref, dict):
            positions.setdefault(ref.get("source"), []).append(index)
    aliases = {key: items[0] for key, items in positions.items() if len(items) == 1}

    def normalize(value):
        if isinstance(value, dict):
            refs = value.get("citations")
            if isinstance(refs, list):
                value["citations"] = [aliases.get(ref, ref) if isinstance(ref, str) else ref for ref in refs]
            for child in value.values():
                normalize(child)
        elif isinstance(value, list):
            for child in value:
                normalize(child)

    data = deepcopy(raw)
    normalize(data)
    plan = Construction.model_validate(data)
    if plan.recommended > len(plan.paths) or len({p.title for p in plan.paths}) != len(plan.paths):
        raise ValueError("推荐路径或路径名称不合法")
    valid_models = MODEL_IDS | {"none"}
    if plan.model not in valid_models or any(s.model is not None and s.model not in valid_models for path in plan.paths for s in path.steps):
        raise ValueError("模型 ID 不在注册表内")
    derivations = {}
    def add_edge(source, target, kind):
        if kind == "推导得到":
            derivations.setdefault(source, set()).add(target)
    for i, path in enumerate(plan.paths, start=1):
        for relation in path.relations:
            add_edge((i, relation.start), (i, relation.end), relation.kind)
    seen = set()
    for r in plan.cross_relations:
        source, target = (r.start_path, r.start), (r.end_path, r.end)
        if r.start_path == r.end_path or any(
            path > len(plan.paths) or not 1 <= step <= len(plan.paths[path-1].steps) for path, step in (source, target)
        ):
            raise ValueError("跨路径关系端点必须是两条不同路径的有效步骤")
        key = (source, target, r.kind)
        if key in seen:
            raise ValueError("跨路径关系重复")
        seen.add(key)
        add_edge(source, target, r.kind)
    active, visited = set(), set()
    def visit(node):
        if node in active:
            raise ValueError("推导关系存在循环")
        if node in visited:
            return
        active.add(node)
        for successor in derivations.get(node, ()):
            visit(successor)
        active.remove(node)
        visited.add(node)
    for node in derivations:
        visit(node)
    for element in [*plan.insights, *plan.cross_relations, *(e for p in plan.paths for e in [*p.steps, *p.relations])]:
        if len(set(element.citations)) != len(element.citations) or any(
            not 1 <= index <= len(citations) for index in element.citations
        ):
            raise ValueError("步骤、关系或灵感引用超出已核对引文数组")
    return plan.model_dump()


def recover_optional_fields(raw, citations, raw_citations, cite_map):
    """Keep the mathematical steps. Omit optional material that cannot be checked."""
    data = deepcopy(raw)
    if not isinstance(data, dict) or not isinstance(data.get("paths"), list):
        raise ValueError("缺少可读的推导路径")

    labels = {}
    for old_index, ref in enumerate(raw_citations, 1):
        if isinstance(ref, dict) and isinstance(ref.get("source"), str):
            labels.setdefault(ref["source"], []).append(old_index)

    def repair_refs(item):
        if not isinstance(item, dict):
            return
        original = item.get("citations")
        indices = []
        for ref in original if isinstance(original, list) else []:
            if isinstance(ref, str) and ref.isascii() and ref.isdecimal() and len(ref) <= 2:
                ref = int(ref)
            elif isinstance(ref, str):
                matches = labels.get(ref, [])
                ref = matches[0] if len(matches) == 1 else None
            if type(ref) is int and ref in cite_map and cite_map[ref] not in indices:
                indices.append(cite_map[ref])
        item["citations"] = indices[:4]

    extras = []
    for path in data["paths"]:
        if not isinstance(path, dict):
            raise ValueError("缺少可读的推导路径")
        for step in path.get("steps", []) if isinstance(path.get("steps"), list) else []:
            if isinstance(step, dict):
                repair_refs(step)
                if not isinstance(step.get("model"), str) or step["model"] not in MODEL_IDS:
                    step["model"] = None
        extras.append((path, "relations", path.get("relations")))
        path["relations"] = []
    for key in ("cross_relations", "insights"):
        extras.append((data, key, data.get(key)))
        data[key] = []
    if not isinstance(data.get("model"), str) or data["model"] not in MODEL_IDS:
        data["model"] = "none"

    verified = check_construction(data, citations)
    for parent, key, items in extras:
        if not isinstance(items, list):
            continue
        for item in items[:12]:
            repair_refs(item)
            parent[key].append(item)
            try:
                verified = check_construction(data, citations)
            except ValueError:
                parent[key].pop()
    return verified


PROMPT = """
这是用户主动请求的结构化专题。answer 只写简短的研究目标或结论。
goal 只写简短标题。operation 写必要的数学操作，多行式用 aligned 对齐，meaning 用一句话解释物理意义，避免复述公式。前提和关键假设应在首步交代，末步点明结论与适用范围。
优先提出两到三个能启发当前推导的问题，缺乏有价值联系时留空。exploration 写短问题，connection 用一句话说明数学联系，类比不能作为证明。
JSON 添加 construction，字段 topic、paths、recommended（从 1 起）、recommendation、insights、model、cross_relations（可选，最多 4 条）。
paths 给出 1 至 3 条真正不同的路径（存在合理替代时优先两条），每条含 title、entry（适合的基础）、steps 和 relations。
steps 每条含 phase（A 定义与假设、B 数学操作与中间命题、C 结论），kind（定义/假设/数学工具/中间命题/公式/推导步骤/结论/应用/理解方式），
goal、formula（裸 LaTeX，无定界符，不适用写空串）、operation（当前变换）、basis（使用的定理和为什么需要这一步）、meaning、conditions、citations。
relations 每条含 start、end（从 1 起的步骤序号）、kind（推导得到/依赖/使用/等价/特殊情形/应用/结构类比）、basis、conditions、
confidence（有明确依据/待核对/启发性类比）、citations。只连接有具体理由的步骤，区分严格关系和类比，禁止把相似词当逻辑依据。对于推导得到，start 是较早的前提或中间步骤，end 是后来得到的新式，必须 start < end。例如由第 2 步得到第 3 步写 start:2, end:3。无把握时 relations 留空。
cross_relations 使用与 relations 相同的字段，并加上 start_path、end_path（从 1 起的路径编号）。可把不同路径的前提接到共享结论，也可标记等价关系；只在有具体依据时填写，推导箭头禁止成环。
insights 可为空，最多 3 条。字段 title、connection、value、understanding、rigor（严格数学关系/依赖条件/启发性类比）、conditions、citations、basis（数学依据）、confidence（有明确依据/待核对/启发性类比）、exploration（可探索的问题）、dimension（数学结构/推导方法/共用工具/特殊情形/极限/对称与守恒/理论表述）。
不同路径结论只在给定条件下可比较。不要把形式相似写成等价。
上述 citations 都是顶层 citations 数组中从 1 起的索引，例如顶层 citations 有两条，步骤只能填写 [1]、[2]、[1,2] 或 []，序号按数组位置计，与 S 编号无关。只有逐字证据确实支持该步骤或关系时才填写。无证据写空数组。若确有相关资料，至少在一个步骤中绑定与当前变换直接对应的短引文。正交投影必须明确归一化、零模及对称性条件；不同变换约定不得混用。
步骤可选 model 字段，只有假设吻合时才填模型 ID，禁止输出可执行代码。顶层 model 可留 none（仅用于旧专题兼容）。
已注册模型：wave（无衰减行波）、superposition（等幅同频同向叠加）、single_slit/double_slit/multi_slit（理想远场矩形缝）、polarization/quarter_wave/half_wave（理想 Jones 模型）、square_wave（±1 奇方波）、fourier_transform（矩形窗）、wave_packet（无色散高斯波包）、ode（欠阻尼振子）、eigenfunction（无限深势阱）。

"""
