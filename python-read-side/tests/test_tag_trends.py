"""Slice TagTrends: GET /measurements/tag-series, /measurements/tag-series-detail/{seriesId}, /measurements/tag-values."""

from conftest import OT_ENGINEER, PLANNER

SERIES = "c0ffee00-1111-4222-8333-444455556666"
SAMPLE = "deadbeef-1111-4222-8333-444455556666"
SERIES_ROW = {"SeriesId": SERIES, "TagName": "KV2.P03.VT301", "TagDescription": "DH pump 3 motor bearing vibration",
              "EngineeringUnit": "mm/s", "PlantCode": "KV2", "HiLimit": 7.1, "HiHiLimit": 9.0, "LoLimit": None,
              "LoLoLimit": None, "LatestValue": 4.6, "LatestSampledAt": "2026-12-03T06:30:00Z"}
VALUE_ROW = {"SampleId": SAMPLE, "SeriesId": SERIES, "TagName": "KV2.P03.VT301", "Value": 4.6,
             "EngineeringUnit": "mm/s", "SampledAt": "2026-12-03T06:30:00Z", "HiLimit": 7.1, "HiHiLimit": 9.0,
             "LoLimit": None, "LoLoLimit": None}


def test_tag_series_keeps_the_absent_limits_null(client, store):
    store.docs["TagSeriesRow"] = [SERIES_ROW]
    [row] = client.get("/measurements/tag-series", headers=PLANNER).json()
    assert row["hiLimit"] == 7.1
    assert row["loLimit"] is None
    assert row["latestValue"] == 4.6


def test_tag_series_detail_and_404(client, store):
    store.docs["TagSeriesDetailRow"] = [SERIES_ROW | {"ConfiguredAt": "2026-11-20T10:05:00Z"}]
    assert client.get(f"/measurements/tag-series-detail/{SERIES}", headers=PLANNER).json()["configuredAt"] == \
        "2026-11-20T10:05:00Z"
    assert client.get(f"/measurements/tag-series-detail/{SAMPLE}", headers=PLANNER).status_code == 404


def test_tag_values_of_one_series(client, store):
    store.docs["TagValuesRow"] = [VALUE_ROW, VALUE_ROW | {"SampleId": SERIES, "SeriesId": SAMPLE}]
    rows = client.get("/measurements/tag-values", params={"seriesId": SERIES}, headers=PLANNER).json()
    assert rows == [{"sampleId": SAMPLE, "seriesId": SERIES, "tagName": "KV2.P03.VT301", "value": 4.6,
                     "engineeringUnit": "mm/s", "sampledAt": "2026-12-03T06:30:00Z", "hiLimit": 7.1, "hiHiLimit": 9.0,
                     "loLimit": None, "loLoLimit": None}]


def test_trends_are_for_the_planner_only(client):
    assert client.get("/measurements/tag-series", headers=OT_ENGINEER).status_code == 403
    assert client.get("/measurements/tag-values", params={"seriesId": "x"}, headers=PLANNER).status_code == 400
