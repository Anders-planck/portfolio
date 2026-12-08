# AI assistant

Domain code behind `convex/ai.ts` and `convex/aiRun.ts` (ticket 14, ADR 0006, ADR 0011). The assistant only ever proposes: a proposal is a row the owner accepts, rejects or ignores, and nothing it writes is published without the owner. Every function the CMS calls is the owner's (ADR 0005).

## Flow

1. **Start** (`start.ts`): `ai.start({target, mode})` checks, in this order, that a model is set up (`not-configured`), the target is readable and not a reserved project (`reserved-project`: its copy never goes to a third party), there is a text to work on, it is short enough (`MAX_SOURCE_LENGTH`), neither it nor the current text holds a reserved term, and the month's budget covers the worst case of the run (`budget-exceeded`). A refusal is a typed result, never a throw. Otherwise it inserts a `running` row, supersedes a `ready` one of the same target as rejected ("regenerated"), and schedules the action. A second start for a target that is already running is the same run.
2. **Run** (`aiRun.ts` -> `runner.ts`, `'use node'`): `readRunInputs` builds the prompt from Convex content only (`prompt.ts`; the glossary is re-checked against the reserved terms every time it is read, `selectGlossaryForPrompt`), `provider.ts` gives the model, `streamText` with a Zod output `{text, rationale}` streams. While it streams, `saveProgress` writes the partial text at most every 250 ms; each partial is judged first (`proposalcheck.ts`, `isPartial`), so no unchecked text is ever stored or shown. The run stops when the row is no longer `running` (the owner cancelled) or a partial breaks a rule.
3. **Finish** (`progress.ts`): the whole text is judged once more. Passing, the row is `ready` with the cost added; refused (a free number, a placeholder, a malformed or unknown `{{m:…}}`, a number the source did not have, a reserved term, empty, too long), it is `failed` with `output-refused` and the text is wiped. A provider failure is `failed` with `timeout`, `rate-limit`, `refusal` or `unavailable`.
4. **Decide** (`decisions.ts`): accept (re-reads the reserved terms; a translation writes a `to-review` mark through `writeMarks`; an alt is stored `to-review`), reject (a reason is required), undo an accept (restores an alt), cancel while running, retry a failed or cancelled run. A repeated command changes nothing (DATA-06).

The text of a field is put into the draft by the editor the owner is in (`onApply` of `AiAssist`, through that editor's own autosave), so no editor is ever out of step with the server. The server records the decision and what it implies.

## States (`suggestionstate.ts`, pure, tested first)

`running -> ready | failed | cancelled`; `ready -> accepted | rejected`; `accepted -> ready` (undo); `failed | cancelled -> running` (retry). Anything else is `refused`; repeating the command that reached a state is `unchanged`.

## Models, cost and budget

`modes.ts` names the ten requests and their model: `claude-sonnet-5-5` for rewrite, shorten, verify claims, clarity, title, repetitions and translate; `claude-haiku-5-5` for alt text and SEO. `cost.ts` estimates the cost from the tokens the provider reports (and from characters for a run it stopped), and the worst case before a run (per-request token cap per mode plus the input cap). The month is UTC; the budget is `AI_MONTHLY_BUDGET_USD` (default 10).

## Unreviewed AI (`unreviewed.ts`)

Feeds `unreviewedAiFields` of the rule context (`content/rulecontext.ts`): a `ready` proposal on a field, and an accepted translation whose text is still the one accepted and has no reviewed mark. The publish rule `aireviewrule.ts` blocks on them.

## Panoramica

`overview.ts` `readAiStatus` is what Panoramica shows in place of the "Non ancora attivo" card: `isConfigured`, `budgetUsd`, `spentUsd`, `pendingCount`, `requestCount`.

## Environment (ADR 0011, `model/env.ts` only)

| Variable | Meaning |
|---|---|
| `ANTHROPIC_API_KEY` | The key; without it the assistant answers `not-configured`. |
| `AI_MONTHLY_BUDGET_USD` | Optional, positive number, default 10. |
| `AI_PROVIDER=fake` | Local backend only (loopback `CONVEX_CLOUD_URL`): a fake model for tests and e2e. Ignored anywhere else. |
| `FAKE_AI_REPLY`, `FAKE_AI_FAILURE` | With the fake: the text it answers with, and `timeout`, `rate-limit` or `refusal` to make it fail. |

## Files

| File | Owns |
|---|---|
| `suggestionstate.ts` | The state machine (pure). |
| `modes.ts` | The requests, their models, token and length caps. |
| `cost.ts` | Cost estimates and the month start (pure). |
| `proposalcheck.ts` | The rules every output passes before it is stored (pure). |
| `prompt.ts`, `source.ts` | The prompt and the text a mode starts from (pure). |
| `target.ts`, `runinputs.ts` | Reading the target and the run's inputs from Convex content. |
| `start.ts`, `progress.ts`, `decisions.ts` | Starting, writing progress and finishing, deciding. |
| `provider.ts`, `providerfailure.ts`, `runner.ts` | The model (Claude or fake), naming its failures, the streaming run. |
| `overview.ts`, `views.ts`, `rows.ts`, `unreviewed.ts` | What the CMS reads. |
| `tables.ts`, `refusals.ts` | The `aiSuggestions` table and the typed refusals. |
