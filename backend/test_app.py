import unittest
from unittest.mock import patch,AsyncMock
from fastapi.testclient import TestClient
from backend.app import app

class TutorTests(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app,base_url="http://localhost")
        self.headers={"X-Physics-Client":"workspace","Origin":"http://localhost"}
        self.job={"model":"demo","question":"why","excerpt":"F=-kx"}

    def test_pages(self):
        for url in ["/","/knowledge?doc=sample&p=2","/settings"]:
            page=self.client.get(url)
            self.assertEqual(page.status_code,200)
            self.assertIn('id="root"',page.text)

    def test_no_origin(self):
        self.assertEqual(self.client.post("/api/tutor",json=self.job).status_code,403)

    @patch("backend.app.complete",new_callable=AsyncMock)
    def test_check(self,call):
        call.side_effect=['{"answer":"F=kx","quote":"fake"}','{"answer":"F=-kx","quote":"F=-kx"}']
        response=self.client.post("/api/tutor",headers=self.headers,json=self.job)
        self.assertTrue(response.json()["retried"])
        self.assertEqual(call.await_count,2)

    @patch("backend.app.complete",new_callable=AsyncMock)
    def test_reject(self,call):
        call.return_value='{"answer":"F=kx"}'
        self.assertEqual(self.client.post("/api/tutor",headers=self.headers,json=self.job).status_code,422)

    @patch("backend.app.complete",new_callable=AsyncMock)
    def test_optimize(self,call):
        call.return_value="revision"
        res=self.client.post("/api/tutor",headers=self.headers,json={**self.job,"optimize":True})
        self.assertEqual(res.json()["answer"],"revision")
        self.assertNotIn("F=-kx",str(call.call_args))
