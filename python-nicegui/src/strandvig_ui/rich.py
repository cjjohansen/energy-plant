"""The Tessera rich components (ADR-0142) in NiceGUI: Map (ui.leaflet), Tree (ui.tree), KpiTile, Timeline and
TrendChart (ui.echart).

Each function draws one region's rows the way its `rich:` slots say: the Map puts a row at `latitude`/`longitude`,
labels it with `label` and colours it by `status`; the Tree places a row by its `path`; a Timeline orders entries by
its `sort` field, newest first; a TrendChart draws `value` over `time` with the `limits` as lines. The colours come
from the theme (theme.py): ISA-101 status colours, grey for normal.

The functions only draw. Which rows they get, and what a click does, is the page's business (pages.py, overview.py).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, Callable

from nicegui import ui

from .tessera import Region, humanize

# ISA-101: grey is normal, colour means abnormal (model/strandvig.theme.css).
STATUS_TONES = {
    "open alarm": "alarm",
    "open work request": "warning",
    "normal": "normal",
}
# The limit lines of a trend: HIHI and LOLO are alarms, HI and LO warnings (ISA-101).
LIMIT_TONES = {"hiHiLimit": "alarm", "hiLimit": "warning", "loLimit": "warning", "loLoLimit": "alarm"}
# The kind of entry each view gives a timeline, and its mark.
TIMELINE_KINDS = {
    "WorkRequestSteps": ("Work request", "warning"),
    "Signals": ("Signal", "advisory"),
    "MappingChanges": ("Mapping", "normal"),
}
ISO = re.compile(r"^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})")

OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'


def tone_of(status: Any) -> str:
    return STATUS_TONES.get(str(status or "").lower(), "normal")


def colour(colours: dict[str, str], tone: str) -> str:
    return colours.get(f"--status-{tone}", "#888888")


def when(value: Any) -> str:
    """`2026-11-27T18:01:45.44Z` -> `2026-11-27 18:01`."""
    if isinstance(value, str) and (m := ISO.match(value)):
        return f"{m.group(1)} {m.group(2)}"
    return "" if value is None else str(value)


def dot(tone: str, *, square: bool = False) -> None:
    ui.element("span").classes(f"sv-dot sv-{tone}" + (" sv-square" if square else ""))


# ---- Map -----------------------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class Pin:
    key: str  # the row id the click hands back
    lat: float
    lng: float
    label: str
    tone: str  # alarm, warning, advisory, normal
    square: bool = False  # a plant is a square, an asset a circle


def pins_of(region: Region, rows: list[dict[str, Any]], key_field: str, *, square: bool = False) -> list[Pin]:
    """The pins of a Map region: one per row with both coordinates, labelled and coloured by the slots."""
    rich = region.rich
    assert rich is not None and rich.component == "Map"
    lat_f, lng_f = rich.slot("latitude"), rich.slot("longitude")
    label_f, status_f = rich.slot("label"), rich.slot("status")
    pins = []
    for row in rows:
        lat, lng = row.get(lat_f or ""), row.get(lng_f or "")
        if lat is None or lng is None:
            continue
        label = str(row.get(label_f or "") or row.get(region.title or "") or "")
        status = row.get(status_f) if status_f else None
        tone = tone_of(status) if status_f else "normal"
        if status_f and status:
            label = f"{label} · {status}"
        pins.append(Pin(str(row.get(key_field, "")), float(lat), float(lng), label, tone, square))
    return pins


def leaflet_map(pins: list[Pin], colours: dict[str, str], *, event: str, marker: str,
                height: str = "460px", zoom: int | None = None) -> ui.leaflet:
    """A Leaflet map with OpenStreetMap tiles and one circle marker per pin; a click emits `event` with the pin key.

    The markers carry their key in their options (`pinKey`); when the map is ready, each gets a tooltip and a click
    handler that sends the key to the server (`emitEvent`, caught with `ui.on(event, ...)` by the page).
    """
    centre = _centre(pins)
    m = ui.leaflet(center=centre, zoom=zoom or _zoom(pins)).classes("w-full sv-map").style(f"height: {height}")
    m.mark(marker)
    m.clear_layers()  # NiceGUI's default tiles use the old tile.osm.org subdomains
    m.tile_layer(url_template=OSM_TILES, options={"attribution": OSM_ATTRIBUTION, "maxZoom": 19})
    # normal pins first, so an alarm pin lies on top where two assets share a place
    order = {"normal": 0, "advisory": 1, "warning": 2, "alarm": 3}
    for pin in sorted(pins, key=lambda p: (not p.square, order.get(p.tone, 0))):
        fill = colour(colours, pin.tone)
        if pin.square:
            m.generic_layer(name="circleMarker", args=[[pin.lat, pin.lng], {
                "radius": 9, "color": colours.get("--foreground", "#ddd"), "weight": 1.5, "fillColor": fill,
                "fillOpacity": 0.25, "dashArray": "3 3", "pinKey": pin.key, "pinLabel": pin.label,
            }])
        else:
            m.generic_layer(name="circleMarker", args=[[pin.lat, pin.lng], {
                "radius": 8 if pin.tone in ("alarm", "warning") else 6, "color": colours.get("--background", "#111"),
                "weight": 2, "fillColor": fill, "fillOpacity": 0.95, "pinKey": pin.key, "pinLabel": pin.label,
            }])
    # open on the assets when there are any (the plants stay on the map, a zoom out away), else on every pin
    framed = [p for p in pins if not p.square] or pins
    if len(framed) > 1:
        lats, lngs = [p.lat for p in framed], [p.lng for p in framed]
        bounds = [[min(lats), min(lngs)], [max(lats), max(lngs)]]
    else:
        bounds = None

    def ready() -> None:
        m.run_map_method(":eachLayer", f"""(layer) => {{
            const key = layer.options && layer.options.pinKey;
            if (!key) return;
            layer.bindTooltip(layer.options.pinLabel, {{direction: 'top', offset: [0, -6]}});
            layer.off('click');
            layer.on('click', () => emitEvent({event!r}, key));
        }}""")
        if bounds:
            m.run_map_method("fitBounds", bounds, {"padding": [36, 36], "maxZoom": 17})

    m.on("init", ready)
    return m


def _centre(pins: list[Pin]) -> tuple[float, float]:
    if not pins:
        return (55.68, 12.48)  # Copenhagen, where the Strandvig plants are
    return (sum(p.lat for p in pins) / len(pins), sum(p.lng for p in pins) / len(pins))


def _zoom(pins: list[Pin]) -> int:
    return 15 if len(pins) <= 1 else 11


def map_legend(tones: list[tuple[str, str, bool]]) -> None:
    """A row of dots under the map: (tone, words, square)."""
    with ui.row().classes("gap-4 items-center text-xs sv-muted mt-1"):
        for tone, words, square in tones:
            with ui.row().classes("gap-1 items-center no-wrap"):
                dot(tone, square=square)
                ui.label(words)


# ---- Tree ----------------------------------------------------------------------------------------------------------


def tree_nodes(region: Region, rows: list[dict[str, Any]], key_field: str,
               tones: dict[str, str] | None = None, names: dict[str, str] | None = None) -> list[dict[str, Any]]:
    """The nodes of a Tree region: each row sits at its `path` (a functional location such as KV2-FJV-P03-M); the
    path's prefixes (KV2, KV2-FJV) are the parents, made as group nodes when no row holds them.

    `tones` colours a row's node by its status (row key -> tone); `names` labels a group node (KV2 -> the plant).
    """
    rich = region.rich
    assert rich is not None and rich.component == "Tree"
    path_f, label_f = rich.slot("path") or "", rich.slot("label") or region.title or ""
    tones, names = tones or {}, names or {}
    nodes: dict[str, dict[str, Any]] = {}
    roots: list[dict[str, Any]] = []

    def node_for(path: str) -> dict[str, Any]:
        if path in nodes:
            return nodes[path]
        node = {"id": f"path:{path}", "label": names.get(path, path), "caption": "", "children": [], "group": True}
        nodes[path] = node
        parent = path.rsplit("-", 1)[0] if "-" in path else None
        (node_for(parent)["children"] if parent else roots).append(node)
        return node

    for row in sorted(rows, key=lambda r: str(r.get(path_f) or "")):
        path = str(row.get(path_f) or "")
        if not path:
            continue
        node = node_for(path)
        if not node["group"]:
            # a second row at the same place (a replaced motor: the old one, out of service, and the new one)
            node = {"id": "", "label": "", "caption": "", "children": [], "group": True}
            parent = path.rsplit("-", 1)[0] if "-" in path else None
            (node_for(parent)["children"] if parent else roots).append(node)
        key = str(row.get(key_field, ""))
        node.update(id=key, label=str(row.get(label_f) or path), caption=path, group=False)
        tone = tones.get(key)
        if tone and tone != "normal":
            node.update(icon="circle", iconColor=f"status-{tone}")
        if row.get("decommissioned") is True:
            node["caption"] = f"{path} · out of service"
    for node in nodes.values():
        if node["group"] and not node["children"]:
            node.pop("children")
    return roots


def asset_tree(nodes: list[dict[str, Any]], *, marker: str, on_pick: Callable[[str], Any]) -> ui.tree:
    tree = ui.tree(nodes, node_key="id", label_key="label",
                   on_select=lambda e: on_pick(e.value) if e.value and not str(e.value).startswith("path:") else None)
    tree.props("dense no-transition selected-color=primary").classes("w-full text-sm").mark(marker)
    tree.add_slot("default-header", r"""
        <div class="row items-center no-wrap q-gutter-x-sm">
          <q-icon v-if="props.node.icon" :name="props.node.icon" :color="props.node.iconColor" size="10px" />
          <span :class="props.node.group ? 'text-weight-medium' : ''">{{ props.node.label }}</span>
          <span class="font-mono sv-muted text-caption">{{ props.node.caption }}</span>
        </div>""")
    tree.expand()
    return tree


# ---- KpiTile -------------------------------------------------------------------------------------------------------


def kpi_tiles(region: Region, row: dict[str, Any], *, extra: list[tuple[str, Any, str | None]] | None = None) -> None:
    """One tile per field of the `tiles` slot of a one-row view; `extra` adds (label, value, tone) tiles."""
    rich = region.rich
    fields = rich.slot_list("tiles") if rich else region.tiles
    with ui.element("div").classes("grid w-full gap-3").style(
            "grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr))").mark(f"kpis-{region.name}"):
        for fld in fields:
            _tile(humanize(fld), row.get(fld, 0), None, marker=f"kpi-{fld}")
        for label, value, tone in extra or []:
            _tile(label, value, tone, marker=f"kpi-{re.sub(r'[^a-z]+', '-', label.lower()).strip('-')}")


def _tile(label: str, value: Any, tone: str | None, *, marker: str) -> None:
    with ui.element("div").classes("sv-panel p-3"):
        ui.label(label).classes("sv-eyebrow")
        ui.label(str(value)).classes("sv-kpi-value" + (f" sv-text-{tone}" if tone else "")).mark(marker)


# ---- Timeline ------------------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class Entry:
    at: str
    title: str
    kind: str
    tone: str
    facts: list[str]  # short facts under the title (tag, problem code, work order)
    steps: list[tuple[str, str]]  # the other times of the row (Work order created 2026-11-27 14:39)
    row: dict[str, Any]


def kind_of(view: str) -> tuple[str, str]:
    for suffix, kind in TIMELINE_KINDS.items():
        if suffix in view:
            return kind
    return humanize(view), "normal"


def entries_of(region: Region, rows: list[dict[str, Any]]) -> list[Entry]:
    """The entries of a Timeline region: one per row with a time, titled by the `title` slot."""
    rich = region.rich
    assert rich is not None and rich.component == "Timeline"
    time_f = rich.slot("time") or rich.sort or ""
    title_f = rich.slot("title") or region.title or ""
    kind, tone = kind_of(region.view)
    out = []
    for row in rows:
        at = row.get(rich.sort or time_f) or row.get(time_f)
        if not at:
            continue
        facts = [str(row[f]) for f in ("tagName", "problemCode", "assetNumber") if row.get(f) and f != title_f]
        if row.get("workOrderNumber"):
            facts.append(f"WO {row['workOrderNumber']}")
        if row.get("priority") is not None:
            facts.append(f"P{row['priority']}")
        if row.get("reason"):
            facts.append(str(row["reason"]))
        steps = [(humanize(k).removesuffix(" at"), when(v)) for k, v in row.items()
                 if k.endswith("At") and k not in (time_f, rich.sort) and isinstance(v, str) and ISO.match(v)]
        entry_tone = tone
        if row.get("returnedToNormalAt"):
            entry_tone = "normal"
        elif row.get("problemCode") in ("HIHI", "LOLO"):
            entry_tone = "alarm"
        out.append(Entry(str(at), str(row.get(title_f) or "—"), kind, entry_tone, facts, steps, row))
    return out


def timeline(entries: list[Entry], *, empty: str, marker: str, limit: int | None = None) -> None:
    """The entries newest first, one mark per entry in the colour of its kind."""
    ordered = sorted(entries, key=lambda e: e.at, reverse=True)[:limit]
    if not ordered:
        ui.label(empty).classes("sv-muted").mark(f"empty-{marker}")
        return
    with ui.column().classes("w-full gap-0").mark(marker):
        for e in ordered:
            with ui.row().classes("w-full no-wrap gap-3 items-stretch"):
                with ui.column().classes("items-center gap-0 pt-1"):
                    dot(e.tone)
                    ui.element("div").classes("grow").style("width:1px;background:var(--border);min-height:1.25rem")
                with ui.column().classes("gap-0 pb-3 grow"):
                    with ui.row().classes("gap-2 items-baseline"):
                        ui.label(when(e.at)).classes("font-mono text-xs sv-muted")
                        ui.label(e.kind).classes("sv-eyebrow")
                    ui.label(e.title).classes("text-sm font-medium")
                    if e.facts:
                        ui.label(" · ".join(e.facts)).classes("font-mono text-xs sv-muted")
                    if e.steps:
                        with ui.row().classes("gap-1 mt-1"):
                            for name, at in e.steps:
                                ui.label(f"{name} {at}").classes("text-xs sv-muted px-1.5 rounded") \
                                    .style("border:1px solid var(--border)")


# ---- TrendChart ----------------------------------------------------------------------------------------------------


def limit_value(value: Any) -> float | None:
    """A limit to draw, or None. The read side answers 0.0 for a limit the tag does not have (contract: null), so 0 is
    not drawn either (bead emf-qznnk)."""
    if value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return None if number == 0 else number


def last_24_hours(region: Region, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The rows of the last 24 hours before the newest one, in the order of the `sort` field."""
    rich = region.rich
    assert rich is not None
    time_f = rich.sort or rich.slot("time") or ""
    ordered = sorted((r for r in rows if r.get(time_f)), key=lambda r: str(r[time_f]))
    if not ordered:
        return []
    newest = datetime.fromisoformat(str(ordered[-1][time_f]).replace("Z", "+00:00"))
    since = newest - timedelta(hours=24)
    return [r for r in ordered if datetime.fromisoformat(str(r[time_f]).replace("Z", "+00:00")) >= since]


def trend_options(region: Region, rows: list[dict[str, Any]], colours: dict[str, str], *, unit: str = "") -> dict:
    """The ECharts options of a TrendChart: the value line over time and a dashed line per limit."""
    rich = region.rich
    assert rich is not None and rich.component == "TrendChart"
    time_f, value_f = rich.slot("time") or "", rich.slot("value") or ""
    points = [[str(r[time_f]), float(r[value_f])] for r in rows if r.get(value_f) is not None]
    newest = rows[-1] if rows else {}
    lines = []
    for limit in rich.slot_list("limits"):
        value = limit_value(newest.get(limit))
        if value is None:
            continue
        tone_colour = colour(colours, LIMIT_TONES.get(limit, "warning"))
        lines.append({"yAxis": value, "name": limit.removesuffix("Limit").upper(),
                      "lineStyle": {"color": tone_colour, "type": "dashed", "width": 1},
                      "label": {"formatter": "{b} {c}", "color": tone_colour, "fontSize": 10,
                                "position": "insideEndTop"}})
    values = [p[1] for p in points] + [line["yAxis"] for line in lines]
    muted, border = colours.get("--muted-foreground", "#999"), colours.get("--border", "#333")
    line_colour = colours.get("--chart-3", "#6aa9e9")
    return {
        "animation": False,
        "grid": {"left": 44, "right": 16, "top": 16, "bottom": 28},
        "tooltip": {"trigger": "axis", "backgroundColor": colours.get("--popover", "#222"),
                    "borderColor": border, "textStyle": {"color": colours.get("--popover-foreground", "#eee")}},
        "xAxis": {"type": "time", "axisLine": {"lineStyle": {"color": border}},
                  "axisLabel": {"color": muted, "fontSize": 10}, "splitLine": {"show": False}},
        "yAxis": {"type": "value", "name": unit, "nameTextStyle": {"color": muted, "fontSize": 10},
                  "min": _round_down(min(values)) if values else None,
                  "max": _round_up(max(values)) if values else None,
                  "axisLabel": {"color": muted, "fontSize": 10},
                  "splitLine": {"lineStyle": {"color": border, "opacity": 0.5}}},
        "series": [{
            "type": "line", "name": humanize(value_f), "data": points, "showSymbol": False, "smooth": 0.2,
            "lineStyle": {"color": line_colour, "width": 1.6}, "itemStyle": {"color": line_colour},
            "areaStyle": {"color": {"type": "linear", "x": 0, "y": 0, "x2": 0, "y2": 1, "colorStops": [
                {"offset": 0, "color": line_colour + "55"}, {"offset": 1, "color": line_colour + "00"}]}},
            "markLine": {"symbol": "none", "silent": True, "data": lines},
        }],
    }


def _round_down(x: float) -> float:
    return float(int(x * 0.95)) if x > 0 else round(x * 1.05, 1)


def _round_up(x: float) -> float:
    return float(int(x * 1.05) + 1)


def trend_card(region: Region, series: dict[str, Any], values: list[dict[str, Any]], colours: dict[str, str],
               *, marker: str, height: str = "200px") -> None:
    """A card for one tag: its name, description, latest value, and the 24 h trend with its limit lines."""
    shown = last_24_hours(region, values)
    unit = str(series.get("engineeringUnit") or "")
    latest = series.get("latestValue")
    tone = None
    if latest is not None:
        hi_hi, hi = limit_value(series.get("hiHiLimit")), limit_value(series.get("hiLimit"))
        lo_lo, lo = limit_value(series.get("loLoLimit")), limit_value(series.get("loLimit"))
        v = float(latest)
        if (hi_hi is not None and v >= hi_hi) or (lo_lo is not None and v <= lo_lo):
            tone = "alarm"
        elif (hi is not None and v >= hi) or (lo is not None and v <= lo):
            tone = "warning"
    with ui.element("div").classes("sv-panel p-3 w-full").mark(marker):
        with ui.row().classes("w-full items-start justify-between no-wrap"):
            with ui.column().classes("gap-0"):
                ui.label(str(series.get("tagName") or "")).classes("font-mono text-sm font-medium")
                ui.label(str(series.get("tagDescription") or "")).classes("text-xs sv-muted")
            with ui.column().classes("gap-0 items-end shrink-0"):
                ui.label(f"{latest} {unit}" if latest is not None else "no value yet") \
                    .classes("font-mono text-lg font-semibold whitespace-nowrap" + (f" sv-text-{tone}" if tone else ""))
                ui.label(when(series.get("latestSampledAt"))).classes("font-mono text-xs sv-muted")
        if shown:
            ui.echart(trend_options(region, shown, colours, unit=unit)).classes("w-full").style(f"height:{height}") \
                .mark(f"chart-{marker}")
        else:
            ui.label("No values in the last 24 hours.").classes("text-xs sv-muted")
