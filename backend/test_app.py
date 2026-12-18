from backend.providers import consent_id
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
        self.headers={"X-Physics-Client":"workspace","X-Physics-Consent":"tutor:"+consent_id(),"Origin":"http://localhost"}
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

    @patch("backend.app.get_provider")
    def test_streaming_assessment(self, provider):
        import json

        async def stream(messages, options):
            yield '{"answer":"先核对权函数。'
            yield '这里用什么权重？","basis":"补充知识","coaching":{"evidence":"直接用 dx","gap":"遗漏权重","question":"这里用什么权重？"}}'

        provider.return_value.stream = stream
        response = self.client.post("/api/tutor", headers=self.headers, json={
            "question": "我想直接用 dx", "coaching": "assess", "stream": True})
        events = [json.loads(line) for line in response.text.splitlines()]
        self.assertEqual(events[-1]["type"], "result")
        self.assertEqual(events[-1]["coaching"]["gap"], "遗漏权重")
        self.assertTrue(all("coaching" not in event for event in events[:-1]))

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_coaching_policy_and_evidence(self, call):
        import json
        def ask(action, text, feedback, answer):
            call.return_value = json.dumps(dict(answer=answer, basis="补充知识", coaching=feedback))
            job = dict(question=text, coaching=action)
            response = self.client.post("/api/tutor", headers=self.headers, json=job)
            self.assertEqual(response.status_code, 200)
            return response.json(), call.call_args.args[1][0]["content"]

        question = "两束相干光相位差为π时，同向等幅电场怎样叠加？"
        result, prompt = ask("start", "光学训练", {"question": question, "skill": "虚构"}, question)
        self.assertEqual(result["coaching"], {"question": question})
        self.assertIn("等待回答", prompt)
        feedback = dict(skill="知道单束强度", gap="忽略相干项", evidence="直接加强度", next="先叠加电场")
        result, prompt = ask("assess", "我把两束直接加强度", feedback, "应先叠加电场。合振幅是多少？")
        self.assertEqual(result["coaching"]["gap"], feedback["gap"])
        self.assertIn("改变一个条件", prompt)
        result, _ = ask("finish", "合振幅为零", feedback, "合振幅为零。")
        self.assertEqual(result["coaching"], {})
        completed = dict(complete=True, evidence="反相", skill="能根据相位判断叠加结果")
        result, _ = ask("assess", "反相时合振幅为零", completed, "条件与结论都正确，下一步可以研究不等幅情形。")
        self.assertTrue(result["coaching"]["complete"])
        result, _ = ask("assess", "反相", dict(completed, gap="未说明等幅"), "先核对振幅。")
        self.assertNotIn("complete", result["coaching"])
        result, prompt = ask("direct", "直接给答案", feedback, "零。")
        self.assertIn("不反问", prompt)
        self.assertEqual(result["coaching"], {})

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_coaching_preserves_lecture(self, call):
        import json
        for topic, excerpt in [("光学", "光程差记作 Δ"), ("数学物理方法", "权函数记作 ρ"), ("原子物理", "能级记作 E_n")]:
            call.return_value = json.dumps(dict(answer="如何使用该定义？", basis="依据资料推导",
                citations=[dict(source="S1", quote=excerpt)]))
            job = dict(question=topic, fragments=[dict(docId="a",revision="v",page=1,offset=0,fragmentId="f",excerpt=excerpt)])
            for adaptive in (False, True):
                if adaptive:
                    job["coaching"] = "start"
                response = self.client.post("/api/tutor", headers=self.headers, json=job).json()
                self.assertEqual(response["citations"][0]["quote"], excerpt)
                self.assertEqual("coaching" in response, adaptive)
                messages = call.call_args.args[1]
                self.assertIn(excerpt, messages[-1]["content"])
                self.assertEqual("只出一道核心问题" in messages[0]["content"], adaptive)

    @patch("backend.app.complete", new_callable=AsyncMock)
    def test_document_classification(self, call):
        job = {"title": "notes.pdf", "headings": [], "excerpts": ["傅里叶变换和光学衍射"]}
        self.assertEqual(self.client.post("/api/classify", json=job).status_code, 403)
        call.assert_not_awaited()
        call.return_value = '{"primary":"光学","fields":["数学物理方法"],"confidence":"medium"}'
        result = self.client.post("/api/classify", headers={**self.headers,"X-Physics-Consent":"classify:"+consent_id()}, json=job)
        self.assertEqual(result.json(), {"primary": "光学", "fields": ["数学物理方法"], "confidence": "medium"})
        call.return_value = '{"primary":"伪造领域","fields":[],"confidence":"high"}'
        self.assertEqual(self.client.post("/api/classify", headers={**self.headers,"X-Physics-Consent":"classify:"+consent_id()}, json=job).status_code, 502)
        job["excerpts"] = ["x" * 421]
        self.assertEqual(self.client.post("/api/classify", headers={**self.headers,"X-Physics-Consent":"classify:"+consent_id()}, json=job).status_code, 422)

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
    def test_lecture_order_and_anchors(self, call):
        fragments = [dict(docId="d", revision="r", page=i, offset=0, fragmentId=str(i), excerpt=t)
                     for i, t in [(3,"回复力 F=-kx"),(1,"向右为正")]]
        call.side_effect = ['{"answer":"回复力 F=-kx","citations":[{"source":"S2","quote":"不存在"},{"source":"S1","quote":"F=-kx"}],"anchors":[{"citation":1,"text":"回复力"},{"citation":2,"text":"F=-kx"}]}','{}','{}']
        response = self.client.post("/api/tutor",headers=self.headers,json=dict(question="回复力",fragments=fragments))
        self.assertEqual(response.json()["citations"],[dict(fragmentId="3",quote="F=-kx",anchor="F=-kx")])
        messages = call.call_args_list[0].args[1]
        self.assertIn("讲义驱动",messages[0]["content"])
        self.assertLess(messages[-1]["content"].index("向右为正"),messages[-1]["content"].index("F=-kx"))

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
        provider.return_value.host="api.deepseek.com"
        provider.return_value.default_model="deepseek-flash"
        self.assertTrue(self.client.get("/api/status").json()["configured"])
        from backend.providers import ProviderError
        provider.side_effect = ProviderError(503,"配置缺失")
        with patch("backend.app.empty_key_override", False):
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
