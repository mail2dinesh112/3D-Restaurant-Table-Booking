################################################
# Author                : DINESHKUMAR A
# Created Date          : 09th MAY, 2026
# Last Date Modified    : 09th MAY, 2026
# Last Modified By      : DINESHKUMAR A
# Description           : This is the main file which will run the application.
################################################

# IMPORT PACKAGES 
import os
from pathlib import Path

from dotenv import load_dotenv
import uvicorn


def _read_boolean(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default

    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise RuntimeError(f"{name} must be a boolean value.")


def run() -> None:
    load_dotenv(Path(__file__).resolve().with_name(".env"))
    app_environment = os.getenv("APP_ENV", "development").strip().lower()
    if app_environment in {"dev", "local"}:
        app_environment = "development"
    if app_environment not in {"development", "test", "production"}:
        raise RuntimeError("APP_ENV must be development, test, or production.")

    port = int(os.getenv("APP_PORT", "8000"))
    if not 1 <= port <= 65535:
        raise RuntimeError("APP_PORT must be between 1 and 65535.")

    reload_enabled = _read_boolean("APP_RELOAD", app_environment == "development")
    if app_environment != "development" and reload_enabled:
        raise RuntimeError("APP_RELOAD cannot be enabled outside development.")

    host = os.getenv(
        "APP_HOST",
        "0.0.0.0" if app_environment == "production" else "127.0.0.1",
    ).strip()
    if not host:
        raise RuntimeError("APP_HOST must not be empty.")

    trusted_proxy_ips = [
        address.strip()
        for address in os.getenv("FORWARDED_ALLOW_IPS", "127.0.0.1,::1").split(",")
        if address.strip()
    ]
    if not trusted_proxy_ips or "*" in trusted_proxy_ips:
        raise RuntimeError("FORWARDED_ALLOW_IPS must list trusted proxy IPs explicitly.")

    uvicorn.run(
        "api.common.router:app",
        host=host,
        port=port,
        reload=reload_enabled,
        proxy_headers=True,
        forwarded_allow_ips=",".join(trusted_proxy_ips),
    )


if __name__ == "__main__":
    run()
