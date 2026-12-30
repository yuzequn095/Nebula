"""Offline bridge checks using only the Python standard library."""

from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

import daedalus_chat as bridge


class HttpError(Exception):
    pass


class HttpStatusError(HttpError):
    def __init__(self, status, text):
        self.response = SimpleNamespace(status_code=status, text=text)


httpx = SimpleNamespace(HTTPError=HttpError, HTTPStatusError=HttpStatusError, TimeoutException=TimeoutError)


class BridgeTest(unittest.TestCase):
    def setUp(self):
        self.module = Mock()
        self.binding = self.module.load_binding_registry.return_value.get_binding
        self.binding.return_value.model_id = "qwen/qwen3-1.7b"
        registry = self.module.load_registry.return_value
        registry.get_model.return_value = SimpleNamespace(
            id="qwen/qwen3-1.7b", name="Qwen3-1.7B", family_id="qwen/qwen3"
        )
        registry.list_families.return_value = (
            SimpleNamespace(id="other"), SimpleNamespace(id="qwen/qwen3", name="Qwen3")
        )
        self.chat = self.module.Gateway.return_value.chat
        self.request = {
            "op": "send",
            "modelId": "qwen/qwen3-1.7b",
            "messages": [
                {"role": "user", "content": " First question\n"},
                {"role": "assistant", "content": "上一条回答"},
                {"role": "user", "content": "再问一次。"},
            ],
        }

    def handle(self, request):
        with patch.object(bridge, "load_gateway", return_value=self.module), patch.dict("sys.modules", httpx=httpx):
            return bridge.handle(request)

    def test_offline_catalog(self):
        self.assertEqual(self.handle({"op": "models"}), {
            "ok": True, "value": [{"family": "Qwen", "id": "qwen/qwen3-1.7b", "name": "Qwen3-1.7B"}]
        })
        self.binding.assert_called_once_with("qwen3-1.7b-llama-cpp")
        self.module.Gateway.assert_not_called()

    def test_exact_history_and_binding(self):
        self.chat.return_value = SimpleNamespace(content="答复\n", finish_reason="length")
        self.assertEqual(self.handle(self.request), {
            "ok": True, "value": {"content": "答复\n", "finish_reason": "length"}
        })
        self.chat.assert_called_once_with(
            binding_id="qwen3-1.7b-llama-cpp",
            messages=[
                {"role": "user", "content": " First question\n"},
                {"role": "assistant", "content": "上一条回答"},
                {"role": "user", "content": "再问一次。"},
            ],
        )

    def test_finish_reason_can_be_absent(self):
        self.chat.return_value = SimpleNamespace(content="Done")
        self.assertEqual(self.handle(self.request)["value"], {"content": "Done", "finish_reason": None})

    def test_no_fallback(self):
        self.assertEqual(self.handle(dict(self.request, modelId="other"))["error"], "binding")
        self.binding.return_value.model_id = "other"
        self.assertEqual(self.handle(self.request)["error"], "binding")
        self.binding.return_value = None
        self.assertEqual(self.handle({"op": "models"})["error"], "binding")
        self.chat.assert_not_called()

    def test_rejects_extra_fields_and_bad_history(self):
        for request in (
            {"op": "models", "path": "other"},
            dict(self.request, messages=[]),
            dict(self.request, messages=[{"role": "user", "content": "  "}]),
            dict(self.request, messages=[{"role": "system", "content": "text"}]),
            dict(self.request, messages=[{"role": "user", "content": "text", "id": "extra"}]),
        ):
            self.assertEqual(self.handle(request)["error"], "invalid")
        self.chat.assert_not_called()

    def test_missing_configuration(self):
        with patch.dict("os.environ", NEBULA_DAEDALUS_ROOT=""):
            self.assertEqual(bridge.handle({"op": "models"})["error"], "configuration")

    def test_errors_are_sanitized_without_retries(self):
        for exc, code in (
            (HttpError("private path"), "unavailable"),
            (TimeoutError(), "timeout"),
            (HttpStatusError(400, "exceeding_context_size_error"), "context"),
            (HttpStatusError(503, "not ready"), "unavailable"),
            (ValueError("Unknown binding ID"), "binding"),
            (ValueError("Expected non-blank content"), "empty"),
        ):
            self.chat.reset_mock()
            self.chat.side_effect = exc
            self.assertEqual(self.handle(self.request), {"ok": False, "error": code})
            self.chat.assert_called_once()
