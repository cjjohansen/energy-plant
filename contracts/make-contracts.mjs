#!/usr/bin/env node
// Contracts for the published events that cross the IT/OT boundary at Strandvig (course run emf-zh56e, phase 5).
// Derived from the Kairos model and its binding file only, so they can be made again after a model change:
//
//   node make-contracts.mjs            writes asyncapi.yaml and schemas/*.schema.json beside this script
//   node make-contracts.mjs --check    writes nothing; exit 1 when a file differs from what the model gives,
//                                      or when an example from the model's tests breaks its schema
//
// Run from the repo root or from this folder. It reads `yaml` and `ajv` from dsl/kairos/tools/node_modules of the
// factory checkout: $FACTORY_DIR, else ./factory at the repo root (the checkout at factory.pin; run `npm install`
// in its dsl/kairos/tools once). Exit 0 done or clean, 1 differs or invalid, 2 cannot run.
//
// What it makes:
// - schemas/<Context>.<Message>.v<version>.schema.json: one JSON Schema (draft 2020-12) per published message
//   in the binding file: the eight messages OT and IT publish to this service, and the three this service
//   publishes. Fields come from `publishes:` of a foreign context, or from `publication.fields` of a
//   publication slice. Each schema carries one example taken from the model's own tests.
// - asyncapi.yaml: one AsyncAPI 3.0 document, seen from the integration service in the DMZ: a channel per
//   message (RabbitMQ exchange and routing key from the binding file), a receive operation per message the
//   service takes in, a send operation per message it publishes.
// The OpenAPI document (openapi.json) is not made here: it is the app's served document, written by
// `node scripts/openapi-baseline.mjs --update <app-dir>` and copied beside this script.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const runDir = path.resolve(here, '..');
// The factory checkout at the pin (factory.pin): $FACTORY_DIR, else ./factory at the repo root.
const factoryDir = path.resolve(process.env.FACTORY_DIR || path.join(runDir, 'factory'));
const modelFile = path.join(runDir, 'model/strandvig.kairos.yml');
const bindingsFile = path.join(runDir, 'model/strandvig.kairos.bindings.yml');
const check = process.argv.includes('--check');

let YAML, Ajv2020;
try {
  const req = createRequire(path.join(factoryDir, 'dsl/kairos/tools/package.json'));
  YAML = req('yaml');
  Ajv2020 = req('ajv/dist/2020').default;
} catch (e) {
  console.error(`cannot run: ${e.message} (run npm install in ${path.join(factoryDir, 'dsl/kairos/tools')}; FACTORY_DIR names the factory checkout)`);
  process.exit(2);
}

const model = YAML.parse(fs.readFileSync(modelFile, 'utf8'));
const bindings = YAML.parse(fs.readFileSync(bindingsFile, 'utf8'));

// --- the published messages --------------------------------------------------------------------

/** A Kairos field type as JSON Schema. Instants and dates travel as ISO 8601 text (NodaTime). */
function jsonType(kairosType) {
  const t = String(kairosType).replace(/\?$/, '');
  switch (t) {
    case 'string': return { type: 'string' };
    case 'uuid': return { type: 'string', format: 'uuid' };
    case 'int': return { type: 'integer', minimum: -2147483648, maximum: 2147483647 };
    case 'long': return { type: 'integer' };
    case 'decimal': return { type: 'number' };
    case 'bool': case 'boolean': return { type: 'boolean' };
    case 'datetime': return { type: 'string', format: 'date-time' };
    case 'date': return { type: 'string', format: 'date' };
    default: throw new Error(`no JSON type for Kairos type '${kairosType}'`);
  }
}

/** A field entry, short (`name: type`) or long (`name: { type, description, ... }`). */
function fieldOf(raw) {
  if (raw && typeof raw === 'object') return { type: raw.type, description: raw.description, optional: raw.optional === true || String(raw.type).endsWith('?') };
  return { type: raw, optional: String(raw).endsWith('?') };
}

/** The description of a field of the same name on an event the publication reads, when the model gives one. */
function eventFieldDescription(eventNames, field) {
  for (const name of eventNames) {
    const f = model.events?.[name]?.fields?.[field];
    if (f && typeof f === 'object' && f.description) return f.description;
  }
  return undefined;
}

const slices = Object.entries(model.slices ?? {});

/** Every message of the binding file, with its fields, owner, broker route and who sends and takes it in. */
function messages() {
  const out = [];
  for (const [ctxName, ctxBinding] of Object.entries(bindings.contexts ?? {})) {
    for (const [msgName, route] of Object.entries(ctxBinding.messages ?? {})) {
      const ctx = model.contexts?.[ctxName];
      let fields, description, version, receivedBy = [], publishedBy, readsEvents = [];
      if (ctx?.foreign) {
        const p = ctx.publishes?.[msgName];
        if (!p) throw new Error(`${ctxName}.${msgName}: in the binding file, not under publishes of the model`);
        fields = p.fields; description = p.description; version = p.version ?? 1; publishedBy = `${ctxName} (foreign)`;
      } else {
        const pub = slices.find(([, s]) => s.pattern === 'publication' && s.context === ctxName && s.publication?.name === msgName);
        if (!pub) throw new Error(`${ctxName}.${msgName}: in the binding file, no publication slice publishes it`);
        const p = pub[1].publication;
        fields = p.fields; description = p.description; version = p.version ?? 1; publishedBy = `${ctxName} (slice ${pub[0]})`;
        readsEvents = Object.keys(p.reads ?? {});
      }
      for (const [sliceName, s] of slices) {
        if (s.pattern === 'translation' && (s.receives === `${ctxName}.${msgName}` || s.receives === msgName)) receivedBy.push(sliceName);
      }
      const props = {}, required = [];
      for (const [fname, raw] of Object.entries(fields ?? {})) {
        const f = fieldOf(raw);
        const desc = f.description ?? eventFieldDescription(readsEvents, fname);
        props[fname] = { ...jsonType(f.type), ...(desc ? { description: oneLine(desc) } : {}) };
        if (!f.optional) required.push(fname);
      }
      out.push({
        context: ctxName, name: msgName, version, description: oneLine(description ?? ''), owner: ctxBinding.owner,
        foreign: !!ctx?.foreign, publishedBy, receivedBy, route, props, required,
        example: exampleFor(ctxName, msgName, props, required),
      });
    }
  }
  return out;
}

const oneLine = (s) => String(s).replace(/\s+/g, ' ').trim();

// --- examples from the model's tests -----------------------------------------------------------

/** A stable uuid for a test variable such as $pump3Request, so the examples do not change between runs. */
function uuidFor(name) {
  let h = 0x811c9dc5;
  const bytes = [];
  for (let i = 0; i < 16; i++) {
    for (const c of `${name}:${i}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    bytes.push(h & 0xff);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function wireValue(v, prop) {
  if (typeof v === 'string' && v.startsWith('$')) return uuidFor(v.slice(1));
  if (prop.type === 'string' && typeof v !== 'string') return v instanceof Date ? v.toISOString() : String(v);
  if ((prop.type === 'number' || prop.type === 'integer') && typeof v === 'string') return Number(v);
  return v;
}

/** The first test values that give every required field: the `when` of a translation that receives the message,
 * or a `then` message of the publication. */
function exampleFor(ctxName, msgName, props, required) {
  const candidates = [];
  for (const [, s] of slices) {
    for (const t of Object.values(s.tests ?? {})) {
      if (s.pattern === 'translation' && (s.receives === `${ctxName}.${msgName}` || s.receives === msgName) && t.when?.values) candidates.push(t.when.values);
      if (s.pattern === 'publication' && s.publication?.name === msgName) {
        for (const th of t.then ?? []) if (th.message === msgName && th.values) candidates.push(th.values);
      }
    }
  }
  const full = candidates.find((v) => required.every((f) => f in v));
  if (!full) return undefined;
  return Object.fromEntries(Object.keys(props).filter((f) => f in full).map((f) => [f, wireValue(full[f], props[f])]));
}

// --- JSON Schema 2020-12 ----------------------------------------------------------------------

const schemaFile = (m) => `${m.context}.${m.name}.v${m.version}.schema.json`;

function jsonSchema(m) {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `urn:strandvig:contracts:${m.context}.${m.name}:v${m.version}`,
    title: `${m.context}.${m.name} v${m.version}`,
    description: m.description,
    'x-kairos': {
      model: path.basename(modelFile), context: m.context, message: m.name, version: m.version,
      owner: m.owner, publishedBy: m.publishedBy, receivedBy: m.receivedBy, compatibility: m.route.compatibility,
    },
    type: 'object',
    properties: m.props,
    required: m.required,
    // compatibility FULL: a reader ignores a field it does not know, so a producer may add an optional field.
    additionalProperties: true,
    ...(m.example ? { examples: [m.example] } : {}),
  };
}

// --- AsyncAPI 3.0 -----------------------------------------------------------------------------

const id = (m) => `${m.context[0].toLowerCase()}${m.context.slice(1)}${m.name}`;

function asyncApi(all) {
  const channels = {}, operations = {}, components = { messages: {}, schemas: {} };
  for (const m of all) {
    const key = id(m);
    const exchange = { name: m.route.exchange, durable: true, autoDelete: false, vhost: '/' };
    if (m.route.exchangeType) exchange.type = m.route.exchangeType;
    channels[key] = {
      // The address is the routing key on the exchange; null where the binding file names none yet.
      address: m.route.routingKey ?? null,
      title: `${m.context}.${m.name}`,
      description: `${m.description} Exchange ${m.route.exchange}${m.route.routingKey ? `, routing key ${m.route.routingKey}` : ', no routing key in the binding file yet'}.`,
      messages: { [m.name]: { $ref: `#/components/messages/${key}` } },
      bindings: { amqp: { is: 'routingKey', exchange, bindingVersion: '0.3.0' } },
    };
    const schema = jsonSchema(m);
    const { $schema, $id, 'x-kairos': _k, examples, ...payload } = schema;
    components.schemas[key] = payload;
    components.messages[key] = {
      name: m.name,
      title: `${m.context}.${m.name} v${m.version}`,
      summary: m.description,
      contentType: 'application/json',
      payload: { $ref: `#/components/schemas/${key}` },
      bindings: { amqp: { messageType: `${m.context}.${m.name}.v${m.version}`, bindingVersion: '0.3.0' } },
      ...(m.example ? { examples: [{ name: 'fromTheModel', summary: 'Values from a test of the Kairos model.', payload: m.example }] } : {}),
      'x-owner': m.owner,
      'x-compatibility': m.route.compatibility,
      'x-json-schema': `schemas/${schemaFile(m)}`,
    };
    const receive = m.foreign;
    operations[`${receive ? 'receive' : 'send'}${m.name}`] = {
      action: receive ? 'receive' : 'send',
      channel: { $ref: `#/channels/${key}` },
      summary: receive
        ? `Take in ${m.context}.${m.name} (translation ${m.receivedBy.join(', ') || 'none'}).`
        : `Publish ${m.name} from ${m.publishedBy}.`,
      messages: [{ $ref: `#/channels/${key}/messages/${m.name}` }],
    };
  }
  return {
    asyncapi: '3.0.0',
    info: {
      title: 'Strandvig integration service: published events across the IT/OT boundary',
      version: '0.1.0',
      description: oneLine(`Made by make-contracts.mjs from ${path.basename(modelFile)} and ${path.basename(bindingsFile)}; do not edit.
        OT (SCADA, historian, condition monitoring) and IT (the ERP) never command each other: each side publishes
        what happened on RabbitMQ in the DMZ, and the integration service takes it in. The service publishes three
        events of its own. Exchange names are a proposal (an open question for the integration lead).
        A message that cannot be read goes to the dead-letter queue of its listener; it is not part of this contract.`),
    },
    defaultContentType: 'application/json',
    servers: {
      dmzBroker: {
        host: 'rabbitmq.dmz.example:5672',
        protocol: 'amqp',
        protocolVersion: '0.9.1',
        description: 'The RabbitMQ broker in the DMZ (host name is a placeholder; credentials and TLS are deployment settings).',
      },
    },
    channels, operations, components,
  };
}

// --- write or check ---------------------------------------------------------------------------

let all;
try { all = messages(); } catch (e) { console.error(`cannot run: ${e.message}`); process.exit(2); }

const files = new Map();
for (const m of all) files.set(path.join('schemas', schemaFile(m)), JSON.stringify(jsonSchema(m), null, 2) + '\n');
files.set('asyncapi.yaml', `# Made by make-contracts.mjs from the Kairos model; do not edit. Regenerate: node make-contracts.mjs\n${YAML.stringify(asyncApi(all), { lineWidth: 0 })}`);

// Every schema compiles as 2020-12 and accepts its own example from the model.
const ajv = new Ajv2020({ strict: true, allErrors: true, validateFormats: false });
ajv.addKeyword('x-kairos');
let problems = 0;
for (const m of all) {
  const validate = ajv.compile(jsonSchema(m));
  if (!m.example) { console.log(`warning ${m.context}.${m.name}: no test in the model gives every field; the schema has no example`); continue; }
  if (!validate(m.example)) { problems++; console.log(`invalid ${m.context}.${m.name}: ${ajv.errorsText(validate.errors)}`); }
}

for (const [rel, text] of files) {
  const file = path.join(here, rel);
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
  if (check) {
    if (old !== text) { problems++; console.log(`differs ${rel}`); }
  } else if (old !== text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`write ${rel}`);
  }
}
console.log(`${all.length} messages (${all.filter((m) => m.foreign).length} received, ${all.filter((m) => !m.foreign).length} published), ${files.size} files, ${problems} problem(s)`);
process.exit(problems ? 1 : 0);
