"""Which regions of the Tessera file make up the plant overview and the asset page (gap G7, bead emf-2tgiv).

Tessera has one surface per screen today, so the planner's plant overview is spread over PlantMap (plants, asset
tree), AssetAlarmMap (alarm status pins) and KpiPanel (KPI tiles), and the asset page over AssetTimelineList,
AssetMappingChangeList and TagTrendList (TESSERA-REVIEW-phase-6.md, G7). Until one surface can hold regions of
several screens, this module puts them together by rules on the Tessera file, never by screen or view names:

- **Plant overview**: the person's home screen, when it has a Map. It also draws the KpiTile regions and the Map
  regions with a `status` slot of the person's other screens, and the alarm overview from the Timeline region whose
  view tells when a signal returned to normal (`returnedToNormalAt`) and its problem code.
- **Asset page**: the first screen of the person's navigation with a Timeline on a view keyed by `assetId`. With
  `?asset=<id>` it reads every region for that asset (`?assetId=`), adds the Timelines of the screens under its path
  (`/asset-timeline/mapping-changes` under `/asset-timeline`), the person's TrendChart for the asset's tags, and a
  header from the first region of the person's screens that has the asset's name.

A person gets only the regions of the screens in their own navigation, so Mette and Sofie get their placements from
the Tessera file as it is: Mette has no KPI tiles and no trends, Sofie's asset page has no trends.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from .tessera import Region, Screen, Tessera

ASSET_KEY = "assetId"
RETURN_TO_NORMAL = "returnedToNormalAt"
PROBLEM_CODE = "problemCode"


def _all_fields(region: Region) -> list[str]:
    return ([region.title] if region.title else []) + region.badges + region.fields


def _rich(region: Region, component: str) -> bool:
    return region.rich is not None and region.rich.component == component


@dataclass(frozen=True)
class PlantOverview:
    kpis: list[Region] = field(default_factory=list)  # KpiTile regions (one-row views)
    status_maps: list[Region] = field(default_factory=list)  # Map regions with a status slot: asset pins
    plant_maps: list[Region] = field(default_factory=list)  # the screen's own Map regions without status: plant pins
    trees: list[Region] = field(default_factory=list)  # Tree regions of the screen
    alarms: Region | None = None  # the Timeline region with returnedToNormalAt and problemCode
    others: list[Region] = field(default_factory=list)  # the screen's list regions the parts above do not draw


@dataclass(frozen=True)
class AssetPage:
    timelines: list[Region] = field(default_factory=list)
    trend: Region | None = None  # the TrendChart region (the values of one series per call: ?seriesId=)
    series: Region | None = None  # the list of series beside it (latest value, limits): which tags have a trend
    headers: list[Region] = field(default_factory=list)  # regions that can give the asset's name, best first


def person_screens(tessera: Tessera, persona: str) -> list[Screen]:
    return tessera.screens_for(persona)


def plant_overview(tessera: Tessera, persona: str, screen: Screen) -> PlantOverview | None:
    """The parts of the plant overview, when `screen` is the person's home and has a Map; else None."""
    if tessera.homes.get(persona) != screen.name:
        return None
    own_maps = [r for r in screen.lists if _rich(r, "Map")]
    if not own_maps:
        return None
    screens = person_screens(tessera, persona)
    regions = [r for s in screens for r in s.lists + s.summaries]
    kpis = [r for s in screens for r in s.summaries if _rich(r, "KpiTile")]
    status_maps = [r for r in regions if _rich(r, "Map") and r.rich and r.rich.slot("status")]
    alarms = next((r for r in regions if _rich(r, "Timeline")
                   and {RETURN_TO_NORMAL, PROBLEM_CODE} <= set(_all_fields(r))), None)
    plant_maps = [r for r in own_maps if not (r.rich and r.rich.slot("status"))]
    trees = [r for r in screen.lists if _rich(r, "Tree")]
    drawn = set(id(r) for r in plant_maps + trees + status_maps)
    others = [r for r in screen.lists if id(r) not in drawn]
    return PlantOverview(kpis=kpis, status_maps=status_maps, plant_maps=plant_maps, trees=trees, alarms=alarms,
                         others=others)


def asset_screen(tessera: Tessera, persona: str) -> Screen | None:
    """The person's asset page: the first screen of their navigation with a Timeline on a view keyed by assetId."""
    for screen in person_screens(tessera, persona):
        if any(_rich(r, "Timeline") and ASSET_KEY in r.hidden for r in screen.lists):
            return screen
    return None


def asset_page(tessera: Tessera, persona: str, screen: Screen) -> AssetPage | None:
    """The parts of an asset page for `screen`, when it has a Timeline; else None."""
    own = [r for r in screen.lists if _rich(r, "Timeline")]
    if not own:
        return None
    screens = person_screens(tessera, persona)
    is_home_of_assets = asset_screen(tessera, persona) is screen
    timelines = list(own)
    trend = series = None
    if is_home_of_assets:
        prefix = screen.path.rstrip("/") + "/"
        timelines += [r for s in screens if s.path.startswith(prefix) for r in s.lists if _rich(r, "Timeline")]
        for s in screens:
            found = next((r for r in s.lists if _rich(r, "TrendChart")), None)
            if found:
                trend = found
                # the plain list on the same screen with the same title (the tag): its rows say which series exist
                series = next((r for r in s.lists if r.rich is None and r.title == found.title), None)
                break
    headers = [r for s in screens for r in s.lists
               if ASSET_KEY in r.hidden and "assetName" in _all_fields(r) and r.key is None]
    # best first: a status map (name and status), a tree (name, functional location, class), then any list
    headers.sort(key=lambda r: 0 if _rich(r, "Map") and r.rich and r.rich.slot("status")
                 else 1 if _rich(r, "Tree") else 2)
    return AssetPage(timelines=timelines, trend=trend, series=series, headers=headers)


def severity(problem_code: str | None) -> str:
    """The tone of an active alarm by its problem code: HIHI and LOLO are alarms, HI and LO warnings (ISA-101).

    The model has no priority on AssetSignals (bead emf-fi5tv), so the code stands in for the severity."""
    code = (problem_code or "").upper()
    if code in ("HIHI", "LOLO"):
        return "alarm"
    if code in ("HI", "LO"):
        return "warning"
    return "advisory"
