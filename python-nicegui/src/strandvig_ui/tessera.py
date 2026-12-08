"""The screens, tasks and words of the Tessera file (../model/strandvig.tessera.yml), as plain Python objects.

The app draws every screen from this file, so the words, the columns, the row actions, the recovery texts and the
show/hide conditions are the ones CJ accepted there. Nothing here is a copy: change the Tessera file and restart.

Reference forms (dsl/tessera/spec.md): `view:Tags.field:tagName`, `slice:UnmapTag`, `screen:TagList`,
routes as `GET /signal-mapping/tags`.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

# src/strandvig_ui/tessera.py -> the run folder (run-000001) -> model/strandvig.tessera.yml
DEFAULT_PATH = Path(__file__).resolve().parents[3] / "model" / "strandvig.tessera.yml"


def tessera_path() -> Path:
    return Path(os.environ.get("STRANDVIG_TESSERA", DEFAULT_PATH))


def name_of(ref: str) -> str:
    """`slice:UnmapTag` -> `UnmapTag`; `screen:TagList` -> `TagList`; `view:Tags` -> `Tags`."""
    return ref.split(":", 1)[1] if ":" in ref else ref


def field_ref(ref: str) -> tuple[str, str]:
    """`view:Tags.field:tagName` -> (`Tags`, `tagName`)."""
    view, fld = ref.split(".field:", 1)
    return name_of(view), fld


def route_path(route: str) -> str:
    """`GET /signal-mapping/tags` -> `/signal-mapping/tags`."""
    return route.split(" ", 1)[1] if " " in route else route


def humanize(name: str) -> str:
    """`tagName` -> `Tag name`; `MappedAssetStatus` -> `Mapped asset status` (the generated web's default)."""
    words = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", name).split()
    if not words:
        return name
    text = " ".join(w.lower() for w in words)
    return text[0].upper() + text[1:]


RICH_COMPONENTS = ("Map", "Tree", "Timeline", "KpiTile", "TrendChart")


@dataclass(frozen=True)
class Rich:
    """A rich component of a region (Tessera `rich:`, ADR-0142): its catalog name, its slots and its sort field.

    Each slot holds a field name of the region's view (`latitude`, `status`, `path`, `time`, ...); `limits` and
    `tiles` hold a list of field names.
    """

    component: str  # Map, Tree, Timeline, KpiTile or TrendChart
    slots: dict[str, Any]
    sort: str | None = None

    def slot(self, name: str) -> str | None:
        value = self.slots.get(name)
        return value if isinstance(value, str) else None

    def slot_list(self, name: str) -> list[str]:
        value = self.slots.get(name)
        return list(value) if isinstance(value, list) else []


@dataclass(frozen=True)
class Region:
    name: str
    role: str  # main (a list), complementary (the detail panel) or region (a summary, such as StatTiles)
    view: str
    route: str  # the read side path, may hold {id}
    title: str | None
    badges: list[str]
    fields: list[str]
    hidden: list[str]
    salience: dict[str, str]
    tiles: list[str] = field(default_factory=list)  # the StatTiles fields of a summary region
    rich: Rich | None = None  # the Tessera rich component (Map, Tree, Timeline, KpiTile, TrendChart), when it names one

    def shown(self, *, on_demand: bool) -> list[str]:
        """The fields to show, in slot order (title, badges, fields), once each. A list leaves on-demand fields out."""
        order: list[str] = []
        for fld in ([self.title] if self.title else []) + self.badges + self.fields:
            if fld in order or fld in self.hidden:
                continue
            if not on_demand and self.salience.get(fld) == "on-demand":
                continue
            order.append(fld)
        return order

    @property
    def key(self) -> str | None:
        """The path parameter of a single view route (`{tagId}`), or None for a list."""
        found = re.search(r"\{(\w+)\}", self.route)
        return found.group(1) if found else None


@dataclass(frozen=True)
class Input:
    name: str
    kind: str  # EntityPicker or field
    from_view: str | None = None
    value_field: str | None = None
    label_field: str | None = None


@dataclass(frozen=True)
class Launch:
    task: str
    screen: str
    view: str
    binds: dict[str, str]  # command input -> field of the row
    presentation: str | None
    offered_when: Any = None


@dataclass(frozen=True)
class Task:
    name: str
    title: str
    route: str  # the C# command path
    component: str  # TaskForm or TaskButton
    inputs: dict[str, Input]
    recovery: dict[str, str]  # problem title (the error name) -> the words to show
    after_success: str | None
    launches: list[Launch]


@dataclass(frozen=True)
class Screen:
    name: str
    actor: str
    title: str
    label: str
    empty: str
    path: str
    lists: list[Region]
    detail: Region | None
    show: dict[str, Any]
    summaries: list[Region] = field(default_factory=list)  # role region: one row of a global view, drawn as tiles
    launches: list[Launch] = field(default_factory=list)

    def condition_for(self, widget: str) -> Any:
        return self.show.get(widget)


@dataclass(frozen=True)
class Tessera:
    screens: dict[str, Screen]
    tasks: dict[str, Task]
    navigation: dict[str, list[str]]  # persona -> screen names
    homes: dict[str, str]
    view_routes: dict[str, str]  # view -> its list route (for the pickers)

    def screens_for(self, persona: str) -> list[Screen]:
        return [self.screens[name] for name in self.navigation[persona]]

    def home(self, persona: str) -> Screen:
        return self.screens[self.homes[persona]]


def _words(node: dict[str, Any]) -> dict[str, Any]:
    return node.get("words") or {}


def _rich(node: dict[str, Any] | None) -> Rich | None:
    if not node or node.get("component") not in RICH_COMPONENTS:
        return None
    slots: dict[str, Any] = {}
    for slot, ref in (node.get("slots") or {}).items():
        if isinstance(ref, list):
            slots[slot] = [field_ref(r)[1] for r in ref]
        elif isinstance(ref, str) and ".field:" in ref:
            slots[slot] = field_ref(ref)[1]
    sort = field_ref(node["sort"])[1] if isinstance(node.get("sort"), str) and ".field:" in node["sort"] else None
    return Rich(component=node["component"], slots=slots, sort=sort)


def _region(name: str, node: dict[str, Any]) -> Region:
    slots = node.get("slots") or {}
    salience = {k: v for k, v in (node.get("salience") or {}).items() if k not in ("by", "why", "evidence")}
    return Region(
        name=name,
        role=node.get("role", "main"),
        view=name_of(node["view"]),
        route=route_path(node["route"]),
        title=field_ref(slots["title"])[1] if slots.get("title") else None,
        badges=[field_ref(b)[1] for b in slots.get("badges") or []],
        fields=[field_ref(f)[1] for f in slots.get("fields") or []],
        hidden=[field_ref(h)[1] for h in node.get("hidden") or []],
        salience=salience,
        tiles=[field_ref(t)[1] for t in slots.get("tiles") or []],
        rich=_rich(node.get("rich")),
    )


def _show(node: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in (node.get("show") or {}).items() if k not in ("by", "why", "evidence")}


def load(path: Path | None = None) -> Tessera:
    data = yaml.safe_load((path or tessera_path()).read_text(encoding="utf-8"))

    tasks: dict[str, Task] = {}
    for name, node in (data.get("tasks") or {}).items():
        inputs = {}
        for iname, inode in (node.get("inputs") or {}).items():
            inputs[iname] = Input(
                name=iname,
                kind=inode.get("input", "field"),
                from_view=name_of(inode["from"]) if inode.get("from") else None,
                value_field=field_ref(inode["value"])[1] if inode.get("value") else None,
                label_field=field_ref(inode["label"])[1] if inode.get("label") else None,
            )
        launches = [
            Launch(
                task=name,
                screen=name_of(launch["from"]),
                view=name_of(launch["view"]),
                binds={k: field_ref(v)[1] for k, v in (launch.get("binds") or {}).items()},
                presentation=launch.get("presentation"),
                offered_when=launch.get("offeredWhen"),
            )
            for launch in node.get("launch") or []
        ]
        recovery = {code: r["show"] for code, r in (node.get("recovery") or {}).items() if isinstance(r, dict)}
        after = (node.get("afterSuccess") or {}).get("goTo")
        tasks[name] = Task(
            name=name,
            title=_words(node).get("title", humanize(name)),
            route=route_path(node["route"]),
            component=node.get("component", "TaskForm"),
            inputs=inputs,
            recovery=recovery,
            after_success=name_of(after) if after else None,
            launches=launches,
        )

    screens: dict[str, Screen] = {}
    view_routes: dict[str, str] = {}
    for name, node in (data.get("surfaces") or {}).items():
        regions = [_region(rname, rnode) for rname, rnode in (node.get("regions") or {}).items()]
        for region in regions:
            if region.key is None:
                view_routes.setdefault(region.view, region.route)
        words = _words(node)
        screens[name] = Screen(
            name=name,
            actor=name_of(node["actor"]),
            title=words.get("title", humanize(name)),
            label=words.get("label", words.get("title", humanize(name))),
            empty=words.get("empty", "Nothing here yet."),
            path=words.get("path", "/" + name.lower()),
            lists=[r for r in regions if r.role == "main" and r.key is None],
            detail=next((r for r in regions if r.role == "complementary"), None),
            summaries=[r for r in regions if r.role == "region" and r.key is None and r.tiles],
            show=_show(node),
            launches=[launch for task in tasks.values() for launch in task.launches if launch.screen == name],
        )

    navigation, homes = {}, {}
    for persona, node in (data.get("navigation") or {}).items():
        navigation[persona] = [name_of(item) for item in node.get("items") or []]
        homes[persona] = name_of(node["home"])
    return Tessera(screens=screens, tasks=tasks, navigation=navigation, homes=homes, view_routes=view_routes)
