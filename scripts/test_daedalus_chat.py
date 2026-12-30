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
        self.binding.return_value = SimpleNamespace(
            id="qwen3-1.7b-llama-cpp", model_id="qwen/qwen3-1.7b", endpoint="private", service_model_id="alias"
        )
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
        registry = self.module.load_registry.return_value
        registry.list_models.return_value = (
            SimpleNamespace(id="other/model", name="Other", family_id="other"),
            registry.get_model.return_value,
        )
        self.assertEqual(self.handle({"op": "models"}), {
            "ok": True, "value": [{"family": "Qwen", "id": "qwen/qwen3-1.7b", "name": "Qwen3-1.7B"}]
        })
        self.binding.assert_called_once_with("qwen3-1.7b-llama-cpp")
        registry.get_model.assert_called_once_with("qwen/qwen3-1.7b")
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

    def test_finish_reason_can_be_absent_or_null(self):
        for reply in (SimpleNamespace(content="Done"), SimpleNamespace(content="Done", finish_reason=None)):
            self.chat.return_value = reply
            self.assertEqual(self.handle(self.request)["value"], {"content": "Done", "finish_reason": None})

    def test_distinguishes_blank_text_from_invalid_reply_fields(self):
        for fields, code in (
            ({"content": ""}, "empty"),
            ({"content": " \t\n"}, "empty"),
            ({}, "bridge"),
            ({"content": None}, "bridge"),
            ({"content": 123}, "bridge"),
            ({"content": "valid", "finish_reason": False}, "bridge"),
        ):
            with self.subTest(fields=fields):
                self.chat.reset_mock()
                self.chat.return_value = SimpleNamespace(**fields)
                self.assertEqual(self.handle(self.request), {"ok": False, "error": code})
                self.chat.assert_called_once()

    def test_only_allowlisted_ids_reach_the_registries(self):
        for model_id in ("other/model", "qwen/qwen3-8b", "qwen3-1.7b-llama-cpp", "qwen3-local"):
            self.assertEqual(self.handle(dict(self.request, modelId=model_id))["error"], "binding")
        for model_id in (None, [], {}, 123):
            self.assertEqual(self.handle(dict(self.request, modelId=model_id))["error"], "invalid")
        self.module.load_registry.assert_not_called()
        self.module.Gateway.assert_not_called()

    def test_catalog_and_send_both_require_matching_registrations(self):
        registry = self.module.load_registry.return_value
        binding = self.binding.return_value
        model = registry.get_model.return_value
        families = registry.list_families.return_value
        for bad_binding, bad_model, known_families in (
            (None, model, families),
            (SimpleNamespace(id="other-binding", model_id=model.id), model, families),
            (SimpleNamespace(id=binding.id, model_id="other/model"), model, families),
            (binding, None, families),
            (binding, SimpleNamespace(id="other/model", name="Other", family_id=model.family_id), families),
            (binding, SimpleNamespace(id=model.id, name=model.name, family_id="other"), families),
            (binding, model, ()),
        ):
            with self.subTest(binding=bad_binding, model=bad_model, families=known_families):
                self.binding.return_value = bad_binding
                registry.get_model.return_value = bad_model
                registry.list_families.return_value = known_families
                for request in ({"op": "models"}, self.request):
                    self.assertEqual(self.handle(request), {"ok": False, "error": "binding"})
        self.module.Gateway.assert_not_called()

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
            (ValueError("Unknown binding ID 'qwen3-1.7b-llama-cpp'"), "binding"),
            (ValueError("Unsupported protocol 'other' for binding 'qwen3-1.7b-llama-cpp'"), "binding"),
            (ValueError("Expected choices[0].message.content to be a non-blank string"), "empty"),
            (ValueError("Invalid JSON in Chat Completions response"), "bridge"),
            (ValueError("Expected a non-empty choices array"), "bridge"),
            (ValueError("Expected choices[0].message to be an object"), "bridge"),
            (ValueError("Expected choices[0].finish_reason to be a string or null"), "bridge"),
            (ValueError("Unexpected failure with private details"), "bridge"),
        ):
            with self.subTest(exc=exc):
                self.chat.reset_mock()
                self.chat.side_effect = exc
                self.assertEqual(self.handle(self.request), {"ok": False, "error": code})
                self.chat.assert_called_once()
