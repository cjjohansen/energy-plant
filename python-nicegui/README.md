# Strandvig in NiceGUI (phase 8c)

A second front end in Python 3.12 with [NiceGUI](https://nicegui.io), to show the same model in another stack. It shows the same screens as
the React web in `../app/web`, for the same three people, and it adds no logic of its own:

- **Reads** go to the Python read side (`../python-read-side`, phase 8b, FastAPI on port 5090).
- **Writes** (the commands: map a tag, remove a mapping, retry or dismiss a parked signal, retry or withdraw a work
  request) go to the C# app's Wolverine command endpoints (port 5080). The C# app decides; this app only sends.
- **Screens, words, row actions, recovery texts and show/hide** come from the Tessera file
  `../model/strandvig.tessera.yml`, read when the app starts. Change a word there and restart; there is no copy here.

NiceGUI runs the page code in Python on the server and draws Vue/Quasar elements in the browser, kept in sync over a
websocket. So every HTTP call happens in Python on the server: no CORS, no token in the browser, and one place for
the sign-in.

Bead: emf-zh56e.25. Who made what: an LLM agent wrote this app. It is stochastic work, but controlled: the tests
below run the pages on NiceGUI's simulated user, and two tests check every route the app calls against the committed
OpenAPI contracts of the C# app and the read side.

## Run the NiceGUI app

You need Python 3.12, [uv](https://docs.astral.sh/uv/), the C# app on http://localhost:5080 and the read side on
http://127.0.0.1:5090 in Development (see `../python-read-side/README.md`, "Run it"). From this folder:

```bash
uv run python -m strandvig_ui.main      # hot reload: a changed .py file, strandvig.tessera.yml or strandvig.theme.css restarts the app (UI_RELOAD=0 turns it off)
uv run strandvig-ui                     # the same app without hot reload
```

Open http://localhost:8080 and pick a person. The first run makes `.venv` with the pinned versions.

| variable | default | what |
| --- | --- | --- |
| `READ_SIDE_URL` | `http://127.0.0.1:5090` | the Python read side |
| `COMMAND_URL` | `http://localhost:5080` | the C# app's command endpoints |
| `UI_PORT` | `8080` | this app's port |
| `STRANDVIG_TESSERA` | `../model/strandvig.tessera.yml` | the Tessera file |
| `STRANDVIG_THEME` | `../model/strandvig.theme.css` | the theme file (the look of the Lovable prototype) |
| `STRANDVIG_THEME_MODE` | `dark` | `dark` (the Lovable look) or `light`: the block of the theme file to wear |

## Why a separate project, not mounted in the read side

NiceGUI 4.1 needs FastAPI 0.143 or newer; the read side pins FastAPI 0.115.6, and its OpenAPI match test and contract
test hold it to the C# contract. Mounting NiceGUI there (`ui.run_with(app)`) would change the read side's
dependencies and its served routes. A separate app keeps the read side as it is, and it is a common shape: a UI
service that calls an API.

## Sign-in: no tokens by hand

The header has a person picker: Mette Holm (control engineer, `ot-engineer`), Jonas Vestergaard (maintenance planner,
`maintenance-planner`) and Sofie Lund (asset manager, `asset-manager`), with the ids of the React web's dev picker.
For each person the app asks the read side for a token (`POST /dev/token`, Development only; `dev_signin.py` signs
it with the `dotnet user-jwts` key of the C# project, `user_jwts.py`). Both apps accept that token. When the read
side cannot make one (no user-jwts key yet: 409), the app sends the development headers `X-Dev-User` and
`X-Dev-Roles` instead; both apps accept them in Development. The header says which one is in use.

No call sends an `Idempotency-Key`: the C# OpenAPI (`/openapi/v1.json`) declares none on the command routes.

## The screens

Each person gets the screens of their persona's navigation in the Tessera file, at `/<person><path>`:

| person | screens (Tessera label, path) |
| --- | --- |
| Mette (`/mette`) | Tags `/tags`, Tags to map `/tags/to-map`, Assets `/assets`, Signals `/signals`, Parked signals `/parked-signals`, Needs attention `/needs-attention`, Asset alarms `/asset-alarms`, Plants `/plant-overview`, Asset timeline `/asset-timeline`, Mapping changes `/asset-timeline/mapping-changes` |
| Jonas (`/jonas`) | Plant overview `/plant-overview` (home), Asset alarms `/asset-alarms`, KPIs `/kpis`, Asset timeline `/asset-timeline`, Trends `/tag-trends`, Mapping changes `/asset-timeline/mapping-changes`, Assets `/assets`, Signals `/signals`, Work requests `/work-requests`, Needs attention `/needs-attention` |
| Sofie (`/sofie`) | Tags `/tags`, Tags to map `/tags/to-map`, Assets `/assets`, Asset tree `/asset-tree`, Asset timeline `/asset-timeline` |

How a screen is drawn from the Tessera file:

- A summary region (`role: region`, component `StatTiles`) is a row of tiles, one per field of the one row of a
  global view (the KPIs page: open and closed work requests, from `/maintenance/maintenance-counts`).
- A region with a rich component (`rich:` in the Tessera file, ADR-0142) draws it from its slots (`rich.py`):
  a **Map** (`ui.leaflet`, OpenStreetMap tiles) puts each row at `latitude`/`longitude` with its `label`, and colours
  the pin by `status` (ISA-101: red open alarm, amber open work request, grey normal); a **Tree** (`ui.tree`) places
  each row by its `path` (the functional location: KV2 > KV2-FJV > KV2-FJV-P03 > KV2-FJV-P03-M); a **Timeline** shows
  the rows newest first by its `sort` field; **KpiTile** regions are tiles; a **TrendChart** (`ui.echart`) draws
  `value` over `time` for the last 24 hours of each series (`?seriesId=`) with the `limits` as dashed lines (HIHI and
  LOLO red, HI and LO amber). A Map, Tree or Timeline sits over the region's table, so the row actions stay.
- **Plant overview and asset page** (`overview.py`). Tessera has one surface per screen (gap G7, bead emf-2tgiv), so
  two pages are put together by rules on the Tessera file, never by screen names. The person's home with a Map is
  the plant overview: KPI tiles (the KpiTile regions of the person's screens, plus the assets in alarm and the active
  alarms counted from the rows shown), one map with the plants (dashed squares) and the assets (coloured by the Map
  with a `status` slot), the asset tree with the same status dots, and the alarm overview: the Timeline view that has
  `returnedToNormalAt` and `problemCode`, active alarms by severity (HIHI/LOLO, HI/LO) and the alarms that returned
  to normal as information. The first screen of the person's menu with a Timeline on a view keyed by `assetId` is the
  asset page (`?asset=<assetId>`): a header (the first region of the person's screens with the asset's name: the
  status map, else the tree), a trend per tag of the asset, the open work requests, and one timeline of every
  Timeline region of the screen and the screens under its path (mapping changes), newest first. A click on a pin, a
  tree node, an alarm or an asset number opens it. Each person gets only the regions of their own menu: Mette has no
  KPI tiles and no trends, Sofie no trends.
- The model does not give three things yet, so the app does a small step and a bead asks for the real answer: the
  asset's tags for its trends are the tag names on its own timeline rows (TagSeries has no assetId, emf-d1rqp); the
  alarm severity is the problem code (no priority on AssetSignals, emf-fi5tv); a limit of 0 is not drawn, because
  the demo data answers 0.0 where the contract says null (emf-qznnk).
- **The look** (`theme.py`): `../model/strandvig.theme.css` is the theme of the Lovable prototype in the shadcn/ui
  token names (ADR-0143 format: `:root` light, `.dark` dark). Each page writes the tokens as CSS variables, maps them
  to Quasar's colours (`ui.colors`: primary, dark, dark-page, negative = alarm, warning, info = advisory, positive =
  ok) and loads IBM Plex Sans and Mono. Quasar wants hex colours, so oklch values become sRGB hex.

- Each list region (`role: main`) is a table. The columns are the title slot, the badges and the fields, in that
  order, without the hidden fields and the `on-demand` ones. Primary fields are bold. A screen with more than one
  list shows each under its view name.
- The title of a row opens the detail region (`role: complementary`) in a drawer, with every field, on-demand ones
  too, except those whose `show` condition does not hold (a tag's unmap reason shows only while the tag is not
  mapped; an alarm's measured value only on an alarm).
- The row actions are the tasks launched from that screen on that view. A task shows on a row only while its
  `show` condition, or its `offeredWhen`, holds for that row (Remove the mapping only on a mapped tag). A task button
  (`TaskButton`: Retry, Retry signal) sends at once. A task form (`TaskForm`: Map tag to asset, Remove the mapping,
  Dismiss signal, Withdraw work request) opens in the drawer with the inputs the row does not bind: a picker for an
  `EntityPicker` (the assets come from the Assets view) and a text box for a field.
- After a command: a refusal shows as a notification with the task's recovery words from the Tessera file (for
  example "The tag is already mapped to this asset. Nothing changed."), else the problem detail and the field errors
  of a 400. A success says so; the app then goes to the task's `afterSuccess` screen or reads the lists again. The
  lists also read again every 5 seconds, so the views' catch-up shows without a reload.

## Folders

| path | what it is |
| --- | --- |
| `pyproject.toml`, `uv.lock` | the project and its exact dependency versions (NiceGUI 4.1.0, httpx, PyYAML) |
| `src/strandvig_ui/main.py` | `uv run strandvig-ui`: reads the settings, registers the pages, starts NiceGUI |
| `src/strandvig_ui/tessera.py` | reads the Tessera file into screens, regions, rich components, tasks, launches and words |
| `src/strandvig_ui/rich.py` | the rich components: Map, Tree, KpiTile, Timeline, TrendChart |
| `src/strandvig_ui/overview.py` | which regions make up the plant overview and the asset page (gap G7) |
| `src/strandvig_ui/theme.py` | the theme file on NiceGUI: CSS variables, Quasar colours, fonts |
| `src/strandvig_ui/conditions.py` | the show/hide conditions (`view:V.field:f`, `not`, `is`, `isNot`, a list for "all") |
| `src/strandvig_ui/pages.py` | the NiceGUI pages: the person picker and one page per screen |
| `src/strandvig_ui/clients.py` | the read side and C# clients (httpx), the sign-in, problem details as `Problem` |
| `src/strandvig_ui/people.py` | Mette, Jonas and Sofie: persona, role and user id |
| `tests/` | the pages on NiceGUI's simulated user, the Tessera reading, the clients |

## The tests

```bash
uv run pytest            # 70 tests, no browser, no server, about 13 s
```

- `tests/test_rich_pages.py`: the plant overview (KPI tiles, pin colours, the tree, the alarm overview, a click opens
  the asset page), the asset page (header, timeline newest first, open work requests, the trend with its limit
  lines, the picker), the trends page, and Mette's and Sofie's rich screens.
- `tests/test_overview.py`: the regions of the plant overview and the asset page per person; two assets at one place.
- `tests/test_theme.py`: the theme file's tokens, the Lovable dark block, oklch to hex, the Quasar colours, the rich
  slots of the Tessera file.
- `tests/test_pages.py`: NiceGUI's `user` fixture (a simulated user, no browser) with a fake read side and a faked
  C# client. A read screen shows its rows and the Tessera words; Remove the mapping shows only on a mapped tag; the
  detail hides the unmap reason while the tag is mapped; Retry sends the command and the row leaves the list; a
  refusal shows the recovery words; a validation error names the field; a form picks the asset from the Assets view;
  the person picker opens the person's home screen.
- `tests/test_tessera.py`: the navigation per persona, the regions and row actions of a screen, a task's words and
  recovery texts, the conditions, and every route against `../app/openapi.json` (each task route is a C# POST) and
  `../contracts/openapi.json` (each list and detail route is a read side GET).
- `tests/test_clients.py`: the token from `/dev/token` and the fallback to the development headers, a 409 and a 400
  as `Problem`, a read 404 as no row, a side that does not answer.

## What is left out

- **Live views over SignalR** (`/hubs/views`): the app reads the lists again every 5 seconds instead, and draws the
  page again only when a read changed (bead emf-fiun9).
- **Retry and Withdraw on the asset page**: its open work requests link to the screen with those buttons (emf-pk582).
- **Filters and sorting** of the lists: each list shows every row in the read side's order.
- **Production sign-in** (OIDC): the app uses the development token or headers only.
- **The `filter` key and `hasRow`/`noRow` conditions** of Tessera: the Strandvig file uses none of them.
