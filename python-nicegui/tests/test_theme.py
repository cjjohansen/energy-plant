"""The Strandvig theme file (model/strandvig.theme.css) as the app reads it, and the Tessera rich components."""

from __future__ import annotations

import pytest

from strandvig_ui import tessera, theme

THEME = theme.load()
MODEL = tessera.load()


def test_the_theme_file_has_a_light_and_a_dark_block_in_the_shadcn_token_names() -> None:
    for block in (THEME.light, THEME.dark):
        for token in ("--background", "--foreground", "--card", "--primary", "--muted-foreground", "--border",
                      "--ring", "--radius", "--chart-1", "--status-normal", "--status-warning", "--status-alarm",
                      "--font-sans", "--font-mono"):
            assert token in block, token


def test_the_dark_block_is_the_lovable_theme() -> None:
    # plant-overview-studio src/styles.css (restructure-slices-emf-bmh2k.6, f1f5934), :root
    assert THEME.dark["--background"] == "oklch(0.17 0.012 250)"
    assert THEME.dark["--primary"] == "oklch(0.8 0.15 75)"
    assert THEME.dark["--status-alarm"] == "oklch(0.66 0.21 25)"
    assert THEME.dark["--font-sans"].startswith('"IBM Plex Sans"')


def test_a_block_inside_layer_base_and_comments_are_read() -> None:
    parsed = theme.parse("/* x */ @layer base { :root { --background: 0 0% 100%; } .dark { --background: #000; } }")
    assert parsed.light == {"--background": "0 0% 100%"}
    assert parsed.block("dark") == {"--background": "#000"}


def test_a_theme_with_no_root_block_is_refused() -> None:
    with pytest.raises(ValueError, match=":root"):
        theme.parse(".dark { --background: #000; }")


@pytest.mark.parametrize(("oklch", "hex_"), [
    ("oklch(1 0 0)", "#ffffff"),
    ("oklch(0 0 0)", "#000000"),
    ("oklch(0.628 0.2577 29.23)", "#ff0000"),  # sRGB red
    ("#123456", "#123456"),  # not oklch: as it is
])
def test_oklch_becomes_srgb_hex(oklch: str, hex_: str) -> None:
    assert theme.oklch_to_hex(oklch) == hex_


def test_the_tokens_map_to_the_quasar_colours() -> None:
    tokens = THEME.block("dark")
    colours = theme.quasar_colours(tokens)
    assert colours["primary"] == theme.oklch_to_hex(tokens["--primary"])
    assert colours["dark_page"] == theme.oklch_to_hex(tokens["--background"])
    assert colours["negative"] == theme.oklch_to_hex(tokens["--status-alarm"])  # ISA-101 alarm
    assert colours["warning"] == theme.oklch_to_hex(tokens["--status-warning"])
    assert colours["status-normal"] == theme.oklch_to_hex(tokens["--status-normal"])


def test_the_page_css_carries_every_token_as_a_variable() -> None:
    css = theme.page_css(THEME.block("dark"))
    assert "--status-alarm: oklch(0.66 0.21 25);" in css
    assert "font-family: var(--font-sans)" in css


def test_the_rich_components_of_the_tessera_file_are_read_with_their_slots_and_sort() -> None:
    plant = MODEL.screens["AssetAlarmMap"].lists[0]
    assert plant.rich is not None and plant.rich.component == "Map"
    assert plant.rich.slots == {"latitude": "latitude", "longitude": "longitude", "status": "alarmStatus",
                                "label": "assetName"}
    trend = next(r for r in MODEL.screens["TagTrendList"].lists if r.rich)
    assert trend.rich.component == "TrendChart" and trend.rich.sort == "sampledAt"
    assert trend.rich.slot_list("limits") == ["hiLimit", "hiHiLimit", "loLimit", "loLoLimit"]
    kpis = MODEL.screens["KpiPanel"].summaries[0]
    assert kpis.rich.component == "KpiTile" and kpis.rich.slot_list("tiles") == ["openWorkRequests",
                                                                                 "closedWorkRequests"]
    tree = MODEL.screens["PlantMap"].lists[1]
    assert tree.rich.component == "Tree" and tree.rich.slot("path") == "functionalLocation"
