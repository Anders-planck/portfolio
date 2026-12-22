import type { QueryCtx } from '../../_generated/server'
import { readPublishedSnapshot } from '../content/pointers'
import { SEED_NOTE } from './seed'

/**
 * The edit that brings the seed note an earlier seed published up to date with
 * mockup Nota. Only a body still as that seed left it changes.
 */

const NOTE = { collection: 'note', key: SEED_NOTE.key } as const

/** The body as the earlier seed wrote it. */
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

export async function readSeedNoteEdit(ctx: QueryCtx) {
  const live = await readPublishedSnapshot(ctx, NOTE)
  const italian =
    live?.collection === 'note'
      ? live.content.find(({ locale }) => locale === 'it')
      : undefined
  if (italian?.body !== OLD_BODY) {
    return null
  }
  const { body } = SEED_NOTE.localeEdit.content
  return { ...NOTE, localeEdit: { locale: 'it' as const, content: { body } } }
}
