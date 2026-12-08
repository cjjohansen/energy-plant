# Constraints and givens

Course run emf-zh56e. These come from CJ. The company, its people and its stack wishes are made up for this example.

## Givens from CJ

1. **Published events across the IT/OT boundary, not commands.** OT publishes what happened
   (a tag configured, an alarm raised, a finding reported). IT publishes what happened (an asset
   registered, a work order created, declined or closed). The integration service publishes its own
   facts (a tag mapped, a work order requested). No side tells the other what to do. In Kairos this
   is a foreign context that `publishes`, a translation slice in our context, and a publication slice
   for what we send.
2. **A relational database is a given at the company.** The model stays stack-neutral: no tables, no queues, no
   language. How the events are stored (plain state with an outbox, or an event store) is a later
   decision (Phase 5, CJ's stack card).
3. **No home-made event store.** Also a Phase 5 matter; the model does not depend on it.
4. **RabbitMQ in the DMZ.** The channels go in the binding sidecar
   (`<model>.kairos.bindings.yml`), not in the model.
5. **Events first, with exhaustive fields.** Every event names every value the business would want to
   remember. Every slice has given/when/then tests with concrete data from Strandvig's plants.

## The company's stack (for phases 5 to 9, not for the model)

Strandvig Energi is made up, and so is its stack wish: a message broker in the DMZ, and Python for some of its own
tools beside the generated C# app. CJ decides on a card which stack builds phases 5 to 9 (emf-zh56e.6).

## Security and roles

- People sign in through the company's identity provider. The `sub` claim is a string.
- Roles: `ot-engineer` (control engineers: map tags, retry parked signals) and `maintenance-planner`
  (planners: see work requests, retry or withdraw failed ones).
- Nothing in this run writes to the plant. The OT side only publishes; the service only reads what OT
  publishes.

## Delivery

- The broker may deliver a message more than once and out of order between queues. Every
  translation must record nothing for a message it already handled.
- The ERP must accept the same work request id twice as one request (idempotent consumer on its
  side). The service sends again after one hour without an answer, at most three times.
- A message the service cannot read goes to the broker's dead-letter queue (infrastructure, not the
  model). A signal the service can read but cannot act on (no asset for its tag) is parked as a
  business fact that people see.

## Example data used everywhere

| kind | values |
| --- | --- |
| plants | `KV1` Strandvig Kraftvarmeværk, `KV2` Søholm Kraftvarmeværk |
| tags | `KV2.P03.VT301` DH pump 3 vibration (mm/s), `KV2.P03.TT302` DH pump 3 bearing temp (°C), `KV2.T01.PT101` turbine 1 inlet steam pressure (bar), `KV2.K01.TT205` boiler flue gas temp (°C), `KV1.P01.FT110` DH pump 1 flow (m³/h) |
| assets | `10023417` DH pump 3 motor (`KV2-FJV-P03-M`, `MOTOR`), `10023416` DH pump 3 (`KV2-FJV-P03`, `PUMP`), `10021002` steam turbine 1 (`KV2-TRB-T01`, `TURBINE`), `10020551` boiler 1 (`KV2-KDL-K01`, `BOILER`) |
| alarm | `SCADA-KV2-884213`, `KV2.P03.VT301`, `HIHI`, priority 1, 11.2 mm/s over 9.0 mm/s |
| finding | `CM-2026-0412`, `KV2.P03.VT301`, `BRG-OUTER-RACE`, zone `C` |
| work order | `4100023451` |
| people | Mette Holm (control engineer), Jonas Vestergaard (planner) |
