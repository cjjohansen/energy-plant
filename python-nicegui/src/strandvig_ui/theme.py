"""The Strandvig theme (../model/strandvig.theme.css) on NiceGUI: Quasar colours, the page fonts and the CSS variables.

The theme file is the look of the Lovable prototype in the shadcn/ui token names (ADR-0143 format): a `:root` block
(light) and a `.dark` block (dark). This module reads both blocks, picks one (`STRANDVIG_THEME_MODE`, default dark:
the Lovable app is dark), and:

- maps the tokens to Quasar's brand colours with `ui.colors` (primary, secondary, accent, dark, dark-page) and the
  ISA-101 status tokens to Quasar's state colours (negative = alarm, warning = warning, info = advisory,
  positive = ok), plus `status-normal`, `status-alarm`, ... as custom colours (`text-status-alarm`);
- writes every token of the block as a CSS variable on `:root`, so the page CSS below (and the rich components)
  read `var(--card)`, `var(--status-alarm)` the way the Lovable app does;
- loads the fonts of `--font-sans` and `--font-mono` (IBM Plex Sans and Mono, as Lovable's root route does).

Quasar wants hex colours for its palette, so an oklch value becomes sRGB hex here (`oklch_to_hex`). No copy of a
colour lives in this app: change the theme file and restart (hot reload watches it).
"""

from __future__ import annotations

import math
import os
import re
from dataclasses import dataclass
from pathlib import Path

from nicegui import ui

# src/strandvig_ui/theme.py -> the run folder (run-000001) -> model/strandvig.theme.css
DEFAULT_PATH = Path(__file__).resolve().parents[3] / "model" / "strandvig.theme.css"

FONTS_URL = ("https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500"
             "&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap")

_COMMENTS = re.compile(r"/\*.*?\*/", re.S)
_BLOCKS = re.compile(r"([^{}]*)\{([^{}]*)\}")
_PROPERTY = re.compile(r"^\s*(--[A-Za-z0-9_-]+)\s*:\s*(.*?)\s*$", re.S)
_OKLCH = re.compile(r"^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:/\s*([\d.]+%?))?\s*\)$")


def theme_path() -> Path:
    return Path(os.environ.get("STRANDVIG_THEME", DEFAULT_PATH))


@dataclass(frozen=True)
class Theme:
    light: dict[str, str]
    dark: dict[str, str]

    def block(self, mode: str) -> dict[str, str]:
        """The tokens of one mode; the dark block falls back to the light one for a token it does not give."""
        if mode == "dark" and self.dark:
            return {**self.light, **self.dark}
        return dict(self.light)


def parse(css: str) -> Theme:
    """The custom properties of the `:root` and `.dark` blocks, in file order (a block inside `@layer base` too)."""
    text = _COMMENTS.sub("", css.replace("\r\n", "\n"))
    light: dict[str, str] = {}
    dark: dict[str, str] = {}
    for selector, body in _BLOCKS.findall(text):
        into = {":root": light, ".dark": dark}.get(selector.split(";")[-1].strip())
        if into is None:
            continue
        for declaration in body.split(";"):
            if match := _PROPERTY.match(declaration):
                name, value = match.groups()
                if value:
                    into[name] = value
    if not light:
        raise ValueError("the theme file has no :root block with a custom property (ADR-0143, T16)")
    return Theme(light=light, dark=dark)


def load(path: Path | None = None) -> Theme:
    return parse((path or theme_path()).read_text(encoding="utf-8"))


def oklch_to_hex(value: str) -> str:
    """`oklch(0.8 0.15 75)` -> `#f1b33e` (sRGB, clipped). A value that is not oklch comes back as it is."""
    match = _OKLCH.match(value.strip())
    if not match:
        return value
    l_text, c_text, h_text, _alpha = match.groups()
    lightness = float(l_text[:-1]) / 100 if l_text.endswith("%") else float(l_text)
    chroma, hue = float(c_text), math.radians(float(h_text))
    a, b = chroma * math.cos(hue), chroma * math.sin(hue)
    l_ = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3
    linear = (
        +4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
        -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
        -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_,
    )

    def gamma(x: float) -> int:
        x = min(1.0, max(0.0, x))
        y = 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
        return round(y * 255)

    return "#" + "".join(f"{gamma(x):02x}" for x in linear)


def mode() -> str:
    return "light" if os.environ.get("STRANDVIG_THEME_MODE", "dark").lower() == "light" else "dark"


def quasar_colours(tokens: dict[str, str]) -> dict[str, str]:
    """The `ui.colors` arguments for a block of tokens: brand colours, state colours and the status tokens."""
    hexed = {name: oklch_to_hex(value) for name, value in tokens.items()}
    colours = {
        "primary": hexed.get("--primary"),
        "secondary": hexed.get("--secondary"),
        "accent": hexed.get("--accent"),
        "dark": hexed.get("--card"),
        "dark_page": hexed.get("--background"),
        "negative": hexed.get("--status-alarm") or hexed.get("--destructive"),
        "warning": hexed.get("--status-warning"),
        "info": hexed.get("--status-advisory"),
        "positive": hexed.get("--status-ok"),
    }
    for status in ("normal", "alarm", "warning", "advisory", "ok"):
        if f"--status-{status}" in hexed:
            colours[f"status-{status}"] = hexed[f"--status-{status}"]
    return {k: v for k, v in colours.items() if v}


def page_css(tokens: dict[str, str]) -> str:
    """The theme's variables on :root and the page CSS that dresses NiceGUI's Quasar elements in them."""
    variables = "\n".join(f"  {name}: {value};" for name, value in tokens.items())
    return f""":root {{
{variables}
}}
body, .q-page, .nicegui-content {{ background: var(--background); color: var(--foreground);
  font-family: var(--font-sans); font-feature-settings: "tnum"; }}
.font-mono, code {{ font-family: var(--font-mono); }}
.q-header {{ background: var(--background) !important; color: var(--foreground);
  border-bottom: 1px solid var(--border); }}
.q-drawer {{ background: var(--sidebar) !important; color: var(--sidebar-foreground); }}
.q-drawer--bordered {{ border-color: var(--sidebar-border) !important; }}
.q-drawer--right {{ background: var(--popover) !important; color: var(--popover-foreground); }}
.q-card, .sv-panel {{ background: var(--card) !important; color: var(--card-foreground);
  border: 1px solid var(--border); border-radius: var(--radius); box-shadow: none !important; }}
.q-table__card, .q-markup-table {{ background: var(--card) !important; color: var(--card-foreground); }}
.q-markup-table th {{ color: var(--muted-foreground); font-size: var(--text-label); font-weight: 500;
  text-transform: uppercase; letter-spacing: .04em; }}
.q-markup-table td, .q-markup-table th {{ border-color: var(--border) !important; }}
.q-tree {{ color: var(--card-foreground); }}
.q-tree__node--selected {{ color: var(--primary); }}
.sv-eyebrow {{ font-size: var(--text-label); text-transform: uppercase; letter-spacing: .06em;
  color: var(--muted-foreground); font-weight: 500; }}
.sv-muted {{ color: var(--muted-foreground); }}
.sv-nav a {{ color: var(--sidebar-foreground); border-radius: calc(var(--radius) - 2px); }}
.sv-nav a:hover {{ background: var(--sidebar-accent); }}
.sv-nav a.sv-active {{ background: var(--sidebar-accent); color: var(--primary); }}
.sv-brand {{ background: var(--primary); color: var(--primary-foreground); }}
.sv-dot {{ display: inline-block; width: .55rem; height: .55rem; border-radius: 999px; flex: none; }}
.sv-square {{ border-radius: 2px; }}
.sv-alarm {{ background: var(--status-alarm); }} .sv-text-alarm {{ color: var(--status-alarm); }}
.sv-warning {{ background: var(--status-warning); }} .sv-text-warning {{ color: var(--status-warning); }}
.sv-advisory {{ background: var(--status-advisory); }} .sv-text-advisory {{ color: var(--status-advisory); }}
.sv-normal {{ background: var(--status-normal); }} .sv-text-normal {{ color: var(--status-normal); }}
.sv-ok {{ background: var(--status-ok); }} .sv-text-ok {{ color: var(--status-ok); }}
.sv-row-link {{ cursor: pointer; border-radius: calc(var(--radius) - 2px); }}
.sv-row-link:hover {{ background: var(--accent); }}
.sv-kpi-value {{ font-size: 1.75rem; line-height: 2rem; font-weight: 600; font-family: var(--font-mono); }}
.sv-map {{ border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }}
.leaflet-container {{ background: var(--muted); font-family: var(--font-sans); }}
.sv-map .leaflet-tile-pane {{ filter: var(--sv-map-tiles, none); }}
.leaflet-tooltip {{ background: var(--popover); color: var(--popover-foreground); border-color: var(--border);
  font-size: var(--text-body-sm); }}
.q-timeline__title {{ font-size: var(--text-body-sm); font-weight: 500; margin-bottom: 2px; }}
.q-timeline__subtitle {{ font-family: var(--font-mono); opacity: 1; color: var(--muted-foreground); }}
"""


def apply(theme: Theme | None = None) -> dict[str, str]:
    """Wear the theme on the current page; returns the tokens it used (the rich components read the colours)."""
    chosen = mode()
    tokens = (theme or load()).block(chosen)
    if chosen == "dark":
        tokens = {**tokens, "--sv-map-tiles": "invert(1) hue-rotate(185deg) brightness(.82) contrast(.92) saturate(.35)"}
    ui.dark_mode(chosen == "dark")
    ui.colors(**quasar_colours(tokens))
    ui.add_head_html(f'<link rel="preconnect" href="https://fonts.googleapis.com">'
                     f'<link rel="stylesheet" href="{FONTS_URL}">')
    ui.add_css(page_css(tokens))
    return {name: oklch_to_hex(value) for name, value in tokens.items()}
