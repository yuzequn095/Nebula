"""Handle one Nebula chat request on stdin using the configured Daedalus checkout."""

import contextlib
import json
import os
from pathlib import Path
import sys


def failure(code):
    return {"ok": False, "error": code}


def load_gateway():
    root = Path(os.environ.get("NEBULA_DAEDALUS_ROOT", ""))
    entry = root / "daedalus" / "gateway" / "__init__.py"
    if not root.is_absolute() or not entry.is_file():
        raise ImportError
    sys.path.insert(0, str(root))
    from daedalus import gateway

    if Path(gateway.__file__).resolve() != entry.resolve():
        raise ImportError
    return gateway


def valid_field(value):
    return isinstance(value, str) and len(value) <= 256 and bool(value.strip())


def valid_effort(value):
    return valid_field(value) and value == value.strip() and value.casefold() != "default"


def chat_options(entries):
    if not isinstance(entries, tuple):
        return None
    options = {}
    for entry in entries:
        option = {
            "bindingId": getattr(entry, "binding_id", None),
            "familyId": getattr(entry, "family_id", None),
            "familyName": getattr(entry, "family_name", None),
            "modelId": getattr(entry, "model_id", None),
            "modelName": getattr(entry, "model_name", None),
            "serviceId": getattr(entry, "service_id", None),
            "serviceName": getattr(entry, "service_name", None),
        }
        if not all(valid_field(value) for value in option.values()):
            return None
        if option["bindingId"] in options:
            return None
        efforts = getattr(entry, "supported_efforts", ())
        if (
            not isinstance(efforts, tuple)
            or not all(valid_effort(value) for value in efforts)
            or len(set(efforts)) != len(efforts)
        ):
            return None
        option["supportedEfforts"] = list(efforts)
        options[option["bindingId"]] = option
    return options


def valid_history(messages):
    return isinstance(messages, list) and len(messages) % 2 == 1 and all(
        isinstance(message, dict)
        and message.keys() == {"role", "content"}
        and message["role"] == ("assistant" if index % 2 else "user")
        and isinstance(message["content"], str)
        and message["content"].strip()
        for index, message in enumerate(messages)
    )


def send(gateway, binding_id, messages, effort):
    import httpx

    try:
        if effort is None:
            reply = gateway.chat(binding_id=binding_id, messages=messages)
        else:
            reply = gateway.chat(binding_id=binding_id, messages=messages, effort=effort)
    except httpx.TimeoutException:
        return failure("timeout")
    except httpx.HTTPStatusError as error:
        status = error.response.status_code
        if status == 413 or (status in (400, 422, 500) and "context" in error.response.text.lower()):
            return failure("context")
        return failure("unavailable")
    except httpx.HTTPError:
        return failure("unavailable")
    except ValueError as error:
        message = str(error)
        if message.startswith(("Unknown binding ID ", "Unsupported protocol ")):
            return failure("binding")
        # Daedalus uses one ValueError for absent, non-string and blank content.
        # Once raised, those cases cannot be distinguished from an empty reply.
        if message == "Expected choices[0].message.content to be a non-blank string":
            return failure("empty")
        return failure("bridge")

    content = getattr(reply, "content", None)
    reason = getattr(reply, "finish_reason", None)
    if not isinstance(content, str) or (reason is not None and not isinstance(reason, str)):
        return failure("bridge")
    if not content.strip():
        return failure("empty")
    value = {"content": content, "finish_reason": reason}
    return {"ok": True, "value": value}


def handle(request):
    binding_id = None
    if request != {"op": "models"}:
        if (
            not isinstance(request, dict)
            or request.keys() - {"effort"} != {"op", "bindingId", "messages"}
            or request["op"] != "send"
            or not valid_field(request["bindingId"])
            or not valid_history(request["messages"])
            or ("effort" in request and not valid_effort(request["effort"]))
        ):
            return failure("invalid")
        binding_id = request["bindingId"]

    try:
        gateway = load_gateway().Gateway()
        if not callable(getattr(gateway, "list_chat_options", None)):
            return failure("configuration")
        options = chat_options(gateway.list_chat_options())
        if options is None:
            return failure("bridge")
        if binding_id is None:
            return {"ok": True, "value": list(options.values())}
        option = options.get(binding_id)
        effort = request.get("effort")
        if option is None or (effort is not None and effort not in option["supportedEfforts"]):
            return failure("binding")
        return send(gateway, binding_id, request["messages"], effort)
    except (ImportError, OSError):
        return failure("configuration")
    except ValueError:
        return failure("binding")


def main():
    try:
        request = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    except (ValueError, RecursionError):
        return failure("invalid")
    # Keep library diagnostics out of the wire format and desktop logs.
    with (
        open(os.devnull, "w") as sink,
        contextlib.redirect_stdout(sink),
        contextlib.redirect_stderr(sink),
    ):
        try:
            return handle(request)
        except Exception:
            return failure("bridge")


if __name__ == "__main__":
    print(json.dumps(main()))
