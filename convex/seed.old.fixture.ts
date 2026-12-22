import type { MutationCtx } from './_generated/server'
import type { DraftEdit } from './model/content/drafts'

/**
 * What the first seed published and the pages update changes, in its own
 * words (as on `redesign/v3` before the mockups' copy).
 */

/** A body as the first seed wrote it: no added section, no attributes. */
export const OLD_BODY = [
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

export const OLD_PAGE_EDITS: DraftEdit[] = [
  {
    collection: 'profile',
    key: 'main',
    localeEdit: {
      locale: 'it',
      content: {
        languages: 'Francese madrelingua · italiano · inglese',
        percorsoTitle: 'Da Ferrara, un passo alla volta.',
        percorsoOpeningIndexLabel: '',
        percorsoClosingIndexLabel: '',
        stats: [
          {
            label: 'Download/anno · SDK',
            value: '{{m:sdk-downloads}}',
          },
          {
            label: 'Download/anno · expo-mutual-tls',
            value: '{{m:expo-mtls-downloads}}',
          },
          {
            label: 'Lauree',
            value: 'Università di Ferrara',
          },
          {
            label: 'Lingue',
            value: 'Francese, italiano, inglese',
          },
        ],
      },
    },
  },
  {
    collection: 'milestone',
    key: 'unife',
    localeEdit: {
      locale: 'it',
      content: {
        indexLabel: '',
        percorsoTitle: '',
      },
    },
  },
  {
    collection: 'milestone',
    key: 'madisoft',
    localeEdit: {
      locale: 'it',
      content: {
        bullets: [
          'Confini tra moduli e accessibilità bloccanti nel lint',
          'Regole e skill per gli agenti AI del frontend',
        ],
      },
    },
  },
  {
    collection: 'milestone',
    key: 'progetti-miei',
    localeEdit: {
      locale: 'it',
      content: {
        percorsoTitle: '',
        bullets: [
          'LECO: piattaforma learning, Sentry in produzione',
          'Bussola: finanza personale con chat che cita le fonti',
          'Comanda: SaaS per ristoranti, design pronto',
        ],
      },
    },
  },
  {
    collection: 'project',
    key: 'madisoft',
    fields: {
      tagColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
        stats: [],
        proof: '',
      },
    },
  },
  {
    collection: 'project',
    key: 'sdk',
    fields: {
      lastStepColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        sourceText: '',
      },
    },
  },
  {
    collection: 'project',
    key: 'expo',
    fields: {
      lastStepColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        subtitle:
          'Un modulo Expo che autentica l’app con un certificato client, con un’unica API TypeScript per iOS e Android.',
        sourceText: '',
        problem:
          'L’SDK e-receipts doveva parlare con un server che chiede un certificato client. Non c’era un modulo Expo con la stessa API su iOS e Android.',
      },
    },
  },
  {
    collection: 'project',
    key: 'pizzeria',
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
        limits: [
          'Nessuna metrica d’uso pubblicata.',
          'Il nome del cliente non è pubblico.',
        ],
      },
    },
  },
  {
    collection: 'project',
    key: 'leco',
    fields: {
      tagColorToken: '',
      lastStepColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
        stats: [
          {
            label: 'File di test',
            value: '{{m:leco-test-files}}',
          },
        ],
        problem:
          'Volevo una piattaforma in cui chi studia trova insieme feed, domande con risposte e corsi. È il primo dei miei progetti con l’obiettivo di diventare una startup.',
        limits: [
          'Non ci sono ancora metriche d’uso pubbliche.',
          'Costruito fuori orario: volume alto, una persona sola.',
        ],
        proof: '{{m:leco-test-files}} file di test',
      },
    },
  },
  {
    collection: 'project',
    key: 'parseur',
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
      },
    },
  },
  {
    collection: 'project',
    key: 'wortschatz',
    fields: {
      colorToken: 'surface',
    },
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
        problem:
          'Le app di lingue sono generiche e usano poco l’AI per dare contesto alle parole.',
        limits: [
          'La chiave API sta nell’app: va spostata su un backend.',
          'Nessun test né CI; nessuna sincronizzazione.',
        ],
      },
    },
  },
  {
    collection: 'project',
    key: 'bussola',
    fields: {
      colorToken: 'surface',
      tagColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
        architecture: [
          {
            title: 'Expo',
            detail: 'solo interfaccia',
            isEmphasis: false,
          },
          {
            title: 'FastAPI',
            detail: 'l’unico che calcola',
            isEmphasis: true,
          },
          {
            title: 'Postgres + Supabase',
            detail: 'auth, storage, code',
            isEmphasis: false,
          },
          {
            title: 'Fly.io',
            detail: 'deploy',
            isEmphasis: false,
          },
        ],
        architectureNote:
          'Ogni modifica proposta dall’assistente resta una bozza finché la persona non conferma.',
      },
    },
  },
  {
    collection: 'project',
    key: 'comanda',
    fields: {
      tagColorToken: '',
    },
    localeEdit: {
      locale: 'it',
      content: {
        whenText: '',
        sourceText: '',
      },
    },
  },
]

/** A deployment whose history never held what the seed writes today. */
export async function forgetEarlierVersions(ctx: MutationCtx) {
  const pointers = await ctx.db.query('publishedPointers').collect()
  const live = new Set(pointers.map((pointer) => pointer.versionId))
  for (const version of await ctx.db.query('versions').collect()) {
    if (!live.has(version._id)) {
      await ctx.db.delete(version._id)
    }
  }
}
