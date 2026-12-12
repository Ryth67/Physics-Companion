import json
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from backend.app import app


class DeepSeekTests(unittest.TestCase):
    def run_request(self, frames, provider="deepseek", status=200):
        calls = []
        client_class = httpx.AsyncClient

        def upstream(request):
            calls.append(json.loads(request.content))
            self.assertEqual(str(request.url), "https://api.deepseek.com/chat/completions")
            self.assertEqual(request.headers["Authorization"], "Bearer test-placeholder")
            return httpx.Response(status, text=frames)

        transport = httpx.MockTransport(upstream)
        with patch.dict(os.environ, {"AI_PROVIDER": provider, "DEEPSEEK_API_KEY": "test-placeholder",
                                    "DEEPSEEK_MODEL": "test-model", "DEEPSEEK_BASE_URL": "https://api.deepseek.com"}), \
             patch("backend.providers.httpx.AsyncClient", side_effect=lambda **kwargs: client_class(transport=transport, **kwargs)):
            client = TestClient(app, base_url="http://localhost")
            response = client.post("/api/tutor",
                                   headers={"X-Physics-Client": "workspace", "Origin": "http://localhost"},
                                   json={"question": "why", "stream": True, "history": [
                                       {"role": "user", "content": "preceding question"},
                                       {"role": "assistant", "content": "preceding answer"}]})
        return response, calls

    def test_stream_and_history(self):
        parts = ['{"answer":"第', '一步 $x', '=1$","quote":"","basis":"补充知识"}']
        frames = "".join("data: " + json.dumps({"choices": [{"delta": {"content": part}}]}) + "\n\n" for part in parts)
        response, calls = self.run_request(frames + "data: [DONE]\n\n")
        events = [json.loads(line) for line in response.text.splitlines()]
        self.assertEqual(events[0], {"type": "preview", "answer": "第"})
        self.assertEqual(events[-1]["answer"], "第一步 $x=1$")
        self.assertEqual(events[-1]["type"], "result")
        self.assertEqual(calls[0]["model"], "test-model")
        self.assertEqual([m["role"] for m in calls[0]["messages"]], ["system", "user", "assistant", "user"])

    def test_interruption(self):
        response, _ = self.run_request("")
        self.assertEqual(json.loads(response.text)["type"], "error")
        self.assertIn("提前中断", response.text)

    def test_auth_error_is_safe(self):
        response, _ = self.run_request("test-placeholder", status=401)
        self.assertIn("密钥无效", response.text)
        self.assertNotIn("test-placeholder", response.text)

    def test_unregistered_provider(self):
        response, calls = self.run_request("", provider="openai")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(calls, [])

