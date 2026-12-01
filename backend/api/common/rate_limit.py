################################################
# Author                : DINESHKUMAR A
# Created Date          : 01st DEC, 2026
# Last Date Modified    : 01st DEC, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : In-process sliding-window rate limits
################################################

import threading
import time
from collections import defaultdict, deque
from typing import Callable, Deque, Dict

from fastapi import Request

from api.common.errors import APIError


_lock = threading.Lock()
_requests: Dict[tuple, Deque[float]] = defaultdict(deque)


def rate_limit(limit: int, window_seconds: int = 60) -> Callable[..., None]:

    def check_request(request: Request) -> None:
        now = time.monotonic()
        client_ip = request.client.host if request.client else "unknown"
        route = request.scope.get("route")
        route_path = getattr(route, "path", request.url.path)
        key = (client_ip, route_path, limit, window_seconds)
        cutoff = now - window_seconds

        with _lock:
            for existing_key, timestamps in list(_requests.items()):
                while timestamps and timestamps[0] <= cutoff:
                    timestamps.popleft()
                if not timestamps:
                    _requests.pop(existing_key, None)

            timestamps = _requests[key]
            if len(timestamps) >= limit:
                raise APIError(
                    429,
                    "RATE_LIMITED",
                    "Too many requests. Please try again shortly.",
                )
            timestamps.append(now)

    return check_request
