import unittest
from unittest.mock import patch,AsyncMock
from fastapi.testclient import TestClient
from backend.app import app

class TutorTests(unittest.TestCase):
    def test_local_material_check(self):
        job={"expressions":["(x+1)^2=x^2+2*x+1","2+2=5","F=ma"]}
        path="/api/material-check"
        self.assertEqual(self.client.post(path,json=job).status_code,403)
        result=self.client.post(path,json=job,headers=self.headers).json()
        self.assertEqual([c["status"] for c in result],["已通过符号验证","存在不一致","无法自动验证"])
        self.assertEqual(self.client.post(path,json={"expressions":["x=x"]*6},headers=self.headers).status_code,422)

    def setUp(self):
        self.client=TestClient(app,base_url="http://localhost")
        self.headers={"X-Physics-Client":"workspace","Origin":"http://localhost"}
        self.job={"model":"demo","question":"why","excerpt":"F=-kx"}

    @patch("backend.ocr.recognize", new_callable=AsyncMock)
    def test_page_ocr(self, recognize):
        path = "/api/ocr?width=2&height=2"
        headers = {**self.headers, "Content-Type": "application/octet-stream"}
        self.assertEqual(self.client.post(path, content=b"test").status_code, 403)
        self.assertEqual(self.client.post(path, content=b"bad", headers=headers).status_code, 400)
        recognize.return_value = "动量守恒"
        self.assertEqual(self.client.post(path, content=b"test", headers=headers).json(), {"text":"动量守恒"})
        recognize.assert_awaited_once_with(b"test", 2, 2)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_document_classification(self, call):
        job = {"title": "notes.pdf", "headings": [], "excerpts": ["傅里叶变换和光学衍射"]}
        self.assertEqual(self.client.post("/api/classify", json=job).status_code, 403)
        call.assert_not_awaited()
        call.return_value = '{"primary":"光学","fields":["数学物理方法"],"confidence":"medium"}'
        result = self.client.post("/api/classify", headers=self.headers, json=job)
        self.assertEqual(result.json(), {"primary": "光学", "fields": ["数学物理方法"], "confidence": "medium"})
        call.return_value = '{"primary":"伪造领域","fields":[],"confidence":"high"}'
        self.assertEqual(self.client.post("/api/classify", headers=self.headers, json=job).status_code, 502)
        job["excerpts"] = ["x" * 421]
        self.assertEqual(self.client.post("/api/classify", headers=self.headers, json=job).status_code, 422)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_extended_context(self, call):
        fragments = [dict(docId="private-id", revision="v", page=n, offset=0, fragmentId=str(n),
                          excerpt="动量守恒"+"学"*546, origin="校对文本") for n in range(1,9)]
        job = dict(question="分析", fragments=fragments)
        call.return_value='{"answer":"依据已知条件","basis":"依据资料推导","citations":[{"source":"S8","quote":"动量守恒"}]}'
        result = self.client.post("/api/tutor", headers=self.headers, json=job).json()
        self.assertEqual(result["citations"][0]["fragmentId"],"8")
        body=call.call_args.args[1][-1]["content"]
        self.assertNotIn("private-id",body)
        self.assertIn("校对文本",body)
        fragments[0]["excerpt"]+="字"
        self.assertEqual(self.client.post("/api/tutor", headers=self.headers, json=job).status_code,422)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_distinct_documents(self, call):
        fragments=[dict(docId=doc,revision="r",page=1,offset=0,fragmentId=doc,excerpt="波动") for doc in "ab"]
        call.side_effect=[
            '{"answer":"结论","citations":[{"source":"S1","quote":"波动"}]}',
            '{"answer":"资料不足，无法核实第二份讲义。","citations":[{"source":"S1","quote":"波动"}]}'
        ]
        result=self.client.post("/api/tutor",headers=self.headers,json=dict(question="结合两份讲义",fragments=fragments))
        self.assertTrue(result.json()["retried"])
        self.assertIn("资料不足",result.json()["answer"])

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_targeted_quote_repair(self, call):
        fragments = [dict(docId=k, revision="r", page=2, offset=0, fragmentId=k, excerpt=k+"原文") for k in "甲乙"]
        call.side_effect = [
            '{"answer":"保留正文","citations":[{"source":"S1","quote":"甲原文"},{"source":"S2","quote":"错误"}]}',
            '{"repairs":[{"index":1,"quote":"错误"},{"index":2,"quote":"乙原文"}]}'
        ]
        result = self.client.post("/api/tutor", headers=self.headers, json=dict(question="结合两份讲义", fragments=fragments)).json()
        self.assertEqual(call.await_count, 2)
        self.assertNotIn("甲原文", call.call_args.args[1][-1]["content"])
        self.assertEqual(result["answer"], "保留正文")
        self.assertEqual([c["quote"] for c in result["citations"]], ["甲原文", "乙原文"])
        self.assertEqual(result["citation_review"][0]["status"], "已修复")

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_quote_whitespace(self, call):
        fragment=dict(docId="d",revision="r",page=1,offset=0,fragmentId="f",excerpt="The wave\n   equation is E = -a")
        call.return_value='{"answer":"推导","citations":[{"source":"S1","quote":"wave equation"}]}'
        def request():
            return self.client.post("/api/tutor",headers=self.headers,json=dict(question="解释",fragments=[fragment]))
        self.assertEqual(request().json()["citations"][0]["quote"], "wave\n   equation")
        call.side_effect = ['{"answer":"保留正文","citations":[{"source":"S1","quote":"E = a"}]}',
                            '{"repairs":[{"index":1,"quote":"E = a"}]}','{}']
        response=request()
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["answer"],"保留正文")
        self.assertEqual(response.json()["citations"],[])
        self.assertEqual(response.json()["citation_review"][0]["status"],"已移除")


    @patch("backend.app.get_provider")
    def test_service_status(self, provider):
        self.assertEqual(self.client.get("/api/status").json(), {"configured": True})
        from backend.providers import ProviderError
        provider.side_effect = ProviderError(503,"配置缺失")
        self.assertEqual(self.client.get("/api/status").json(), {"configured": False,"detail":"配置缺失"})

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

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_multi_source(self, call):
        fragments = [dict(docId=name, revision="r1", page=page, offset=0, fragmentId=name, excerpt=text)
                     for name, page, text in [("a", 4, "回复力 F=-kx"), ("b", 9, "合力 ma")]]
        job = dict(question="推导", fragments=fragments)
        call.side_effect = [
            '{"answer":"两条独立论述","basis":"依据资料推导","citations":[{"source":"S1","quote":"回复力"},{"source":"S2","quote":"回复力"}]}',
            '{"repairs":[{"index":2,"quote":"合力"}]}'
        ]
        result = self.client.post("/api/tutor", headers=self.headers, json=job).json()
        self.assertEqual(result["answer"],"两条独立论述")
        self.assertEqual([c["fragmentId"] for c in result["citations"]], ["a","b"])
        self.assertTrue(result["retried"])
        self.assertEqual(result["citation_review"][0]["page"],9)
        self.assertEqual(result["citation_review"][0]["status"],"已修复")
        self.assertIn("合力 ma", call.call_args.args[1][1]["content"])
        self.assertNotIn("回复力 F=-kx", call.call_args.args[1][1]["content"])
        call.side_effect = None
        call.return_value = '{"answer":"错误","citations":[{"source":"S8","quote":"合力"}]}'
        response=self.client.post("/api/tutor", headers=self.headers, json=job)
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["citations"],[])
        call.return_value = '{"answer":"见第 999 页","citations":[{"source":"S1","quote":"回复力"}]}'
        self.assertEqual(self.client.post("/api/tutor",headers=self.headers,json=job).status_code,422)
        fragments[0]["excerpt"] = "x" * 2200
        self.assertEqual(self.client.post("/api/tutor", headers=self.headers, json=job).status_code,422)
