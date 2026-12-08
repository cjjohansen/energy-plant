"""How the app starts: Uvicorn's factory mode (`uvicorn strandvig_read.app:create_app --factory`)."""

import importlib

import uvicorn
from fastapi import FastAPI


def test_importing_the_module_builds_no_app():
    module = importlib.import_module("strandvig_read.app")
    assert not hasattr(module, "app")


def test_uvicorn_factory_mode_builds_the_app_without_a_database(monkeypatch):
    # create_engine is lazy: building the app opens no connection, so no database is needed here.
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://nobody:nothing@127.0.0.1:1/none")
    config = uvicorn.Config("strandvig_read.app:create_app", factory=True)
    config.load()
    assert isinstance(config.loaded_app, FastAPI) or isinstance(getattr(config.loaded_app, "app", None), FastAPI)
