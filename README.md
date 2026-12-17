# Energy plant: the Strandvig IT/OT integration example

This repo holds an example app for a made-up district-heating company, Strandvig Energi. The Galaxitech factory, a
private tool, generated the app from a Kairos event model; `factory.pin` records the factory version that it used. The
example is the Strandvig integration service: it sits between the OT systems of a heat and power plant (historian,
SCADA, condition monitoring) and the IT systems (ERP), maps tags to assets, triages signals and opens work requests.
All companies, plants, people and data in this repo are invented.

## What runs from this repo

The generated code is committed, so you need no factory to build, test or run anything here:

- the app in `app/`, with its web front end and its seed;
- the model in `model/`: plain YAML that you can read, with the committed board `model/strandvig.board.html`;
- the Python apps in `python-read-side/` and `python-nicegui/`.

Only regenerating the app from the model, validating the model and rendering its board need the factory. Two scripts
also need it, because they load `yaml` (and `ajv`) from a factory checkout (`$FACTORY_DIR`, else `./factory`):
`contracts/make-contracts.mjs` and `lovable/slice/slice-from-surfaces.mjs`. Their outputs are committed.

## Folders

| path | what it is |
| --- | --- |
| `factory.pin` | the factory version (a commit sha) that generated `app/` |
| `model/` | the Kairos model (`strandvig.kairos.yml`) and its sidecars (bindings, intent, seed, assets), the Tessera file (`strandvig.tessera.yml`), the glossary, the theme and the board (`strandvig.board.html`) |
| `app/` | the C# app the factory generated from the model, with its web front end in `app/web` (lock key `web` in `app/kairos.lock.json`); deciders and `present.ts` files are hand-written inside the generated frame |
| `app/seed/` | the seed script for a running app (hand-written) |
| `app/deploy/` | the Railway image (hand-written Dockerfile, start and seed-once scripts) and the plant simulator page of the demo |
| `app/web-shots/` | screenshots of every screen, phone and desktop |
| `contracts/` | the AsyncAPI document and JSON Schemas of the published messages (`make-contracts.mjs`), and the app's OpenAPI document |
| `python-read-side/` | a FastAPI read side over the same Postgres views as the C# app |
| `python-nicegui/` | a NiceGUI front end: reads from the Python read side, sends commands to the C# app |
| `python-converter/` | the plan for a Python converter (no code yet) |
| `lovable/` | the Lovable prototype reference: prompt, comparison shots, and the as-is slicing spike. The prototype screens were built in Lovable. |
| `brief/` | the problem statement, the domain expert interview, constraints, mockups |
| `review/`, `explainers/`, `flows/`, `ux/` | the course run's reviews, phase explainers, user flows and wireframes (history) |

## Run the app

You need the .NET 11 SDK, Node 20+ and Docker or Podman.

```bash
cd app && docker compose up -d                   # Postgres on 5432, RabbitMQ on 5672 (management UI on 15672)
cd app/src && Kairos__Broker=true dotnet run     # the API on http://localhost:5080 (Development); the broker is needed for the seed
cd app/web && npm install && npm run dev         # the web on http://localhost:5173
```

## Seed

Once, on an empty database and a fresh broker, with the app running with `Kairos__Broker=true`:

```bash
node app/seed/seed.mjs [http://localhost:5080] [--rabbit http://kairos:kairos@localhost:15672] [--ids ids.json]
```

The seed sends the foreign systems' messages through RabbitMQ and the people's commands to the app; it writes no
event directly. It also plays six weeks of history with the app's demo clock. Usage and options are in the head of
`app/seed/seed.mjs`.

## The Python apps

- `python-read-side/`: the read side (FastAPI, port 5090). How to run and test it: `python-read-side/README.md`.
- `python-nicegui/`: the NiceGUI front end (port 8080); it needs the C# app and the read side. See
  `python-nicegui/README.md`.

Both use Python 3.12 and [uv](https://docs.astral.sh/uv/) (`uv sync`, `uv run pytest`).

## Deploy

The app runs on Railway as the energy demo: project `galaxitech-energy-demo`, with three services. This needs no
factory checkout.

- `energy`: one container from `app/deploy/Dockerfile` (hand-written; build context `app/`). The API serves the built
  web from the same origin. The generated `app/Dockerfile` builds the API only and stays as the factory writes it.
- `Postgres`: Railway's Postgres. The API reads it from `DATABASE_URL`.
- `rabbitmq`: the image `rabbitmq:4.4.0-management-alpine` (the version of `app/docker-compose.yml`). The app takes the
  foreign systems' messages from RabbitMQ; `deploy/Dockerfile` sets `Kairos__Broker=true`.

Demo sign-in, no real accounts: with `KAIROS_DEMO=1` the server takes the headers `X-Dev-User` and `X-Dev-Roles`, and
the web (built with `VITE_DEMO=1`) shows a picker of the demo users. Use made-up data only: any visitor can act as any
user. The seed is a story about invented plants and holds no customer data.

At start, `deploy/start.sh` runs `deploy/wait-broker.mjs` (it waits up to 180 seconds for RabbitMQ), starts the API
and runs `deploy/seed-once.mjs` beside it. That script seeds only an empty database (about seven minutes, with six
weeks of history), and adds the history to a database seeded before the history existed. Only the seed moves the demo
clock: `start.sh` makes a random `KAIROS_DEMO_CLOCK_TOKEN` at each start, so a visitor's clock change gets 403. Set
that variable on the service only to seed from outside the container, and then treat it as a secret.

Set up once, from the repo root, logged in to the Railway CLI (`railway whoami`):

```bash
railway init -n galaxitech-energy-demo
railway add --database postgres
railway add --service rabbitmq --image rabbitmq:4.4.0-management-alpine \
  --variables 'RABBITMQ_DEFAULT_USER=kairos' \
  --variables "RABBITMQ_DEFAULT_PASS=$(openssl rand -hex 16)"
railway add --service energy \
  --variables 'RAILWAY_DOCKERFILE_PATH=deploy/Dockerfile' \
  --variables 'DATABASE_URL=${{Postgres.DATABASE_URL}}' \
  --variables 'ConnectionStrings__RabbitMq=amqp://${{rabbitmq.RABBITMQ_DEFAULT_USER}}:${{rabbitmq.RABBITMQ_DEFAULT_PASS}}@${{rabbitmq.RAILWAY_PRIVATE_DOMAIN}}:5672/' \
  --variables 'KAIROS_SEED_RABBIT=http://${{rabbitmq.RABBITMQ_DEFAULT_USER}}:${{rabbitmq.RABBITMQ_DEFAULT_PASS}}@${{rabbitmq.RAILWAY_PRIVATE_DOMAIN}}:15672' \
  --variables 'KAIROS_DEMO=1' \
  --variables 'Kairos__AllowStubAdapters=true' \
  --variables 'PORT=8080'
railway up app --path-as-root --service energy --ci
railway domain --service energy --port 8080      # prints the public URL
```

In Git Bash on Windows, prefix a CLI call that sets a value starting with `/` with `MSYS_NO_PATHCONV=1`. To deploy on
every merge to main, connect the `energy` service to this repo in the Railway dashboard: branch `main`, Root Directory
`/app`, watch path `/app/**`.

Check a deploy:

```bash
URL=https://<the energy domain>
curl -s -o /dev/null -w '%{http_code}\n' "$URL/"                         # 200: the web
curl -s -o /dev/null -w '%{http_code}\n' "$URL/some/deep/link"           # 200: a deep link gets index.html
curl -s -H 'X-Dev-User: 40728264-86b1-4bb9-8aed-169f391ef1d0' -H 'X-Dev-Roles: maintenance-planner' \
  "$URL/maintenance/work-request-rows"                                   # 5 of this morning + about 60 of the history
railway logs --service energy | grep -E 'seed-once|seeded:|history'      # seeded, history added, or seeded already
```

Roll back: in the dashboard, service `energy`, Deployments, Rollback on the last good deployment. Bad demo data:
remove the Postgres data and redeploy `energy`; the next start seeds again. RabbitMQ has no volume: after a restart of
`rabbitmq`, redeploy `energy` so the app declares its queues again.

Run the image locally (Podman or Docker):

```bash
cd app
podman build -f deploy/Dockerfile -t energy-demo .
podman network create energy-demo
podman run -d --name energy-demo-pg --network energy-demo -e POSTGRES_PASSWORD=demo -e POSTGRES_DB=energy postgres:17
podman run -d --name energy-demo-mq --network energy-demo -e RABBITMQ_DEFAULT_USER=kairos -e RABBITMQ_DEFAULT_PASS=kairos \
  rabbitmq:4.4.0-management-alpine
podman run -d --name energy-demo --network energy-demo -p 8080:8080 -e PORT=8080 -e KAIROS_DEMO=1 \
  -e Kairos__AllowStubAdapters=true -e DATABASE_URL=postgres://postgres:demo@energy-demo-pg:5432/energy \
  -e ConnectionStrings__RabbitMq=amqp://kairos:kairos@energy-demo-mq:5672/ \
  -e KAIROS_SEED_RABBIT=http://kairos:kairos@energy-demo-mq:15672 energy-demo
```

Then open http://localhost:8080.

### The plant simulator

On the demo, http://localhost:8080/simulator (on Railway: `$URL/simulator`) is a page where a visitor plays the
foreign systems: SCADA raises an alarm or reports it back to normal, condition monitoring reports a finding, the
historian configures a tag, the ERP registers or decommissions an asset, creates a work order or declines a work
request. Each button publishes one real message on RabbitMQ, the same way the seed does, in the shapes of
`contracts/asyncapi.yaml`. A log on the page shows the last 50 messages on the `ot.*`, `it.erp.*` and `dmz.*`
exchanges, read from a tap queue of its own (`demo.simulator.tap`). After an action, a link opens the screen where
the effect shows (Alarms and findings, Sensors without equipment, Equipment, Work requests) as the demo user who sees it.

- `deploy/simulator.mjs` (hand-written, no dependencies) runs only with `KAIROS_DEMO=1` and `KAIROS_SEED_RABBIT`. It
  takes the public port and passes every other request to the API, which `start.sh` then starts on
  `KAIROS_API_PORT` (default 8081) inside the container. The browser never sees the broker or its password.
- A visitor picks fixed choices only; no visitor text reaches the broker. The actions have a rate limit (10 a minute
  per client, 60 a minute in total, one at a time). The simulator decommissions only the assets it registered itself.
- The Railway setup above needs no new variable. To turn the simulator off, set `KAIROS_SIMULATOR=0` on `energy`:
  then the API takes the public port again. Check a deploy with `curl -s -o /dev/null -w '%{http_code}
' "$URL/simulator"` (200).
- Tests of the messages: `node --test app/deploy/simulator-messages.test.mjs`.

## Paths that name the factory

The example was first built inside the factory repo, in `workspaces/energy-examples/run-000001`. Comments, model notes
and history docs still name that path and other factory paths (`dsl/...`, `factory/...`, `scripts/...`, `docs/...`).
They do not break a build or a run. Read `workspaces/energy-examples/run-000001/` as this repo's root. Comments that
name bead ids (`emf-...`) point at the factory's private issue tracker.

## Licence

MIT, see `LICENSE`.
