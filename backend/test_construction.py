from backend.providers import consent_id
import json
import unittest
from copy import deepcopy
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from backend.app import app
from backend.construction import check_construction


def example():
    steps = [
        dict(phase=phase, kind=kind, goal=goal, formula=formula, operation="从当前定义得到此式",
             basis="正交条件消去非匹配频率", meaning="定位谐波分量", conditions="在整周期积分",
             citations=[1] if phase == "B" else [])
        for phase, kind, goal, formula in (
            ("A", "假设", "周期条件", "T=2\\pi"), ("B", "数学工具", "取内积", ""),
            ("C", "结论", "系数", "b_n=4/(n\\pi)")
        )
    ]
    return dict(topic="方波展开", recommended=1, recommendation="已知三角函数正交性", paths=[
        dict(title="三角正交投影", entry="已知实数积分", steps=steps, relations=[
            dict(start=2, end=3, kind="推导得到", basis="归一化内积", conditions="周期条件",
                 confidence="有明确依据", citations=[1])
        ])
    ], model="square_wave")


class ConstructionTests(unittest.TestCase):
    def test_reject_invalid_structure(self):
        for modify in (
            lambda plan: plan["paths"][0]["steps"][1].update(phase="A"),
            lambda plan: plan["paths"][0]["steps"][1].update(citations=[2]),
            lambda plan: plan["paths"][0]["relations"][0].update(kind="相关"),
            lambda plan: plan["paths"][0]["relations"][0].update(end=1),
            lambda plan: plan.update(model="invented_model"),
        ):
            value = example()
            modify(value)
            with self.assertRaises(ValueError):
                check_construction(value, [{}])

    def test_unambiguous_symbolic_quote(self):
        value = example()
        value["paths"][0]["steps"][1]["citations"] = ["S4"]
        result = check_construction(value, [{}], [{"source":"S4"}])
        self.assertEqual(result["paths"][0]["steps"][1]["citations"], [1])
        with self.assertRaises(ValueError):
            check_construction(value, [{},{}], [{"source":"S4"},{"source":"S4"}])

    def test_cross_path_validation(self):
        value = example()
        other = deepcopy(value["paths"][0])
        other["title"] = "复指数法"
        value["paths"].append(other)
        relation = dict(start_path=2, start=3, end_path=1, end=3, kind="推导得到",
                        basis="已算出同一个系数", conditions="使用相同归一化",
                        confidence="有明确依据", citations=[1])
        value["cross_relations"] = [relation]
        self.assertEqual(check_construction(value, [{}])["cross_relations"][0]["start_path"], 2)
        value["cross_relations"].append(dict(relation, start_path=1, end_path=2))
        with self.assertRaisesRegex(ValueError,"循环"):
            check_construction(value,[{}])
        value["cross_relations"] = [dict(relation, end=9)]
        with self.assertRaisesRegex(ValueError,"端点"):
            check_construction(value,[{}])

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_step_evidence_requires_checked_quote(self, complete):
        data = dict(answer="先应用正交条件取得各项系数。",
                    citations=[dict(source="S1", quote="fabricated")], construction=example())
        repaired = deepcopy(data)
        repaired["citations"][0]["quote"] = "orthogonality relations"
        complete.side_effect = [json.dumps(data), '{"repairs":[{"index":1,"quote":"orthogonality relations"}]}']
        client = TestClient(app, base_url="http://localhost")
        result = client.post("/api/tutor", headers={"Origin":"http://localhost","X-Physics-Client":"workspace","X-Physics-Consent":"tutor:"+consent_id()},
                             json=dict(question="展开方波", construction=True, fragments=[
                                 dict(docId="real", revision="v1", fragmentId="fragment", page=3, offset=0,
                                      excerpt="orthogonality relations")
                             ]))
        self.assertEqual(result.status_code, 200, result.text)
        self.assertTrue(result.json()["retried"])
        self.assertEqual(result.json()["construction"]["paths"][0]["steps"][1]["citations"], [1])
        self.assertEqual(result.json()["citations"][0]["fragmentId"], "fragment")


class PartialConstructionTests(unittest.TestCase):
    def example_with_invalid_appendix(self):
        plan = example()
        plan["paths"][0]["steps"][0]["citations"] = [1]
        plan["paths"][0]["steps"][1]["citations"] = [2]
        plan["paths"][0]["relations"].append(dict(plan["paths"][0]["relations"][0], end=99))
        plan["insights"] = [{"title": "缺字段的灵感"}]
        return dict(answer="先用正交关系求系数。", basis="依据资料推导", construction=plan,
                    citations=[dict(source="S1", quote="换过符号的假引文"),
                               dict(source="S1", quote="orthogonality relations")])

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_valid_steps_and_citations_survive_invalid_optional_content(self, complete):
        first = self.example_with_invalid_appendix()
        complete.side_effect = [json.dumps(first), "{}", "{}"]
        result = self.call()
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()
        self.assertIn("已省略", data["construction_notice"])
        self.assertEqual(complete.await_count, 3)
        self.assertEqual(data["citations"], [{"fragmentId": "p3", "quote": "orthogonality relations"}])
        self.assertEqual(data["construction"]["paths"][0]["steps"][0]["citations"], [])
        self.assertEqual(data["construction"]["paths"][0]["steps"][1]["citations"], [1])
        self.assertEqual(len(data["construction"]["paths"][0]["relations"]), 1)
        self.assertEqual(data["construction"]["insights"], [])

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_invalid_main_path_is_rejected(self, complete):
        value = self.example_with_invalid_appendix()
        value["construction"]["paths"][0]["steps"].pop()
        complete.return_value = json.dumps(value)
        self.assertEqual(self.call().status_code, 422)

    def call(self, stream=False):
        client = TestClient(app, base_url="http://localhost")
        return client.post("/api/tutor", headers={"Origin":"http://localhost","X-Physics-Client":"workspace","X-Physics-Consent":"tutor:"+consent_id()},
                           json=dict(question="推导展开", construction=True, stream=stream, fragments=[
                               dict(docId="doc", revision="v1", page=3, fragmentId="p3", offset=0, excerpt="orthogonality relations")
                           ]))

    @patch("backend.app.get_provider")
    def test_stream_also_salvages(self, provider):
        raw = json.dumps(self.example_with_invalid_appendix())
        async def stream(*args):
            yield raw
        provider.return_value.stream = stream
        provider.return_value.complete = AsyncMock(return_value="{}")
        response = self.call(stream=True)
        self.assertEqual(response.status_code, 200)
        result = json.loads(response.text.splitlines()[-1])
        self.assertEqual(result["type"], "result")
        self.assertTrue(result["construction_notice"])
