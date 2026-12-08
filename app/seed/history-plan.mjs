// The plan of six weeks of maintenance history for the energy seed (emf-r3fhn): which alarm opens a work request when,
// and when the ERP makes, closes or declines its work order. Pure: no app, no broker. history.mjs plays it.
// The same plan on each run for one `now` (a fixed pseudo-random sequence), so the demo looks the same after a reseed.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// The history tags: their own tags, on assets the morning of seed.mjs does not use, so a history request never joins a
// morning alarm and the alarm map check of seed.mjs stays as it is. A tag and its asset are in one plant (SIG-009).
// [tagName, tagDescription, unit, plantCode, assetNumber, limit, [condition, priority, measured, text]]
export const historyTags = [
  ["KV2.P02.VT211", "DH pump 2 motor (2026) bearing vibration", "mm/s", "KV2", "10031002", { hiLimit: 7.1, hiHiLimit: 9.0 }, ["HI", 2, 7.6, "DH pump 2 motor vibration high"]],
  ["KV2.P02.TT212", "DH pump 2 motor (2026) winding temperature", "°C", "KV2", "10031002", { hiLimit: 110 }, ["HI", 3, 114, "DH pump 2 motor winding temperature high"]],
  ["KV2.K01.PT210", "Boiler 1 drum pressure", "bar", "KV2", "10017701", { hiLimit: 92, hiHiLimit: 96 }, ["HIHI", 1, 96.8, "Boiler 1 drum pressure very high"]],
  ["KV2.K01.TT211", "Boiler 1 superheater outlet temperature", "°C", "KV2", "10017701", { hiLimit: 540 }, ["HI", 2, 547, "Boiler 1 superheater temperature high"]],
  ["KV1.K02.TT220", "Boiler 2 flue gas temperature", "°C", "KV1", "10011001", { hiLimit: 190 }, ["HI", 3, 196, "Boiler 2 flue gas temperature high"]],
  ["KV1.K02.PT221", "Boiler 2 feed water pressure", "bar", "KV1", "10011001", { loLimit: 105 }, ["LO", 2, 101, "Boiler 2 feed water pressure low"]],
  ["KV1.K02.VT222", "Feed water pump 2 bearing vibration", "mm/s", "KV1", "10011020", { hiLimit: 6.3 }, ["HI", 2, 6.9, "Feed water pump 2 vibration high"]],
  ["KV1.K02.TT223", "Feed water pump 2 bearing temperature", "°C", "KV1", "10011020", { hiLimit: 85 }, ["HI", 3, 88, "Feed water pump 2 bearing temperature high"]],
  ["KV1.P01.VT111", "DH main pump 1 bearing vibration", "mm/s", "KV1", "10011110", { hiLimit: 7.1, hiHiLimit: 9.0 }, ["HIHI", 1, 9.4, "DH main pump 1 vibration very high"]],
  ["KV1.P01.PT112", "DH main pump 1 discharge pressure", "bar", "KV1", "10011110", { loLimit: 5.0 }, ["LO", 3, 4.6, "DH main pump 1 discharge pressure low"]],
  ["SH1.HX1.TT401", "Heat exchanger HX1 secondary outlet temperature", "°C", "SH1", "20004410", { loLimit: 70 }, ["LO", 3, 66, "HX1 outlet temperature low"]],
  ["SH1.HX1.PT402", "Heat exchanger HX1 differential pressure", "bar", "SH1", "20004410", { hiLimit: 1.2 }, ["HI", 2, 1.4, "HX1 differential pressure high"]],
  ["SH1.C01.VT403", "Circulation pump C1 vibration", "mm/s", "SH1", "20004420", { hiLimit: 7.1 }, ["HI", 2, 7.5, "Circulation pump C1 vibration high"]],
  ["SH1.C01.TT404", "Circulation pump C1 motor temperature", "°C", "SH1", "20004420", { hiLimit: 105 }, ["HI", 3, 108, "Circulation pump C1 motor temperature high"]],
  ["SH2.K01.TT501", "Peak load boiler 1 flue gas temperature", "°C", "SH2", "20007701", { hiLimit: 210, hiHiLimit: 230 }, ["HIHI", 1, 233, "Peak load boiler 1 flue gas temperature very high"]],
  ["SH2.K01.PT502", "Peak load boiler 1 burner gas pressure", "bar", "SH2", "20007701", { loLimit: 0.3 }, ["LO", 2, 0.26, "Peak load boiler 1 gas pressure low"]],
];

/** A fixed pseudo-random sequence in [0, 1) (mulberry32). */
function sequence(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The work requests of the `days` days before `now`, oldest first. Each has the tag that raises its alarm, the time it
 * opens (openAt), and its fate: `declinedAt`, or `workOrderAt` and then `closedAt` (missing: still open now, the
 * backlog). A tag has at most one request open at a time, so each alarm opens a request (MNT-009) and none joins one.
 * Weekdays have one to three requests, a weekend day none or one, in daytime (06:00 to 18:00 UTC).
 */
export function planHistory(now, { days = 42, seed = 20261130 } = {}) {
  const random = sequence(seed);
  const today = Math.floor(now / DAY) * DAY;
  const freeAt = new Map(historyTags.map(([tagName]) => [tagName, 0]));
  const requests = [];
  for (let d = days; d >= 1; d--) {
    const day = today - d * DAY;
    const weekday = new Date(day).getUTCDay() % 6 !== 0;
    const count = weekday ? 1 + (random() < 0.55 ? 1 : 0) + (random() < 0.2 ? 1 : 0) : random() < 0.4 ? 1 : 0;
    const times = Array.from({ length: count }, () => day + 6 * HOUR + Math.floor(random() * 12 * HOUR)).sort((a, b) => a - b);
    for (const openAt of times) {
      const free = historyTags.filter(([tagName]) => freeAt.get(tagName) <= openAt);
      if (free.length === 0) continue;
      const tag = free[Math.floor(random() * free.length)];
      const request = { tag, openAt, raisedAt: openAt - (1 + Math.floor(random() * 3)) * MINUTE, returnedAt: openAt + (20 + Math.floor(random() * 100)) * MINUTE };
      const fate = random();
      if (fate < 0.08) request.declinedAt = openAt + (15 + Math.floor(random() * 35)) * MINUTE;
      else {
        request.workOrderAt = openAt + (12 + Math.floor(random() * 46)) * MINUTE;
        // One in eight stays in the backlog; the others close after a few hours to about nine days.
        const closeAt = request.workOrderAt + Math.floor((0.15 + random() ** 2 * 9) * DAY);
        if (fate >= 0.2 && closeAt < now - HOUR) request.closedAt = closeAt;
      }
      freeAt.set(tag[0], request.declinedAt ?? request.closedAt ?? Infinity);
      requests.push(request);
    }
  }
  return requests;
}

/** The steps of the plan in time order: open, return to normal, work order, close, decline. */
export function historySteps(requests) {
  return requests
    .flatMap((request) => [
      { at: request.openAt, kind: "open", request },
      { at: request.returnedAt, kind: "return", request },
      ...(request.declinedAt ? [{ at: request.declinedAt, kind: "decline", request }] : []),
      ...(request.workOrderAt ? [{ at: request.workOrderAt, kind: "workOrder", request }] : []),
      ...(request.closedAt ? [{ at: request.closedAt, kind: "close", request }] : []),
    ])
    .sort((a, b) => a.at - b.at);
}

/**
 * Is the history in the app already (emf-u55r9)? tagNames: the tag names of GET /signal-mapping/tags. The marker is the
 * history tags: the history step configures all 16 first. "missing": none exists, so the history can run; "present":
 * all exist; "partial": some exist, a history step stopped early. A history step is not repeated on "present" or
 * "partial", because the app would take its alarms and work orders a second time.
 */
export function historyState(tagNames) {
  const names = new Set(tagNames);
  const found = historyTags.filter(([tagName]) => names.has(tagName)).length;
  return { state: found === 0 ? "missing" : found === historyTags.length ? "present" : "partial", found, total: historyTags.length };
}
