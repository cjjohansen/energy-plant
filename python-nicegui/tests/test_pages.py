"""The pages on NiceGUI's simulated user (no browser), with a fake read side and a faked C# client."""

from __future__ import annotations

import asyncio

from nicegui import ui
from nicegui.testing import User

from strandvig_ui.clients import Problem

from conftest import ASSET_PUMP, TAG_MAPPED, TAG_SPARE, WORK_REQUEST


async def arrives(user: User, path: str) -> None:
    """Wait for a navigation: the simulated browser opens the new page in a background task."""
    for _ in range(100):
        if user.back_history and user.back_history[-1] == path:
            return
        await asyncio.sleep(0.02)
    raise AssertionError(f"expected to arrive at {path}, history: {user.back_history}")


async def test_the_start_page_offers_the_three_people(app_user: User) -> None:
    await app_user.open("/")
    await app_user.should_see("Mette Holm")
    await app_user.should_see("Jonas Vestergaard")
    await app_user.should_see("Sofie Lund")
    app_user.find(marker="pick-jonas").click()
    await arrives(app_user, "/jonas/plant-overview")  # Jonas's home screen in the Tessera navigation (PlantMap)


async def test_a_read_screen_shows_the_rows_and_the_tessera_words(app_user: User, fakes) -> None:
    reads, _ = fakes
    await app_user.open("/mette/tags")
    await app_user.should_see("KV2.P03.VT301")
    await app_user.should_see("KV2.P03.VT309")
    await app_user.should_see("Tag name")  # the column of the title slot
    await app_user.should_see("Tags to map")  # the navigation, with the Tessera labels
    assert ("/signal-mapping/tags", "ot-engineer") in reads.calls


async def test_remove_the_mapping_shows_only_on_a_mapped_tag(app_user: User) -> None:
    await app_user.open("/mette/tags")
    await app_user.should_see(marker=f"UnmapTag-{TAG_MAPPED}")
    await app_user.should_not_see(marker=f"UnmapTag-{TAG_SPARE}")
    await app_user.should_see(marker=f"MapTagToAsset-{TAG_SPARE}")


async def test_the_detail_hides_the_unmap_reason_while_the_tag_is_mapped(app_user: User) -> None:
    await app_user.open("/mette/tags")
    app_user.find(marker=f"open-{TAG_SPARE}").click()
    await app_user.should_see("Spare tag, sensor removed")
    await app_user.should_see(marker="detail-unmappedBy")
    app_user.find(marker="close").click()
    app_user.find(marker=f"open-{TAG_MAPPED}").click()
    await app_user.should_see(marker="detail-assetNumber")
    await app_user.should_not_see("an older reason")
    await app_user.should_not_see(marker="detail-unmapReason")


async def test_retry_sends_the_command_to_the_csharp_app(app_user: User, fakes) -> None:
    reads, commands = fakes
    removed = {}

    def the_view_catches_up(path, body) -> None:
        removed["rows"] = reads.rows.pop("/maintenance/failed-work-requests")
        reads.rows["/maintenance/failed-work-requests"] = []

    commands.on_send = the_view_catches_up
    await app_user.open("/jonas/needs-attention")
    await app_user.should_see("KV2.T01.PT101")
    app_user.find(marker=f"RetryWorkRequest-{WORK_REQUEST}").click()
    await app_user.should_see("Retry: sent. The lists show it as soon as the views catch up.")
    assert commands.sent == [("/maintenance/retry-work-request", {"workRequestId": WORK_REQUEST},
                              "maintenance-planner")]
    await app_user.should_see("Nothing needs attention: the ERP answered every request")


async def test_a_refusal_shows_the_tessera_recovery_words(app_user: User, fakes) -> None:
    _, commands = fakes
    commands.refuse["/maintenance/retry-work-request"] = Problem(
        409, "WorkRequestNotFailed", "The work request is not failed or declined.")
    await app_user.open("/jonas/needs-attention")
    app_user.find(marker=f"RetryWorkRequest-{WORK_REQUEST}").click()
    await app_user.should_see("This work request is no longer failed or declined: someone retried or withdrew it, "
                              "or the ERP answered. The list shows its state now.")
    await app_user.should_see("KV2.T01.PT101")  # the row stays


async def test_an_error_with_no_recovery_words_shows_the_problem_detail(app_user: User, fakes) -> None:
    _, commands = fakes
    commands.refuse["/maintenance/retry-work-request"] = Problem(
        409, "ConcurrencyConflict", "Other requests changed the facts that this decision reads.")
    await app_user.open("/jonas/needs-attention")
    app_user.find(marker=f"RetryWorkRequest-{WORK_REQUEST}").click()
    await app_user.should_see("Other requests changed the facts that this decision reads.")


async def test_a_second_list_with_no_rows_says_so(app_user: User) -> None:
    await app_user.open("/jonas/needs-attention")
    await app_user.should_see("Parked signals for planner")
    await app_user.should_see(marker="empty-list-parked-signals-for-planner")


async def test_remove_the_mapping_opens_a_form_and_goes_to_tags_to_map(app_user: User, fakes) -> None:
    _, commands = fakes
    await app_user.open("/mette/tags")
    app_user.find(marker=f"UnmapTag-{TAG_MAPPED}").click()
    await app_user.should_see(marker="task-title")
    await app_user.should_see("Tag name: KV2.P03.VT301")
    app_user.find(marker="input-reason").type("Sensor removed when the bearing housing was replaced.")
    app_user.find(marker="submit-UnmapTag").click()
    await app_user.should_see("Every tag has an asset")  # afterSuccess: Tags to map (the fake list is empty)
    assert commands.sent == [("/signal-mapping/unmap-tag",
                              {"tagId": TAG_MAPPED, "reason": "Sensor removed when the bearing housing was replaced."},
                              "ot-engineer")]


async def test_a_validation_error_names_the_field_and_the_form_stays(app_user: User, fakes) -> None:
    _, commands = fakes
    commands.refuse["/signal-mapping/unmap-tag"] = Problem(
        400, "One or more validation errors occurred.", "", {"reason": ["The reason field is required."]})
    await app_user.open("/mette/tags")
    app_user.find(marker=f"UnmapTag-{TAG_MAPPED}").click()
    await app_user.should_see(marker="submit-UnmapTag")
    app_user.find(marker="submit-UnmapTag").click()
    await app_user.should_see("reason: The reason field is required.")
    await app_user.should_see(marker="submit-UnmapTag")
    assert commands.sent[0][1] == {"tagId": TAG_MAPPED, "reason": None}


async def test_map_tag_to_asset_picks_the_asset_from_the_assets_view(app_user: User, fakes) -> None:
    _, commands = fakes
    await app_user.open("/mette/tags")
    app_user.find(marker=f"MapTagToAsset-{TAG_SPARE}").click()
    await app_user.should_see("Tag name: KV2.P03.VT309")
    app_user.find(marker="input-assetId").click()
    with app_user.scope(kind=ui.right_drawer):
        app_user.find("10023417").click()  # the asset number, the label of the Assets picker
    app_user.find(marker="submit-MapTagToAsset").click()
    await app_user.should_see("Map tag to asset: sent. The lists show it as soon as the views catch up.")
    assert commands.sent == [("/signal-mapping/map-tag-to-asset",
                              {"tagId": TAG_SPARE, "assetId": ASSET_PUMP, "note": None}, "ot-engineer")]


async def test_switching_the_person_opens_their_home(app_user: User) -> None:
    await app_user.open("/mette/tags")
    with app_user:
        select = next(iter(app_user.find(marker="person").elements))
        assert isinstance(select, ui.select)
        select.value = "sofie"
    await arrives(app_user, "/sofie/tags")  # Sofie's home: AssetManagerTagList


