# Recipes plan A: discriminator verdicts (Task 1)

Reviewer: an independent Opus agent, not the plan's author. I was asked to challenge the plan, so each verdict below rests on a prototype, the SDK source or published client data, not on opinion. The prototype scripts are throwaway files in the session scratchpad (`disc/recipes.mjs`, `disc/bench.mjs`, `disc/fm.mjs`). The essential numbers are copied here.

| Choice | Verdict |
|---|---|
| (a) Discovery ranking: BM25 over `title + when + tags` | **Approve with changes.** As written it passes the criterion only just (9/10), and it generalises poorly (7/15 on held-out phrasings). Add stemming and the recipe name to the index, and always return a compact index of the axis so the model can pick past a lexical miss. |
| (b) Starter mechanism: a `start` tool | **Approve with changes.** It is the only candidate that keeps starter files out of model context on every client. The plan as written has three holes: the edit anchors, echoing the view back, and how it checks whether a view already exists. |
| (c) Front matter: the tiny parser | **Approve with changes.** `yaml` would be a new dependency, which the criterion rules out. But the parser as specified silently misreads 8 of 12 things a hand author plausibly writes. Harden it and make it loud. |

---

## (a) Discovery ranking

**Criterion:** for the 10 pairs in Task 3, the expected recipe is in the top 3 on its axis in at least 9 of 10. The method is free, local, deterministic, and under 5 ms for 100 recipes.

**Method.** I wrote one-paragraph front matter for all 24 recipes (9 forms, 9 looks, 6 motions). It is taken from `forms.md` and `design-language.md` and written the way Task 5 says recipes will be written. I scored each method on the plan's 10 pairs. I also wrote 15 held-out paraphrases after the front matter was done, in the words a person would use (for example "show my kid how volcanoes erupt" or "which electric car should I buy"). A hit needs rank ≤ 3 **and a non-zero score**: a zero-score "hit" only happens because the name tie-break is alphabetical.

Bias disclosure: I had seen the 10 pairs before writing the front matter, so the 10/10 results flatter every lexical method. The held-out column is the honest signal. The plan's author, writing Task 5, will have the same bias, which is the first failure mode below.

| Method | Plan's 10 pairs | 15 held-out | Free, local, deterministic, on hosted |
|---|---|---|---|
| BM25 as the plan specifies (global idf, no stemming, name not indexed) | **9/10**: misses "rank laptops…" because `rank` ≠ `ranking` | 7/15 | yes |
| BM25 + light suffix stemmer (~10 lines) | 10/10 | 9/15 | yes |
| BM25 with idf per axis + stemmer | 10/10 | 9/15 | yes |
| Tag overlap only | 4/10 | 4/15 | yes; fails the criterion |
| TF-IDF cosine + stemmer | 10/10 | 9/15 | yes; no better than BM25 |
| Embeddings, `qwen3-embedding:0.6b` (local Ollama, no query instruction) | 9/10 | **13/15** | **no**: hosted has no Ollama, and a query needs the model at query time |
| Embeddings, `qwen3-embedding:8b` | 8/10 | 13/15 | no |
| *Missed by the plan:* the model picks from a compact axis index | not measurable without an LLM | n/a | yes: 1.8 k chars for 24 recipes (name + tags), about 7.5 k at 100 |

(`nomic-embed-text` isn't pulled on this machine. The qwen3 embedders stand in for "local embeddings", and the conclusion doesn't depend on which one.)

**Latency** (BM25 + stem, 100 recipes): building the index takes 2.6 ms once at load, and a query takes 0.009 ms. It is deterministic across rebuilds (byte-identical scores). `""`, `"qwzx"` and `"bachon ke liye chand"` all score 0 everywhere, so they fall to the `DEFAULTS` as the plan intends.

**Why approve:** BM25 + stem meets the criterion (10/10, ≪ 5 ms, deterministic, no service). Embeddings are better at semantics (13/15 held out), but they fail "no service needed on hosted". The other ways to embed in-process (a transformers.js/ONNX model) add a dependency and a model download, and they break the 5 ms budget. Tag overlap fails outright.

**What the plan missed (failure modes):**
1. **The test overfits the author.** The person who writes the `when` text (Task 5) also knows the 10 needs, so 10/10 proves little. Every held-out miss is a vocabulary gap: `kid` vs `children`, `seismic` vs `seismograph`, `homepage`/`startup` vs `landing`, `birds` vs `nature`, `buy`/`car` vs `decide`/`options`. Pack authors adding the ~20 future looks won't anticipate the words people use either.
2. **An all-zero axis hides the catalog.** When nothing matches on an axis, `findRecipes` returns only the default (editorial-paper, explainer). The model never learns that `field-guide` exists for "birds of north america". 6 of the 15 held-out misses were all-zero axes.
3. **No stemming in the spec:** `rank`/`ranking`, `kids`/`kid`, `drawing`/`draw`, `explains`/`explain`. This alone is the 10th pair.
4. **The recipe name isn't indexed**, though it is often the best keyword (`ranking`, `landing`, `blueprint`).
5. **Global idf across axes** lets a common word on one axis dilute another. Idf per axis gave the same hit counts here, but it is the safer choice as the catalog grows unevenly (about 30 looks against 9 forms).

**Required changes to Task 3:**
- Ranking: BM25 (k1 1.2, b 0.75) over `name` (split on `-`), `title`, `when` and `tags` (tags ×2). Use a fixed light suffix stemmer (plural `s`/`es`/`ies`, `ing`, `ed`, `ly`) applied to both the query and the document. Compute idf **per axis**. Ties break by name.
- `formatFind` **always** ends each axis with a one-line compact index of every recipe on that axis that isn't already picked: `` Also on this axis: `look/field-guide` (nature, illustrated, …), … `` (name + tags only, so it stays under 7.5 k chars at 100 recipes). Then the model, which is better at semantics than BM25, can override a lexical miss. When an axis scores all zero, say so plainly ("nothing matched; pick from the list") instead of presenting the default as a match.
- Add the 15 held-out paraphrases (listed below) to `recipes-find.test.ts` as a **tracking** test. Assert that the expected recipe is either in the top 3 **or** named in the compact index. That way every expected name stays visible to the model, without asserting ≥ 9/10 on wording the author tuned. Keep the 10 pairs at ≥ 9/10, with the non-zero-score rule.
- Raise the `formatFind` length bound from 6,000 to 10,000 characters to fit the index at 100 recipes, or cap the index at 40 names per axis with a "more: aurora_guide({recipe}) lists them" line.

Held-out set (need → axis/expected): how does a jet turbine work → form/mechanism; show my kid how volcanoes erupt → look/picture-book; which electric car should I buy → form/ranking; seismic activity near tokyo this week → look/seismograph; homepage for my startup → form/landing; schematic of a suspension bridge → look/blueprint; keep an eye on our server errors → form/monitor; what would my mortgage cost if rates go up → form/what-if; tell the story of rising rents in berlin → form/story; animate the phases of the moon as I scroll → motion/scroll-scrub; browse every pokemon by type → form/reference; birds of north america → look/field-guide; launch film for a new phone → look/cinematic-dark; slice sales by region and month → form/inspector; map of a hiking route drawing itself → motion/draw-on.

---

## (b) Starter mechanism

**Criterion:** a model gets a working starter rendered without starter files passing through its context. It works on hosted. It adds no field to the view format and changes nothing in `render`.

**Candidates:**

| Candidate | Files out of context? | Hosted? | View format / `render` untouched? |
|---|---|---|---|
| `start` tool (plan default) | **yes**: the server builds and POSTs the view | yes: `createAuroraMcpServer` forwards to `internalBase` with the bearer, the same path `render` uses | yes |
| `aurora_guide({recipe})` returns view JSON, and the model sends it to `render` | **no**: passes through twice (read, then resent as output tokens). The shells come from today's examples, which are 7.9–21 KB (`blueprint` 7.9 KB, `inspector` 10.8 KB, `fieldguide` 21 KB `view.json`), so about 4–10 k tokens per start, and small models transcribe 10 KB of TSX unreliably | yes | yes |
| MCP prompt that embeds the view | **no**: a prompt's messages are inserted into the conversation. Also, users invoke prompts and models don't | partly (see below) | yes |
| *Missed by the plan:* a resource the model reads by `resource_link` | **no**: still has to be read and resent | partly | yes |
| *Missed by the plan:* `render` accepts `{"from": "look/x"}` | yes | yes | **no**: changes `render`, rejected by the criterion |
| *Missed by the plan:* a `start` route on the HTTP API (`POST /api/views/start`) that the MCP tool calls | yes | yes | yes. This is the same tool with the server logic behind the HTTP API, which also gives an atomic create (see 3 below) |

**Do clients surface prompts and resources to the model?** Evidence: the `mcp-client-capabilities` index (npm 0.0.14 README) lists **ChatGPT: tools only (resources ❌, prompts ❌)** and **opencode: tools only (resources ❌, prompts ❌)**. Claude.ai, Claude Code and Cursor list all three. In Claude.ai and Claude Desktop, though, prompts and resources are picked by the user from the attach/slash menu, not called by the model. Claude Code is the one client here that gives the model resource-reading tools. So only a **tool** reaches the model on all of Kush's targets (hosted over Claude.ai/ChatGPT, Haiku in Claude Code, the local model in opencode). The plan's resources and prompt are fine as extras, but must never be the only way to get a recipe, and they aren't. SDK 1.32.2 has `registerResource` (static URI or `ResourceTemplate`) and `registerPrompt`, and both work on the stateless per-request hosted server.

**Verdict: approve `start`.** It is the only candidate that meets every part of the criterion.

**What the plan missed (failure modes):**
1. **The model can't edit what it never saw.** `patch` `editFile` with `edits` needs each `find` to occur **exactly once** in the current file (`packages/spec/src/ops.ts` `editFiles`: "find text occurs n times (it must occur exactly once…)"). A model that never saw `App.tsx` can't write a valid `find`, and no MCP tool returns a view's files today, so it would guess and fail, or fall back to rewriting whole files. The "replace map" (the look's `## Starter` section) must give the **design item id**, each file path, and **verbatim, unique anchor strings** (e.g. `{/* SLOT: body */}`, `const TITLE = "…"`, the palette token block). It should also say plainly that the form's `Body.tsx` is meant to be replaced whole with `editFile {content}`.
2. **Echoing the view defeats the purpose.** The spec says `start` "returns the view". If the result contains the view JSON, the files land in context anyway. The result must be the POST result (id, version, url, problems) plus the replace map, never the files.
3. **The existence check is not atomic and can mistake errors.** `GET /api/views/<id>/status` gives 404 for a missing view (`intake.status` throws `IntakeError(…, 404)`), but `call()` folds every failure into `isError` text. If `start` treats any error as "free", a 401, 5xx or unreachable server leads to a POST anyway (or a confusing message). And two concurrent `start` calls with one id both pass the check, and the second overwrites as version 2. Either parse the status code and proceed **only on 404**, or (better) add an atomic create-if-absent on the server (`intake.render` with an `ifAbsent` flag behind a new `POST /api/views/start` route; the HTTP API, not the view format).
4. **Starter data on hosted.** A starter `view.json` must use `{inline: [...]}` data and http(s) media only, or it fails the hosted forbid list on the first `start`. Test `start` on hosted, not just locally.

**Required changes to Task 6:**
- The `start` result text contains no starter file content. Test: the result has fewer than 2,000 characters and doesn't contain a distinctive line from the starter's `App.tsx`.
- The replace map lists the item id, file paths and anchors. Test: for every look with a starter, **every anchor in its map occurs exactly once** in the files `buildStarterView` produces. Then one end-to-end check: `start`, then `patch` with an `editFile` on one anchor from the map, which succeeds at version 2.
- Existence check: proceed only on a 404. Any other error is returned as-is. Prefer an atomic `ifAbsent` create. Add a test with an unreachable server or a 401 that asserts no POST was made.
- Hosted test: `start` against a hosted server succeeds for each starter, with no forbid-list problems.

---

## (c) Front-matter format

**Criterion:** a pack author can write it by hand, and it parses with no new dependency.

**Dependency check:** neither `yaml` nor `js-yaml` is in the tree (`npm ls yaml js-yaml` is empty; no `node_modules/yaml`). The server's dependencies are `@aurora/engine`, `@aurora/spec`, `@modelcontextprotocol/sdk`, `ws` and `zod`. Node 24 has no built-in YAML. So `yaml` fails the criterion, and the tiny parser is the only candidate that passes. *Missed alternatives:* JSON front matter (no dependency, but hostile to write by hand: escaping, no trailing commas) and TOML (needs a dependency). Both rejected.

**Evidence, the parser exactly as Task 2 specifies, on 12 plausible hand-written inputs:**

| Input | Result |
|---|---|
| plain `key: value`, value containing `:` | correct |
| CRLF line endings (Windows editor) | rejected as "no front matter" |
| UTF-8 BOM | rejected as "no front matter" |
| `--- ` with a trailing space | rejected as "no front matter" |
| `title: "Blueprint"` (quoted, as YAML habit and aurora's own SKILL.md do) | **silently** keeps the quotes in the title and tags |
| `tags: [a, b]` | **silently** gives tags `["[a", "b]"]` |
| `tags:` then `  - a` lines | **silently** gives `tags: []` |
| `when: >` folded block | **silently** gives `when: ">"` (so discovery matches nothing) |
| `when` wrapped onto an indented second line | **silently** drops the rest of the paragraph |
| typo `tag: a, b` | **silently** ignored ("unknown keys are ignored"), so the recipe is never found by its tags |
| duplicate `title:` | the last one wins silently |
| a `# comment` line | ignored (fine), but `# note: x` would become a key |

That is 8 of 12 wrong, 5 of them silently. A silent misparse of `when` or `tags` is the worst outcome for this feature: the recipe loads, looks fine and is never found.

**Verdict: approve the tiny parser, with required changes to Task 2:**
- Normalise before parsing: strip a BOM, turn CRLF into LF, and allow trailing whitespace on the `---` lines.
- Strip one pair of matching surrounding quotes from any value and from each list item. Accept `[a, b]` as a list.
- **Reject loudly** (the loader warns and skips the recipe, naming the line): any indented or continuation line, any line starting with `- `, a value that is exactly `>` or `|`, a duplicate key, and a non-comment line with no colon. The message suggests "one line per key; lists are comma-separated".
- **Warn** on unknown keys, naming the nearest known key (`tag` → did you mean `tags`?). Don't skip for this.
- Warn when `pairs`/`avoid` name an `axis/name` that doesn't exist after loading, and when a `kit` name isn't a kit export.
- Add a test for each row of the table above.

---

## Changes made to the plan

Nothing was rejected outright: all three defaults stand. The required changes above are part of each task's acceptance tests, so a short "Task 1 verdict" block now opens Tasks 2, 3 and 6 in `2026-11-19-recipes-a-foundation.md` and points back here.
