#!/bin/sh
# Starts the energy API when RabbitMQ answers (wait-broker.mjs), then seeds the database once when it is empty
# (seed-once.mjs, in the background). A failed seed is logged; the API keeps running. The container ends when the API
# ends, so Railway restarts a failed start. SIGTERM and SIGINT go to the API, so Railway can stop the container cleanly.
# Only the seed may move the app's demo clock (emf-kp4op): the API and the seed share the token KAIROS_DEMO_CLOCK_TOKEN,
# a new random value at each start unless the service sets one. A visitor does not know it, so X-Demo-Now and
# PUT /dev/clock from a visitor get 403.
if [ -z "${KAIROS_DEMO_CLOCK_TOKEN:-}" ]; then
  KAIROS_DEMO_CLOCK_TOKEN=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("hex"))') || exit 1
fi
export KAIROS_DEMO_CLOCK_TOKEN
node /app/deploy/wait-broker.mjs || exit 1
dotnet /app/StrandvigIntegration.dll &
app=$!
trap 'kill -TERM "$app" 2>/dev/null' TERM INT
(node /app/deploy/seed-once.mjs "http://127.0.0.1:${PORT:-8080}" || echo "seed-once: failed; the API keeps running") &
wait "$app"
status=$?
# A signal ends the first wait early; wait again for the API to stop.
if kill -0 "$app" 2>/dev/null; then wait "$app"; status=$?; fi
exit "$status"
