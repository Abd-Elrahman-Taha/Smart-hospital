"""Vercel Python Serverless Entrypoint wrapping backend/server.py (and untouched Final.py)."""

from __future__ import annotations

import sys
import traceback
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

try:
    import Final  # noqa: E402, F401  (untouched IS315 project file)
    from backend.server import app  # noqa: E402, F401
except Exception as exc:  # pragma: no cover
    from fastapi import FastAPI
    from fastapi.responses import JSONResponse

    _tb = traceback.format_exc()
    app = FastAPI()

    @app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "DELETE"])
    def _startup_error(full_path: str) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={
                "error": str(exc),
                "traceback": _tb,
                "cwd": str(Path.cwd()),
                "root_dir": str(ROOT_DIR),
                "root_files": sorted(p.name for p in ROOT_DIR.iterdir())
                if ROOT_DIR.exists()
                else [],
            },
        )
