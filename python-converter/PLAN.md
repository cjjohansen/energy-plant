# Plan: a Python converter from a Kairos model to OpenAPI, built on the GoF Composite pattern

Bead: **Python exercise: a Kairos to OpenAPI converter (GoF Composite), straight from the model** (`emf-zh56e.17`),
parent epic **Course run: energy IT/OT** (`emf-zh56e`). Status: plan only. Nothing is built. CJ may write it himself
(the bead says: ask before an agent starts it).

Read for this plan (repo at `origin/main` 0714dfef, read only): `dsl/kairos/spec-v0.md` §2-§11,
`dsl/kairos/kairos.schema.json`, `dsl/kairos/tools/validate.mjs` (receipt, `--checks`),
`factory/kairos-checks/factory-support.mjs` (the F rules), `factory/Galaxitech.Factory/Shared/Templates/OpenApi.cs`,
`Patterns/Command/CommandSlice.cs`, `Patterns/Query/QuerySlice.cs`, `Patterns/Query/Templates/ViewOperation.cs`,
the four served OpenAPI documents, `factory/redocly.yaml`, `scripts/redocly-lint.mjs`,
`docs/research/kairos-to-openapi.md` (emf-m9a.114.10; partly stale since ADR-0118), ADR-0070, 0071, 0082, 0118,
0119, 0136.

---

## 0. A conflict to settle first (ADR-0070)

ADR-0070 (Accepted, CJ, 2026-11-02): "A separate generator for the OpenAPI document would duplicate what the app
already knows ... Checks use existing public OpenAPI tooling instead of custom comparators." It parked the Node
contract generator (`emf-m9a.114.13`).

This bead asks for exactly such a separate generator, plus a comparison with the served document. The decision wins.
So this plan keeps the converter as a **learning and interview exercise, not a contract**:

- The served document stays the contract. The converter output is "what the model alone says".
- The golden comparison is a test of the converter, not a gate on the factory. It does not run in the factory's CI
  jobs unless CJ decides so.
- If CJ later wants the converter as a contract-first tool (an API before the app exists), that needs a new ADR that
  amends ADR-0070. Open question Q1.

---

## 1. Precondition: the input is a factory-validated Kairos model

**Definition.** A model is factory-valid when both hold:

1. The Kairos validator reports no error:
   `node dsl/kairos/tools/validate.mjs --json --checks factory/kairos-checks/factory-support.mjs <model>`,
   `summary.errors == 0` (exit 0).
2. The factory support check refuses nothing: `results[0].stages.factory.status == "pass"`. The F findings are
   warnings, so exit 0 alone does not prove it. A finding with an `F` rule outside `ADVICE` (today only `F57`,
   `factory-support.mjs:245`) is a refusal ("not all generated", status `unsupported`).

**Measured on 2026-11-27 (all four pass):**

| model | slices complete | errors | factory stage | findings left | validator run time |
| --- | --- | --- | --- | --- | --- |
| `dsl/kairos/examples/library.kairos.yml` | 14 of 14 | 0 | pass | 5 x F57 (advice), 1 x M14 warning | 0.54 s |
| `dsl/kairos/examples/gym.kairos.yml` | 25 of 25 | 0 | pass | 40 x F57, 1 x ED2 warning | ~0.6 s |
| `workspaces/gym-examples/run-000002/model/ironbark.kairos.yml` | 42 of 42 | 0 | pass | 246 x F57, 1 x M12 info | 0.68 s |
| `...emf-zh56e/workspaces/energy-examples/run-000001/model/strandvig.kairos.yml` (not on main) | 32 of 32 | 0 | pass | 124 x F57, 3 x M5 info | ~0.6 s |

F57 is a run-time concurrency notice (Marten boundary overlap). It changes no route, no schema and no status code.

**How the converter checks or trusts the precondition.** Three ways, from fastest to most complete:

| way | when | cost | proves |
| --- | --- | --- | --- |
| A. `--assume-valid` flag | unit tests with inline snippets; CJ at the keyboard | 0 | nothing; the caller states it |
| B. a precheck record beside the golden files, `tests/golden/<model>.precheck.json` = `{modelSha256, validatorVersion, errors, factoryStatus, refusals: []}`, written by `kairos2openapi precheck --write <model>` | the default test loop (library) | a SHA-256 of one file, < 5 ms | the model bytes are the bytes that passed; a changed model fails the test with "run precheck again" |
| C. run the Node validator (`subprocess.run`, `--json --checks`) | the CLI by default; the opt-in test tiers (one session fixture per model) | 0.5-0.7 s per model, needs Node and `npm install` in `dsl/kairos/tools` | everything, now |

Why not the validator's own receipt (`validate.mjs --receipt`, `<model>.kairos.last-check.json`)? It records
`modelSha256`, `errors` and `result`, but not the target checks or the factory stage (`receiptOf`,
`validate.mjs:239-256`). So it cannot prove "no F refusal". No model of the four has a committed receipt either.
Proposed bead (not filed; plan only): **The last-check receipt records the target checks and the factory stage status**.
With that change, way B reads the official receipt and the converter's own precheck record goes away.

CLI behaviour: exit 0 written; exit 1 the model is not factory-valid (the refusals are printed as
`[rule] message`, the repo's convention); exit 2 cannot run (no Node, unreadable model, not Kairos v0).

**What the converter can then assume, and the code it does not need:**

| assumption (rule that guarantees it) | simplification |
| --- | --- |
| every reference resolves (K3), every named type exists (K67) | lookups return a value; no `Optional` plumbing, no "unknown reference" branch |
| no type reaches itself (K69) | field recursion ends; no visited set, no depth guard |
| every slice is complete (complete stage N of N; schema per pattern) | a command slice always has `screen`, `command`, `emits`; a query slice always has `views` |
| no inline `object`, no list of inline objects, no wrapper with `normalise` (F2, F61) | every nested object is a named record of `types:`; it is always a `$ref` to `components/schemas/<TypeName>`; there is no anonymous schema to name; a wrapper is its base type |
| the emitted events of a slice are in one context (K8); the views of a query slice read one context (F20) | the context of a slice (the tag and the first path segment) is one value |
| a single view is keyed by one uuid or string field, no composite identity there (F24, F51) | one path parameter, never two |
| element names unique ignoring case (K2) | operationIds and most schema names are unique by construction (see risk R4) |
| `source: actor` only on screen and event fields (schema) | the request-field filter is one rule |
| `idempotencyKey` only on a command slice's command (K65) | the header parameter belongs to the command slice node only |

So the node classes carry no validation logic. The pydantic input model only parses (shape and types); the meaning was
checked upstream. The mapping table needs no row for refused shapes (unions, inline objects): they cannot arrive.

---

## 2. Mapping table: Kairos concept to OpenAPI concept

"Convention" = a rule of the factory (target layer), not a fact of the model; the converter copies the convention so
its output can be compared with the served document. Paths: `kebab(x)` as `CSharp.Kebab`.

### 2.1 Model level

| Kairos | OpenAPI | note |
| --- | --- | --- |
| `kairos: "0"` | none | optional `info.x-kairos-version` behind `--extensions` |
| `model` | `info.title` | |
| `description` | `info.description` | |
| (no source) | `info.version: "1.0.0"` | convention; the host writes this constant |
| (no source) | `servers` | host artefact (local run URL); left out; allowed difference A1 |
| `auth: required` | `components.securitySchemes.Bearer` (`http`, `bearer`, `JWT`) and `security: [{Bearer: []}]` on each operation (not at the root) | ADR-0080, ADR-0083 |
| `auth: open` | no scheme, no `security`, no 401/403 | |
| `actors.<A>.role` (default: name in lower case) | the role named in the 403 text of the operations the actor's screens use | OpenAPI has no field for roles on a bearer scheme; scopes are OAuth2-only |
| `automations` (lanes) | none | a board row, not an API object |
| `contexts.<C>` (not `foreign`) | `tags[]` `{name: C, description}`; first path segment `/kebab(C)/` | only contexts with at least one operation |
| `contexts.<C>.foreign: true` | none | not our API; AsyncAPI territory |
| `contexts.<C>.publishes`, `withoutViews`, `ownedIn`, `stableIds`, `echoes` | none | published language is AsyncAPI (the energy run's `contracts/asyncapi.yaml`) |
| `ports` | none | outbound dependency, not our surface |
| `types.<T>` record (`fields:`) | `components.schemas.<T>`, `$ref` at each use | ADR-0127 decision 9: plain object, no `$type` |
| `types.<T>` scalar wrapper (`base:`) | the base type inline, with the wrapper's constraints | no named schema (the host does the same) |
| `events.<E>` | none | ADR-0118: no stored event crosses a port |
| `events.<E>.tags` (DCB) | none | consistency, not shape |

### 2.2 Slices

| Kairos | OpenAPI | note |
| --- | --- | --- |
| `pattern: command` | one operation `POST /kebab(C)/kebab(command.name)`, `operationId = command.name`, `tags: [C]` | |
| `command.description` | `summary`; schema `description` of the request body | |
| screen, emits, rules | `description` text: "Sent from the screen S by the A. Records E. Rules: ..." | prose; not compared |
| `command.fields` that are request fields (not `external`, not carrying a screen `actor` field) | `requestBody` `application/json`, `required: true`, schema `$ref` | |
| request schema name | `<Cmd>Body` when keyed; `<Cmd>Request` when the command carries an actor field; else `<Cmd>` | convention (`CommandSlice.RequestType`) |
| `command.idempotencyKey: optional \| required` | header parameter `Idempotency-Key` (`string`, 1-255, `^[ -~]+$`), `required` per value; response header `Idempotent-Replayed`; `422 IdempotencyKeyReused` | ADR-0119 |
| emitted event with a `source: generated` tag (a minted id) | `201`, body `<Cmd>Reply` with only the minted ids, header `Kairos-Position` | ADR-0118, ADR-0119 |
| no minted id | `204`, header `Kairos-Position` | |
| a guard `ignore`, or a scenario `then: []` | an extra `204` ("nothing recorded") next to `201` | |
| every command | `400` `application/problem+json` `HttpValidationProblemDetails` (shape, empty id, constraint) | ADR-0093, ADR-0095 |
| `errors.<Name>` (+ `rule`, `description`) | `409` `ProblemDetails`, one `examples` entry per error: `{title: Name, status: 409, detail: description}`, summary `Name (RULE-ID)` | |
| every command (DCB conflict after retries) | `409` example `ConcurrencyConflict` | ADR-0108; convention |
| `rules.<ID>` (`title`, `description`) | operation `description` "Rules: - ID: title. description" | optional `x-kairos-rules` |
| `rules.<ID>.constants`, `decision` (`state`, `guards.when`, `compute`, `byHand`) | none | internal logic; only the outcomes show (409, 204) |
| `consistencyTags` | none | |
| `screen.name` | none (Tessera) | |
| `screen.actor` (secured model) | `security`, `401`, `403` with the actor's role in the text | |
| `pattern: query` | one `GET` per view | |
| `list-view` | `GET /kebab(C)/kebab(view)`, `200` `array` of `<View>Row` | |
| `single-view` (+ `keyed-by`) | `GET /kebab(C)/kebab(view)/{identity}`, path parameter, `200` `<View>Row`, `404` (no body) | |
| `global-view` | `GET /kebab(C)/kebab(view)`, `200` one `<View>Row` | |
| list-view filters: view fields that are ids (`IsId`), except the `forActor` column | optional query parameters (`string`, `uuid`) and a `400` (a filter that is no uuid) | convention (`QuerySlice.Filters`) |
| `forActor` | no filter for that column; text "Only the rows of the signed-in A"; a single view answers 404 for another actor's row | ADR-0080 decision 6 |
| view `reads` | description "Updated by E1, E2" | prose |
| view `fields` | `<View>Row` properties; `on`, `initial`, `match` none | |
| a view that screens read (also through a command field `lookup`) | `security` and `403` with the roles of those actors | spec §3.1 |
| a view no screen reads (secured model) | `security`, `401`, no role in the 403 text | |
| `pattern: automation` | none | ADR-0082: no route; the processor issues it in process |
| `pattern: translation` (`receives`, `publishedBy`) | none | ADR-0082; AsyncAPI receive |
| `pattern: publication` | none | AsyncAPI send |
| `processor` (`trigger`, `calls`, `lane`) | none | |
| `chapter` | none | documentary (spec §9.6) |
| `tests.given` | none | setup |
| `tests.when.values` (command) | optional `requestBody` `examples.<Test>` behind `--examples` | the host writes none; not compared |
| `tests.then` `{error}`, `{view, rows}` | optional 409 / 200 `examples` behind `--examples` | |
| `tests.then` `{invalid: f}` | optional 400 example behind `--examples` | |
| `$name` symbolic values | a stable uuid per name (uuid5 of the test id and name) | deterministic output |

### 2.3 Fields and types

| Kairos | OpenAPI Schema Object | host writes (allowed difference) |
| --- | --- | --- |
| `string` | `type: string` | same |
| `int` | `type: integer, format: int32` | `[integer, string]` + pattern (A3) |
| `long` | `type: integer, format: int64` | `[integer, string]` + pattern (A3) |
| `decimal` | `type: number` | `[number, string]`, `format: double`, pattern (A3, A4) |
| `bool` | `type: boolean` | same |
| `uuid`, typed id wrapper over `uuid` | `type: string, format: uuid` | same |
| `date` / `datetime` | `string` + `date` / `date-time` | same |
| `email` | `type: string, format: email` | same (ADR-0126) |
| `file` | `type: string, format: uuid` (the claim-check id) | same (ADR-0136) |
| `list` + `items` | `type: array, items: <schema>` | same |
| record type | `$ref: '#/components/schemas/<T>'` | same |
| `optional: true` | not in `required`; `type: [T, "null"]` | request schemas: the host lists optional fields in `required` too (A6) |
| required (default) | in `required` | rows: the host writes no `required` (A5) |
| `minLength`, `maxLength`, `pattern`, `min`, `max` | `minLength`, `maxLength`, `pattern`, `minimum`, `maximum` | same |
| `accept`, `maxBytes` on `file` | none on the field (the file store checks it); optional `x-kairos-accept` | |
| `example` | `examples: [value]` | same |
| `description` | `description` | the host fills a missing one with origin prose; not compared |
| `source`, `from`, `lookup` | none; optional `x-kairos-source`, `x-kairos-lookup` | |
| `emits[].from: file(command.f)` | none in the request (only the id); a row field of that record type is the record `$ref` | ADR-0139 |

### 2.4 Sidecars and the file store

| Kairos | OpenAPI | note |
| --- | --- | --- |
| `<model>.kairos.intent.yml` | none (optional `info.x-kairos-intention`) | |
| glossary, changes, assets, Tessera | none | |
| `<model>.kairos.bindings.yml` | none | transport of messages: AsyncAPI |
| any `file` field in the model | the file store block: `POST /files` (`UploadFile`, `multipart/form-data`, 201/400/401/413/415), `GET /files/{id}` (`DownloadFile`, 200/404, `security: []`), tag `Files`, schemas `IFormFile`, `FileUploaded` | convention (ADR-0136, emf-4blfh.2); the converter emits it so the gym pair compares; marked as a convention block |
| problem details | `components.schemas.ProblemDetails`, `HttpValidationProblemDetails` (RFC 9457 shape) | the host's shapes are ASP.NET types (A2); names compared, shapes not |

---

## 3. Composite design

### 3.1 The tree

```
ModelNode                       composite  info, tags, securitySchemes, collects every fragment
 ├─ ContextNode (per context)   composite  one tag; owns its slice nodes
 │   ├─ CommandSliceNode        composite  one POST operation
 │   │   ├─ RequestSchemaNode   composite  components.schemas.<Cmd>|<Cmd>Request|<Cmd>Body
 │   │   │   └─ FieldNode ...   leaf or composite (see below)
 │   │   ├─ ReplySchemaNode     composite  <Cmd>Reply (minted ids), absent when none
 │   │   ├─ ErrorNode ...       leaf       one 409 example
 │   │   ├─ RuleNode ...        leaf       one line of the description
 │   │   └─ IdempotencyKeyNode  leaf       header parameter, 422, Idempotent-Replayed
 │   ├─ QuerySliceNode          composite  holds its views
 │   │   └─ ViewNode            composite  one GET operation + <View>Row
 │   │       └─ FieldNode ...
 │   └─ SilentSliceNode         leaf       automation, translation, publication: renders a Note only
 ├─ RecordTypeNode (per record) composite  components.schemas.<T>; children FieldNode
 └─ FileStoreNode               leaf       the /files block, only when a file field exists
FieldNode kinds:
 ScalarFieldNode                leaf       {type, format, constraints, examples}
 ListFieldNode                  composite  {type: array, items: child.schema()}
 RecordRefFieldNode             leaf       {$ref}; the record itself is a RecordTypeNode
```

### 3.2 The component interface

```python
class OpenApiPart(Protocol):
    def render(self) -> Iterator[Fragment]: ...
```

`Fragment` is a small closed union of frozen dataclasses: `PathOperation(path, method, operation)`,
`Schema(name, schema)`, `Tag(...)`, `SecurityScheme(...)`, `Note(slice, reason)`. A composite renders its own
fragment and then `yield from child.render()` for each child. A field node also has `schema() -> SchemaObject`,
because a field is part of a schema, not a document-level fragment; `ListFieldNode.schema()` calls
`self.items.schema()`, which is the same Composite recursion one level down.

`ModelNode.document()` folds the fragments into one `OpenApiDocument` (a pydantic model): it puts each `PathOperation`
under its path, each `Schema` under `components.schemas`, and refuses a second schema with the same name and another
shape (a bug signal, risk R4). The fold is a dozen lines inside the root composite, not a separate pattern.

### 3.3 Building the tree from the loaded YAML

`build_tree(model: KairosModel) -> ModelNode` is one function with a `match` on `slice.pattern`. It groups slices by
context (the context of the emitted events, or of the views' read events). It is a factory function, not a Builder:
the tree is built once and in one pass, so the GoF Builder's step-by-step construction has nothing to do.

### 3.4 Traversal: recursive, with generators

Pick: **recursion** (`yield from`). Reasons:

- The depth is fixed by the model plus the record nesting: model, context, slice, view, field, then a record field per
  nesting level. K69 forbids cycles, so the depth is about 6 to 10. Python's recursion limit (1000) is no concern.
- Nested loops (`for context: for slice: for view: for field:`) hard-code the depth. They break at the first list of
  records or record inside a record, which ironbark has (`Money`, `Address`, `EmergencyContact`). The loop then needs a
  recursive helper anyway.
- An explicit stack would be the right tool for unbounded or user-controlled depth. Here it only hides the structure.

### 3.5 Where Visitor or Builder would be better, and why Composite stays the core

- **Visitor** (in Python: `functools.singledispatch` over node types) is better when the node set is stable and the
  operations grow: OpenAPI now, AsyncAPI, JSON Schema, a Markdown summary later. Each new output is then one new
  visitor, with no edit to the nodes. With one output format, Visitor adds a second class hierarchy for nothing. If a
  second format comes, add a `singledispatch` function as a helper beside the nodes; `render()` stays.
- **Builder** is better for assembling a large object with ordering rules. The document fold in 3.2 is that, but it
  is small enough to stay a method of the root composite.
- **Composite** fits the input: a Kairos model is a part-whole tree (model has contexts, context has slices, slice has
  views, view has fields, a record field has fields), and each part has its own OpenAPI counterpart. "Each node renders
  its part" is the bead's requirement and the core of the exercise.

---

## 4. Why each choice is the Pythonic way (and where it is not)

| choice | Pythonic argument | Zen of Python line |
| --- | --- | --- |
| `typing.Protocol` for `OpenApiPart`, no `abc.ABC` base | structural typing (PEP 544): a node is a part because it has `render()`, not because it inherits. mypy `--strict` checks it statically, so an ABC's run-time error adds nothing. No base class keeps the hierarchy one level deep | "Flat is better than nested." "Explicit is better than implicit." |
| behaviour as methods on the nodes, not `singledispatch` | this is the Composite pattern: the node knows its part. `singledispatch` is the Pythonic Visitor and is kept for a second output format (3.5) | "There should be one-- and preferably only one --obvious way to do it." |
| `render()` is a generator (`yield`, `yield from`) | lazy, composable, no mutable list passed down the tree as an out-parameter; the root decides how to collect | "Simple is better than complex." "Beautiful is better than ugly." |
| recursion, not an explicit stack | bounded depth (K69), the code reads like the tree | "Readability counts." |
| `match` on `slice.pattern` in `build_tree` | structural pattern matching (3.10+) instead of an `if`/`elif` chain or a dict of lambdas; mypy checks exhaustiveness with `assert_never` | "Readability counts." "Errors should never pass silently." |
| pydantic v2 for the **input** (Kairos YAML) | parse, don't validate: the YAML becomes typed objects at the edge. A discriminated union on `pattern` selects the slice model; a `field_validator(mode="before")` turns the short form `bookId: uuid` into the long form. A bad file fails loudly at load, not deep in a node | "Errors should never pass silently." "In the face of ambiguity, refuse the temptation to guess." |
| pydantic v2 for the **output** (OpenAPI objects) | typed `Operation`, `Response`, `Parameter`, `SchemaObject` with aliases (`in_` -> `in`, `ref` -> `$ref`); `model_dump(mode="json", by_alias=True, exclude_none=True)` gives the JSON. Typos in keys become type errors | "Explicit is better than implicit." |
| frozen `@dataclass(slots=True)` for the **nodes** and fragments, not pydantic | the nodes hold data that pydantic already validated; they need behaviour, identity-free equality and speed, not validation. A dataclass is the standard-library tool for that | "Simple is better than complex." "Special cases aren't special enough to break the rules." |
| dicts only at the last step (JSON dump) | dataclasses and models over `dict[str, Any]` everywhere else; mypy can see the shapes | "Explicit is better than implicit." |
| `pathlib.Path` for model, sidecars, output | `model.with_name(model.name.replace(".kairos.yml", ".kairos.bindings.yml"))` instead of string splicing | "Beautiful is better than ugly." |
| `ruamel.yaml` (YAML 1.2), not PyYAML | Kairos is YAML 1.2 (spec §2). PyYAML is YAML 1.1: it reads the key `on:` (view and message fields, §8.1) as the boolean `True`, and `yes`/`no` as booleans. That silently breaks the model | "Errors should never pass silently." |
| `StrEnum` / `Literal` for Kairos types and patterns | closed sets as types, not strings | "Explicit is better than implicit." |
| pytest functions, fixtures and `parametrize`, not `unittest.TestCase` | one plain `assert` per idea; `parametrize` lists the type table (2.3) as data; a session fixture loads a golden model once | "Simple is better than complex." "Flat is better than nested." |
| ruff (lint + format), mypy `--strict`, uv | one fast tool for style; strict typing makes the Protocol a real contract; uv pins Python 3.12 and the lock file | "Practicality beats purity." |

**Where the choice is not the most Pythonic one, and why it stays:**

- **GoF Composite itself.** In plain Python, a few functions with a `match` on the node kind would be shorter
  ("Simple is better than complex"). The class tree is chosen because the exercise is about the pattern and because it
  makes "each Kairos concept has its OpenAPI part" visible in the code: one class per row group of the mapping table.
- **pydantic for the output.** Plain dicts or TypedDicts would be lighter. pydantic is chosen because CJ asked for it,
  and because aliases and `exclude_none` remove a class of key typos. The OpenAPI subset is small (about 10 models).
  Third-party `openapi-pydantic` is not used: its OpenAPI 3.2 support is unknown (check with context7 at step 9).

---

## 5. Python project layout

Location: `factory/kairos2openapi/` (route and status conventions are target-layer facts, `docs/layers.md`; the
research note says the same for the parked Node generator). Open question Q2: or a separate repo for the interview
portfolio.

```
factory/kairos2openapi/
  pyproject.toml           # Python 3.12, uv; deps: pydantic>=2, ruamel.yaml; dev: pytest, mypy, ruff, openapi-spec-validator>=0.9
  README.md
  src/kairos2openapi/
    __init__.py
    cli.py                 # argparse: convert, precheck, diff; exit 0/1/2
    load.py                # ruamel (YAML 1.2, pure) -> KairosModel (pydantic)
    kairos_model.py        # input models: Field, Command, Screen, View (discriminated), Slice (discriminated), TypeDef, Model
    precondition.py        # validator subprocess (way C), precheck record (way B)
    openapi_model.py       # output models: Document, PathItem, Operation, Parameter, Response, MediaType, SchemaObject, ...
    fragments.py           # Fragment union (frozen dataclasses)
    nodes/
      base.py              # OpenApiPart Protocol, naming helpers (kebab, schema names)
      fields.py            # ScalarFieldNode, ListFieldNode, RecordRefFieldNode, RecordTypeNode
      command.py           # CommandSliceNode, RequestSchemaNode, ReplySchemaNode, ErrorNode, RuleNode, IdempotencyKeyNode
      query.py             # QuerySliceNode, ViewNode
      silent.py            # SilentSliceNode
      model.py             # ModelNode, ContextNode, FileStoreNode, build_tree
    compare.py             # normalise() and diff() for the golden tests and `kairos2openapi diff`
  tests/
    conftest.py            # kairos() fixture: inline YAML snippet -> KairosModel; golden fixtures (session scope)
    unit/                  # one file per node module; inline snippets only
    golden/
      library.precheck.json  gym.precheck.json  ironbark.precheck.json  strandvig.precheck.json
      allowed-differences.toml   # A1..An with reason, each a normaliser rule id
      progress.toml          # golden aspects still expected red (strict xfail ledger)
    test_compare.py        # tests of the normaliser itself
    test_golden.py         # acceptance: library by default; others -m golden_all
    test_cli_tools.py      # -m cli_tools: Redocly lint, openapi-spec-validator CLI
```

CLI:

```
kairos2openapi convert <model.kairos.yml> [-o out.json] [--assume-valid] [--examples] [--extensions]
kairos2openapi precheck <model> [--write tests/golden/<name>.precheck.json]
kairos2openapi diff <model> <served-openapi.json>     # prints the normalised differences, minus the allowed list
```

---

## 6. Tests

### 6.1 Tiers and run times

| tier | command (from `factory/kairos2openapi`) | content | subprocess | expected time |
| --- | --- | --- | --- | --- |
| T0 inner loop | `uv run pytest tests/unit` | unit tests per node, inline Kairos snippets (`kairos("""...""")` fixture) | none | < 1 s (estimate: ~150 tests on 5-20 line snippets) |
| T1 default | `uv run pytest` (`addopts = -m "not golden_all and not cli_tools"`) | T0 + library golden (all aspects) + in-process `openapi-spec-validator` on the converter's library output + precheck record SHA check | none | ~1.5 s (estimate: library load with ruamel pure ~0.3 s, cached in a session fixture; in-process validation of the served library document measured 0.30 s) |
| T2 golden_all | `uv run pytest -m golden_all` | gym, ironbark, strandvig golden + the Node validator once per model (session fixture, way C) + in-process validation | `node validate.mjs` x 4 | ~5 s (validator 0.5-0.7 s per model measured; in-process validation of the ironbark document measured 1.19 s) |
| T3 cli_tools | `uv run pytest -m cli_tools` | Redocly CLI on the four outputs; `openapi-spec-validator` CLI | `npx`, `openapi-spec-validator` | ~20 s warm (Redocly measured 4.05 s warm per file on library); first `npx` download longer |
| CI | T0-T3 | only if CJ wants a CI job (Q3) | | ~30 s |

The default loop never runs Node, never uses the network, never needs a container. The strandvig pair is not on main:
its test reads the path from `KAIROS_ENERGY_RUN` (default: the sibling worktree) and is skipped with a reason when the
file is missing, until the energy run merges.

### 6.2 Unit tests (T0)

One test module per node module. Each test builds a node from a 5-20 line inline snippet and asserts on its
fragment or schema. No golden file in T0. `parametrize` carries the type table (2.3) and the status-code rules.

### 6.3 Golden tests: the four model and OpenAPI pairs

| pair | model | served OpenAPI | covers | tier |
| --- | --- | --- | --- | --- |
| library | `dsl/kairos/examples/library.kairos.yml` | `factory/samples/library/openapi.json` (11 ops: 5 POST, 6 GET) | commands, 201/204, keyed commands (Body, 422), errors (409), all three view shapes, filters, forActor, auth and roles | T1 (default) |
| gym | `dsl/kairos/examples/gym.kairos.yml` | `factory/samples/gym/openapi.json` (28 ops) | `email`, `file` fields and the file store block, record `Photo`, 413/415 | T2 |
| ironbark | `workspaces/gym-examples/run-000002/model/ironbark.kairos.yml` | `workspaces/gym-examples/run-000002/app/openapi.json` (45 ops) | records (`Money`, `Address`, `EmergencyContact`, `Exercise`), decimals, int constraints, optional fields | T2 |
| strandvig | `model/strandvig.kairos.yml` (this repo) | `contracts/openapi.json` (18 ops, no 201) | two contexts, bindings present (no OpenAPI effect), many translations and publications that must render nothing | T2 |

Each served document is the factory-built app's own output; CI checks the committed copy equals what the app serves
(`scripts/openapi-baseline.mjs`). Library is the default because it is the smallest pair with commands, queries,
errors, keys and auth.

**Comparison: normalised structure, not bytes.** `compare.normalise(doc) -> NormalDoc` keeps:

- the set of `(METHOD, path)`; per operation: `operationId`, `tags`;
- parameters as `(in, name, required, type, format)`;
- request body: media types, schema reference name;
- responses: the set of status codes; per status: media types, schema reference name (or `array of <name>`), header
  names, `examples` keys of 409 and 422;
- `components.schemas`: the names; per schema: property names, normalised type (see A3), `format`, `required`
  (normalised, A5/A6), `items`, `$ref` targets, `minLength`, `maxLength`, `pattern` on strings, `minimum`, `maximum`;
- `components.securitySchemes` names and `type`/`scheme`; `security` per operation;
- `tags` names.

It drops all prose (`description`, `summary`, response descriptions), `examples` values, `servers`, `info.version`,
`x-*` keys, and key order.

**Aspects that turn green one by one.** `test_golden.py` is parametrised over `pair x aspect`, with the aspects
`operations`, `parameters`, `request_bodies`, `responses`, `schema_names`, `schema_fields`, `security`, `tags`,
`spec_valid`. Every pair-aspect listed in `tests/golden/progress.toml` is marked `xfail(strict=True)`. When a step
makes one pass, pytest reports XPASS as a failure, and the step removes the line from the ledger. So the acceptance
tests are red from step 0, and turn green step by step, with no test edited by hand.

**Draft allowed-difference list** (what the C#/ASP.NET host adds that no model holds). Each entry is a normaliser
rule with an id; `allowed-differences.toml` gives the reason.

| id | difference | source in the host |
| --- | --- | --- |
| A1 | `servers` (local run URL), `info.version: "1.0.0"` | host template constants |
| A2 | the shapes of `ProblemDetails` and `HttpValidationProblemDetails` (nullable strings, `status` as `[null, integer, string]` with a pattern) | ASP.NET problem details types; only the names are compared |
| A3 | numbers as `[integer, string]` / `[number, string]` with a digit `pattern` | System.Text.Json reads numbers from strings; normalised to `integer` / `number` |
| A4 | `decimal` as `format: double` | C# `decimal` mapped by Microsoft.AspNetCore.OpenApi; the format is dropped on `number` |
| A5 | `<View>Row` schemas have no `required` | the host does not mark row properties; normalised: row `required` ignored |
| A6 | request schemas list optional (nullable) fields in `required` | C# nullable properties; normalised: `required` minus fields whose type includes `null` (to confirm in step 5) |
| A7 | nullability spelled `type: [null, T]` | 3.1/3.2 style; normalised to `nullable: true` plus the base type |
| A8 | all prose: summaries, descriptions, origin texts the host fills in | generated English |
| A9 | `examples` values on properties | compared at most as "present", not by value (the host fills from `example`) |
| A10 | `x-*` extensions and scenario examples that only the converter writes (`--extensions`, `--examples`) | converter-only |
| A11 | key and array order (paths, properties, parameters, `required`) | JSON order carries no meaning here |
| A12 | the file store's `IFormFile` and `FileUploaded` shapes | ASP.NET form-file type; names compared |

Not allowed differences (the converter must match, as conventions): routes and kebab case, operationIds, schema names
(`Body` / `Request` / `Reply` / `Row`), `Kairos-Position`, `Idempotency-Key`, `Idempotent-Replayed`, 201/204/400/401/
403/404/409/413/415/422, the 409 example keys, the file store paths, security per operation. A difference there is a
converter bug or a factory fact the mapping table missed; `kairos2openapi diff` lists it, and the final step writes the
list of differences the bead asks for.

### 6.4 OpenAPI validation with CLI tools

| tool | command | OpenAPI version | tier | measured time |
| --- | --- | --- | --- | --- |
| openapi-spec-validator 0.9.0, library API | `validate(doc, cls=OpenAPIV32SpecValidator)` in the test | 2.0, 3.0, 3.1, 3.2 | T1 (library), T2 (others) | 0.30 s library, 1.19 s ironbark (served documents, both valid) |
| openapi-spec-validator CLI | `uv run openapi-spec-validator --schema 3.2 out/library.openapi.json` | same | T3 | ~1-2 s per file with start-up |
| Redocly CLI 2.65.1 (pinned in `.github/workflows/ci.yml`), same rules as the samples | from the repo root: `npx --yes @redocly/cli@2.65.1 lint <out.json> --config factory/redocly.yaml` | lints 3.2 (the samples are 3.2.0 and pass in CI; library measured: valid, 1 warning) | T3 and CI | 4.05 s warm per file |

`scripts/redocly-lint.mjs` lints only the `apis` list of `factory/redocly.yaml` (library and gym samples) and takes no
file argument, so the converter test calls the pinned CLI directly. Proposed bead (not filed): **redocly-lint.mjs takes
a document path**, so Sentinel (whose guard blocks npx) can lint the converter output too. The converter writes
`openapi: 3.2.0`, as the host does (ADR-0071); both tools read it.

---

## 7. Steps in TDD order (red, green, refactor)

Sizes: S = up to 1 hour, M = 1-3 hours, L = half a day or more. Each step names its first failing test. Green is the
smallest code that passes it; refactor runs with all tests green, then `uv run ruff check`, `uv run ruff format`,
`uv run mypy --strict src tests`.

| # | red: first failing test | green: smallest code | refactor | size | learning step for CJ |
| --- | --- | --- | --- | --- | --- |
| 0 | `test_golden[library-*]` (all aspects, strict xfail via `progress.toml`); `test_package_imports` | `pyproject.toml` (uv, 3.12, ruff, mypy strict, pytest markers `golden_all`, `cli_tools`), empty package, `convert` returns an empty 3.2.0 document | none | S | yes: project setup, markers, strict xfail ledger |
| 1 | `test_normalise_drops_prose_and_servers`, `test_normalise_folds_integer_string_union` (A3), `test_normalise_row_required_ignored` (A5) | `compare.normalise` for the listed keys | one rule function per allowed difference, ids from the TOML | M | yes: pure functions, parametrize over A-rules |
| 2 | `test_load_short_form_field_becomes_long_form`, `test_on_key_stays_a_string` (YAML 1.2), `test_slice_pattern_selects_model` | `load.py` with ruamel; pydantic models for model, field, command, screen, view, slice (discriminated union) | move shared field keys into one base model | M | yes: pydantic v2 validators and discriminated unions |
| 3 | `test_precheck_record_matches_model_sha`, `test_validator_refusal_exits_1` (fake validator JSON with an F2 finding), `test_f57_alone_is_not_a_refusal` | `precondition.py`: parse validator JSON; SHA check; subprocess call behind one function (patched in unit tests) | | S | yes: subprocess isolation and monkeypatch |
| 4 | `test_scalar_field_renders_schema[uuid,string,int,long,decimal,bool,date,datetime,email,file]` | `ScalarFieldNode.schema()` with a type table | the table becomes a module constant | S | yes: the smallest Composite leaf |
| 5 | `test_optional_field_is_nullable`, `test_constraints_copy_to_schema`, `test_example_becomes_examples` | constraints and optional on the leaf | | S | yes |
| 6 | `test_list_of_scalars_renders_array`, `test_record_field_renders_ref`, `test_record_type_renders_component`, `test_wrapper_renders_base_with_rules`, `test_list_of_records` | `ListFieldNode`, `RecordRefFieldNode`, `RecordTypeNode` (first composite, recursion via `items.schema()`) | `field_node(field)` factory with `match` | M | yes: the core recursion |
| 7 | `test_request_schema_lists_required_request_fields`, `test_external_and_actor_fields_are_not_in_the_body`, `test_schema_name_is_body_request_or_command[...]` | `RequestSchemaNode` | naming helpers to `nodes/base.py` | S | yes |
| 8 | `test_command_slice_renders_post_operation` (path, operationId, tag, requestBody) | `CommandSliceNode.render()` yields `PathOperation` and its child schemas | | M | yes: `yield from` over children |
| 9 | `test_minting_command_answers_201_with_reply`, `test_command_without_minted_id_answers_204`, `test_ignore_guard_adds_204`, `test_errors_become_409_examples`, `test_every_command_has_400_and_409`, `test_keyed_command_has_header_and_422` | `ReplySchemaNode`, `ErrorNode`, `IdempotencyKeyNode`, response rules | response building into small pure helpers | M | partly (rules from ADRs; the agent may pair here) |
| 10 | `test_list_view_renders_get_array_of_rows`, `test_single_view_has_path_parameter_and_404`, `test_global_view_returns_one_row`, `test_id_fields_are_optional_filters_with_400`, `test_for_actor_column_is_no_filter` | `QuerySliceNode`, `ViewNode` | | M | yes |
| 11 | `test_automation_translation_publication_render_only_a_note[...]` | `SilentSliceNode` | | S | yes: a null-object leaf |
| 12 | `test_open_model_has_no_security`, `test_secured_command_needs_bearer_401_403_with_screen_role`, `test_view_role_from_lookup_screens`, `test_unread_view_needs_sign_in_only` | security on `ModelNode`, roles resolved in `build_tree` | | M | partly |
| 13 | `test_context_becomes_tag`, `test_build_tree_groups_slices_by_context`, `test_duplicate_schema_with_other_shape_is_refused`, `test_document_is_valid_openapi_3_2` (in-process validator) | `ContextNode`, `ModelNode.document()`, `build_tree` | library aspects turn green here: remove them from `progress.toml` | L | yes: the whole Composite assembled |
| 14 | `test_file_field_adds_file_store_block` | `FileStoreNode` | | S | yes |
| 15 | `test_cli_convert_writes_json`, `test_cli_exit_codes[0,1,2]` | `cli.py` | | S | yes |
| 16 | `test_golden[gym-*]`, `[ironbark-*]`, `[strandvig-*]` under `-m golden_all` | fix what each pair shows; add allowed differences only with a host reason | write `DIFFERENCES.md`-style section into the README: the remaining differences per pair, the bead's comparison | L | yes: reading diffs, deciding bug vs allowed |
| 17 | `test_redocly_lint_passes[library,gym,ironbark,strandvig]`, `test_spec_validator_cli` under `-m cli_tools` | none expected; fix lint findings (operation-4xx, tags) | optional `--examples`, `--extensions` with their own unit tests | M | yes |

Estimated total: about 3-4 working days for an agent; about 1.5-2 weeks of evenings for CJ as an exercise.

**How CJ can do it himself.** Steps 0-8, 10, 11, 13-15 are good learning steps: each adds one node class and one
recursion idea, with a test that names the expected output. Steps 9 and 12 encode factory conventions from ADRs
(status codes, roles); an agent can pre-write their red tests from this plan, so CJ only writes the green code.
Step 16 is the interview story: "my converter and the factory's served document differ in these N places, and here is
why each one is a host artefact or a model fact".

---

## 8. Risks

- **R1 Convention drift.** The converter copies factory conventions (schema names, 204 vs 201, filters). A factory
  change breaks the golden test without a model change. Mitigation: the golden test names the rule; the factory
  source files to read are listed in the README (`CommandSlice.cs`, `QuerySlice.cs`, `OpenApi.cs`, `ViewOperation.cs`).
- **R2 ADR-0070.** The converter can be mistaken for a second contract (section 0). Mitigation: the README says
  "exercise, not contract"; no CI gate without Q1.
- **R3 Precheck record goes stale.** A changed model with an old record fails T1 by design; the message says how to
  refresh it. The real fix is the receipt bead (section 1).
- **R4 Name collisions.** A command named like a record type (K68 is a warning only) gives two schemas with one name.
  The root composite refuses it (step 13 test).
- **R5 ruamel speed.** The pure 1.2 loader is slower than PyYAML's C loader. Measured budget risk for T1; mitigation:
  a session fixture loads each golden model once.
- **R6 Unconfirmed host rules.** A6 (optional request fields in `required`) and the exact 204-next-to-201 rule are read
  from samples and code, not run. Step 5 and step 9 confirm them against the four documents.
- **R7 Energy pair off main.** Pair 4 lives in a worktree; skipped until the energy run merges.

## 9. Open questions for CJ

- **Q1** Exercise only, or a contract-first tool later? The second needs an ADR that amends ADR-0070.
- **Q2** Where does the code live: `factory/kairos2openapi/` in this repo (recommended: the golden files are here) or
  a separate portfolio repo for the Python role?
- **Q3** A CI job for T0-T3 (about 30 s), or local only?
- **Q4** Write it yourself (steps marked "yes"), pair with an agent (agent writes red tests, you write green), or let a
  Rover build it?
- **Q5** Should the converter write scenario examples (`--examples`) and `x-kairos-*` extensions by default? The served
  document has neither; default off keeps the golden comparison simple.
- **Q6** File the two proposed beads? **The last-check receipt records the target checks and the factory stage status**;
  **redocly-lint.mjs takes a document path**.
