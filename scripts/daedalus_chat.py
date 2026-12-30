"""Handle one Nebula chat request on stdin using the configured Daedalus checkout."""

import contextlib
import json
import os
from pathlib import Path
import sys


ALLOWED_MODELS = {
    "qwen/qwen3-1.7b": {
        "binding_id": "qwen3-1.7b-llama-cpp",
        "family_id": "qwen/qwen3",
        "family": "Qwen",
    },
}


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


def model_options(gateway, model_ids):
    bindings = gateway.load_binding_registry()
    registry = gateway.load_registry()
    families = {family.id for family in registry.list_families()}
    options = []
    for model_id in model_ids:
        rule = ALLOWED_MODELS[model_id]
        binding = bindings.get_binding(rule["binding_id"])
        model = registry.get_model(model_id)
        if not binding or binding.id != rule["binding_id"] or binding.model_id != model_id:
            return None
        if not model or model.id != model_id:
            return None
        if model.family_id != rule["family_id"] or model.family_id not in families:
            return None
        options.append({"family": rule["family"], "id": model.id, "name": model.name})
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


def send(gateway, binding_id, messages):
    import httpx

    try:
        reply = gateway.chat(binding_id=binding_id, messages=messages)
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
    model_id = None
    if request != {"op": "models"}:
        if (
            not isinstance(request, dict)
            or request.keys() != {"op", "modelId", "messages"}
            or request["op"] != "send"
            or not isinstance(request["modelId"], str)
            or not valid_history(request["messages"])
        ):
            return failure("invalid")
        model_id = request["modelId"]
        if model_id not in ALLOWED_MODELS:
            return failure("binding")

    try:
        gateway = load_gateway()
        options = model_options(gateway, ALLOWED_MODELS if model_id is None else [model_id])
        if options is None:
            return failure("binding")
        if model_id is None:
            return {"ok": True, "value": options}
        return send(gateway.Gateway(), ALLOWED_MODELS[model_id]["binding_id"], request["messages"])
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
