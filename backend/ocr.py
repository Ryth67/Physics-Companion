"""Optional on-device Windows OCR. Only uncompressed grayscale pixels enter this module."""
import asyncio
import re

from fastapi import HTTPException, Request

async def recognize(pixels, width, height):
    from winrt.windows.media.ocr import OcrEngine
    from winrt.windows.graphics.imaging import SoftwareBitmap, BitmapPixelFormat
    from winrt.windows.security.cryptography import CryptographicBuffer

    languages = sorted(OcrEngine.available_recognizer_languages,
                       key=lambda lang: not lang.language_tag.startswith("zh"))
    if not languages:
        raise RuntimeError("No installed OCR languages")
    engine = OcrEngine.try_create_from_language(languages[0])
    buffer = CryptographicBuffer.create_from_byte_array(pixels)
    image = SoftwareBitmap.create_copy_from_buffer(buffer, BitmapPixelFormat.GRAY8, width, height)
    try:
        result = await engine.recognize_async(image)
        return "\n".join(re.sub(r"(?<=[一-鿿]) +(?=[一-鿿])", "", line.text) for line in result.lines)
    finally:
        image.close()


async def page_ocr(request: Request, width: int, height: int):
    if (request.headers.get("X-Physics-Client") != "workspace" or
            request.headers.get("origin") != str(request.base_url).rstrip("/")):
        raise HTTPException(403, "仅支持本地工作台")
    if (not 1 <= width <= 2600 or not 1 <= height <= 2600 or
            request.headers.get("content-type") != "application/octet-stream" or
            request.headers.get("content-length") != str(width * height)):
        raise HTTPException(400, "页面尺寸不正确")
    pixels = await request.body()
    if len(pixels) != width * height:
        raise HTTPException(400, "像素数据不完整")
    try:
        return {"text": await asyncio.wait_for(recognize(pixels, width, height), 25)}
    except (ImportError, RuntimeError, OSError, TimeoutError, ValueError):
        raise HTTPException(503, "请检查 Windows OCR 依赖和语言包，或手动校对")
