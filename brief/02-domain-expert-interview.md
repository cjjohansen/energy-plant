# Domain expert interview (written as a story)

Clean room, course run emf-zh56e. The people are invented; the answers come from CJ's brief and
common practice at Nordic district heating and CHP plants. Where an answer is a product detail the
team decided, it is marked **Decided**; CJ can reverse it. Where only CJ or the customer can answer,
it is an **Open question** (also in the bead notes).

People:

- **Mette Holm**, control engineer at Søholm (OT). Keeps the tag list and the SCADA configuration.
- **Jonas Vestergaard**, maintenance planner (IT side). Plans the work orders in the ERP.
- **Ali Rahimi**, integration lead. Owns the broker in the DMZ.

## Flow A: tags and assets

**Where do the tags come from?**
Mette: "When I configure a tag in the SCADA, the historian picks it up. The historian can publish a
message for each tag it knows: the tag name, a description, the unit and the plant. Example:
`KV2.P03.VT301`, *DH pump 3 motor bearing vibration, drive end*, unit `mm/s`, plant `KV2`."

**And the assets?**
Jonas: "The ERP is the master of assets. When we register a piece of equipment it gets a number like
`10023417`, a name, a functional location like `KV2-FJV-P03` and an asset class (`PUMP`, `MOTOR`,
`VALVE`, `TURBINE`). The ERP can publish that. When we take equipment out of service, the ERP
publishes that it was decommissioned."

**Who maps a tag to an asset?**
Mette: "A control engineer. I pick the tag, I pick the asset, and I may write a note, for example
*sensor sits on the motor, not on the pump casing*. One tag belongs to one asset. One asset has many
tags: a pump has vibration, bearing temperature, current."

**Can a mapping change?**
Mette: "Yes. When we move a sensor or replace a pump, I map the tag to the new asset. Sometimes I
remove a mapping because the tag is a spare or the sensor was taken out; then I say why."
**Decided:** mapping a tag that is already mapped to another asset moves it; mapping it to the same
asset again is refused, so nobody records a change that changes nothing.

**Can you map to a decommissioned asset?**
Jonas: "No. That would send work to a pump that is not there."
**Decided:** a tag that is mapped to an asset that is decommissioned later keeps its mapping; the
mapping list shows the asset as decommissioned so Mette sees what to fix.

**Who else needs the mapping?**
Ali: "Every consumer that gets OT data: maintenance now, the time series later. They should not ask
the mapping service each time; the mapping service publishes each change."

## Flow B: alarms and findings to work requests

**What does an alarm look like?**
Mette: "The SCADA alarm system publishes an event per alarm that becomes active. It has its own event
id, the tag, the condition (`HI`, `HIHI`, `LO`, `LOLO`, `TRIP`), a priority from 1 (urgent) to 4,
the measured value and the limit with the unit, the alarm text and the time. Example: event
`SCADA-KV2-884213`, tag `KV2.P03.VT301`, condition `HIHI`, priority 1, value `11.2 mm/s`, limit
`9.0 mm/s`, text *DH pump 3 vibration very high*, at `2026-12-03T06:42:10Z`."

**And a condition monitoring finding?**
Jonas: "The vibration analyst runs a route every month. The tool publishes a finding with its own id,
the tag, a diagnosis code like `BRG-OUTER-RACE`, a diagnosis text, a severity zone from ISO 10816
(`B`, `C` or `D`) and a recommendation. Zone D is urgent, C is plan it soon, B is watch it."
**Decided:** zone D becomes priority 1, zone C priority 2, zone B priority 3.

**What should happen with an alarm?**
Jonas: "I want a work request in the ERP for the right asset, with the alarm text, the priority and
where it came from. The ERP makes a notification and then a work order and gives it a number like
`4100023451`."

**Duplicates?**
Jonas: "Two kinds. The broker may deliver the same message twice; that must never give two requests.
And the alarm chatters: `HIHI` on pump 3 comes and goes ten times in a night. As long as there is an
open request for the same tag and the same problem, a new alarm only adds to it. I want to see how
many times it happened."
**Decided:** the problem is the alarm condition (`HIHI`) or the diagnosis code (`BRG-OUTER-RACE`).
A request is open until the ERP closes its work order, declines it, or a planner withdraws it, or
the service gives up on it.

**What if the tag has no asset yet?**
Mette: "Then I have not mapped it. Put it aside where I can see it. When I have mapped the tag, I
press retry."

**What if the ERP does not answer?**
Ali: "The ERP integration is slow at night when the batch jobs run. If there is no answer in one
hour, send the same request again. After three sends, stop and show it as failed."
**Decided:** wait one hour after each send, send at most three times. The ERP must treat a second
send of the same request id as the same request (it deduplicates on our request id).

**What if the ERP declines?**
Jonas: "It declines when the asset is blocked or the functional location is wrong. It gives a reason
code and a text. I want to see it, fix it in the ERP, and press retry, or withdraw the request with
a reason."

**When is it over?**
Jonas: "When the ERP closes the work order, the ERP publishes that. Then the next alarm on the same
tag and problem gives a new request."

## Words (glossary)

| term | meaning | avoid |
| --- | --- | --- |
| tag | a named signal in the OT system, `KV2.P03.VT301` | point, sensor (a sensor can have several tags) |
| asset | a piece of equipment in the ERP's asset register, with an asset number | equipment id, object |
| mapping | the link from one tag to one asset | binding, connection |
| signal | an alarm or a condition monitoring finding that the service took in | event (an event is a stored fact) |
| problem code | the alarm condition or the diagnosis code; with the tag it is the dedup key | |
| work request | what the service asks the ERP to turn into a work order | ticket, notification (the ERP's word) |
| work order | the ERP's order for maintenance work, with its own number | job |
| parked signal | a signal that could not become a work request because its tag has no asset | dead letter (that is the broker's word) |
