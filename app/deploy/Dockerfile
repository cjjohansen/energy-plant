# The energy demo image for Railway (emf-qq2tf, ADR-0033, ADR-0134). Hand-written, not generated: the generated
# ../Dockerfile builds the API only. Build context: the app/ folder of the energy-plant repo
# (RAILWAY_DOCKERFILE_PATH=deploy/Dockerfile). One container: the API serves the built web (Kairos:WebRoot), and
# start.sh seeds an empty database once. RabbitMQ is a second Railway service (the foreign systems publish there).

# 1. The web, built with the demo flag: the dev picker shows in this production build (VITE_DEMO=1).
FROM node:24-bookworm-slim AS web
WORKDIR /app/web
COPY openapi.json /app/openapi.json
COPY web/ ./
# npm ci removes a node_modules that a local build context brought along (Windows binaries), then installs.
RUN npm ci --no-audit --no-fund
ARG VITE_DEMO=1
ENV VITE_DEMO=${VITE_DEMO}
RUN npm run build

# 2. The API.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS api
WORKDIR /app
COPY global.json StrandvigIntegration.slnx ./
COPY src/ src/
RUN dotnet publish src/StrandvigIntegration.csproj -c Release -o /out

# 3. The runtime: the API, the built web, and node for the seed step.
FROM mcr.microsoft.com/dotnet/aspnet:11.0
COPY --from=web /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=api /out .
COPY --from=web /app/web/dist ./web
COPY seed/*.mjs deploy/seed-once.mjs deploy/wait-broker.mjs deploy/start.sh ./deploy/
# The plant simulator page (ep-5w0): start.sh runs it in front of the API on the demo.
COPY deploy/simulator.mjs deploy/simulator-messages.mjs deploy/simulator.html ./deploy/
# A Windows checkout may give start.sh CRLF line endings; sh needs LF.
RUN sed -i 's/\r$//' /app/deploy/start.sh
ENV Kairos__WebRoot=/app/web
# The foreign messages come in through RabbitMQ (ConnectionStrings__RabbitMq, a Railway variable).
ENV Kairos__Broker=true
ENTRYPOINT ["sh", "/app/deploy/start.sh"]
