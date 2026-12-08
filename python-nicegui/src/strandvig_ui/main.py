"""Start the NiceGUI app: `uv run strandvig-ui` (from the python-nicegui folder).

Settings (environment variables):

- READ_SIDE_URL   the Python read side (phase 8b), default http://127.0.0.1:5090
- COMMAND_URL     the C# app's command endpoints, default http://localhost:5080
- UI_PORT         this app's port, default 8080
- STRANDVIG_TESSERA  the Tessera file, default ../model/strandvig.tessera.yml
- STRANDVIG_THEME   the theme file, default ../model/strandvig.theme.css
- STRANDVIG_THEME_MODE  dark (default, as the Lovable app) or light
"""

from __future__ import annotations

import os

from nicegui import ui

from . import tessera
from . import theme
from .clients import HttpCommands, HttpReads, SignIn
from .pages import APP_TITLE, Services, register


def services_from_env() -> Services:
    read_url = os.environ.get("READ_SIDE_URL", "http://127.0.0.1:5090")
    command_url = os.environ.get("COMMAND_URL", "http://localhost:5080")
    signin = SignIn(read_url)
    return Services(
        tessera=tessera.load(),
        reads=HttpReads(read_url, signin),
        commands=HttpCommands(command_url, signin),
        signed_in_as=signin.describe,
        theme=theme.load(),
    )


def main(reload: bool = False) -> None:
    """`uv run strandvig-ui` starts without reload (a console script cannot be re-imported); `uv run python -m
    strandvig_ui.main` starts with hot reload: a changed .py file, the Tessera file or the theme file restarts the app."""
    register(services_from_env())
    tessera_dir = str(tessera.tessera_path().resolve().parent)
    ui.run(
        title=APP_TITLE,
        port=int(os.environ.get("UI_PORT", "8080")),
        show=False,
        reload=reload,
        uvicorn_reload_dirs=f"{os.path.dirname(os.path.abspath(__file__))},{tessera_dir}",
        uvicorn_reload_includes="*.py,*.tessera.yml,*.theme.css",
    )


if __name__ in {"__main__", "__mp_main__"}:
    main(reload=os.environ.get("UI_RELOAD", "1") != "0")
