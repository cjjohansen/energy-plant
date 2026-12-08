"""The NiceGUI pages: a person picker, then one page per screen of that person's navigation in the Tessera file.

Each screen page shows its summary regions (StatTiles, or KPI tiles for a KpiTile region) and then its list regions.
A region with a Tessera rich component draws it (rich.py): a Map over its table, a Tree over its table, a TrendChart
per tag series. Two screens are put together from the regions of several screens (overview.py, gap G7):

- the person's home with a Map is the **plant overview**: KPI tiles, one map with the plants and the assets coloured
  by alarm status, the asset tree, and the alarm overview (active alarms by severity, return to normal as
  information); a click on an asset opens the asset page;
- a screen with a Timeline is the **asset page**: with `?asset=<assetId>`, a header, the trends of the asset's tags
  with their alarm limits, its open work requests and one timeline of everything that happened to it, newest first.

A row's title opens the detail panel (the complementary region) in a drawer. The row actions are the tasks the
Tessera file launches from that screen on that view, shown only while their show condition (or offeredWhen) holds for
the row. A task with nothing to fill in (TaskButton) sends at once; a task form (TaskForm, presentation drawer) opens
in the drawer with the inputs the row does not bind.

Every page function runs on the server. The reads and the commands happen here, in Python; the browser gets only
the elements over NiceGUI's websocket. The look comes from model/strandvig.theme.css (theme.py).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from functools import partial
from typing import Any, Callable

from nicegui import ui

from . import overview, rich
from . import theme as theme_module
from .clients import Commands, Problem, Reads
from .conditions import holds
from .people import PEOPLE, Person
from .tessera import Launch, Region, Screen, Task, Tessera, humanize

APP_TITLE = "Strandvig Energi: IT/OT integration"
APP_SUBTITLE = "District heating · OT tags mapped to IT assets · alarms become maintenance work orders"
NOT_FOUND = "Not found. It may have been removed."
ISO_TIME = re.compile(r"^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})")
PIN_EVENT = "strandvig-pin"


@dataclass
class Services:
    tessera: Tessera
    reads: Reads
    commands: Commands
    signed_in_as: Callable[[Person], str] = lambda person: "the development headers"
    refresh_seconds: float = 5.0  # 0: no timer (tests)
    catch_up_seconds: float = 1.0  # wait before reading again after a command (the views catch up); 0: at once
    theme: theme_module.Theme | None = None  # model/strandvig.theme.css; None: read it when a page opens


def show_value(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, str) and (match := ISO_TIME.match(value)):
        return f"{match.group(1)} {match.group(2)}"
    return str(value)


def problem_text(task: Task, problem: Problem) -> str:
    """The Tessera recovery words for the error, else the problem detail and the field errors."""
    if problem.title in task.recovery:
        return task.recovery[problem.title]
    parts = [problem.detail or problem.title]
    for name, messages in problem.errors.items():
        parts.extend(f"{name}: {m}" for m in messages)
    return " ".join(p for p in parts if p)


def screen_url(person: Person, screen: Screen) -> str:
    return f"/{person.slug}{screen.path}"


def asset_url(tessera: Tessera, person: Person, asset_id: str) -> str | None:
    """The person's asset page for one asset, or None when their navigation has no asset page."""
    screen = overview.asset_screen(tessera, person.persona)
    return f"{screen_url(person, screen)}?asset={asset_id}" if screen else None


def with_query(route: str, **params: Any) -> str:
    query = "&".join(f"{k}={v}" for k, v in params.items() if v)
    if not query:
        return route
    return f"{route}{'&' if '?' in route else '?'}{query}"


def rows_of(value: Any) -> list[dict[str, Any]]:
    return value if isinstance(value, list) else []


class ScreenPage:
    """One open screen for one browser tab."""

    def __init__(self, services: Services, person: Person, screen: Screen, asset: str | None = None) -> None:
        self.s = services
        self.person = person
        self.screen = screen
        self.asset = asset or None  # the asset page: the asset picked (?asset=<assetId>)
        self.signature: str | None = None
        self.body: ui.column | None = None
        self.drawer: ui.right_drawer | None = None
        self.who: ui.label | None = None
        self.colours: dict[str, str] = {}
        self.plants: dict[str, dict[str, Any]] = {}  # the plant pins: plantId -> row, for the plant detail
        tessera = services.tessera
        self.overview = overview.plant_overview(tessera, person.persona, screen)
        self.asset_parts = None if self.overview else overview.asset_page(tessera, person.persona, screen)

    # ---- layout ---------------------------------------------------------------------------------------------------

    async def build(self) -> None:
        tessera, person = self.s.tessera, self.person
        self.colours = theme_module.apply(self.s.theme)
        ui.on(PIN_EVENT, self.pin_clicked)
        with ui.left_drawer(value=True).props("bordered width=240").classes("p-0"):
            with ui.row().classes("items-center gap-2 px-4 pt-4 pb-3 no-wrap"):
                ui.label("SE").classes("sv-brand font-mono text-sm font-bold rounded") \
                    .style("width:2rem;height:2rem;display:grid;place-items:center")
                with ui.column().classes("gap-0"):
                    ui.label("Strandvig Energi").classes("text-sm font-semibold")
                    ui.label("IT/OT integration").classes("sv-eyebrow")
            with ui.column().classes("px-3 pb-3 w-full gap-1"):
                ui.select({p.slug: f"{p.name} ({p.job})" for p in PEOPLE.values()}, value=person.slug,
                          on_change=lambda e: ui.navigate.to(f"/{e.value}")) \
                    .props("dense outlined options-dense").classes("w-full text-sm").mark("person")
                self.who = ui.label().classes("text-xs sv-muted px-1")
            with ui.column().classes("sv-nav px-3 pb-4 w-full gap-0"):
                for item in tessera.screens_for(person.persona):
                    link = ui.link(item.label, screen_url(person, item)) \
                        .classes("block px-2 py-1.5 text-sm no-underline w-full")
                    if item.name == self.screen.name:
                        link.classes("sv-active font-medium")
        self.drawer = ui.right_drawer(value=False).props("bordered width=440 overlay elevated").classes("p-4")
        with ui.column().classes("w-full gap-3 p-4").style("max-width: 1500px; margin: 0 auto"):
            ui.label(self.screen.title).classes("text-xl font-semibold tracking-tight").mark("screen-title")
            self.body = ui.column().classes("w-full gap-4")
        await self.refresh(force=True)
        if self.s.refresh_seconds:
            ui.timer(self.s.refresh_seconds, self.refresh)

    async def read(self, route: str) -> Any:
        """The rows of a route; a 404 as no rows; a refusal as the Problem, drawn as an error where the rows go."""
        try:
            found = await self.s.reads.get(route, self.person)
        except Problem as problem:
            return problem
        return [] if found is None else found

    async def refresh(self, force: bool = False) -> None:
        if self.overview is not None:
            data = await self.read_overview(self.overview)
        elif self.asset_parts is not None:
            data = await self.read_asset_page(self.asset_parts)
        else:
            data = await self.read_screen()
        signature = repr(data)
        if self.who is not None:
            self.who.text = f"signed in with {self.s.signed_in_as(self.person)}"
        if not force and signature == self.signature:
            return
        self.signature = signature
        assert self.body is not None
        self.body.clear()
        with self.body:
            if self.overview is not None:
                self.draw_overview(self.overview, data)
            elif self.asset_parts is not None:
                self.draw_asset_page(self.asset_parts, data)
            else:
                self.draw_screen(data)

    # ---- a plain screen -------------------------------------------------------------------------------------------

    async def read_screen(self) -> dict[str, Any]:
        data: dict[str, Any] = {}
        for region in self.screen.summaries + self.screen.lists:
            if not self.is_trend(region):
                data[region.name] = await self.read(region.route)
        for region in self.screen.lists:
            if self.is_trend(region):
                series = next((r for r in self.screen.lists if r.rich is None and r.title == region.title), None)
                data[region.name] = await self.read_trends(region, rows_of(data.get(series.name)) if series else [])
        return data

    @staticmethod
    def is_trend(region: Region) -> bool:
        return region.rich is not None and region.rich.component == "TrendChart"

    def draw_screen(self, data: dict[str, Any]) -> None:
        for region in self.screen.summaries:
            row = data[region.name]
            if region.rich and region.rich.component == "KpiTile" and isinstance(row, dict):
                rich.kpi_tiles(region, row)
            else:
                self.render_tiles(region, row)
        for index, region in enumerate(self.screen.lists):
            rows = data[region.name]
            component = region.rich.component if region.rich else None
            if component == "TrendChart":
                self.draw_trends(region, rows)
                continue
            if component == "Map" and rows_of(rows):
                self.draw_map([(region, rows_of(rows))])
            elif component == "Tree" and rows_of(rows):
                with ui.element("div").classes("sv-panel p-2 w-full"):
                    ui.label("Functional locations").classes("sv-eyebrow px-2 pt-1")
                    self.draw_tree(region, rows_of(rows))
            elif component == "Timeline" and rows_of(rows):
                with ui.element("div").classes("sv-panel p-4 w-full"):
                    rich.timeline(rich.entries_of(region, rows_of(rows)), empty=self.screen.empty,
                                  marker=f"timeline-{region.name}")
            self.render_list(region, rows, first=index == 0)

    # ---- rich components on a page ---------------------------------------------------------------------------------

    def draw_map(self, layers: list[tuple[Region, list[dict[str, Any]]]], *, height: str = "460px") -> None:
        """One Leaflet map with the pins of several Map regions: a region with a status slot gives asset pins
        (circles in the ISA-101 colour of the status), one without gives plant pins (dashed squares)."""
        pins: list[rich.Pin] = []
        has_status = False
        for region, rows in layers:
            status = bool(region.rich and region.rich.slot("status"))
            has_status = has_status or status
            key = next((h for h in region.hidden if h.endswith("Id")), "id")
            if key == "plantId":
                self.plants.update({str(r.get(key)): r for r in rows})
            pins += [rich.Pin(p.key, p.lat, p.lng, p.label, p.tone, square=not status and key != "assetId")
                     for p in rich.pins_of(region, rows, key)]
        rich.leaflet_map(pins, self.colours, event=PIN_EVENT, marker="map", height=height)
        legend = [("alarm", "open alarm", False), ("warning", "open work request", False),
                  ("normal", "normal", False)] if has_status else []
        if self.plants:
            legend.append(("normal", "plant", True))
        if legend:
            rich.map_legend(legend)

    async def pin_clicked(self, event: Any) -> None:
        """A pin on the map: an asset opens the asset page, a plant its detail in the drawer."""
        key = str(event.args[0] if isinstance(event.args, list) else event.args)
        if key in self.plants:
            if self.screen.detail and self.screen.detail.key == "plantId":
                await self.open_detail(self.plants[key])
            return
        self.open_asset(key)

    def open_asset(self, asset_id: str, *_: Any) -> None:
        url = asset_url(self.s.tessera, self.person, asset_id)
        if url:
            ui.navigate.to(url)

    def draw_tree(self, region: Region, rows: list[dict[str, Any]], tones: dict[str, str] | None = None) -> None:
        names = {str(p.get("plantCode")): f"{p.get('plantCode')} · {p.get('plantName')}" for p in self.plants.values()}
        nodes = rich.tree_nodes(region, rows, "assetId", tones=tones, names=names)
        rich.asset_tree(nodes, marker=f"tree-{region.name}", on_pick=self.open_asset)

    async def read_trends(self, region: Region, series: list[dict[str, Any]]) -> dict[str, Any]:
        """The values of each series (`?seriesId=`), by seriesId."""
        values: dict[str, Any] = {}
        for row in series:
            series_id = str(row.get("seriesId") or "")
            if series_id:
                values[series_id] = await self.read(with_query(region.route, seriesId=series_id))
        return {"series": series, "values": values}

    def draw_trends(self, region: Region, data: Any, *, wide: bool = True) -> None:
        series = rows_of(data.get("series")) if isinstance(data, dict) else []
        if not series:
            ui.label(self.screen.empty if wide else "No trend for the tags of this asset yet.") \
                .classes("sv-muted").mark(f"empty-{region.name}")
            return
        ui.label("Trends · last 24 hours").classes("sv-eyebrow")
        with ui.element("div").classes("grid w-full gap-3").style(
                f"grid-template-columns: repeat(auto-fit, minmax({28 if wide else 20}rem, 1fr))"):
            for row in series:
                values = rows_of(data["values"].get(str(row.get("seriesId"))))
                rich.trend_card(region, row, values, self.colours, marker=f"trend-{row.get('tagName')}")

    # ---- the plant overview ---------------------------------------------------------------------------------------

    async def read_overview(self, parts: overview.PlantOverview) -> dict[str, Any]:
        data: dict[str, Any] = {}
        regions = parts.kpis + parts.plant_maps + parts.status_maps + parts.trees + parts.others
        regions += [parts.alarms] if parts.alarms else []
        for region in regions:
            data[region.view] = await self.read(region.route)
        return data

    def draw_overview(self, parts: overview.PlantOverview, data: dict[str, Any]) -> None:
        status_rows = [r for region in parts.status_maps for r in rows_of(data.get(region.view))]
        alarm_rows = rows_of(data.get(parts.alarms.view)) if parts.alarms else []
        active = [r for r in alarm_rows if not r.get(overview.RETURN_TO_NORMAL)]
        # KPI tiles: the KpiTile regions, then the assets in alarm and the active alarms (counted from the rows shown)
        for region in parts.kpis:
            row = data.get(region.view)
            if isinstance(row, Problem):
                self.error(region, row)
                continue
            extra: list[tuple[str, Any, str | None]] = []
            if parts.status_maps:
                in_alarm = sum(1 for r in status_rows if rich.tone_of(r.get("alarmStatus")) == "alarm")
                extra.append(("Assets in alarm", in_alarm, "alarm" if in_alarm else None))
            if parts.alarms:
                extra.append(("Active alarms", len(active), "alarm" if active else None))
            rich.kpi_tiles(region, row if isinstance(row, dict) else {}, extra=extra)
        plants = [(r, rows_of(data.get(r.view))) for r in parts.plant_maps]
        for region in parts.plant_maps + parts.status_maps:
            if isinstance(data.get(region.view), Problem):
                self.error(region, data[region.view])
        if not any(rows for _, rows in plants) and not status_rows:
            ui.label(self.screen.empty).classes("sv-muted").mark("empty-overview")
            return
        tones = {str(r.get("assetId")): rich.tone_of(r.get("alarmStatus")) for r in status_rows}
        with ui.element("div").classes("grid w-full gap-4").style(
                "grid-template-columns: minmax(0, 1fr) minmax(18rem, 22rem)"):
            with ui.column().classes("gap-1 min-w-0"):
                self.draw_map(plants + [(r, rows_of(data.get(r.view))) for r in parts.status_maps])
            with ui.element("div").classes("sv-panel p-2 overflow-y-auto").style("max-height: 488px"):
                ui.label("Asset tree").classes("sv-eyebrow px-2 pt-1")
                for region in parts.trees:
                    rows = data.get(region.view)
                    if isinstance(rows, Problem):
                        self.error(region, rows)
                    else:
                        self.draw_tree(region, rows_of(rows), tones)
        if parts.alarms:
            self.draw_alarm_overview(parts.alarms, alarm_rows, status_rows, data.get(parts.alarms.view))
        for region in parts.others:
            self.render_list(region, data.get(region.view), first=False)

    def draw_alarm_overview(self, region: Region, rows: list[dict[str, Any]], assets: list[dict[str, Any]],
                            raw: Any) -> None:
        """Active alarms by severity (HIHI/LOLO, HI/LO), and the alarms that returned to normal as information."""
        if isinstance(raw, Problem):
            self.error(region, raw)
            return
        names = {str(a.get("assetId")): str(a.get("assetName") or a.get("assetNumber") or "") for a in assets}
        active = [r for r in rows if not r.get(overview.RETURN_TO_NORMAL)]
        returned = sorted((r for r in rows if r.get(overview.RETURN_TO_NORMAL)),
                          key=lambda r: str(r[overview.RETURN_TO_NORMAL]), reverse=True)
        groups = [
            ("alarm", "Alarm · HIHI, LOLO", [r for r in active if overview.severity(r.get("problemCode")) == "alarm"]),
            ("warning", "Warning · HI, LO", [r for r in active if overview.severity(r.get("problemCode")) == "warning"]),
        ]
        other = [r for r in active if overview.severity(r.get("problemCode")) == "advisory"]
        if other:
            groups.append(("advisory", "Advisory", other))
        ui.label("Alarm overview").classes("sv-eyebrow")
        with ui.element("div").classes("grid w-full gap-4").style(
                "grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr))").mark("alarm-overview"):
            for tone, title, entries in groups:
                with ui.element("div").classes("sv-panel p-3").mark(f"alarms-{tone}"):
                    with ui.row().classes("items-center gap-2"):
                        rich.dot(tone)
                        ui.label(title).classes("sv-eyebrow")
                        ui.label(str(len(entries))).classes(f"font-mono text-sm sv-text-{tone}")
                    if not entries:
                        ui.label("None active.").classes("text-xs sv-muted mt-1")
                    for r in sorted(entries, key=lambda r: str(r.get("observedAt") or ""), reverse=True):
                        self.alarm_line(r, names, tone, rich.when(r.get("observedAt")))
            with ui.element("div").classes("sv-panel p-3").mark("alarms-returned"):
                with ui.row().classes("items-center gap-2"):
                    rich.dot("normal")
                    ui.label("Returned to normal · information").classes("sv-eyebrow")
                    ui.label(str(len(returned))).classes("font-mono text-sm sv-muted")
                if not returned:
                    ui.label("No alarm has returned to normal yet.").classes("text-xs sv-muted mt-1")
                for r in returned:
                    self.alarm_line(r, names, "normal", "back to normal " + rich.when(r.get(overview.RETURN_TO_NORMAL)))

    def alarm_line(self, row: dict[str, Any], names: dict[str, str], tone: str, at: str) -> None:
        asset_id = str(row.get("assetId") or "")
        line = ui.row().classes("w-full no-wrap items-start gap-2 px-1 py-1 sv-row-link") \
            .mark(f"alarm-{row.get('signalId')}")
        line.on("click", partial(self.open_asset, asset_id))
        with line:
            ui.label(str(row.get("problemCode") or "")).classes(f"font-mono text-xs sv-text-{tone} pt-0.5 break-all") \
                .style("width: 4.5rem; flex: none")
            with ui.column().classes("gap-0 grow min-w-0"):
                ui.label(str(row.get("title") or row.get("tagName") or "")).classes("text-sm")
                ui.label(" · ".join(x for x in (names.get(asset_id, ""), str(row.get("tagName") or ""), at) if x)) \
                    .classes("font-mono text-xs sv-muted")

    # ---- the asset page -------------------------------------------------------------------------------------------

    async def read_asset_page(self, parts: overview.AssetPage) -> dict[str, Any]:
        data: dict[str, Any] = {"timelines": {}, "header": None, "assets": []}
        for region in parts.timelines:
            data["timelines"][region.view] = await self.read(with_query(region.route, assetId=self.asset))
        if parts.headers:
            if self.asset:
                for region in parts.headers:
                    found = rows_of(await self.read(with_query(region.route, assetId=self.asset)))
                    if found:
                        data["header"] = found[0]
                        break
            data["assets"] = rows_of(await self.read(parts.headers[0].route))
        if parts.trend and parts.series and self.asset:
            # the asset's tags: the tag names on its own timeline rows (TagSeries has no assetId, bead emf-d1rqp)
            tags = {str(r.get("tagName")) for rows in data["timelines"].values() for r in rows_of(rows)
                    if r.get("tagName")}
            series = [r for r in rows_of(await self.read(parts.series.route)) if str(r.get("tagName")) in tags]
            data["trends"] = await self.read_trends(parts.trend, series)
        return data

    def draw_asset_page(self, parts: overview.AssetPage, data: dict[str, Any]) -> None:
        self.draw_asset_picker(data["assets"])
        header = data.get("header")
        if self.asset and header:
            self.draw_asset_header(header)
        elif self.asset:
            ui.label(NOT_FOUND).classes("sv-muted").mark("asset-not-found")
        entries: list[rich.Entry] = []
        for region in parts.timelines:
            rows = data["timelines"].get(region.view)
            if isinstance(rows, Problem):
                self.error(region, rows)
                continue
            entries += rich.entries_of(region, rows_of(rows))
        open_requests = [e.row for e in entries if e.kind == "Work request"
                         and not e.row.get("closedAt") and not e.row.get("withdrawnAt")]
        has_trends = "trends" in data and parts.trend is not None
        columns = "minmax(0, 1fr) minmax(20rem, 26rem)" if has_trends else "1fr"
        with ui.element("div").classes("grid w-full gap-4").style(f"grid-template-columns: {columns}"):
            if has_trends:
                assert parts.trend is not None
                with ui.column().classes("gap-2 min-w-0"):
                    self.draw_trends(parts.trend, data["trends"], wide=False)
            with ui.column().classes("gap-4 min-w-0"):
                if self.asset:
                    self.draw_open_requests(open_requests)
                with ui.element("div").classes("sv-panel p-4 w-full"):
                    ui.label("Timeline · newest first").classes("sv-eyebrow pb-2")
                    rich.timeline(entries, empty=self.screen.empty, marker="asset-timeline",
                                  limit=None if self.asset else 40)

    def draw_asset_picker(self, assets: list[dict[str, Any]]) -> None:
        if not assets:
            return
        options = {str(a.get("assetId")): f"{a.get('assetName') or ''} · {a.get('assetNumber') or ''}" for a in assets}
        with ui.row().classes("items-center gap-3 w-full"):
            ui.select(options, value=self.asset if self.asset in options else None, with_input=True,
                      label="Asset", on_change=lambda e: self.open_asset(e.value) if e.value else None) \
                .props("dense outlined options-dense").classes("min-w-80").mark("asset-picker")
            if not self.asset:
                ui.label("Pick an asset to see its trends and its timeline. Below: everything, newest first.") \
                    .classes("text-sm sv-muted")

    def draw_asset_header(self, row: dict[str, Any]) -> None:
        tone = rich.tone_of(row.get("alarmStatus")) if row.get("alarmStatus") else None
        with ui.element("div").classes("sv-panel p-4 w-full").mark("asset-header"):
            with ui.row().classes("w-full items-start justify-between"):
                with ui.column().classes("gap-0"):
                    with ui.row().classes("items-baseline gap-2"):
                        ui.label(str(row.get("assetName") or "")).classes("text-lg font-semibold").mark("asset-name")
                        ui.label(str(row.get("assetNumber") or "")).classes("font-mono text-sm sv-muted")
                    facts = [row.get("functionalLocation"), row.get("assetClass"), row.get("plantCode")]
                    if row.get("decommissioned") is True:
                        facts.append("out of service")
                    ui.label(" · ".join(str(f) for f in facts if f)).classes("font-mono text-xs sv-muted")
                if tone:
                    with ui.row().classes("items-center gap-4"):
                        for fld in ("activeAlarms", "openWorkRequests"):
                            if fld in row:
                                with ui.column().classes("gap-0 items-end"):
                                    ui.label(humanize(fld)).classes("sv-eyebrow")
                                    ui.label(str(row.get(fld))).classes("font-mono text-lg")
                        with ui.row().classes("items-center gap-2 px-2 py-1 rounded").style(
                                "border: 1px solid var(--border)").mark("asset-status"):
                            rich.dot(tone)
                            ui.label(str(row.get("alarmStatus"))).classes(f"text-sm sv-text-{tone}")

    def draw_open_requests(self, rows: list[dict[str, Any]]) -> None:
        """The asset's open work requests; the actions (Retry, Withdraw) stay on the work request screen (emf-pk582)."""
        acts = next((s for s in self.s.tessera.screens_for(self.person.persona)
                     if any(launch.task in ("RetryWorkRequest", "WithdrawWorkRequest") for launch in s.launches)), None)
        with ui.element("div").classes("sv-panel p-4 w-full").mark("open-work-requests"):
            with ui.row().classes("w-full items-center justify-between"):
                ui.label(f"Open work requests · {len(rows)}").classes("sv-eyebrow")
                if acts and rows:
                    ui.link(f"Act in {acts.label}", screen_url(self.person, acts)) \
                        .classes("text-xs text-primary no-underline")
            if not rows:
                ui.label("None open.").classes("text-xs sv-muted mt-1")
            for r in rows:
                state = (f"work order {r['workOrderNumber']}" if r.get("workOrderNumber")
                         else "declined" if r.get("declinedAt") else "failed" if r.get("failedAt")
                         else "waiting for the ERP")
                with ui.row().classes("w-full no-wrap items-start gap-2 py-1"):
                    ui.label(f"P{r.get('priority')}" if r.get("priority") is not None else "") \
                        .classes("font-mono text-xs sv-text-warning pt-0.5").style("min-width: 1.6rem")
                    with ui.column().classes("gap-0"):
                        ui.label(str(r.get("title") or "")).classes("text-sm")
                        ui.label(f"{r.get('tagName') or ''} · opened {rich.when(r.get('openedAt'))} · {state}") \
                            .classes("font-mono text-xs sv-muted")

    # ---- summaries ------------------------------------------------------------------------------------------------

    def error(self, region: Region, problem: Problem) -> None:
        ui.label(f"Could not read {humanize(region.view).lower()}: {problem.detail or problem.title}") \
            .classes("text-negative").mark(f"error-{region.name}")

    def render_tiles(self, region: Region, row: Any) -> None:
        """A StatTiles region: one tile per field of the one row of a global view (MaintenanceCounts)."""
        if isinstance(row, Problem):
            self.error(region, row)
            return
        values = row if isinstance(row, dict) else {}
        with ui.row().classes("gap-2 mt-2").mark(f"tiles-{region.name}"):
            for fld in region.tiles:
                with ui.card().classes("min-w-40 p-3"):
                    ui.label(humanize(fld)).classes("sv-eyebrow")
                    ui.label(show_value(values.get(fld, 0))).classes("sv-kpi-value").mark(f"tile-{fld}")

    # ---- lists ----------------------------------------------------------------------------------------------------

    def render_list(self, region: Region, rows: Any, *, first: bool) -> None:
        if len(self.screen.lists) > 1:
            ui.label(humanize(region.view)).classes("sv-eyebrow mt-2")
        if isinstance(rows, Problem):
            self.error(region, rows)
            return
        if not rows:
            ui.label(self.screen.empty if first else "Nothing here yet.").classes("sv-muted") \
                .mark(f"empty-{region.name}")
            return
        columns = region.shown(on_demand=False)
        launches = [launch for launch in self.screen.launches if launch.view == region.view]
        detail = self.screen.detail
        status_field = region.rich.slot("status") if region.rich else None
        with ui.element("q-markup-table").props("flat bordered dense wrap-cells").classes("w-full"):
            with ui.element("thead"), ui.element("tr"):
                for column in columns:
                    with ui.element("th").classes("text-left"):
                        ui.label(humanize(column))
                if launches:
                    ui.element("th")
            with ui.element("tbody"):
                for row in rows:
                    row_id = self.row_id(region, row)
                    with ui.element("tr").mark(f"row-{row_id}"):
                        for column in columns:
                            with ui.element("td"):
                                self.render_cell(region, row, row_id, column, status_field)
                        if launches:
                            with ui.element("td"), ui.row().classes("gap-1 no-wrap"):
                                for launch in launches:
                                    self.render_action(launch, region, row, row_id)

    def render_cell(self, region: Region, row: dict[str, Any], row_id: str, column: str,
                    status_field: str | None) -> None:
        if column == status_field:
            tone = rich.tone_of(row.get(column))
            with ui.row().classes("items-center gap-1 no-wrap"):
                rich.dot(tone)
                ui.label(show_value(row.get(column))).classes(f"sv-text-{tone}")
            return
        cell = ui.label(show_value(row.get(column)))
        if region.salience.get(column) == "primary":
            cell.classes("font-medium")
        if column != region.title:
            return
        detail = self.screen.detail
        if detail and detail.key and row.get(detail.key):
            cell.classes("cursor-pointer text-primary underline").mark(f"open-{row_id}")
            cell.on("click", partial(self.open_detail, row))
        elif row.get("assetId") and "assetId" in region.hidden \
                and asset_url(self.s.tessera, self.person, str(row["assetId"])):
            # a row of an asset with no detail panel opens the asset page
            cell.classes("cursor-pointer text-primary underline").mark(f"asset-{row_id}")
            cell.on("click", partial(self.open_asset, str(row["assetId"])))

    def row_id(self, region: Region, row: dict[str, Any]) -> str:
        ids = [h for h in region.hidden if h.endswith("Id")] or list(row)[:1]
        return str(row.get(ids[0], ""))

    def render_action(self, launch: Launch, region: Region, row: dict[str, Any], row_id: str) -> None:
        task = self.s.tessera.tasks[launch.task]
        condition = self.screen.condition_for(f"slice:{task.name}") or launch.offered_when
        if not holds(condition, {region.view: row}):
            return
        ui.button(task.title, on_click=partial(self.start_task, launch, row)) \
            .props("dense outline no-caps size=sm").mark(f"{task.name}-{row_id}")

    # ---- detail ---------------------------------------------------------------------------------------------------

    async def open_detail(self, row: dict[str, Any], *_: Any) -> None:
        detail = self.screen.detail
        assert detail is not None and detail.key is not None and self.drawer is not None
        path = detail.route.replace("{" + detail.key + "}", str(row[detail.key]))
        try:
            found = await self.s.reads.get(path, self.person)
        except Problem as problem:
            ui.notify(problem.detail or problem.title, type="negative")
            return
        self.drawer.clear()
        with self.drawer:
            with ui.row().classes("w-full items-center justify-between"):
                ui.label(show_value(found.get(detail.title)) if found else humanize(detail.view)) \
                    .classes("text-h6").mark("detail-title")
                ui.button(icon="close", on_click=self.close_drawer).props("flat round dense").mark("close")
            if found is None:
                ui.label(NOT_FOUND)
            else:
                if detail.rich and detail.rich.component == "Map":
                    pins = rich.pins_of(detail, [found], detail.key)
                    rich.leaflet_map(pins, self.colours, event=PIN_EVENT, marker="detail-map", height="220px",
                                     zoom=15)
                with ui.grid(columns="auto 1fr").classes("gap-x-4 gap-y-1 w-full").mark("detail"):
                    for fld in detail.shown(on_demand=True):
                        if fld == detail.title:
                            continue
                        if not holds(self.screen.condition_for(f"view:{detail.view}.field:{fld}"),
                                     {detail.view: found}):
                            continue
                        ui.label(humanize(fld)).classes("sv-muted")
                        ui.label(show_value(found.get(fld))).mark(f"detail-{fld}")
        self.drawer.show()

    def close_drawer(self) -> None:
        assert self.drawer is not None
        self.drawer.hide()
        self.drawer.clear()

    # ---- tasks ----------------------------------------------------------------------------------------------------

    async def start_task(self, launch: Launch, row: dict[str, Any], *_: Any) -> None:
        task = self.s.tessera.tasks[launch.task]
        bound = {name: row.get(fld) for name, fld in launch.binds.items()}
        free = [i for name, i in task.inputs.items() if name not in launch.binds]
        if not free:
            await self.send(task, bound)
            return
        assert self.drawer is not None
        self.drawer.clear()
        controls: dict[str, Any] = {}
        with self.drawer:
            with ui.row().classes("w-full items-center justify-between"):
                ui.label(task.title).classes("text-h6").mark("task-title")
                ui.button(icon="close", on_click=self.close_drawer).props("flat round dense").mark("close")
            for name in launch.binds:
                inp = task.inputs.get(name)
                shown = row.get(inp.label_field) if inp and inp.label_field in row else row.get(launch.binds[name])
                label = humanize(inp.label_field) if inp and inp.label_field else humanize(name)
                ui.label(f"{label}: {show_value(shown)}").classes("text-body1")
            for inp in free:
                if inp.kind == "EntityPicker" and inp.from_view:
                    try:
                        options = await self.s.reads.get(self.s.tessera.view_routes[inp.from_view], self.person) or []
                    except Problem as problem:
                        ui.notify(problem.detail or problem.title, type="negative")
                        options = []
                    choices = {o.get(inp.value_field): show_value(o.get(inp.label_field)) for o in options}
                    controls[inp.name] = ui.select(choices, label=humanize(inp.label_field or inp.name),
                                                   with_input=True).classes("w-full").mark(f"input-{inp.name}")
                else:
                    controls[inp.name] = ui.textarea(humanize(inp.name)).props("autogrow").classes("w-full") \
                        .mark(f"input-{inp.name}")

            async def submit() -> None:
                body = dict(bound)
                for name, control in controls.items():
                    value = control.value
                    body[name] = value if value not in ("", None) else None
                if await self.send(task, body):
                    self.close_drawer()

            with ui.row().classes("mt-4 gap-2"):
                ui.button(task.title, on_click=submit).props("no-caps unelevated").mark(f"submit-{task.name}")
                ui.button("Cancel", on_click=self.close_drawer).props("flat no-caps")
        self.drawer.show()

    async def send(self, task: Task, body: dict[str, Any]) -> bool:
        try:
            await self.s.commands.send(task.route, body, self.person)
        except Problem as problem:
            ui.notify(problem_text(task, problem), type="warning" if problem.status == 409 else "negative",
                      multi_line=True, close_button=True, timeout=10000)
            return False
        ui.notify(f"{task.title}: sent. The lists show it as soon as the views catch up.", type="positive")
        target = self.s.tessera.screens.get(task.after_success or "")
        if target and target.name != self.screen.name and target.name in self.s.tessera.navigation[self.person.persona]:
            ui.navigate.to(screen_url(self.person, target))
        elif self.s.catch_up_seconds:
            ui.timer(self.s.catch_up_seconds, partial(self.refresh, True), once=True)
        else:
            await self.refresh(force=True)
        return True


def register(services: Services) -> None:
    """Add the pages: / (pick a person), /<person> (their home screen), /<person><screen path>."""

    @ui.page("/", title=APP_TITLE)
    def pick_person() -> None:
        theme_module.apply(services.theme)
        with ui.column().classes("w-full items-center p-8 gap-4"):
            with ui.row().classes("items-center gap-3"):
                ui.label("SE").classes("sv-brand font-mono font-bold rounded") \
                    .style("width:2.5rem;height:2.5rem;display:grid;place-items:center")
                ui.label(APP_TITLE).classes("text-2xl font-semibold tracking-tight")
            ui.label(APP_SUBTITLE).classes("text-sm sv-muted")
            ui.label("Who are you? Each person sees the screens of their role.").classes("text-body1 mt-4")
            with ui.row().classes("gap-4 items-stretch"):
                for person in PEOPLE.values():
                    home = services.tessera.home(person.persona)
                    with ui.card().classes("w-72 h-44 justify-between p-4"):
                        with ui.column().classes("gap-1"):
                            ui.label(person.name).classes("text-lg font-semibold")
                            ui.label(f"{person.job} ({person.role})").classes("text-sm sv-muted")
                        ui.button(f"Open {home.title}", on_click=partial(ui.navigate.to, screen_url(person, home))) \
                            .props("no-caps unelevated").mark(f"pick-{person.slug}")

    for person in PEOPLE.values():
        ui.page(f"/{person.slug}", title=APP_TITLE)(_go_home(services, person))
        for screen in services.tessera.screens_for(person.persona):
            ui.page(screen_url(person, screen), title=f"{screen.title} - {APP_TITLE}")(_screen_page(services, person, screen))


def _go_home(services: Services, person: Person) -> Callable[[], None]:
    def page() -> None:
        ui.navigate.to(screen_url(person, services.tessera.home(person.persona)))
    return page


def _screen_page(services: Services, person: Person, screen: Screen) -> Callable[..., Any]:
    async def page(asset: str | None = None) -> None:
        await ScreenPage(services, person, screen, asset=asset).build()
    return page
