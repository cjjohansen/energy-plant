# Problem statement: Strandvig Energi, IT/OT integration

Written for the course run emf-zh56e (Phase 1, emf-zh56e.5), clean room. Source: CJ's own
brief and public knowledge of how district heating and combined heat and power
(CHP) plants run their control systems and their maintenance. No earlier course brief or model was
read. All names of companies, plants, tags, assets and people are invented.

## The business

**Strandvig Energi A/S** is a district heating company in Greater Copenhagen. It owns two plants:

| plant code | plant | what it does |
| --- | --- | --- |
| `KV1` | Strandvig Kraftvarmeværk | gas-fired CHP and peak boilers |
| `KV2` | Søholm Kraftvarmeværk | wood-chip CHP, one boiler, one steam turbine, four district heating pumps |

The control room runs both plants 24/7. A maintenance department of about 30 technicians and three
planners keeps the plants running. The plants are the **OT** side (operational technology). The
office systems are the **IT** side.

## The frame: ISA-95 and the Purdue model

| Purdue level | what lives there at Strandvig | side |
| --- | --- | --- |
| 0-1 | sensors and actuators: pressure, temperature, flow, vibration | OT |
| 2 | PLCs and the SCADA operator screens, the alarm system | OT |
| 3 | the historian (time series of every tag), condition monitoring (vibration analysis) | OT |
| DMZ | the message broker (RabbitMQ) and the integration service this run models | between |
| 4 | the ERP with its plant maintenance module (CMMS) and its asset register | IT |

Every signal in the plant has a **tag name** in the OT naming scheme, for example
`KV2.T01.PT101`: plant `KV2`, system `T01` (turbine 1), instrument `PT101` (pressure transmitter
101). Every physical thing that maintenance looks after has an **asset number** in the ERP, for
example `10023417` (the pump motor of district heating pump 3 at Søholm). The two naming schemes
were made by different people for different purposes, and nothing links them today.

## What hurts today

1. **Nobody knows which tag belongs to which asset.** The link lives in two Excel sheets and in the
   heads of two control engineers. When an alarm fires, the planner phones the control room to ask
   which pump it is.
2. **Alarms do not become work orders.** An operator who sees a high-vibration alarm on a pump
   writes an e-mail to maintenance. Some e-mails are lost; some alarms get three work orders from
   three operators on three shifts.
3. **Condition monitoring findings sit in a separate tool.** The vibration analyst reports a bearing
   that is wearing out, and the finding waits until someone copies it into the ERP.
4. **When the ERP is down or refuses a request, nobody notices.** There is no list of what failed.

## What we want

An integration service in the DMZ that keeps two kinds of fact and passes them on as **published
events**, never as commands from one side to the other (CJ: "Commands do not flow between systems
the way events do"):

- **Flow A, signal and asset mapping.** The OT side publishes the tags it has configured. The IT side
  publishes the assets it has registered. Control engineers map each tag to its asset in a web UI,
  and change the mapping when the plant changes. Every change is a fact others can use.
- **Flow B, alarms to maintenance.** The SCADA alarm system publishes alarms; the condition
  monitoring tool publishes findings. The service turns each one into a **work request** that it
  publishes to the ERP, which answers by publishing the work order it created, or why it declined.
  The service removes duplicates, sends again when the ERP does not answer, and keeps a place where
  people see what failed and can try again.

## Out of scope for this run

- Measurements and time series from the historian to IT (a later run).
- Plans and setpoints from IT down to OT. Nothing in this run writes to the plant.
- The ERP's own work order process: planning, spare parts, technicians' time. The ERP owns it; the
  service only hears that a work order was created, declined or closed.
- Alarm handling in the control room (acknowledge, shelve). The SCADA owns it.
