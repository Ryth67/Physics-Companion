import json
import os
import unittest
from unittest.mock import AsyncMock, Mock, patch

from fastapi.testclient import TestClient
from .app import app
from .providers import consent_id


class PhysicsTests(unittest.TestCase):
    def test_assessment_bank(self):
        from .evaluate_physics import CASES
        self.assertEqual([len(rows) for rows in CASES.values()], [10,10,10])
        self.assertEqual(len({q for rows in CASES.values() for q,c,r in rows if q and c and r}), 30)

    def setUp(self):
        self.client = TestClient(app, base_url="http://localhost")
        self.headers = {"Origin": "http://localhost", "X-Physics-Client": "workspace",
                        "X-Physics-Consent": "tutor:" + consent_id()}

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_focus(self, complete):
        payload = {"selection": "sin θ ≈ θ", "before": "小角度", "gap": "弧度与角度混淆"}
        self.assertEqual(self.client.post("/api/focus", json=payload).status_code, 403)
        self.assertEqual(self.client.post("/api/focus", headers=self.headers, json={"selection":"x"*551}).status_code, 422)
        complete.assert_not_awaited()
        q = "角度用度数时，这一步还成立吗？"
        complete.return_value = json.dumps({"step":"泰勒展开", "questions":[q, q, {}, "假设", "x"*81+"？"]})
        data = self.client.post("/api/focus", headers=self.headers, json=payload).json()
        self.assertEqual(data["questions"], [q])
        self.assertEqual(json.loads(complete.await_args.args[1][1]["content"])["gap"], payload["gap"])
        complete.return_value = "bad"
        self.assertEqual(self.client.post("/api/focus", headers=self.headers, json=payload).status_code, 502)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_focus_trace(self, complete):
        source = dict(page=2, offset=1, text="设 x > 0", role="定义与条件", origin="校对文本")
        step = dict(source=1, quote="x > 0", reason="取正根")
        complete.return_value = json.dumps(dict(step="开方", questions=["为何取正根？"],
            steps=[step, dict(step, quote="x < 0"), dict(step, source=True), dict(step, source=2)]))
        payload = dict(selection="x=√a", sources=[source])
        response = self.client.post("/api/focus", headers=self.headers, json=payload)
        self.assertEqual(response.json()["questions"], [])
        steps = response.json()["steps"]
        self.assertEqual(steps[0], step)
        self.assertEqual(steps[1:], [dict(step, source=0, quote="")] * 3)
        payload["sources"] *= 7
        self.assertEqual(self.client.post("/api/focus", headers=self.headers, json=payload).status_code, 422)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_review(self, complete):
        payload = {"question":"动能的表达式？","answer":"动能为 mv。"}
        row = {"quote":"mv","kind":"量纲","finding":"右边是动量","units":"[J]=[kg*m/s]", "unitStatus":"可信"}
        complete.return_value = json.dumps({"items":[row, {**row, "quote":"未出现的结论"}]})
        data = self.client.post("/api/physics-review", headers=self.headers, json=payload).json()
        self.assertEqual(len(data["items"]), 1)
        self.assertEqual(data["items"][0]["unitStatus"], "存在不一致")
        complete.return_value = json.dumps({"items":[{**row,"quote":"未出现的结论"}]})
        self.assertEqual(self.client.post("/api/physics-review", headers=self.headers, json=payload).status_code, 502)

    @patch.dict(os.environ, VISION_API_KEY="fake-test", VISION_MODEL="demo", VISION_BASE_URL="https://example.org/v1")
    @patch("backend.physics.httpx.AsyncClient")
    def test_vision(self, client):
        status = self.client.get("/api/vision/status").json()
        self.assertNotIn("fake-test", str(status))
        upload = lambda data: self.client.post("/api/vision", headers=self.headers, content=data)
        image = b"\xff\xd8\xffsample\xff\xd9"
        self.assertEqual(upload(image).status_code, 403)
        self.headers.update({"Content-Type":"image/jpeg","X-Physics-Consent":"vision:"+status["destination"]})
        self.assertEqual(upload(b"invalid").status_code, 400)
        self.assertEqual(upload(b"x"*4194305).status_code, 413)
        client.assert_not_called()
        post = client.return_value.__aenter__.return_value.post = AsyncMock()
        post.return_value = Mock()
        post.return_value.json.return_value = {"choices":[{"message":{"content":"$F=ma$"},"finish_reason":"stop"}]}
        self.assertEqual(upload(image).json(), {"text":"$F=ma$"})
        self.assertEqual(post.await_args.args[0], "https://example.org/v1/chat/completions")
        self.assertEqual(post.await_args.kwargs["json"]["messages"][0]["content"][1]["type"],"image_url")
        post.return_value.json.return_value["choices"][0]["finish_reason"]="length"
        self.assertEqual(upload(image).status_code,502)
        os.environ["VISION_MODEL"]="other"
        self.assertEqual(upload(image).status_code,403)
        os.environ["VISION_BASE_URL"]="http://invalid"
        self.assertEqual(upload(image).status_code,503)
