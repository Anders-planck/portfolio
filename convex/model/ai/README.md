# AI assistant

Domain code behind `convex/ai.ts` and `convex/aiRun.ts` (ticket 14, ADR 0006, ADR 0011). The assistant only ever proposes: a proposal is a row the owner accepts, rejects or ignores, and nothing it writes is published without the owner. Every function the CMS calls is the owner's (ADR 0005).

## Flow

1. **Start** (`start.ts`): `ai.start({target, mode})` checks, in this order, that a model is set up (`not-configured`), the target is readable and not a reserved project (`reserved-project`: its copy never goes to a third party), there is a text to work on, it is short enough (`MAX_SOURCE_LENGTH`), neither it nor the current text holds a reserved term, and the month's budget covers the worst case of the run (`budget-exceeded`): what finished runs cost (`spentUsd`) plus what running ones have set aside (`reservedUsd`) plus this run's worst case, read from the ledger row. A refusal is a typed result, never a throw. Otherwise it sets the worst case aside (`reservedCostUsd` on the row and in the ledger), inserts a `running` row (`attempt` 1), supersedes a `ready` one of the same target as rejected ("regenerated"), and schedules the action. A second start for a target that is already running is the same run.
2. **Run** (`aiRun.ts` -> `runner.ts`, `'use node'`): `readRunInputs` builds the prompt from Convex content only (`prompt.ts`; the glossary is re-checked against the reserved terms every time it is read, `selectGlossaryForPrompt`), `provider.ts` gives the model, `streamText` with a Zod output `{text, rationale}` streams. While it streams, `saveProgress` writes the partial text at most every 250 ms; each partial is judged first (`proposalcheck.ts`, `isPartial`), so no unchecked text is ever stored or shown. The run stops when the row is no longer `running` (the owner cancelled) or a partial breaks a rule.
3. **Finish** (`progress.ts`): the whole text is judged once more. Passing, the row is `ready` with the cost added; refused (a free number, a placeholder, a malformed or unknown `{{m:…}}`, a number the source did not have, a reserved term, empty, too long), it is `failed` with `output-refused` and the text is wiped. A provider failure is `failed` with `timeout`, `rate-limit`, `refusal`, `cut-off` (the answer hit its token cap) or `unavailable`. Whatever way the run ends, `settleRun` (`settle.ts`) gives back what was set aside and charges what it used, once: the provider's tokens, thinking tokens included (`usage.ts`), or an estimate from characters for a run that was stopped. Thinking is off for every mode (`provider.ts`, `toProviderOptions`: `between_tools` on Sonnet 5.5, `disabled` on Haiku 5.5), so the token cap is all room for the answer.

**One writer per row.** Every report of the action (`saveProgress`, `completeRun`, `abandonRun`) and the scheduled action itself carry the `attempt` they were started for. A retry makes a new attempt (settling a cancelled run's charge by estimate first); what an older attempt reports is ignored.
4. **Decide** (`decisions.ts`): accept (compares the text now in the draft or alt with `before`: if it moved, the typed refusal `stale`, nothing changes; re-reads the reserved terms; a translation writes a `to-review` mark through `writeMarks`; an alt is stored `to-review`), reject (a reason is required), undo an accept (compares the text with `after`, `stale` otherwise; restores an alt, and the translation mark saved at accept, or none), cancel while running, retry a failed or cancelled run. A repeated command changes nothing (DATA-06).

The text of a field is put into the draft by the editor the owner is in (`onApply` of `AiAssist`, through that editor's own autosave), so no editor is ever out of step with the server. The server records the decision and what it implies. **Why not write the draft on accept:** an open editor holds its own copy and merges its edits into one autosave; a second writer under it would race with that save and leave the screen showing text the server no longer holds. Instead the accepted row stays re-appliable: when the text in the field is still `before`, the panel shows "accettata, ma non ancora nel testo" with a button that applies it, so a tab closed before the autosave loses nothing. Undo is offered once the text is `after` (the server checks the same).

## States (`suggestionstate.ts`, pure, tested first)

`running -> ready | failed | cancelled`; `ready -> accepted | rejected`; `accepted -> ready` (undo); `failed | cancelled -> running` (retry). Anything else is `refused`; repeating the command that reached a state is `unchanged`.

## Models, cost and budget

`modes.ts` names the ten requests and their model: `claude-sonnet-5-5` for rewrite, shorten, verify claims, clarity, title, repetitions and translate; `claude-haiku-5-5` for alt text and SEO. `cost.ts` estimates the cost from the tokens the provider reports (and from characters for a run it stopped), and the worst case before a run (per-request token cap per mode plus the input cap). The month is UTC; the budget is `AI_MONTHLY_BUDGET_USD` (default 10).

## Unreviewed AI (`unreviewed.ts`)

Feeds `unreviewedAiFields` of the rule context (`content/rulecontext.ts`): a `ready` proposal on a field, and an accepted translation whose text is still the one accepted and has no reviewed mark. The publish rule `aireviewrule.ts` blocks on them.

## Panoramica

`overview.ts` `readAiStatus` is what Panoramica (`model/publishing/overview.ts`) and every AI panel show: `isConfigured`, `budgetUsd`, `spentUsd`, `pendingCount`, `requestCount`. It reads only the ledger row (`ledger.ts`, table `aiLedger`: one row, the month's spend and count start again each UTC month, reserved and pending carry over), kept in step by start, settle and the decisions.

## Known gap: images of a reserved project

A reserved project's texts never reach the model (`reserved-project`). Alt text for an image is asked from the image itself (`media-alt` target), and the media library does not know which project an image belongs to, so an image used by a reserved project can be sent to the model. The owner chooses what to run alt text on; recorded in ADR 0006.

## Environment (ADR 0011, `model/env.ts` only)

| Variable | Meaning |
|---|---|
| `ANTHROPIC_API_KEY` | The key; without it the assistant answers `not-configured`. |
| `AI_MONTHLY_BUDGET_USD` | Optional, positive number, default 10. |
| `AI_PROVIDER=fake` | Local backend only (loopback `CONVEX_CLOUD_URL`): a fake model for tests and e2e. Ignored anywhere else. |
| `FAKE_AI_REPLY`, `FAKE_AI_FAILURE` | With the fake: the text it answers with, and `timeout`, `rate-limit`, `refusal` or `length` to make it fail. |

## Files

| File | Owns |
|---|---|
| `suggestionstate.ts` | The state machine (pure). |
| `modes.ts` | The requests, their models, token and length caps. |
| `cost.ts` | Cost estimates and the month start (pure). |
| `proposalcheck.ts` | The rules every output passes before it is stored (pure). |
| `prompt.ts`, `source.ts` | The prompt and the text a mode starts from (pure). |
| `target.ts`, `runinputs.ts` | Reading the target and the run's inputs from Convex content. |
| `start.ts`, `progress.ts`, `decisions.ts`, `acceptance.ts` | Starting, writing progress and finishing, deciding, and what accept and undo do beyond the decision. |
| `ledger.ts`, `settle.ts`, `usage.ts` | The one-row ledger, closing a run's books, the provider's token counts. |
| `provider.ts`, `providerfailure.ts`, `runner.ts` | The model (Claude or fake), naming its failures, the streaming run. |
| `overview.ts`, `views.ts`, `rows.ts`, `unreviewed.ts` | What the CMS reads. |
| `tables.ts`, `refusals.ts` | The `aiSuggestions` table and the typed refusals. |
