/// <reference types="vite/client" />
import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { internal } from './_generated/api'
import type { MutationCtx } from './_generated/server'
import { readPublishedSnapshot } from './model/content/pointers'
import { publishSelection } from './model/content/releases'
import { saveNoteDraftEdit } from './model/notes/drafts'
import schema from './schema'

const modules = import.meta.glob('./**/*.ts')

const KEY = 'seed-review-agenti'

/** A body as the first seed wrote it: no added section, no attributes. */
const OLD_BODY = [
  'Uso gli agenti ogni giorno. Quello che fanno funziona quasi sempre a schermo. Il problema è quello che non si vede a schermo.',
  '## Errori di architettura',
  "Quando non viene controllato, l'agente introduce errori di architettura: una modifica piccola che attraversa livelli che non dovrebbe toccare. Per questo i confini tra moduli li impongo nel lint. Non mi fido della buona volontà, né della mia né dell'agente.",
  '## Codice morto e modifiche parallele',
  "Per fare una sola modifica, a volte l'agente ne introduce altre in parallelo che non hanno motivo di esistere. Il risultato è codice morto: file, export e dipendenze che nessuno usa. Uno strumento come knip nel check di pre-commit li fa emergere subito.",
  '## Regole perse a contesto pieno',
  "Quando il contesto è pieno, l'agente non riesce più a seguire le regole di sviluppo e scrive codice che non rispetta il clean code previsto dal coding standard. La regola che ne ho tratto: le regole devono stare nel repo e nel lint, non nella memoria dell'agente.",
  '## Decisioni prese da solo',
  "Se usi l'agente in modalità automatica, o con i permessi aggirati, ha il diritto di prendere decisioni senza chiederti. Per questo rileggo la logica, non solo il risultato.",
  '## Merge tra worktree che si sovrascrivono',
  "Con più agenti o più sessioni in parallelo, ognuno lavora nel suo worktree. Al momento di unire tutto in una PR o in più PR, è l'agente a fare merge e rebase. Se le feature non sono indipendenti, capita spesso che sovrascriva una logica con un'altra, perché non sa quale delle due deve prevalere. Così nascono buchi di logica.",
  ':::case{title="Il metodo: review in loop con agenti a contesto vuoto"}\nChi ha scritto il codice non lo rivede. Uso un altro agente, che non sa niente di quello che è stato fatto e parte con un contesto vuoto. Segue solo il problema e la soluzione di base, e per questo legge il codice con più attenzione e trova le parti che non vanno.\n:::',
  '## Nessuna review è perfetta',
  "Su una feature di Bussola avevo fatto tutto: review sulla UI, review con il loop di agenti, nessun bug di logica trovato. L'ho mergiata. Solo lavorando alla feature successiva mi sono accorto che una scelta di logica che avevo deciso io non era quella giusta.",
  "L'ho corretta con un hotfix. In altri casi metto la correzione direttamente dentro la feature che sto facendo. In entrambi i casi aggiungo il test che l'avrebbe fermata.",
  "> **In una frase:** l'agente scrive veloce, la review decide cosa resta, e ogni errore che passa diventa un test.",
].join('\n\n')

async function saveBody(ctx: MutationCtx, body: string) {
  return saveNoteDraftEdit(
    ctx,
    { key: KEY, localeEdit: { locale: 'it', content: { body } } },
    1,
  )
}

async function publishBody(ctx: MutationCtx, body: string) {
  const { revision } = await saveBody(ctx, body)
  await publishSelection(
    ctx,
    {
      selection: [{ collection: 'note', key: KEY, revision }],
      note: 'old',
      requestId: 'test:old-note',
    },
    1,
  )
}

async function readBody(ctx: MutationCtx) {
  const note = await readPublishedSnapshot(ctx, {
    collection: 'note',
    key: KEY,
  })
  return note?.collection === 'note' ? note.content[0]?.body : undefined
}

async function setUp(body: string) {
  const convex = convexTest(schema, modules)
  await convex.mutation(internal.seed.publishSeedContent, {})
  await convex.mutation(internal.seed.publishSeedNote, {})
  await convex.run((ctx) => publishBody(ctx, body))
  return convex
}

const update = (convex: Awaited<ReturnType<typeof setUp>>) =>
  convex.mutation(internal.seed.updateSeedPages, {})

test('brings the old seed note up to the mockup’s text, once', async () => {
  const convex = await setUp(OLD_BODY)

  expect(await update(convex)).toEqual({ status: 'updated' })
  const body = await convex.run(readBody)
  expect(body).toContain('## Perché leggere il diff')
  expect(body).toContain('{toc="Architettura" numbered="true"}')
  expect(body).toContain('toc="Il metodo"')
  expect(await update(convex)).toEqual({ status: 'up-to-date' })
})

test('leaves a note the owner rewrote', async () => {
  const convex = await setUp('Un testo mio.')

  expect(await update(convex)).toEqual({ status: 'up-to-date' })
  expect(await convex.run(readBody)).toBe('Un testo mio.')
})

test('stops while the note has unpublished changes', async () => {
  const convex = await setUp(OLD_BODY)
  await convex.run((ctx) => saveBody(ctx, 'Bozza in corso.'))

  expect(await update(convex)).toEqual({
    status: 'draft-pending',
    documents: [`note/${KEY}`],
  })
  expect(await convex.run(readBody)).toBe(OLD_BODY)
})
