"""Provider boundary for chat completions."""
import hashlib
import json
import re
import os
from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass
from urllib.parse import urlsplit

import httpx


class ProviderError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


@dataclass(frozen=True)
class ChatOptions:
    model: str | None = None
    max_tokens: int | None = None
    thinking: bool = False
    temperature: float | None = None


class AIProvider(ABC):
    @abstractmethod
    async def complete(self, messages, options: ChatOptions) -> str:
        ...

    @abstractmethod
    def stream(self, messages, options: ChatOptions) -> AsyncIterator[str]:
        ...


def destination():
    return os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com").strip().rstrip("/")


def consent_id():
    # Not an authentication token. Invalidate saved choices if the endpoint changes.
    return hashlib.sha256(destination().encode()).hexdigest()[:24]


def model_name(name):
    if name in ("deepseek-chat", "deepseek-reasoner"):
        return "deepseek-flash"
    return name


class DeepSeekProvider(AIProvider):
    def __init__(self):
        self.key = os.getenv("DEEPSEEK_API_KEY", "").strip()
        self.default_model = model_name(os.getenv("DEEPSEEK_MODEL", "").strip() or "deepseek-flash")
        if not re.fullmatch(r"[A-Za-z0-9_./:-]{1,120}", self.default_model) or self.default_model.startswith("sk-"):
            raise ProviderError(503, "请检查 DEEPSEEK_MODEL，仅填写模型名称")
        try:
            base = urlsplit(destination())
            self.host = base.hostname
            if base.port:
                self.host = f"{self.host}:{base.port}"
        except ValueError:
            raise ProviderError(503, "模型地址格式错误") from None
        if "\\" in destination() or base.scheme != "https" or not base.hostname or base.username or base.password or base.query or base.fragment:
            raise ProviderError(503, "请设置有效的 HTTPS DEEPSEEK_BASE_URL")
        self.url = base.geturl().rstrip("/") + "/chat/completions"
        if not self.key:
            raise ProviderError(503, "未配置密钥，可继续离线使用")

    async def complete(self, messages, options):
        return "".join([part async for part in self._request(messages, options, False)])

    def stream(self, messages, options):
        return self._request(messages, options, True)

    async def _request(self, messages, options, stream):
        payload = {"model": model_name(options.model or self.default_model), "messages": messages, "stream": stream,
                   "thinking": {"type": "enabled" if options.thinking else "disabled"}}
        for field in ("max_tokens", "temperature"):
            value = getattr(options, field)
            if value is not None:
                payload[field] = value
        try:
            async with httpx.AsyncClient(timeout=100, trust_env=False) as client:
                async with client.stream("POST", self.url, json=payload,
                                         headers={"Authorization": f"Bearer {self.key}"}) as response:
                    response.raise_for_status()
                    if not stream:
                        yield json.loads(await response.aread())["choices"][0]["message"]["content"]
                        return
                    async for line in response.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if data == "[DONE]":
                            return
                        frame = json.loads(data)
                        if frame.get("error"):
                            raise ProviderError(502, "DeepSeek 流式请求失败")
                        choices = frame.get("choices", [])
                        if choices and choices[0].get("delta", {}).get("content"):
                            yield choices[0]["delta"]["content"]
                    raise ProviderError(502, "DeepSeek 输出提前中断")
        except httpx.HTTPStatusError as error:
            code = error.response.status_code
            detail = {401: "DeepSeek 密钥无效或已失效", 402: "DeepSeek 账户余额不足",
                      429: "DeepSeek 请求过于频繁，请稍后再试"}.get(code, f"DeepSeek 拒绝请求（HTTP {code}），请检查模型配置")
            raise ProviderError(502, detail) from None
        except httpx.TimeoutException:
            raise ProviderError(504, "DeepSeek 请求超时，请重试") from None
        except httpx.HTTPError:
            raise ProviderError(502, "无法连接 DeepSeek，请检查网络后重试") from None
        except (ValueError, KeyError, TypeError, IndexError, AttributeError):
            raise ProviderError(502, "DeepSeek 返回了无法识别的响应") from None


PROVIDERS = {"deepseek": DeepSeekProvider}


def get_provider() -> AIProvider:
    name = os.getenv("AI_PROVIDER", "deepseek").strip().lower()
    if name not in PROVIDERS:
        raise ProviderError(503, "AI_PROVIDER 未注册，当前支持 deepseek")
    return PROVIDERS[name]()
