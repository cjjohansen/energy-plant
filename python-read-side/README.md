# Strandvig read side in Python (phase 8b)

A small Python web service that answers the same read questions as the C# app in `../app`. It reads the same
tables in the same Postgres database. It never writes: the C# app takes in the events and builds the views, and this
service only reads the views.

CJ's decision (card emf-zh56e.7): a read-side FastAPI over the Marten projections, with the same routes and answers
as the C# query endpoints, so that one test can compare both. Bead: emf-zh56e.16.

Who made what: the factory generated the C# app deterministically from templates (its endpoints, listeners, views
and tests); an LLM agent wrote its deciders, accepted only when the model's given/when/then tests pass. An LLM agent
also wrote this Python read side. It is stochastic work, but controlled: the contract test accepts it only when every
Python route answers the same JSON as the C# endpoint, and the OpenAPI match test checks it against the contract.

## The idea in one picture

```
  events in  -->  C# app (write side)  --appends-->  mt_events  --Marten daemon folds-->  mt_doc_*  (views, JSONB)
                                                                                            |       |
                                              C# GET /maintenance/signals  <----------------+       |
                                         Python GET /maintenance/signals  <-------------------------+
```

Marten (the C# event store library) keeps each view row as one JSON document in a table named
`mt_doc_<C# class name in lower case>`, for example `mt_doc_signalsrow`. The column `id` holds the row id (a uuid) and
the column `data` holds the row as JSONB. The JSON keys are the C# property names (`SignalId`, `TagName`); the HTTP
answers use camelCase (`signalId`, `tagName`). The Pydantic models do that renaming. The contract test checks both
facts on real tables.

## Folders

| path | what it is |
| --- | --- |
| `pyproject.toml`, `uv.lock` | the project and its exact dependency versions (FastAPI, SQLAlchemy 2, psycopg 3, Pydantic 2, PyJWT) |
| `src/strandvig_read/app.py` | `create_app()` builds the FastAPI app: settings, the store, one router per query slice; Uvicorn calls it in factory mode |
| `src/strandvig_read/slices/` | one file per query slice of the event model; each file holds the routes of that slice |
| `src/strandvig_read/models.py` | one Pydantic model per row schema in `../contracts/openapi.json` |
| `src/strandvig_read/store.py` | reads `mt_doc_*` with SQLAlchemy Core; the only file that knows SQL |
| `src/strandvig_read/auth.py` | who the caller is and whether they have the route's role |
| `src/strandvig_read/openapi_docs.py` | the security schemes in the served OpenAPI (the Authorize button on /docs) and the sign-in help |
| `src/strandvig_read/dev_signin.py` | Development only: the sign-in panel at the top of /docs and `POST /dev/token` |
| `src/strandvig_read/user_jwts.py` | Development only: reads the C# project's `dotnet user-jwts` key, issuer and audience |
| `src/strandvig_read/filters.py`, `problems.py` | the uuid filters and the error answers (problem details) |
| `tests/` | unit tests per slice (fake store), the OpenAPI match test, and the contract test against the C# app |

## Each route and its slice in the event model

The event model is `../model/strandvig.kairos.yml`. Each query slice there became one C# file
(`../app/src/<Context>/<Slice>/<Slice>.cs`) and one Python file here.

| route (GET) | view | query slice: Python file | role |
| --- | --- | --- | --- |
| `/signal-mapping/tags` (filters `tagId`, `assetId`) | Tags | OtTags: `slices/ot_tags.py` | ot-engineer |
| `/signal-mapping/mapped-asset-status` (`assetId`) | MappedAssetStatus | OtTags: `slices/ot_tags.py` | ot-engineer |
| `/signal-mapping/tag-detail/{tagId}` | TagDetail | OtTags: `slices/ot_tags.py` | ot-engineer |
| `/signal-mapping/tags-without-asset` (`tagId`) | TagsWithoutAsset | TagsWaitingForAnAsset: `slices/tags_waiting_for_an_asset.py` | ot-engineer |
| `/signal-mapping/assets` (`assetId`) | Assets | ItAssets: `slices/it_assets.py` | ot-engineer |
| `/signal-mapping/asset-detail/{assetId}` | AssetDetail | ItAssets: `slices/it_assets.py` | ot-engineer |
| `/maintenance/signals` (`signalId`) | Signals | MaintenanceSignals: `slices/maintenance_signals.py` | maintenance-planner |
| `/maintenance/signal-detail/{signalId}` | SignalDetail | MaintenanceSignals: `slices/maintenance_signals.py` | maintenance-planner |
| `/maintenance/parked-signals` (`signalId`) | ParkedSignals | ParkedSignalList: `slices/parked_signal_list.py` | ot-engineer |
| `/maintenance/work-request-rows` (`workRequestId`) | WorkRequestRows | WorkRequests: `slices/work_requests.py` | maintenance-planner |
| `/maintenance/work-request-detail/{workRequestId}` | WorkRequestDetail | WorkRequests: `slices/work_requests.py` | maintenance-planner |
| `/maintenance/failed-work-requests` (`workRequestId`) | FailedWorkRequests | NeedsAttention: `slices/needs_attention.py` | maintenance-planner |
| `/maintenance/parked-signals-for-planner` (`signalId`) | ParkedSignalsForPlanner | NeedsAttention: `slices/needs_attention.py` | maintenance-planner |
| `/signal-mapping/tags-for-asset-manager` (`tagId`, `assetId`) | TagsForAssetManager | AssetManagerTags: `slices/asset_manager_tags.py` | asset-manager |
| `/signal-mapping/mapped-asset-status-for-asset-manager` (`assetId`) | MappedAssetStatusForAssetManager | AssetManagerTags: `slices/asset_manager_tags.py` | asset-manager |
| `/signal-mapping/tag-detail-for-asset-manager/{tagId}` | TagDetailForAssetManager | AssetManagerTags: `slices/asset_manager_tags.py` | asset-manager |
| `/signal-mapping/tag-mapping-changes` (`changeId`, `tagId`) | TagMappingChanges | AssetManagerTags: `slices/asset_manager_tags.py` | asset-manager |
| `/signal-mapping/tags-without-asset-for-asset-manager` (`tagId`) | TagsWithoutAssetForAssetManager | AssetManagerTagsToMap: `slices/asset_manager_tags_to_map.py` | asset-manager |
| `/signal-mapping/assets-for-asset-manager` (`assetId`) | AssetsForAssetManager | AssetManagerAssets: `slices/asset_manager_assets.py` | asset-manager |
| `/signal-mapping/asset-detail-for-asset-manager/{assetId}` | AssetDetailForAssetManager | AssetManagerAssets: `slices/asset_manager_assets.py` | asset-manager |
| `/signal-mapping/assets-for-planner` (`assetId`) | AssetsForPlanner | PlannerAssets: `slices/planner_assets.py` | maintenance-planner |
| `/signal-mapping/asset-detail-for-planner/{assetId}` | AssetDetailForPlanner | PlannerAssets: `slices/planner_assets.py` | maintenance-planner |
| `/maintenance/signals-for-engineer` (`signalId`) | SignalsForEngineer | EngineerSignals: `slices/engineer_signals.py` | ot-engineer |
| `/maintenance/signal-detail-for-engineer/{signalId}` | SignalDetailForEngineer | EngineerSignals: `slices/engineer_signals.py` | ot-engineer |
| `/maintenance/failed-work-requests-for-engineer` (`workRequestId`) | FailedWorkRequestsForEngineer | EngineerNeedsAttention: `slices/engineer_needs_attention.py` | ot-engineer |
| `/signal-mapping/plants` (`plantId`) | Plants | PlantOverview: `slices/plant_overview.py` | maintenance-planner |
| `/signal-mapping/plant-detail/{plantId}` | PlantDetail | PlantOverview: `slices/plant_overview.py` | maintenance-planner |
| `/signal-mapping/asset-tree` (`assetId`) | AssetTree | PlantOverview: `slices/plant_overview.py` | maintenance-planner |
| `/signal-mapping/mapping-changes-of-assets` (`changeId`, `assetId`, `tagId`) | MappingChangesOfAssets | AssetMappingChanges: `slices/asset_mapping_changes.py` | maintenance-planner |
| `/maintenance/asset-work-request-steps` (`workRequestId`, `assetId`) | AssetWorkRequestSteps | AssetTimeline: `slices/asset_timeline.py` | maintenance-planner |
| `/maintenance/asset-signals` (`signalId`, `assetId`, `workRequestId`) | AssetSignals | AssetTimeline: `slices/asset_timeline.py` | maintenance-planner |
| `/maintenance/maintenance-counts` (no filter: a global view, one row) | MaintenanceCounts | MaintenanceKpis: `slices/maintenance_kpis.py` | maintenance-planner |
| `/maintenance/work-request-kpi-rows` (`workRequestId`, `assetId`) | WorkRequestKpiRows | MaintenanceKpis: `slices/maintenance_kpis.py` | maintenance-planner |
| `/measurements/tag-series` (`seriesId`) | TagSeries | TagTrends: `slices/tag_trends.py` | maintenance-planner |
| `/measurements/tag-series-detail/{seriesId}` | TagSeriesDetail | TagTrends: `slices/tag_trends.py` | maintenance-planner |
| `/measurements/tag-values` (`sampleId`, `seriesId`) | TagValues (with the limits of its series) | TagTrends: `slices/tag_trends.py` | maintenance-planner |
| `/maintenance/asset-alarm-status` (`assetId`) | AssetAlarmStatus | AssetAlarms: `slices/asset_alarms.py` | maintenance-planner |
| `/maintenance/asset-alarm-status-for-engineer` (`assetId`) | AssetAlarmStatusForEngineer | EngineerAssetAlarms: `slices/engineer_asset_alarms.py` | ot-engineer |
| `/signal-mapping/plants-for-engineer` (`plantId`) | PlantsForEngineer | EngineerPlantOverview: `slices/engineer_plant_overview.py` | ot-engineer |
| `/maintenance/asset-work-request-steps-for-engineer` (`workRequestId`, `assetId`) | AssetWorkRequestStepsForEngineer | EngineerAssetTimeline: `slices/engineer_asset_timeline.py` | ot-engineer |
| `/maintenance/asset-signals-for-engineer` (`signalId`, `assetId`, `workRequestId`) | AssetSignalsForEngineer | EngineerAssetTimeline: `slices/engineer_asset_timeline.py` | ot-engineer |
| `/signal-mapping/mapping-changes-of-assets-for-engineer` (`changeId`, `assetId`, `tagId`) | MappingChangesOfAssetsForEngineer | EngineerAssetMappingChanges: `slices/engineer_asset_mapping_changes.py` | ot-engineer |
| `/signal-mapping/asset-tree-for-asset-manager` (`assetId`) | AssetTreeForAssetManager | AssetManagerAssetTree: `slices/asset_manager_asset_tree.py` | asset-manager |
| `/maintenance/asset-work-request-steps-for-asset-manager` (`workRequestId`, `assetId`) | AssetWorkRequestStepsForAssetManager | AssetManagerAssetTimeline: `slices/asset_manager_asset_timeline.py` | asset-manager |
| `/maintenance/asset-signals-for-asset-manager` (`signalId`, `assetId`, `workRequestId`) | AssetSignalsForAssetManager | AssetManagerAssetTimeline: `slices/asset_manager_asset_timeline.py` | asset-manager |

45 GET routes in 25 query slices, for three roles. 11 (plant overview, asset timeline, KPIs, trends; emf-sf0gb,
emf-bmh2k.4) are the planner's; the last 9 (the asset alarm map and the role copies of the rich screens; emf-bmh2k.3)
are the planner's alarm map and the copies for the control engineer and the asset manager. MaintenanceCounts is a global view: its one row has the text id
`MaintenanceCounts` (`DocumentStore.load_key`), and before the first work request both apps answer a row of zeros,
not 404. Slices do not share views (CJ, card emf-zh56e.15): each role's screen
has its own copy of a view, with its own C# row class and so its own table (`mt_doc_assetsforplannerrow`). In
`models.py` such a copy subclasses the first model (`class AssetsForPlannerRow(AssetsRow)`), so the fields stay
the same.

The same rules as the C# app, on every route:

- A list answers every row, in no set order (this service sorts by id). Each filter is optional and must be a uuid;
  a filter that is not a uuid is 400 with problem details, never an unfiltered list.
- A single view answers one row, or 404 with no body when no row has the id.
- No caller is 401; a caller without the route's role is 403. Both with problem details and the C# texts.

## How to read one route

`slices/maintenance_signals.py`, the Signals list, in plain words:

```python
SIGNALS = View("SignalsRow", "SignalId")            # the C# class (so the table mt_doc_signalsrow) and its id key

router = APIRouter(dependencies=[Depends(require_role(MAINTENANCE_PLANNER))])   # every route here needs the role

@router.get("/maintenance/signals", operation_id="Signals", response_model=list[SignalsRow])
def signals(store: Store, signal_id: str | None = uuid_query("signalId")):     # ?signalId=... is optional
    rows = store.list(SIGNALS, filters(SignalId=("signalId", signal_id)))     # 400 if it is not a uuid
    return [SignalsRow.model_validate(r) for r in rows]                        # PascalCase in, camelCase out
```

## Run it

You need Python 3.12 and [uv](https://docs.astral.sh/uv/). From this folder:

```bash
uv sync                                     # once: makes .venv with the pinned versions
uv run pytest                               # unit tests and the OpenAPI match test (no database, about 2 s)
uv run pytest -m contract -s                # contract test: Postgres in a container + the C# app (about 40 s)
```

Against a running C# app (`dotnet run` in `../app/src`, Postgres on localhost:5432 as in its appsettings):

```bash
export APP_ENV=Development                  # PowerShell: $env:APP_ENV="Development"
uv run uvicorn strandvig_read.app:create_app --factory --port 5090
curl -H "X-Dev-User: me" -H "X-Dev-Roles: ot-engineer" http://127.0.0.1:5090/signal-mapping/tags
```

Uvicorn's factory mode (`--factory`) calls `create_app()` when the server starts. Importing `strandvig_read.app`
builds no app, so it needs no database and no environment. Open http://127.0.0.1:5090/docs for the generated API page.

### Sign in on the /docs page

In Development (or with `KAIROS_DEMO=1`) this is **demo mode**: no commands, no copy-paste.

- The page opens **already signed in as everyone** (Mette Holm with all three roles); a banner says "Demo mode: signed
  in as everyone. Production needs a token." Every "Try it out" call works at once.
- A call with **no sign-in at all** (no `X-Dev-User`, no `Authorization`) also counts as everyone, so curl, a notebook
  or a browser URL works with no headers: `curl http://127.0.0.1:5090/maintenance/work-request-rows`. A call that
  sends a token still needs a valid one (a bad token is 401). `READ_DEMO_ANONYMOUS=0` turns this off. The C# app has
  no such mode: it still needs the dev headers or a token.

The green panel at the top of the page:

1. **You are**: the selector switches who you are, at once, with `X-Dev-User` and `X-Dev-Roles` of that role's demo
   person (`../model/strandvig.kairos.seed.yml`, the same ids as the web's dev picker):

   | choice | person | user id |
   | --- | --- | --- |
   | everyone (the default) | Mette Holm, with all three roles | `27ca4098-6fc7-404a-8ed8-046de17e1095` |
   | `ot-engineer` | Mette Holm (control engineer) | `27ca4098-6fc7-404a-8ed8-046de17e1095` |
   | `maintenance-planner` | Jonas Vestergaard (planner) | `40728264-86b1-4bb9-8aed-169f391ef1d0` |
   | `asset-manager` | Sofie Lund (asset manager) | `5c77a972-08c2-45a8-8cfe-f18773953bf2` |

2. **Generate token** (for a real token, for example for the C# app) calls `POST /dev/token` (body `{"role": "<choice>"}`, `all` for all three roles). The panel shows a
   bearer JWT with **Copy** and **Use here** (authorizes Bearer on this page). The C# app accepts the same token:

   ```bash
   curl -H "Authorization: Bearer <token>" http://localhost:5080/maintenance/work-request-rows
   curl -H "Authorization: Bearer <token>" http://127.0.0.1:5090/maintenance/work-request-rows
   ```

   The token is signed with the key that `dotnet user-jwts` keeps for the C# project (its user secrets,
   `%APPDATA%\Microsoft\UserSecrets\kairos-strandvigintegration\secrets.json`), with the issuer and audience of
   `../app/src/appsettings.UserJwts.json`; `sub` is the person's id, the claim `roles` the role(s); valid 12 hours.
   With no key yet, the panel says so (409) and shows the one command that makes it, from `..` (the run folder):

   ```bash
   dotnet user-jwts create --project app/src --appsettings-file appsettings.UserJwts.json
   ```

   That command rewrites `app/src/appsettings.UserJwts.json` with CRLF line endings: do not commit that change.

In Development the read side reads that same key, issuer and audience itself to check bearer tokens, so a token from
`dotnet user-jwts create` or from the panel works with no environment variables. `READ_JWT_*` still work and are tried
first.

By hand: **Authorize** offers Bearer, X-Dev-User and X-Dev-Roles; the API description at the top of the page says what
to type. The page keeps your choice across a reload.

In Production nothing of this exists: the page is FastAPI's own Swagger UI (no panel, only Bearer, as the C# contract,
no sign-in help), every call needs a valid token (no sign-in is 401; the dev headers do not count), and
`POST /dev/token` answers 404.

### Settings (environment variables)

| variable | default | C# equivalent |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+psycopg://kairos:kairos@localhost:5432/strandvigintegration` | `ConnectionStrings:Marten` |
| `KAIROS_SCHEMA` | `public` | `Kairos:Schema` |
| `APP_ENV` or `ASPNETCORE_ENVIRONMENT` | `Production` | the environment; `Development` turns on the dev headers |
| `KAIROS_DEMO` | off | `KAIROS_DEMO=1`: the dev headers outside Development |
| `READ_JWT_SIGNING_KEYS` | none | the base64 keys of `dotnet user-jwts` (comma-separated) |
| `READ_JWT_ISSUER`, `READ_JWT_AUDIENCES` | none | `Authentication:Schemes:Bearer:ValidIssuer`, `ValidAudiences` |
| `KAIROS_ROLES_CLAIM` | `roles` | `Kairos:Auth:RolesClaim` |
| `READ_DEMO_ANONYMOUS` | on in Development | `0`: a call with no sign-in is 401 in Development too (it is always 401 in Production) |
| `READ_USER_JWTS_PROJECT` | `../app/src/StrandvigIntegration.csproj` | Development only: the C# project whose `dotnet user-jwts` key, issuer and audience are read |

## Sign-in

- **Development headers**: `X-Dev-User` (the user id) and `X-Dev-Roles` (roles, comma-separated), only in
  Development or with `KAIROS_DEMO=1`. The same as the C# app.
- **Bearer token**: an HS256 JWT signed with a shared key, as `dotnet user-jwts` makes them. Issuer, audience and
  expiry are checked; the roles come from the `roles` claim, the user from `sub`. The key, issuer and audiences come from
  `READ_JWT_*`, and in Development also from the C# project's `dotnet user-jwts` settings (`src/strandvig_read/user_jwts.py`).

## The tests

- `tests/test_<slice>.py`: one file per query slice. A fake store in memory holds documents as Marten stores them;
  each test calls a route and checks the JSON, the filters, the 400, 401, 403 and 404 answers.
- `tests/test_auth.py`: the development headers, valid and bad tokens, the problem texts.
- `tests/test_app.py`: importing the module builds no app; Uvicorn's factory mode builds it with no database.
- `tests/test_openapi_match.py`: this app's OpenAPI (Production) against `../contracts/openapi.json`: the same 45 GET
  operations, query parameters, security (Bearer only), row schemas, properties, nullable properties and uuid/date formats.
- `tests/test_openapi_docs.py`: the /docs page: in Development the schemes Bearer, X-Dev-User and X-Dev-Roles on every
  route, `persistAuthorization` and the sign-in help; in Production only Bearer.
- `tests/test_dev_signin.py`: the sign-in panel on /docs (Development only), `POST /dev/token` (a token for each role
  and for all three, accepted by this app; 409 with no key; 422 for an unknown role; 404 in Production), demo mode (no
  sign-in counts as everyone in Development, can be turned off, always 401 in Production), and reading the user-jwts
  key from a temporary project and user secrets folder.
- `tests/test_contract_csharp.py` (marker `contract`, not in the default run): starts Postgres with testcontainers
  (Docker or Podman; on Windows it finds the Podman machine pipe), builds a copy of `../app` in a temporary folder and
  starts it in Development, seeds the 105 scenarios the C# dev endpoint offers (the given events of the event model's tests) through the C# dev endpoint, waits for the
  Marten daemon, then calls every GET route on both apps and compares the JSON, and the status codes of a bad filter,
  no sign-in and a wrong role. Without a container engine it is skipped with the reason.

## What is left out

- **OIDC tokens**: the C# app also accepts tokens from an OIDC provider (`Authentication:Schemes:Bearer:Authority`,
  with discovery and JWKS keys). This service accepts only shared-key (HS256) tokens and the development headers.
- **The API key fallback** (`Kairos:ApiKey` in the C# app) is not here.
- **The 400 text**: the status and the problem-details shape match the C# app; the `detail` text is this service's
  own. The contract test compares the status of a 400, not its body.
- **Live views** (SignalR `/hubs/views`) and the `Kairos-Position` header are not here.
- **Commands** (the POST routes): they stay in the C# app. This is the read side only.
- The models are not generated from `openapi.json`: an LLM agent wrote them from it (25 small classes, 13 of them role copies), and
  `test_openapi_match.py` keeps them in line with the contract. If the model changes, regenerate the C# app and its `openapi.json`, then run that test: it
  names each property to add or remove.
