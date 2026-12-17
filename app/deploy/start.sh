#!/bin/sh
# Starts the energy API when RabbitMQ answers (wait-broker.mjs), then seeds the database once when it is empty
# (seed-once.mjs, in the background). A failed seed is logged; the API keeps running. The container ends when the API
# ends, so Railway restarts a failed start. SIGTERM and SIGINT go to the API, so Railway can stop the container cleanly.
# Only the seed may move the app's demo clock (emf-kp4op): the API and the seed share the token KAIROS_DEMO_CLOCK_TOKEN,
# a new random value at each start unless the service sets one. A visitor does not know it, so X-Demo-Now and
# PUT /dev/clock from a visitor get 403.
# The plant simulator (ep-5w0, deploy/simulator.mjs): on the demo (KAIROS_DEMO=1, with KAIROS_SEED_RABBIT) it takes the
# public port and passes every request that is not /simulator to the API, which then listens on KAIROS_API_PORT (8081)
# inside the container. KAIROS_SIMULATOR=0 turns it off: then the API takes the public port, as before. With the
# simulator, the container also ends when the simulator ends, because the public port then has no listener.
if [ -z "${KAIROS_DEMO_CLOCK_TOKEN:-}" ]; then
  KAIROS_DEMO_CLOCK_TOKEN=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("hex"))') || exit 1
fi
export KAIROS_DEMO_CLOCK_TOKEN
node /app/deploy/wait-broker.mjs || exit 1

public_port=${PORT:-8080}
simulator=""
if [ "${KAIROS_DEMO:-}" = "1" ] && [ -n "${KAIROS_SEED_RABBIT:-}" ] && [ "${KAIROS_SIMULATOR:-1}" != "0" ]; then
  api_port=${KAIROS_API_PORT:-8081}
  PORT=$api_port dotnet /app/StrandvigIntegration.dll &
  app=$!
  PORT=$public_port KAIROS_SIMULATOR_API="http://127.0.0.1:$api_port" node /app/deploy/simulator.mjs &
  simulator=$!
else
  api_port=$public_port
  dotnet /app/StrandvigIntegration.dll &
  app=$!
fi
stopping=""
trap 'stopping=1; kill -TERM "$app" $simulator 2>/dev/null' TERM INT
(node /app/deploy/seed-once.mjs "http://127.0.0.1:$api_port" || echo "seed-once: failed; the API keeps running") &

if [ -z "$simulator" ]; then
  wait "$app"
  status=$?
  # A signal ends the first wait early; wait again for the API to stop.
  if kill -0 "$app" 2>/dev/null; then wait "$app"; status=$?; fi
  exit "$status"
fi
# With the simulator: sh has no "wait for either one", so look every two seconds; when one ends, stop the other.
while kill -0 "$app" 2>/dev/null && kill -0 "$simulator" 2>/dev/null; do sleep 2; done
kill -TERM "$app" "$simulator" 2>/dev/null
wait "$app"
status=$?
wait "$simulator" 2>/dev/null
# Not stopped by a signal: the API or the simulator ended by itself, so end with a failure and Railway restarts it.
if [ -z "$stopping" ] && [ "$status" -eq 0 ]; then status=1; fi
exit "$status"
