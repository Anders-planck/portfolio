# 0006 · AI assistant: Vercel AI SDK + Claude inside Convex actions

Status: accepted · 2026-11-24

The CMS assistant runs in Convex Node actions using the Vercel AI SDK with the Anthropic provider: Claude Sonnet 5.5 (`claude-sonnet-5-5`) for rewriting and translation, Claude Haiku 5.5 (`claude-haiku-5-5`) for alt text and SEO. Structured outputs are validated with Zod. Streaming text is persisted to Convex (persistent text streaming) so the UI is reactive and survives reloads. Every run is an `aiSuggestions` row with a state machine (running → ready → accepted/rejected, or failed/cancelled), model, tokens and cost. A monthly budget and a per-request token cap are enforced server-side. The assistant never applies its own suggestion, never adds or changes numbers, never reads reserved projects, and its output passes the reserved-terms and numbers rules before it is shown. `ANTHROPIC_API_KEY` lives in Convex env.

## Amendment · 2026-12-08

- **Known gap:** reserved projects are protected for their *texts* only. Alt text is asked from the image, and an image carries no link to the project that uses it, so an image of a reserved project can be sent to the model if the owner runs alt text on it. Accepted for now; closing it needs the media library to know which images a reserved project uses.
- **Budget:** a run sets its worst case aside when it starts and is charged what it used when it ends, so runs that are still going count against the month.
- **Apply:** the server records accept and undo and refuses them (`stale`) when the text is no longer the one they are about; the editor the owner is in puts the text in the draft through its own autosave.
