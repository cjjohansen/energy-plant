"""Test helpers: a fake document store and a client with the development headers on.

The fake store holds Marten documents as the C# app stores them (PascalCase keys) and filters them the way
PostgresDocumentStore does, so the unit tests need no database.
"""

from __future__ import annotations

from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from strandvig_read.app import create_app
from strandvig_read.settings import Settings
from strandvig_read.store import View

OT_ENGINEER = {"X-Dev-User": "mette.holm@strandvig.dk", "X-Dev-Roles": "ot-engineer"}
PLANNER = {"X-Dev-User": "jonas.vestergaard@strandvig.dk", "X-Dev-Roles": "maintenance-planner"}
ASSET_MANAGER = {"X-Dev-User": "karin.lund@strandvig.dk", "X-Dev-Roles": "asset-manager"}


class FakeStore:
    """DocumentStore in memory: {doc_type: [document, ...]}. Records each call, so a test can check the filters."""

    def __init__(self, docs: dict[str, list[dict[str, Any]]] | None = None) -> None:
        self.docs = docs or {}
        self.calls: list[tuple[str, str, Any]] = []

    def list(self, view: View, filters: dict[str, UUID]) -> list[dict[str, Any]]:
        self.calls.append(("list", view.doc_type, filters))
        rows = self.docs.get(view.doc_type, [])
        return [r for r in rows if all(str(r.get(k)) == str(v) for k, v in filters.items())]

    def load(self, view: View, row_id: UUID) -> dict[str, Any] | None:
        self.calls.append(("load", view.doc_type, row_id))
        return next((r for r in self.docs.get(view.doc_type, []) if str(r[view.id_key]) == str(row_id)), None)

    def load_key(self, view: View, key: str) -> dict[str, Any] | None:
        self.calls.append(("load_key", view.doc_type, key))
        return next((r for r in self.docs.get(view.doc_type, []) if r[view.id_key] == key), None)


@pytest.fixture
def store() -> FakeStore:
    return FakeStore()


@pytest.fixture
def client(store: FakeStore) -> TestClient:
    return TestClient(create_app(Settings(dev_headers=True), store))
