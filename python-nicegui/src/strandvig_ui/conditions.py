"""Show/hide conditions of the Tessera file (dsl/tessera/spec.md, "Show, hide and filter", ADR-0135).

A condition is one of these, or a list of them (all must hold):

- `view:V.field:f`                      the value is true or above zero
- `{not: view:V.field:f}`               the value is false, zero or empty
- `{field: view:V.field:f, is: x}`      the value is x (or one of a list)
- `{field: view:V.field:f, isNot: x}`   the value is not x (and not one of a list)

`rows` holds the row each view is read from: a row action reads its list row, a detail field the detail row. A view
with no row reads as empty. hasRow/noRow (forActor views) are not in the Strandvig model; they read as "holds".
"""

from __future__ import annotations

from typing import Any

from .tessera import field_ref


def _value(ref: str, rows: dict[str, dict[str, Any] | None]) -> Any:
    view, fld = field_ref(ref)
    row = rows.get(view) or {}
    return row.get(fld)


def _truthy(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value > 0
    return False


def _values(spec: Any) -> list[Any]:
    return spec if isinstance(spec, list) else [spec]


def holds(condition: Any, rows: dict[str, dict[str, Any] | None]) -> bool:
    """True when the widget shows. No condition: it always shows."""
    if condition is None:
        return True
    if isinstance(condition, list):
        return all(holds(c, rows) for c in condition)
    if isinstance(condition, str):
        return _truthy(_value(condition, rows))
    if "not" in condition:
        return not _truthy(_value(condition["not"], rows))
    if "field" in condition:
        value = _value(condition["field"], rows)
        if "is" in condition:
            return value is not None and value in _values(condition["is"])
        if "isNot" in condition:
            return value is None or value not in _values(condition["isNot"])
    return True
