// The demo clock of the app (ADR-0151, emf-r3fhn): PUT /dev/clock moves the time that the app's decisions read for work
// with no request (a broker message, an automation, a wake-up). The app maps the route only in Development or with
// KAIROS_DEMO=1, so this works on a local run and on the Railway demo, never on a real deployment. Outside Development
// only the seed may move the clock (emf-kp4op): the app wants the header X-Demo-Clock-Token equal to its
// KAIROS_DEMO_CLOCK_TOKEN, so the seed sends the KAIROS_DEMO_CLOCK_TOKEN of its own environment (deploy/start.sh sets it
// for both). In Development the app needs no token.

/** The clock of the app at base, moved as the person who (the development headers; a secured host needs a caller). */
export function demoClock(base, who, token = process.env.KAIROS_DEMO_CLOCK_TOKEN) {
  const headers = { "Content-Type": "application/json", "X-Dev-User": who.id, "X-Dev-Roles": who.roles };
  if (token) headers["X-Demo-Clock-Token"] = token;
  async function put(now) {
    const res = await fetch(`${base}/dev/clock`, { method: "PUT", headers, body: JSON.stringify({ now }) });
    if (res.status === 404) throw new Error("PUT /dev/clock 404: the app has no demo clock; run it in Development or with KAIROS_DEMO=1");
    if (res.status === 403) throw new Error("PUT /dev/clock 403: outside Development the seed needs the app's KAIROS_DEMO_CLOCK_TOKEN in its own environment");
    if (!res.ok) throw new Error(`PUT /dev/clock ${res.status} ${await res.text()}`);
    return res.json();
  }
  return {
    /** The app's clock shows this time now (a Date or an ISO-8601 instant) and runs on from there. */
    moveTo: (at) => put(new Date(at).toISOString()),
    /** The app's clock is the real time again. */
    reset: () => put(null),
  };
}
