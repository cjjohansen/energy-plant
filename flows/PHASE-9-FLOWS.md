# Phase 9: the main flows end to end (energy IT/OT, emf-zh56e.12)

The Strandvig app ran live: the C# backend (Development host, `Kairos:Broker=true`) on its own Postgres and RabbitMQ,
and the generated web (vite) in front of it. The foreign systems (ERP, historian, SCADA, condition monitoring)
published their messages on the RabbitMQ exchanges of `model/strandvig.kairos.bindings.yml`. The three demo people
acted in the web with Playwright, or sent commands to the API with the development headers:

- Mette Holm, control engineer (`ot-engineer`)
- Jonas Vestergaard, maintenance planner (`maintenance-planner`)
- Sofie Lund, asset manager (`asset-manager`)

**Result: 50 steps, 46 pass, 4 fail. The 4 failures have 3 causes, each with a bead:**

| Cause | Steps | Bead |
|---|---|---|
| The model gives `MapTagToAsset` no scenario with an unmap, so its decider never sees the unmap and refuses to map a tag again to the asset it had before (409 AlreadyMappedToThisAsset). | A7 | Energy model: MapTagToAsset refuses to map a tag again to the asset it had before an unmap (emf-4217f) |
| The model gives `ParkUnmappedSignal` no scenario with a retry, so a parked signal that is retried while its tag still has no asset is not parked again. It stays 'waiting for triage' and is on no list. | D4 | Energy model: a parked signal retried while its tag still has no asset stays 'waiting for triage' forever (emf-aew5l) |
| The app sends no published message to the broker. TagMapped and TagMappingRemoved go to local queues only; WorkOrderRequested is not sent at all (fold tests are its proof, emf-46o3). The DMZ exchanges of the bindings file do not exist, so the ERP never learns of a work request. | A15, B2 | Factory: the app never sends its own published messages to the broker exchanges the bindings file names (emf-zi8b0) |

The other flows work end to end: mapping, unmapping and the asset manager's removal of a link to an asset out of
service; an alarm that opens a work request, a second alarm that joins it, the second and third sends, the give-up
after the third send, the planner's retry and withdraw, the ERP's work order, decline and close; an alarm that returns
to normal, shown as information without a change to the request; parking, dismissal and the retry of a parked signal
after its tag got an asset, by the control engineer and by the planner. Every role check (403) holds.

## How to run it again

```bash
# your own Postgres and RabbitMQ on agent ports (never the demo ones, docs/agent-ports.md)
podman run -d --name p9-pg -e POSTGRES_USER=kairos -e POSTGRES_PASSWORD=kairos -e POSTGRES_DB=strandvigintegration -p 15436:5432 postgres:17-alpine
podman run -d --name p9-rabbit -e RABBITMQ_DEFAULT_USER=kairos -e RABBITMQ_DEFAULT_PASS=kairos -p 15675:5672 -p 15676:15672 rabbitmq:4.4.0-management-alpine
# the app (from app/), Development host with the broker
ASPNETCORE_ENVIRONMENT=Development Kairos__Broker=true \
  ConnectionStrings__Marten="Host=localhost;Port=15436;Database=strandvigintegration;Username=kairos;Password=kairos" \
  ConnectionStrings__RabbitMq="amqp://kairos:kairos@127.0.0.1:15675/" \
  dotnet run --project src/StrandvigIntegration.csproj --no-launch-profile --urls http://localhost:15082
# the web (from app/web/)
VITE_API_URL=http://localhost:15082 npx vite --port 15175 --strictPort
# the flows (from flows/); Playwright from any folder with node_modules/playwright
node phase-9-flows.mjs --app http://localhost:15082 --web http://localhost:15175 \
  --rabbit http://kairos:kairos@localhost:15676 --pg p9-pg --out . --playwright <dir>
```

Exit 0: every step passed; 1: a step failed; 2: cannot run. It writes `results.json` and `shots/`. Run it once on an
empty database and a fresh broker.

**One test shortcut.** The send-again, third-send and give-up automations wake one hour after the last send. The
script moves the due time of the scheduled wake-up of one work request (Wolverine's durable inbox in Postgres) to now,
so the hour passes in seconds. The app's own code then runs as it would after an hour. Nothing else is written to the
database.

**Broker checks.** The script binds a queue of its own to `dmz.maintenance.requests` to stand in for the ERP. That
exchange does not exist (emf-zi8b0), so steps B2 and A15 fail and the "ERP queue" in the other rows is always empty.

## Observations (no failure)

- **Sofie's Unmap is on every mapped tag (A12).** Tessera offers the asset manager's Unmap on every mapped tag, as CJ
  accepted (card emf-zh56e.23); the server refuses a tag whose asset is in service (A14). The Tags list does not show
  which asset is out of service, so Sofie finds out only from the refusal.
- **The return to normal is behind the sideways scroll (C3).** The value is on the Work requests row, but at desktop
  width the column sits to the right of the visible table (screenshot 07). Known: DataTable columns behind a sideways
  scroll (emf-xb3pi).
- **An unmapped tag keeps its old asset in the Tags views.** With `mapped: false` the row still names the asset the
  link was removed from; the model says so on purpose.

## Steps

### 0. Setup

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| S1 | ERP publishes 7 assets, historian publishes 7 tags | foreign system (RabbitMQ) | broker | the Tags and Assets views list them all | PASS | 7 tags, 7 assets |  |

### A. Tag mapping

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| A1 | Tags to map lists every new tag | Mette (control engineer) | web | 7 tags on Tags to map, each with a Map button | PASS | 7 Map buttons | [01-mette-tags-to-map.png](shots/01-mette-tags-to-map.png) |
| A2 | Map KV2.P03.VT301 to asset 10023417 in the drawer | Mette (control engineer) | web | toast 'Map: done.'; the tag shows asset 10023417 | PASS | toast: Map: done.; view assetNumber 10023417 | [02-mette-map-drawer.png](shots/02-mette-map-drawer.png) |
| A3 | Map four more tags (PT303, VT201, PT101, TT110) | Mette (control engineer) | api | 201 each | PASS | 201, 201, 201, 201 |  |
| A4 | Map KV2.K01.TT205 to an asset of another plant (SH1) | Mette (control engineer) | web | refused in the drawer: the tag and the asset belong to different plants | PASS | alert: The tag and the asset belong to different plants. Pick an asset in the tag's plant. | [03-mette-map-refused-other-plant.png](shots/03-mette-map-refused-other-plant.png) |
| A5 | Map a tag to the same asset again | Mette (control engineer) | api | refused AlreadyMappedToThisAsset | PASS | 409 AlreadyMappedToThisAsset |  |
| A6 | Unmap KV2.T01.PT101 from the Tags list with a reason | Mette (control engineer) | web | toast 'Unmap: done.'; the web goes to Tags to map, which lists the tag | PASS | toast: Unmap: done.; url /tags/to-map; tag listed: true | [04-mette-after-unmap.png](shots/04-mette-after-unmap.png) |
| A7 | Map KV2.T01.PT101 again to the asset it had before the unmap | Mette (control engineer) | api | 201: the unmap ended the old link | **FAIL** (emf-4217f) | 409 AlreadyMappedToThisAsset |  |
| A8 | The planner tries to map a tag | Jonas (planner) | api | 403: mapping is the control engineer's task | PASS | 403 |  |
| A9 | The asset manager tries to map a tag | Sofie (asset manager) | api | 403 | PASS | 403 |  |
| A10 | ERP takes asset 10019876 (old pump 2 motor) out of service | foreign system (RabbitMQ) | broker | the asset manager's asset list shows it decommissioned | PASS | decommissioned: true |  |
| A11 | Map a tag to the decommissioned asset | Mette (control engineer) | api | refused AssetIsDecommissioned | PASS | 409 AssetIsDecommissioned |  |
| A12 | Sofie's Tags list offers Unmap on mapped tags | Sofie (asset manager) | web | an Unmap button on KV2.P02.VT201 (asset out of service); Tessera offers it on every mapped tag, so KV2.P03.VT301 has one too and the server refuses it (later step) | PASS | VT201: 1 Unmap button, VT301: 1 | [05-sofie-tags.png](shots/05-sofie-tags.png) |
| A13 | Sofie removes the mapping of KV2.P02.VT201 with a reason | Sofie (asset manager) | web | toast 'Unmap: done.'; the tag has no asset; the change list names the removal | PASS | toast: Unmap: done.; tag unmapped: true; 2 change rows for the tag | [06-sofie-after-unmap.png](shots/06-sofie-after-unmap.png) |
| A14 | Sofie tries to unmap a tag of an asset in service | Sofie (asset manager) | api | refused AssetInService | PASS | 409 AssetInService |  |
| A15 | The app publishes TagMapped and TagMappingRemoved for the DMZ on dmz.signal-mapping.events | the app, seen on the broker | broker | the exchange the bindings file names exists on the broker | **FAIL** (emf-zi8b0) | 404 |  |

### B. Alarm to work request

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| B1 | SCADA raises an alarm on KV2.P03.VT301 (mapped) | foreign system (RabbitMQ) | broker | the signal opens a work request, status 'waiting for the ERP', attempt 1 (the broker message has its own step) | PASS | signal: opened a work request; request: waiting for the ERP, attempt 1; ERP queue: 0 message(s), attempt none |  |
| B2 | The app publishes WorkOrderRequested (attempt 1) for the ERP on dmz.maintenance.requests | the app, seen on the broker | broker | one message on a queue bound to the exchange | **FAIL** (emf-zi8b0) | probe queue not bound: 404 {"error":"not_found","reason":"no exchange 'dmz.maintenance.requests' in vhost '/'"}; 0 message(s) on the probe queue |  |
| B3 | SCADA raises the same alarm again (chattering) | foreign system (RabbitMQ) | broker | the signal joins the open request; occurrences 2; no new request | PASS | 1 joined signal; occurrences 2; 1 request(s); 0 new message(s) |  |

### C. Alarm returned to normal

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| C1 | SCADA reports the first alarm returned to normal | foreign system (RabbitMQ) | broker | the signal and the request show the return time and value; status, attempt and occurrences do not change | PASS | request returnedToNormalAt 2026-11-27T11:40:04.315Z; signal returnedToNormalValue 5.9; status 'waiting for the ERP', attempt 1, occurrences 2 (before: 'waiting for the ERP', 1, 2); 0 message(s) |  |
| C2 | SCADA reports a return to normal for an alarm the app never saw | foreign system (RabbitMQ) | broker | ignored: no signal and no request changes | PASS | work request rows unchanged |  |
| C3 | Jonas sees the return to normal as information on Work requests and Signals | Jonas (planner) | web | a 'returned to normal' value on the row; the status stays 'waiting for the ERP' | PASS | row: 10023417 2 1 waiting for the ERP KV2-FJV-P03-M KV2.P03.VT301 HI 2 DH pump 3 motor vibration high Fri 27 Nov · 16:00 Fri 27 Nov · 12:40 | [07-jonas-work-requests-returned-to-normal.png](shots/07-jonas-work-requests-returned-to-normal.png) |

### B. Alarm to work request

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| B4 | No ERP answer within one hour: send again | test clock | broker | attempt 2 on the request (the broker message has its own step) | PASS | 1 wake-up(s) moved; status 'waiting for the ERP', attempt 2; ERP queue attempts [] |  |
| B5 | No ERP answer within one hour: send a third time | test clock | broker | attempt 3 on the request (the broker message has its own step) | PASS | 1 wake-up(s) moved; status 'waiting for the ERP', attempt 3; ERP queue attempts [] |  |
| B6 | No ERP answer within one hour of the third send: give up | test clock | broker | status 'no answer from the ERP'; the request is on Needs attention | PASS | 1 wake-up(s) moved; failed: true; on failed list: true; 0 message(s) |  |
| B7 | Jonas sees the failed request on Needs attention, with Retry and Withdraw | Jonas (planner) | web | the row of KV2.P03.VT301 with a Retry and a Withdraw button | PASS | Retry 1, Withdraw 1 | [09-jonas-needs-attention-failed.png](shots/09-jonas-needs-attention-failed.png) |
| B8 | The control engineer tries to retry the work request | Mette (control engineer) | api | 403: retrying a work request is the planner's task | PASS | 403 |  |
| B9 | Jonas retries the failed request | Jonas (planner) | web | toast 'Retry: done.'; status 'waiting for the ERP', attempt 1 | PASS | toast: true; waiting, attempt 1: true; ERP queue attempts [] | [10-confirm-retry-KV2.P03.VT301.png](shots/10-confirm-retry-KV2.P03.VT301.png) |
| B10 | Jonas retries the same request again | Jonas (planner) | api | refused WorkRequestNotFailed | PASS | 409 WorkRequestNotFailed |  |
| B11 | ERP creates a work order for the request | foreign system (RabbitMQ) | broker | status 'work order created', work order number 4000187233 | PASS | status 'work order created', work order 4000187233 |  |
| B12 | No send again after the work order (the wake-up of the retry finds no row) | test clock | broker | attempt stays 1 | PASS | attempt 1; 0 message(s) |  |
| B13 | ERP closes the work order | foreign system (RabbitMQ) | broker | status 'closed' | PASS | status 'closed' |  |
| B14 | A new alarm on the tag after the close opens a new request | foreign system (RabbitMQ) | broker | a second request for KV2.P03.VT301 | PASS | 2 request(s) for the tag |  |
| B15 | Alarm on KV2.P03.PT303, three sends with no answer | foreign system (RabbitMQ) | broker | status 'no answer from the ERP' | PASS | status 'no answer from the ERP' |  |
| B16 | The control engineer tries to withdraw it | Mette (control engineer) | api | 403 | PASS | 403 |  |
| B17 | Jonas withdraws the failed request with a reason | Jonas (planner) | web | toast 'Withdraw: done.'; status 'withdrawn'; the row leaves Needs attention | PASS | toast: Withdraw: done.; withdrawn: true; off the failed list: true | [11-jonas-withdraw-drawer.png](shots/11-jonas-withdraw-drawer.png) |
| B18 | Alarm on KV2.T01.TT110; the ERP declines the request | foreign system (RabbitMQ) | broker | status 'declined by the ERP' with the reason; the request is on Needs attention | PASS | declined: true; reason 'Functional location KV2-T01-LO is blocked for the turbine overhaul.'; on Needs attention: true |  |
| B19 | Jonas sees the declined request on Needs attention | Jonas (planner) | web | the row of KV2.T01.TT110 with Retry and Withdraw | PASS | Retry 1, Withdraw 1 | [12-jonas-needs-attention-declined.png](shots/12-jonas-needs-attention-declined.png) |
| B20 | Jonas withdraws the declined request | Jonas (planner) | api | 204 or 201; status 'withdrawn' | PASS | 204; withdrawn: true |  |

### D. Parked signal triage

| # | Step | Who | Via | Expected | Result | Actual | Screenshot |
|---|---|---|---|---|---|---|---|
| D1 | SCADA raises an alarm on KV2.K01.TT299 (no asset) | foreign system (RabbitMQ) | broker | the signal is parked: the tag has no asset; Mette's Parked signals and Jonas's Needs attention list it | PASS | outcome 'parked: the tag has no asset'; Mette's list: true; Jonas's list: true |  |
| D2 | Mette dismisses the spare input signal with a reason | Mette (control engineer) | web | toast 'Dismiss: done.'; outcome 'dismissed'; it leaves Parked signals | PASS | toast: Dismiss: done.; off the list: true; outcome 'dismissed' | [13-mette-dismiss-drawer.png](shots/13-mette-dismiss-drawer.png) |
| D3 | Mette dismisses the same signal again | Mette (control engineer) | api | refused SignalNotParked | PASS | 409 SignalNotParked |  |
| D4 | SCADA raises the spare input alarm again; Mette retries it while the tag still has no asset | Mette (control engineer) | web | toast 'Retry: done.'; triage parks the signal again (outcome 'parked: the tag has no asset'), so it stays on Parked signals | **FAIL** (emf-aew5l) | toast: true; parked again: false; outcomes [dismissed; waiting for triage] | [15-mette-parked-after-early-retry.png](shots/15-mette-parked-after-early-retry.png) |
| D5 | SCADA raises an alarm on KV2.K01.TT205 (no asset yet) | foreign system (RabbitMQ) | broker | parked | PASS | outcome 'parked: the tag has no asset' |  |
| D6 | Mette maps KV2.K01.TT205 to the flue gas fan, then retries | Mette (control engineer) | web | toast 'Retry: done.'; the signal opens a work request; it leaves Parked signals | PASS | map 201; toast: true; request opened: true; off parked list: true | [17-mette-parked-after-retry.png](shots/17-mette-parked-after-retry.png) |
| D7 | SCADA raises an alarm on KV2.P02.VT201 (its mapping was removed by Sofie) | foreign system (RabbitMQ) | broker | parked; Jonas's Needs attention lists it under parked signals | PASS | outcome 'parked: the tag has no asset'; on Jonas's list: true |  |
| D8 | Mette maps KV2.P02.VT201 to the new motor; Jonas retries the parked signal | Jonas (planner) | web | toast 'Retry: done.'; the signal opens a work request for asset 10031002 | PASS | map 201; toast: true; request asset 10031002 | [18-jonas-needs-attention-parked.png](shots/18-jonas-needs-attention-parked.png) |
| D9 | The control engineer tries the planner's retry | Mette (control engineer) | api | 403 | PASS | 403 |  |
| D10 | Condition monitoring reports a finding on KV2.P03.VT301 | foreign system (RabbitMQ) | broker | the finding is a signal of kind 'finding'; it joins or opens a request for its problem | PASS | finding signal outcome 'opened a work request' |  |
| D11 | Mette's and Jonas's screens at the end | Mette (control engineer) | web | screens load with the flow data | PASS | 3 screens captured | [22-jonas-work-requests-end.png](shots/22-jonas-work-requests-end.png) |

## Screenshots

All at 1280 x 800, full page, in `shots/`. Each row above links the one for its step; the others:
[08 Jonas's Signals with the return to normal](shots/08-jonas-signals-returned-to-normal.png),
[14 the Retry confirmation for the spare input](shots/14-confirm-retry-KV2.K01.TT299.png),
[16 the Retry confirmation for the flue gas tag](shots/16-confirm-retry-KV2.K01.TT205.png),
[19 Jonas's Retry confirmation for KV2.P02.VT201](shots/19-confirm-retry-KV2.P02.VT201.png),
[20 Mette's Tags at the end](shots/20-mette-tags-end.png),
[21 Mette's Signals at the end](shots/21-mette-signals-end.png).
