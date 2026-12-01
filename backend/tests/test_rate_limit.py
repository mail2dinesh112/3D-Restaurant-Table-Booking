################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : In-process rate limit behavior
################################################

from types import SimpleNamespace

import pytest
from starlette.requests import Request

from api.common.errors import APIError
from api.common.rate_limit import rate_limit


def _request() -> Request:
    return Request(
        {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": "/test-rate-limit",
            "raw_path": b"/test-rate-limit",
            "query_string": b"",
            "headers": [],
            "client": ("192.0.2.123", 12345),
            "server": ("testserver", 80),
            "root_path": "",
        }
    )


def test_rate_limit_uses_a_sliding_window(monkeypatch):
    clock = [1000.0]
    monkeypatch.setattr("api.common.rate_limit.time.monotonic", lambda: clock[0])
    check_request = rate_limit(2, 60)
    request = _request()

    check_request(request)
    check_request(request)
    with pytest.raises(APIError) as error:
        check_request(request)
    assert error.value.status_code == 429
    assert error.value.code == "RATE_LIMITED"

    clock[0] += 61
    check_request(request)


def test_rate_limit_uses_the_route_template_for_dynamic_paths(monkeypatch):
    clock = [1000.0]
    monkeypatch.setattr("api.common.rate_limit.time.monotonic", lambda: clock[0])
    check_request = rate_limit(1, 60)
    first = _request()
    first.scope["path"] = "/bookings/UD-23456789"
    first.scope["route"] = SimpleNamespace(path="/bookings/{reference}")
    second = _request()
    second.scope["path"] = "/bookings/UD-ACDEFGHJ"
    second.scope["route"] = SimpleNamespace(path="/bookings/{reference}")

    check_request(first)
    with pytest.raises(APIError) as error:
        check_request(second)

    assert error.value.status_code == 429
