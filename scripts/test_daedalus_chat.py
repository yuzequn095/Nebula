"""Offline bridge checks using only the Python standard library."""

from dataclasses import dataclass, replace
from io import BytesIO
import json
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


@dataclass(frozen=True)
class ChatOption:
    binding_id: str
    family_id: str
    family_name: str
    model_id: str
    model_name: str
    service_id: str
    service_name: str
    supported_efforts: tuple[str, ...] = ()


qwen = ChatOption(
    "qwen3-1.7b-llama-cpp", "qwen/qwen3", "Qwen3", "qwen/qwen3-1.7b", "Qwen3-1.7B", "llama-cpp", "llama.cpp"
)
other = ChatOption(
    "Lab:β #2", "F", "Test family", "M", "Example", "S", "Offline fixture", ("none", "low", "high", "max")
)


class BridgeTest(unittest.TestCase):
    def setUp(self):
        self.chat = Mock()
        self.list_options = Mock(return_value=(other, qwen))
        self.gateway = SimpleNamespace(chat=self.chat, list_chat_options=self.list_options)
        self.module = SimpleNamespace(Gateway=Mock(return_value=self.gateway))
        self.request = {
            "op": "send",
            "bindingId": other.binding_id,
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
        self.list_options.return_value = (
            SimpleNamespace(**vars(qwen), endpoint="private", service_model_id="alias"),
        )
        self.assertEqual(self.handle({"op": "models"}), {
            "ok": True, "value": [{
                "bindingId": "qwen3-1.7b-llama-cpp", "familyId": "qwen/qwen3", "familyName": "Qwen3",
                "modelId": "qwen/qwen3-1.7b", "modelName": "Qwen3-1.7B",
                "serviceId": "llama-cpp", "serviceName": "llama.cpp",
                "supportedEfforts": [],
            }]
        })
        self.module.Gateway.assert_called_once_with()
        self.list_options.assert_called_once_with()
        self.chat.assert_not_called()

    def test_each_lookup_reflects_the_current_options_in_gateway_order(self):
        added = replace(other, binding_id="New", model_id="other", model_name="New model")
        self.list_options.side_effect = [(), (other, added, qwen), (replace(added, model_name="Renamed"),)]
        self.assertEqual(self.handle({"op": "models"}), {"ok": True, "value": []})
        catalog = self.handle({"op": "models"})["value"]
        self.assertEqual([item["bindingId"] for item in catalog], [other.binding_id, "New", qwen.binding_id])
        self.assertEqual(catalog[0]["supportedEfforts"], ["none", "low", "high", "max"])
        self.assertEqual(self.handle({"op": "models"})["value"], [{**catalog[1], "modelName": "Renamed"}])
        self.chat.assert_not_called()

    def test_default_omits_effort_and_preserves_exact_history_and_binding(self):
        self.list_options.return_value = (replace(other, model_name="Renamed"), qwen)
        self.chat.return_value = SimpleNamespace(content="答复\n", finish_reason="length")
        self.assertEqual(self.handle(self.request), {
            "ok": True, "value": {"content": "答复\n", "finish_reason": "length"}
        })
        self.module.Gateway.assert_called_once_with()
        self.list_options.assert_called_once_with()
        self.chat.assert_called_once_with(
            binding_id="Lab:β #2",
            messages=[
                {"role": "user", "content": " First question\n"},
                {"role": "assistant", "content": "上一条回答"},
                {"role": "user", "content": "再问一次。"},
            ],
        )

    def test_native_effort_reaches_chat_unchanged_then_default_omits_it(self):
        self.chat.return_value = SimpleNamespace(content="Done")
        for effort in ("none", "high", "Future:β"):
            with self.subTest(effort=effort):
                self.list_options.return_value = (replace(other, supported_efforts=(effort,)),)
                self.chat.reset_mock()
                self.assertTrue(self.handle(dict(self.request, effort=effort))["ok"])
                self.chat.assert_called_once_with(
                    binding_id=other.binding_id, messages=self.request["messages"], effort=effort
                )
        self.chat.reset_mock()
        self.assertTrue(self.handle(self.request)["ok"])
        self.chat.assert_called_once_with(binding_id=other.binding_id, messages=self.request["messages"])

    def test_missing_and_empty_efforts_use_the_old_call(self):
        legacy = SimpleNamespace(**vars(other))
        del legacy.supported_efforts
        self.chat.return_value = SimpleNamespace(content="Done")
        for option in (legacy, replace(other, supported_efforts=())):
            self.list_options.return_value = (option,)
            self.assertEqual(self.handle({"op": "models"})["value"][0]["supportedEfforts"], [])
            self.chat.reset_mock()
            self.assertTrue(self.handle(self.request)["ok"])
            self.chat.assert_called_once_with(binding_id=other.binding_id, messages=self.request["messages"])
            self.assertEqual(self.handle(dict(self.request, effort="none"))["error"], "binding")
            self.chat.assert_called_once()

    def test_effort_must_still_match_the_selected_binding(self):
        self.assertIn("high", self.handle({"op": "models"})["value"][0]["supportedEfforts"])
        self.list_options.return_value = (replace(other, supported_efforts=("low",)), replace(other, binding_id="B"))
        for effort in ("none", "high", "LOW"):
            self.assertEqual(self.handle(dict(self.request, effort=effort))["error"], "binding")
        self.chat.assert_not_called()

    def test_type_error_never_retries_without_effort(self):
        self.chat.side_effect = TypeError("private details")
        stdin = SimpleNamespace(buffer=BytesIO(json.dumps(dict(self.request, effort="high")).encode()))
        with (
            patch.object(bridge, "load_gateway", return_value=self.module),
            patch.dict("sys.modules", httpx=httpx),
            patch("sys.stdin", stdin),
        ):
            self.assertEqual(bridge.main(), {"ok": False, "error": "bridge"})
        self.module.Gateway.assert_called_once_with()
        self.list_options.assert_called_once_with()
        self.chat.assert_called_once_with(binding_id=other.binding_id, messages=self.request["messages"], effort="high")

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

    def test_only_exact_current_binding_ids_can_send(self):
        for binding_id in (other.binding_id.lower(), other.binding_id + " ", other.model_id, "not-listed"):
            self.assertEqual(self.handle(dict(self.request, bindingId=binding_id))["error"], "binding")
        self.list_options.return_value = (replace(other, binding_id="replacement"),)
        self.assertEqual(self.handle(self.request)["error"], "binding")
        self.list_options.return_value = ()
        self.assertEqual(self.handle(self.request)["error"], "binding")
        self.chat.assert_not_called()

    def test_rejects_invalid_catalogs_for_lookup_and_send(self):
        for options in (
            None, (other, None), (other, replace(other, model_name="Duplicate ID")),
            (other, replace(qwen, family_name=" ")), (other, replace(qwen, service_id=None)),
            (other, replace(qwen, binding_id="x" * 257)),
        ):
            with self.subTest(options=options):
                self.list_options.return_value = options
                for request in ({"op": "models"}, self.request):
                    self.assertEqual(self.handle(request), {"ok": False, "error": "bridge"})
        self.chat.assert_not_called()

    def test_rejects_invalid_effort_values_and_catalogs(self):
        invalid = (None, [], {}, 123, "", "  ", " high", "high\n", "default", "DeFaULt", "x" * 257)
        for effort in invalid:
            with self.subTest(effort=effort):
                self.assertEqual(self.handle(dict(self.request, effort=effort))["error"], "invalid")
        self.module.Gateway.assert_not_called()
        catalogs = [None, "high", ["high"], ("high", "high"), *((value,) for value in invalid)]
        for efforts in catalogs:
            with self.subTest(efforts=efforts):
                self.list_options.return_value = (replace(other, supported_efforts=efforts),)
                for request in ({"op": "models"}, self.request):
                    self.assertEqual(self.handle(request), {"ok": False, "error": "bridge"})
        self.chat.assert_not_called()

    def test_older_gateway_without_chat_options_never_sends(self):
        del self.gateway.list_chat_options
        for request in ({"op": "models"}, self.request):
            self.assertEqual(self.handle(request), {"ok": False, "error": "configuration"})
        self.chat.assert_not_called()

    def test_rejects_extra_fields_and_bad_history(self):
        for binding_id in (None, [], {}, 123, "", "  ", "x" * 257):
            self.assertEqual(self.handle(dict(self.request, bindingId=binding_id))["error"], "invalid")
        for request in (
            {"op": "models", "path": "other"},
            {"op": "models", "effort": "high"},
            {"op": "send", "modelId": other.model_id, "messages": self.request["messages"]},
            dict(self.request, effort="high", reasoning={}),
            dict(self.request, messages=[{"role": "user", "content": "text", "effort": "high"}]),
            dict(self.request, modelId=other.model_id),
            dict(self.request, messages=[]),
            dict(self.request, messages=[{"role": "user", "content": "  "}]),
            dict(self.request, messages=[{"role": "system", "content": "text"}]),
            dict(self.request, messages=[{"role": "user", "content": "text", "id": "extra"}]),
        ):
            self.assertEqual(self.handle(request)["error"], "invalid")
        self.module.Gateway.assert_not_called()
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
