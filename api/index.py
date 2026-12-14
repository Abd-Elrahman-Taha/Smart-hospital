"""Vercel Python Serverless Entrypoint wrapping backend/server.py (and untouched Final.py)."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from fastapi import FastAPI  # noqa: E402
import Final  # noqa: E402, F401  (untouched IS315 project file)
from backend.server import app as hospital_app  # noqa: E402

app: FastAPI = hospital_app
