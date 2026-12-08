# Lovable: prompt for the Strandvig Energi prototype

Spike `emf-bmh2k.2`: build a clickable prototype in Lovable from our contracts, then slice it back into Kairos and
Tessera. Lovable builds the screens only. The rules live in our tested backend (the C# app generated from the event
model), so the prototype must not invent its own tables or logic.

## Before you start

1. Create the Lovable project and connect **GitHub sync** to a new, separate repo (a private repo; not part of this example).
2. Attach these files to the project (Knowledge / attachments), all from `workspaces/energy-examples/run-000001/`:

| File | Why Lovable needs it |
|---|---|
| `contracts/openapi.json` | The only API it may use: paths, fields, roles, error answers |
| `model/strandvig.tessera.yml` | The screens per role, their words, row actions, refusal texts, show/hide rules |
| `model/strandvig.glossary.yml` | The business words to use in every label |
| `model/strandvig.kairos.yml` | Context only: events, commands, views, given/when/then. Do not re-implement it |

3. Paste the prompt below as the first message. Use the follow-up prompts one at a time after that.

---

## The prompt (paste as the first message)

```
Build a web app for Strandvig Energi, a Danish district heating company (invented). It joins the OT side
(SCADA alarms, historian tags) with the IT side (assets and maintenance work orders in the ERP).

STACK AND RULES
- React, TypeScript, Tailwind and shadcn/ui. Charts with shadcn Charts (Recharts). Map with MapLibre GL
  through react-map-gl (open tiles, no access token).
- Use ONLY the HTTP API described in the attached openapi.json. Do not use Supabase, do not create tables,
  do not store business data in the browser. Generate a typed client from openapi.json.
- The attached strandvig.kairos.yml is the event model. Read it to understand what each screen and button
  means and which refusals can happen. Do NOT re-implement its rules in the frontend: the API decides and
  answers with problem details (RFC 9457) when it refuses. Show the refusal text from strandvig.tessera.yml.
- Use the words of strandvig.glossary.yml in all labels and headings (tag, asset, functional location,
  signal, alarm, finding, parked signal, work request, work order, return to normal, decommissioned).
- Mock mode first: the API is not reachable yet. Put all API calls behind one client module with a
  setting VITE_API_URL. When it is empty, answer from realistic mock data built from the openapi.json
  examples (plants KV1 Strandvig Kraftvarmevaerk and KV2 Soeholm Kraftvarmevaerk, tags like
  KV2.P03.PT303, assets like 10023418, functional locations like KV2-FJV-P03). Later I set VITE_API_URL.

SIGN-IN (demo)
- A start page "Who are you?" with three people: Mette Holm, control engineer (role ot-engineer, tablet on
  the plant floor); Jonas Vestergaard, maintenance planner (role maintenance-planner, desktop, dense
  screens); Sofie Lund, asset manager (role asset-manager, desktop). Picking a person sends the headers
  X-Dev-User and X-Dev-Roles on every API call. No passwords.

SCREENS
Follow the surfaces and regions in strandvig.tessera.yml for each role. On top of those, build:
1. Plant overview (Jonas and Mette): a map of the plants and assets with pins coloured by status
   (open alarm red, open work request amber, normal grey), the functional location tree on the left,
   KPI tiles at the top (open work requests, backlog age, requests waiting for the ERP), and the
   active alarms list by severity. A returned-to-normal alarm stays visible as information.
2. Asset page: header (asset number, name, functional location, status), the timeline of everything
   that happened to the asset (newest first), each tag's latest value with a 24 hour trend chart that
   draws the alarm limits as reference lines, and the open work requests with their actions.
3. Tags (Mette): the tag list with map / unmap actions in a drawer; the list stays in view.
4. Signals and parked signals: triage, retry, dismiss, by role as the Tessera file says.
5. Work requests (Jonas): list and detail, withdraw and retry with a confirmation.

LOOK
- Calm, professional operations style in the spirit of ISA-101 high-performance HMI: greys for normal
  states, colour only for abnormal ones (alarm red, warning amber). Dense but readable tables for the
  planner, larger touch targets for the tablet screens. Light and dark mode.
- Every screen has a designed empty state and error state using the Tessera words.

Start with the sign-in page, the Plant overview and the Asset page. Tell me which openapi.json
operations each screen uses.
```

---

## Follow-up prompts (one at a time)

1. `Now build the Tags, Signals and Work requests screens from strandvig.tessera.yml, per role. Use the row actions and refusal texts it names.`
2. `Check every API call against openapi.json: paths, query parameters, request bodies, roles. List anything the screens need that the API does not offer, instead of inventing it.`
3. `Make the tablet screens for Mette work at 1024 x 768 and the planner screens at 1440 wide. Show me both.`
4. `Add a short README: how to set VITE_API_URL, how the mock data is built, and which screen uses which operation.`

## When it is done

- Tell Mission Control the repo name. The Cartographer reads that repo with git as the as-is
  source and slices it back into Kairos and Tessera (spike `emf-bmh2k.2`).
- To run it against the real API later, the backend has to be reachable from the internet (for example on Railway,
  in demo mode with test data). That publishes something, so it waits for your go.
