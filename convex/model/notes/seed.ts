import type { MutationCtx } from '../../_generated/server'
import { findPublishedPointer } from '../content/pointers'
import { publishSelection } from '../content/releases'
import { markSeedTranslationsReviewed } from '../seed/markreviewed'
import { saveSeedNoteDraftEdit } from '../seed/translations'
import type { NoteDraftEdit } from './drafts'

/**
 * The seed note: the one note the mockup (`Nota`) shows as published, in
 * its own words. The section numbers are counted by the site, and "360" is
 * spelled out, since no figure is written by hand (ADR 0004). The footer's
 * file path and its link to an unpublished note are left out (resolution 12).
 */
export const SEED_NOTE = {
  key: 'seed-review-agenti',
  fields: { slug: 'review-agenti', topic: 'ai', linkedProjectKeys: [] },
  localeEdit: {
    locale: 'it',
    content: {
      title: 'Cosa cerco quando rivedo il codice di un agente',
      summary:
        'Cinque errori tipici degli agenti, come li intercetto e perché nessuna review è perfetta.',
      body: [
        'Uso gli agenti ogni giorno. Quello che fanno funziona quasi sempre a schermo. Il problema è quello che non si vede a schermo.',
        '## Perché leggere il diff',
        "Appoggiarsi solo al risultato della UI o della risposta dell'API non basta, perché non le puoi testare a trecentosessanta gradi. Una lettura del codice, anche veloce, è quello che separa «funziona» da «è giusto». Ecco i cinque problemi che cerco.",
        '## Errori di architettura {toc="Architettura" numbered="true"}',
        "Quando non viene controllato, l'agente introduce errori di architettura: una modifica piccola che attraversa livelli che non dovrebbe toccare. Per questo i confini tra moduli li impongo nel lint. Non mi fido della buona volontà, né della mia né dell'agente.",
        '## Codice morto e modifiche parallele {toc="Codice morto" numbered="true"}',
        "Per fare una sola modifica, a volte l'agente ne introduce altre in parallelo che non hanno motivo di esistere. Il risultato è codice morto: file, export e dipendenze che nessuno usa. Uno strumento come knip nel check di pre-commit li fa emergere subito.",
        '## Regole perse a contesto pieno {toc="Regole perse" numbered="true"}',
        "Quando il contesto è pieno, l'agente non riesce più a seguire le regole di sviluppo e scrive codice che non rispetta il clean code previsto dal coding standard. La regola che ne ho tratto: le regole devono stare nel repo e nel lint, non nella memoria dell'agente.",
        '## Decisioni prese da solo {toc="Decisioni da solo" numbered="true"}',
        "Se usi l'agente in modalità automatica, o con i permessi aggirati, ha il diritto di prendere decisioni senza chiederti. Per questo rileggo la logica, non solo il risultato.",
        '## Merge tra worktree che si sovrascrivono {toc="Merge tra worktree" numbered="true"}',
        "Con più agenti o più sessioni in parallelo, ognuno lavora nel suo worktree. Al momento di unire tutto in una PR o in più PR, è l'agente a fare merge e rebase. Se le feature non sono indipendenti, capita spesso che sovrascriva una logica con un'altra, perché non sa quale delle due deve prevalere. Così nascono buchi di logica.",
        ':::case{title="Il metodo: review in loop con agenti a contesto vuoto" toc="Il metodo"}\nChi ha scritto il codice non lo rivede. Uso un altro agente, che non sa niente di quello che è stato fatto e parte con un contesto vuoto. Segue solo il problema e la soluzione di base, e per questo legge il codice con più attenzione e trova le parti che non vanno.\n:::',
        '## Nessuna review è perfetta',
        "Su una feature di Bussola avevo fatto tutto: review sulla UI, review con il loop di agenti, nessun bug di logica trovato. L'ho mergiata. Solo lavorando alla feature successiva mi sono accorto che una scelta di logica che avevo deciso io non era quella giusta.",
        "L'ho corretta con un hotfix. In altri casi metto la correzione direttamente dentro la feature che sto facendo. In entrambi i casi aggiungo il test che l'avrebbe fermata.",
        "> **In una frase:** l'agente scrive veloce, la review decide cosa resta, e ogni errore che passa diventa un test.",
      ].join('\n\n'),
    },
  },
} satisfies NoteDraftEdit

/**
 * Saves and publishes the seed note unless it is already live, so retries
 * are safe. A seed that does not publish is a bug: it throws.
 */
export async function publishSeedNoteOnce(ctx: MutationCtx, now: number) {
  const ref = { collection: 'note' as const, key: SEED_NOTE.key }
  if ((await findPublishedPointer(ctx, ref)) === null) {
    await publishSeedNote(ctx, ref, now)
  }
  await markSeedTranslationsReviewed(ctx, [ref], now)
}

async function publishSeedNote(
  ctx: MutationCtx,
  ref: { collection: 'note'; key: string },
  now: number,
) {
  const { revision } = await saveSeedNoteDraftEdit(ctx, SEED_NOTE, now)
  const outcome = await publishSelection(
    ctx,
    {
      selection: [{ ...ref, revision }],
      note: 'Nota iniziale',
      requestId: 'seed:note:review-agenti',
    },
    now,
  )
  if (outcome.status !== 'published') {
    const messages =
      outcome.status === 'blocked'
        ? outcome.findings.map((finding) => finding.message).join('; ')
        : outcome.status
    throw new Error(`The seed note did not publish: ${messages}`)
  }
}
