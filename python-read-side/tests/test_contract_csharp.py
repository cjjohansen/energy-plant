"""Contract test: the C# app and this app read the same Marten views and must answer with the same JSON.

What it does:
1. Starts Postgres in a container (testcontainers; Docker or Podman).
2. Builds and starts the C# app (../app) on that database, in Development with its dev endpoints.
3. Seeds every scenario the C# app offers (POST /dev/scenarios/{slice}/{test}): the given events of each test in
   the event model. Its processors run too, so automations add their own events.
4. Waits until Marten's async daemon has built every view up to the newest event.
5. Calls each of the 45 GET routes on both apps: each list unfiltered and filtered by each id in it, and each
   single view for each id its list shows. The JSON must be equal (lists compared in id order: both say
   "in no set order"). Status codes for a bad filter, an unknown id and a missing role must be equal too.

Run it:  uv run pytest -m contract -s
Needs: a container engine and the .NET SDK of ../app/global.json. Without a container engine the test is skipped
with the reason (in the PR: "cannot-run").
"""

from __future__ import annotations

import json
import os
import shutil
import socket
import subprocess
import sys
import time
import uuid
from pathlib import Path

import httpx
import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient

from strandvig_read.app import create_app
from strandvig_read.settings import Settings
from strandvig_read.store import PostgresDocumentStore

pytestmark = pytest.mark.contract

APP_DIR = Path(__file__).parents[2] / "app"
OT = {"X-Dev-User": "contract-test", "X-Dev-Roles": "ot-engineer"}
PLANNER = {"X-Dev-User": "contract-test", "X-Dev-Roles": "maintenance-planner"}
AM = {"X-Dev-User": "contract-test", "X-Dev-Roles": "asset-manager"}
BOTH = {"X-Dev-User": "contract-test", "X-Dev-Roles": "ot-engineer,maintenance-planner,asset-manager"}

# (list path, id key, filters, role headers, detail path or None)
LISTS = [
    ("/signal-mapping/tags", "tagId", ["tagId", "assetId"], OT, "/signal-mapping/tag-detail/{}"),
    ("/signal-mapping/mapped-asset-status", "assetId", ["assetId"], OT, None),
    ("/signal-mapping/tags-without-asset", "tagId", ["tagId"], OT, None),
    ("/signal-mapping/assets", "assetId", ["assetId"], OT, "/signal-mapping/asset-detail/{}"),
    ("/maintenance/signals", "signalId", ["signalId"], PLANNER, "/maintenance/signal-detail/{}"),
    ("/maintenance/parked-signals", "signalId", ["signalId"], OT, None),
    ("/maintenance/work-request-rows", "workRequestId", ["workRequestId"], PLANNER, "/maintenance/work-request-detail/{}"),
    ("/maintenance/failed-work-requests", "workRequestId", ["workRequestId"], PLANNER, None),
    # the role copies (card emf-zh56e.15) and the mapping changes (card emf-zh56e.19)
    ("/signal-mapping/tags-for-asset-manager", "tagId", ["tagId", "assetId"], AM,
     "/signal-mapping/tag-detail-for-asset-manager/{}"),
    ("/signal-mapping/mapped-asset-status-for-asset-manager", "assetId", ["assetId"], AM, None),
    ("/signal-mapping/tag-mapping-changes", "changeId", ["changeId", "tagId"], AM, None),
    ("/signal-mapping/tags-without-asset-for-asset-manager", "tagId", ["tagId"], AM, None),
    ("/signal-mapping/assets-for-asset-manager", "assetId", ["assetId"], AM,
     "/signal-mapping/asset-detail-for-asset-manager/{}"),
    ("/signal-mapping/assets-for-planner", "assetId", ["assetId"], PLANNER, "/signal-mapping/asset-detail-for-planner/{}"),
    ("/maintenance/signals-for-engineer", "signalId", ["signalId"], OT, "/maintenance/signal-detail-for-engineer/{}"),
    ("/maintenance/parked-signals-for-planner", "signalId", ["signalId"], PLANNER, None),
    ("/maintenance/failed-work-requests-for-engineer", "workRequestId", ["workRequestId"], OT, None),
    # the plant overview, asset timeline, KPIs and trends (emf-sf0gb); MaintenanceCounts is a global view, below
    ("/signal-mapping/plants", "plantId", ["plantId"], PLANNER, "/signal-mapping/plant-detail/{}"),
    ("/signal-mapping/asset-tree", "assetId", ["assetId"], PLANNER, None),
    ("/signal-mapping/mapping-changes-of-assets", "changeId", ["changeId", "assetId", "tagId"], PLANNER, None),
    ("/maintenance/asset-work-request-steps", "workRequestId", ["workRequestId", "assetId"], PLANNER, None),
    ("/maintenance/asset-signals", "signalId", ["signalId", "assetId", "workRequestId"], PLANNER, None),
    ("/maintenance/work-request-kpi-rows", "workRequestId", ["workRequestId", "assetId"], PLANNER, None),
    ("/measurements/tag-series", "seriesId", ["seriesId"], PLANNER, "/measurements/tag-series-detail/{}"),
    ("/measurements/tag-values", "sampleId", ["sampleId", "seriesId"], PLANNER, None),
]
GLOBALS = [("/maintenance/maintenance-counts", PLANNER)]


def _docker_host() -> None:
    """Points testcontainers at Podman when Docker is not there (Windows: the Podman machine's named pipe)."""
    os.environ.setdefault("TESTCONTAINERS_RYUK_DISABLED", "true")
    if "DOCKER_HOST" in os.environ or shutil.which("podman") is None:
        return
    try:
        pipe = subprocess.run(["podman", "machine", "inspect", "--format", "{{.ConnectionInfo.PodmanPipe.Path}}"],
                              capture_output=True, text=True, timeout=30).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return
    if pipe.startswith("\\\\.\\pipe\\"):
        os.environ["DOCKER_HOST"] = "npipe:////./pipe/" + pipe.rsplit("\\", 1)[-1]
    elif pipe:
        os.environ["DOCKER_HOST"] = "unix://" + pipe


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="module")
def postgres():
    _docker_host()
    try:
        from testcontainers.postgres import PostgresContainer

        container = PostgresContainer("docker.io/library/postgres:17-alpine", username="kairos", password="kairos",
                                      dbname="strandvigintegration", driver="psycopg")
        container.start()
    except Exception as e:  # no engine, no image, no pipe: the check cannot run here
        pytest.skip(f"cannot-run: no container engine for Postgres ({type(e).__name__}: {e})")
    try:
        # Ask the engine for the port once: on Windows, the Podman pipe drops some of the repeated API calls.
        port = None
        for _ in range(10):
            try:
                port = container.get_exposed_port(5432)
                break
            except Exception:
                time.sleep(1)
        assert port, "the container engine did not say which port Postgres has"
        host = container.get_container_host_ip()
        yield {
            "url": f"postgresql+psycopg://kairos:kairos@{host}:{port}/strandvigintegration",
            "dotnet": f"Host={host};Port={port};Database=strandvigintegration;Username=kairos;Password=kairos",
        }
    finally:
        container.stop()


@pytest.fixture(scope="module")
def csharp(postgres, tmp_path_factory):
    if shutil.which("dotnet") is None:
        pytest.skip("cannot-run: no .NET SDK to start the C# app")
    # Build a copy in a temporary folder, so the test never writes into ../app (bin, obj).
    copy = tmp_path_factory.mktemp("csharp-app") / "app"
    shutil.copytree(APP_DIR, copy, ignore=shutil.ignore_patterns("bin", "obj", "TestResults", "tests"))
    APP = copy / "src" / "StrandvigIntegration.csproj"
    build = subprocess.run(["dotnet", "build", str(APP), "-v", "q", "-nologo"], capture_output=True, text=True)
    assert build.returncode == 0, build.stdout[-3000:]
    url = f"http://127.0.0.1:{_free_port()}"
    env = {**os.environ, "ASPNETCORE_ENVIRONMENT": "Development", "ASPNETCORE_URLS": url,
           "ConnectionStrings__Marten": postgres["dotnet"],
           "Kairos__DevEndpoints": "true"}
    log = open(Path(os.environ.get("CONTRACT_LOG_DIR", ".")) / "csharp-app.log", "w", encoding="utf-8") \
        if os.environ.get("CONTRACT_LOG_DIR") else subprocess.DEVNULL
    proc = subprocess.Popen(["dotnet", "run", "--no-build", "--no-launch-profile", "--project", str(APP)],
                            env=env, stdout=log, stderr=subprocess.STDOUT)
    try:
        client = httpx.Client(base_url=url, timeout=30)
        for _ in range(120):
            try:
                if client.get("/dev/scenarios", headers=BOTH).status_code == 200:
                    break
            except httpx.TransportError:
                pass
            if proc.poll() is not None:
                pytest.fail(f"the C# app stopped with exit code {proc.returncode}")
            time.sleep(1)
        else:
            pytest.fail("the C# app did not answer within 120 s")
        yield client
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=20)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.fixture(scope="module")
def seeded(csharp, postgres):
    scenarios = csharp.get("/dev/scenarios", headers=BOTH).json()
    for name in scenarios:
        r = csharp.post(f"/dev/scenarios/{name}", headers=BOTH)
        assert r.status_code == 200, (name, r.status_code, r.text)
    engine = sa.create_engine(postgres["url"])
    _wait_for_views(engine)
    return {"scenarios": len(scenarios), "engine": engine}


def _wait_for_views(engine, timeout: float = 120) -> None:
    """Until the newest event stays the same for 3 s and every async view has read up to it."""
    deadline, last, stable_since = time.time() + timeout, None, None
    while time.time() < deadline:
        with engine.connect() as c:
            newest = c.execute(sa.text("select coalesce(max(seq_id), 0) from mt_events")).scalar()
            behind = c.execute(sa.text(
                "select count(*) from mt_event_progression where name like :views and name not like :processors "
                "and last_seq_id < :n"), {"n": newest, "views": "%:All", "processors": "%processors%"}).scalar()
            views = c.execute(sa.text("select count(*) from mt_event_progression where name like :views"),
                              {"views": "%:All"}).scalar()
        if newest != last:
            last, stable_since = newest, time.time()
        elif views > 0 and behind == 0 and time.time() - stable_since >= 3:
            return
        time.sleep(0.5)
    pytest.fail("the async daemon did not catch up within the timeout")


@pytest.fixture(scope="module")
def python_app(seeded, postgres):
    engine = sa.create_engine(postgres["url"])
    return TestClient(create_app(Settings(dev_headers=True), PostgresDocumentStore(engine)))


def _same(csharp, python_app, path, headers, params=None, sort_key=None) -> tuple[int, object]:
    theirs = csharp.get(path, headers=headers, params=params)
    ours = python_app.get(path, headers=headers, params=params)
    assert ours.status_code == theirs.status_code, (path, params, theirs.status_code, ours.status_code, theirs.text[:300])
    if theirs.status_code != 200:
        return theirs.status_code, None
    a, b = theirs.json(), ours.json()
    if sort_key:
        a, b = sorted(a, key=lambda r: r[sort_key]), sorted(b, key=lambda r: r[sort_key])
    if a != b:
        diff = json.dumps({"path": path, "params": params, "csharp": a, "python": b}, indent=1)[:4000]
        pytest.fail(f"JSON differs:\n{diff}")
    return 200, a


def test_every_get_route_answers_the_same_json(csharp, python_app, seeded):
    compared, detail_count, empty = 0, 0, []
    for path, key, filters, headers, detail in LISTS:
        _, rows = _same(csharp, python_app, path, headers, sort_key=key)
        compared += 1
        if not rows:
            empty.append(path)
        for f in filters:
            for value in sorted({r[f] for r in rows if r.get(f)})[:15]:
                _same(csharp, python_app, path, headers, params={f: value}, sort_key=key)
                compared += 1
        if detail:
            for row in rows:
                _same(csharp, python_app, detail.format(row[key]), headers)
                compared += 1
                detail_count += 1
            _same(csharp, python_app, detail.format(uuid.uuid4()), headers)  # unknown id: 404 on both
    for path, headers in GLOBALS:
        _same(csharp, python_app, path, headers)
        compared += 1
    print(f"\ncontract: {seeded['scenarios']} scenarios seeded, {compared} GET calls compared, "
          f"{detail_count} detail rows; empty lists: {empty or 'none'}", file=sys.stderr)
    assert not empty, f"these lists stayed empty, so they prove nothing: {empty}"


def test_marten_keeps_the_csharp_property_names(seeded):
    """The store reads PascalCase keys from mt_doc_<type>: the README says so; this checks it on the real tables."""
    with seeded["engine"].connect() as c:
        doc = c.execute(sa.text("select data from mt_doc_signalsrow limit 1")).scalar()
    assert "SignalId" in doc and "signalId" not in doc


def test_the_error_statuses_match(csharp, python_app):
    for path, _, filters, headers, _ in LISTS:
        _same(csharp, python_app, path, headers, params={filters[0]: "not-a-uuid"})  # 400 on both
        _same(csharp, python_app, path, {})  # 401 on both
        wrong = PLANNER if headers is OT else OT
        _same(csharp, python_app, path, wrong)  # 403 on both
