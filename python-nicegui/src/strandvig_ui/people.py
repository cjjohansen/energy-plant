"""The three demo people, one per actor of the event model (model/strandvig.kairos.yml, actors).

The ids are the ones of the React web's dev picker (app/web/src/app/session.tsx) and the read side's sign-in panel
(python-read-side/src/strandvig_read/dev_signin.py), so every front end acts as the same person.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Person:
    slug: str  # the first part of every path of this person's screens: /jonas/needs-attention
    name: str
    job: str
    persona: str  # the Tessera persona and the Kairos actor
    role: str  # the role the C# app and the read side check
    user_id: str


METTE = Person("mette", "Mette Holm", "control engineer", "ControlEngineer", "ot-engineer",
               "27ca4098-6fc7-404a-8ed8-046de17e1095")
JONAS = Person("jonas", "Jonas Vestergaard", "maintenance planner", "MaintenancePlanner", "maintenance-planner",
               "40728264-86b1-4bb9-8aed-169f391ef1d0")
SOFIE = Person("sofie", "Sofie Lund", "asset manager", "AssetManager", "asset-manager",
               "5c77a972-08c2-45a8-8cfe-f18773953bf2")

PEOPLE: dict[str, Person] = {p.slug: p for p in (METTE, JONAS, SOFIE)}
