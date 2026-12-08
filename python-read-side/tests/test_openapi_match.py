"""The Python app against the C# app's contract (contracts/openapi.json), with no database.

- Every GET operation of the contract is a route here: same path, same operationId, same query parameters.
- Every route answers with the row schema the contract names, and each Pydantic model has exactly that schema's
  properties, with the same nullable ones (a nullable property is optional in the model, the others required).
"""

import json
from pathlib import Path

import pytest

from conftest import FakeStore
from strandvig_read.app import create_app
from strandvig_read.settings import Settings

# Settings() is Production: no development headers, so the served document declares only Bearer, as the contract does.
CONTRACT = json.loads((Path(__file__).parents[2] / "contracts" / "openapi.json").read_text(encoding="utf-8"))
OURS = create_app(Settings(), FakeStore()).openapi()


def _gets(doc):
    return {(path, op["operationId"]): op for path, item in doc["paths"].items() for m, op in item.items() if m == "get"}


CONTRACT_GETS = _gets(CONTRACT)
OUR_GETS = _gets(OURS)


def _row_ref(op) -> str:
    schema = op["responses"]["200"]["content"]["application/json"]["schema"]
    return (schema.get("items") or schema)["$ref"].rsplit("/", 1)[-1]


def test_same_get_operations():
    assert set(OUR_GETS) == set(CONTRACT_GETS)
    assert len(CONTRACT_GETS) == 45


@pytest.mark.parametrize("key", sorted(CONTRACT_GETS), ids=lambda k: k[1])
def test_same_parameters_and_row_schema(key):
    theirs, ours = CONTRACT_GETS[key], OUR_GETS[key]
    assert {(p["name"], p["in"]) for p in theirs.get("parameters", [])} == {(p["name"], p["in"]) for p in ours.get("parameters", [])}
    assert _row_ref(theirs) == _row_ref(ours)
    is_list = "items" in theirs["responses"]["200"]["content"]["application/json"]["schema"]
    assert is_list == ("items" in ours["responses"]["200"]["content"]["application/json"]["schema"])
    assert set(theirs["responses"]) - {"200"} == set(ours["responses"]) - {"200", "422"}
    assert ours.get("security") == theirs.get("security")


def test_same_security_schemes():
    theirs = CONTRACT["components"]["securitySchemes"]
    ours = OURS["components"]["securitySchemes"]
    assert set(ours) == set(theirs) == {"Bearer"}
    for key in ("type", "scheme", "bearerFormat"):
        assert ours["Bearer"][key] == theirs["Bearer"][key]


def _nullable(prop) -> bool:
    t = prop.get("type")
    return (isinstance(t, list) and "null" in t) or any(x.get("type") == "null" for x in prop.get("anyOf", []))


@pytest.mark.parametrize("row", sorted({_row_ref(op) for op in CONTRACT_GETS.values()}))
def test_model_has_the_contract_properties(row):
    theirs = CONTRACT["components"]["schemas"][row]["properties"]
    ours_schema = OURS["components"]["schemas"][row]
    ours = ours_schema["properties"]
    assert set(ours) == set(theirs)
    for name, prop in theirs.items():
        assert _nullable(prop) == _nullable(ours[name]), name
        assert (name in ours_schema.get("required", [])) == (not _nullable(prop)), name
        fmt = prop.get("format")
        if fmt in ("uuid", "date-time", "date"):
            our_formats = {ours[name].get("format")} | {x.get("format") for x in ours[name].get("anyOf", [])}
            assert fmt in our_formats, name
