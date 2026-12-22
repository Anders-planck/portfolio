import type { MutationCtx } from '../../_generated/server'
import { type DraftEdit, saveDraftEdit } from '../content/drafts'
import { findPublishedPointer } from '../content/pointers'
import type { ProjectContentFields, ProjectFields } from '../content/project'
import { publishSelection } from '../content/releases'
import { seedMetricsOnce } from '../metrics/seed'

/**
 * Seed the nine projects of the `ProgettoView` and `Lavori` mockups (PLAN →
 * Seed content), in the mockup's order. Left out on purpose, because the
 * rules and the PLAN forbid shipping them:
 * - every free number (ADR 0004): counts, versions, dates and durations in
 *   the copy. A figure appears only as a reference to a metric that exists
 *   (`seed:seedMetrics`); the others wait for the owner to add the metric in
 *   Fonti, so those projects have fewer "In breve" rows than the mockup.
 * - the placeholders "[Due o tre righe tue.]" (Cosa ho imparato, all nine),
 *   the pizzeria's client need and LECO's users: the fields stay empty and
 *   the page leaves them out (docs/redesign/OWNER-STEPS.md lists them).
 * - everything that tells the reserved project's product or domain: its title
 *   is the employer's name and its copy is method only.
 * Only Italian: the other locales fall back to it until the owner translates.
 */

const NO_LINKS = { repo: '', npm: '', live: '' }

type SeedFields = Omit<
  ProjectFields,
  'order' | 'tagColorToken' | 'lastStepColorToken' | 'aiShare'
> &
  Partial<
    Pick<ProjectFields, 'tagColorToken' | 'lastStepColorToken' | 'aiShare'>
  >
type SeedContent = Pick<
  ProjectContentFields,
  | 'title'
  | 'line'
  | 'proof'
  | 'subtitle'
  | 'problemTitle'
  | 'problem'
  | 'architectureNote'
  | 'aiProduct'
  | 'aiDev'
> &
  Partial<
    Pick<
      ProjectContentFields,
      | 'stats'
      | 'architecture'
      | 'limits'
      | 'learned'
      | 'whenText'
      | 'sourceText'
      | 'aiShareLabel'
    >
  >

interface SeedProject {
  key: string
  fields: SeedFields
  content: SeedContent
}

/** Addresses the owner checked as public and answering. */
const toNpmAndRepo = (name: string) => ({
  npm: `https://www.npmjs.com/package/@a-cube-io/${name}`,
  repo: `https://github.com/a-cube-io/${name}`,
  live: '',
})
const toShare = (countMetricKey: string, totalMetricKey: string) => ({
  countMetricKey,
  totalMetricKey,
})
const LABEL_SIGNED = 'dei commit co-firmati con Claude'
const LABEL_WITH_AGENT = 'dei commit con un agente'

const step = (title: string, detail: string, isEmphasis = false) => ({
  title,
  detail,
  isEmphasis,
})

export const SEED_PROJECTS: readonly SeedProject[] = [
  {
    key: 'madisoft',
    fields: {
      kind: 'work',
      stage: 'production',
      visibility: 'reserved',
      colorToken: 'surface',
      tagColorToken: 'accent',
      isHidden: false,
      startedOn: { year: 2026, month: 3 },
      endedOn: null,
      organization: 'Madisoft',
      links: NO_LINKS,
    },
    content: {
      title: 'Madisoft',
      line: 'Responsabile del frontend',
      proof: '{{m:madisoft-prs}} PR',
      subtitle:
        'Responsabile del frontend: impianto, regole, test. Il prodotto resta riservato: racconto come lo costruisco, non cosa fa.',
      whenText: 'mar 2026 — oggi · repo privato',
      sourceText: 'Fonte: GitHub (repo privato)',
      problemTitle: 'Un frontend che regge un team e gli agenti',
      problem:
        'Il frontend doveva crescere in fretta senza perdere coerenza, con persone e agenti AI che ci lavorano insieme ogni giorno.',
      architecture: [
        step('React + Vite', 'moduli per feature, design system aziendale'),
        step('Confini nel lint', 'tra moduli e accessibilità, bloccanti', true),
        step('RTK Query + MSW', 'contratti frontend/backend documentati'),
        step('API Symfony', 'backend del team'),
      ],
      architectureNote:
        'Guardie al commit e al push con husky e lint-staged; CI in parallelo a blocchi; copertura su ogni PR.',
      stats: [{ label: 'PR mergiati', value: '{{m:madisoft-prs}}' }],
      aiProduct: 'Non ne parlo: riguarda il prodotto, che è riservato.',
      aiDev:
        'Ho scritto AGENTS.md, un CODING_STANDARDS e una skill con i documenti del progetto; gli hook limitano cosa possono fare gli agenti.',
      limits: [
        'I dettagli del prodotto sono riservati.',
        'Il titolo è Software Engineer: «responsabile del frontend» descrive il lavoro, non un titolo formale.',
      ],
    },
  },
  {
    key: 'sdk',
    fields: {
      kind: 'open-source',
      stage: 'production',
      visibility: 'public',
      colorToken: 'blue',
      lastStepColorToken: 'blue',
      isHidden: false,
      aiShare: toShare('sdk-agent-commits', 'sdk-commits'),
      startedOn: { year: 2025, month: null },
      endedOn: { year: 2026, month: null },
      organization: 'A-Cube',
      links: toNpmAndRepo('ereceipts-js-sdk'),
    },
    content: {
      title: 'SDK e-receipts',
      line: 'TypeScript per Node e React Native',
      proof: '{{m:sdk-downloads}} download/anno',
      subtitle:
        'Una libreria TypeScript per Node e React Native: stessa logica, adapter per piattaforma, mTLS su mobile.',
      sourceText: 'Fonti: npm e GitHub',
      stats: [
        { label: 'Download npm/anno', value: '{{m:sdk-downloads}}' },
        { label: 'Commit miei', value: '{{m:sdk-commits}}' },
      ],
      problemTitle: 'Un solo SDK, server e mobile',
      problem:
        'A-Cube aveva bisogno di un unico SDK per gli scontrini elettronici, usabile sia da server Node sia da app React Native.',
      architecture: [
        step('domain', 'regole e modelli'),
        step('application', 'servizi e porte', true),
        step('adapters', 'node | react-native'),
        step('mTLS su mobile', 'tramite expo-mutual-tls'),
      ],
      architectureNote: 'Architettura esagonale; Zod, RxJS, axios, idb.',
      aiProduct: 'Nessuna.',
      aiShareLabel: 'dei commit con Claude Code',
      aiDev:
        '{{m:sdk-agent-commits}} commit su {{m:sdk-commits:total}} fatti con Claude Code; il resto senza agenti.',
      limits: [
        'Nessuna CI nel repo pubblico.',
        'Le versioni npm uscite dopo la mia uscita da A-Cube non sono mie.',
      ],
    },
  },
  {
    key: 'expo',
    fields: {
      kind: 'open-source',
      stage: 'production',
      visibility: 'public',
      colorToken: 'accent',
      lastStepColorToken: 'teal',
      isHidden: false,
      aiShare: toShare('expo-mtls-agent-commits', 'expo-mtls-commits'),
      startedOn: { year: 2025, month: 8 },
      endedOn: { year: 2025, month: 10 },
      organization: 'A-Cube',
      links: toNpmAndRepo('expo-mutual-tls'),
    },
    content: {
      title: 'Expo Mutual TLS',
      line: 'Swift + Kotlin, un’API sola',
      proof: '{{m:expo-mtls-downloads}} download · {{m:expo-mtls-commits}}',
      subtitle:
        "Un modulo Expo che autentica l'app con un certificato client, con un'unica API TypeScript per iOS e Android.",
      sourceText: 'Fonti: npm e GitHub',
      stats: [
        { label: 'Download npm/anno', value: '{{m:expo-mtls-downloads}}' },
        { label: 'Commit miei', value: '{{m:expo-mtls-commits}}' },
      ],
      problemTitle: 'Un certificato client, anche da React Native',
      problem:
        "L'SDK e-receipts doveva parlare con un server che chiede un certificato client. Non c'era un modulo Expo con la stessa API su iOS e Android.",
      architecture: [
        step('API TypeScript', 'ExpoMutualTlsModule.ts'),
        step('Expo Modules', 'ponte unico verso il nativo'),
        step('iOS · Swift', 'SSLContextManager + Keychain', true),
        step('Android · Kotlin', 'Keystore + PemCertificateParser'),
      ],
      architectureNote:
        'Eventi comuni alle due piattaforme: onCertificateExpiry, onError, onDebugLog.',
      aiProduct: 'Nessuna: è un modulo di rete e sicurezza.',
      aiShareLabel: LABEL_WITH_AGENT,
      aiDev:
        'Nessun commit co-firmato da agenti: Swift e Kotlin scritti senza agenti.',
      limits: [
        'La biometria (o il PIN) è richiesta solo su Android; su iOS non ancora.',
        'Il repo non ha test automatici né CI.',
      ],
    },
  },
  {
    key: 'pizzeria',
    fields: {
      kind: 'client',
      stage: 'production',
      visibility: 'public',
      colorToken: 'orange',
      isHidden: false,
      aiShare: toShare('pizzeria-agent-commits', 'pizzeria-commits'),
      startedOn: { year: 2026, month: null },
      endedOn: null,
      organization: '',
      links: NO_LINKS,
    },
    content: {
      title: 'Ordini da QR per una pizzeria',
      line: 'Cucina in tempo reale',
      proof: '',
      subtitle:
        'Ordini dal tavolo con il QR, schermi della cucina aggiornati in tempo reale e approvazione degli orari.',
      whenText: '2026 · in produzione',
      sourceText: 'Fonte: GitHub (repo del cliente)',
      stats: [
        {
          label: 'Co-firmati con Claude',
          value: '{{m:pizzeria-agent-commits}}',
        },
        { label: 'CI', value: 'su ogni PR' },
      ],
      problemTitle: 'Dal tavolo alla cucina, senza passaggi a voce',
      problem: '',
      architecture: [
        step('Next', 'sito, tavolo e banco'),
        step('Drizzle + Neon', 'Postgres serverless'),
        step('SSE', 'schermi cucina in tempo reale', true),
        step('next-auth', 'accesso dello staff'),
      ],
      architectureNote:
        'Regole vincolanti in CODING_STANDARDS, confini tra cartelle nel lint, knip nel check pre-commit e in CI.',
      aiProduct: 'Nessuna.',
      aiShareLabel: LABEL_SIGNED,
      aiDev:
        '{{m:pizzeria-agent-commits}} commit su {{m:pizzeria-commits}} co-firmati con Claude, dentro regole e CI obbligatorie. Caso reale: una risposta del cliente poteva cambiare un ordine già deciso; chiuso con condizioni nella stessa transazione.',
      limits: [
        "Nessuna metrica d'uso pubblicata.",
        'Il nome del cliente non è pubblico.',
      ],
    },
  },
  {
    key: 'leco',
    fields: {
      kind: 'personal',
      stage: 'production',
      visibility: 'public',
      colorToken: 'yellow',
      tagColorToken: 'neutral',
      lastStepColorToken: 'orange',
      isHidden: false,
      aiShare: toShare('leco-agent-commits', 'leco-all-commits'),
      startedOn: { year: 2026, month: 4 },
      endedOn: { year: 2026, month: 8 },
      organization: '',
      links: { ...NO_LINKS, live: 'https://leco.app' },
    },
    content: {
      title: 'LECO',
      line: 'Laravel · TanStack · GCP',
      proof: '{{m:leco-commits}} commit · Sentry',
      subtitle:
        'Una piattaforma di apprendimento con feed, domande e risposte e corsi, costruita da solo: API, frontend, back-office e infrastruttura.',
      whenText: 'apr–ago 2026 · sere e weekend',
      sourceText: 'Fonte: GitHub (repo privati)',
      stats: [
        { label: 'Commit miei', value: '{{m:leco-commits}}' },
        { label: 'File di test', value: '{{m:leco-test-files}}' },
      ],
      problemTitle: 'Studiare senza saltare tra dieci strumenti',
      problem:
        "Volevo una piattaforma in cui chi studia trova insieme feed, domande con risposte e corsi. È il primo dei miei progetti con l'obiettivo di diventare una startup.",
      architecture: [
        step('App e back-office', 'TanStack Start'),
        step(
          'API Laravel',
          'domini e azioni separati, API versionata, OpenAPI',
          true,
        ),
        step('Postgres + Redis', 'dati e code'),
        step('GCP + Cloudflare', 'Terraform, ADR, Sentry'),
      ],
      architectureNote:
        'Deploy da CI, con un controllo che blocca modifiche manuali all’infrastruttura.',
      aiProduct:
        'Embedding del feed con Gemini, Anthropic come riserva. Calcolati in background, mai durante la richiesta; se il provider cade, il ranking torna neutro.',
      aiShareLabel: LABEL_SIGNED,
      aiDev:
        'AGENTS.md e CLAUDE.md in ogni repo, CI obbligatoria; {{m:leco-agent-commits}} commit su {{m:leco-all-commits}} co-firmati con Claude.',
      limits: [
        "Non ci sono ancora metriche d'uso pubbliche.",
        'Costruito fuori orario: volume alto, una persona sola.',
      ],
    },
  },
  {
    key: 'parseur',
    fields: {
      kind: 'prototype',
      stage: 'production',
      visibility: 'public',
      colorToken: 'teal',
      isHidden: false,
      aiShare: toShare('parseur-agent-commits', 'parseur-commits'),
      startedOn: { year: 2025, month: 10 },
      endedOn: { year: 2025, month: 10 },
      organization: '',
      links: {
        ...NO_LINKS,
        live: 'https://parseur.vercel.app',
        repo: 'https://github.com/Anders-planck/parseur',
      },
    },
    content: {
      title: 'Parseur',
      line: 'OpenAI + Claude, output Zod',
      proof: 'Online',
      subtitle:
        'Estrae dati strutturati da PDF e immagini con OpenAI e Claude, e chiede una revisione umana quando non è sicuro.',
      whenText: 'ott 2025',
      sourceText: 'Fonte: GitHub pubblico',
      stats: [{ label: 'Commit', value: '{{m:parseur-commits}}' }],
      problemTitle: 'Documenti senza regole per ogni layout',
      problem:
        'Le pipeline OCR tradizionali sono fragili e chiedono regole manuali per ogni layout.',
      architecture: [
        step('Next', 'upload e revisione'),
        step(
          'Inngest',
          'scarica → classifica → estrai → valida → correggi',
          true,
        ),
        step('OpenAI + Anthropic', 'output Zod, strategie multi-provider'),
        step('Prisma + Neon · S3/MinIO', 'dati e file'),
      ],
      architectureNote: 'Retry su ogni passo della pipeline.',
      aiProduct:
        'È il cuore del prodotto: output validato con Zod, regole deterministiche che pesano più del modello, stato «da rivedere» se la confidenza è bassa.',
      aiShareLabel: LABEL_WITH_AGENT,
      aiDev: 'Nessun commit co-firmato da agenti.',
      limits: [
        'Prototipo di pochi giorni.',
        'Il costo per chiamata non è tracciato; nessun confronto misurato tra i modelli.',
      ],
    },
  },
  {
    key: 'wortschatz',
    fields: {
      kind: 'personal',
      stage: 'production',
      visibility: 'public',
      colorToken: 'purple',
      isHidden: false,
      startedOn: { year: 2026, month: null },
      endedOn: null,
      organization: '',
      links: {
        ...NO_LINKS,
        repo: 'https://github.com/Anders-planck/wortschatz',
      },
    },
    content: {
      title: 'Wortschatz',
      line: 'FSRS · Gemini con costo',
      proof: 'Repo pubblico',
      subtitle:
        'Tedesco per italiani: vocabolario, ripetizione dilazionata, conversazione e letture graduate.',
      whenText: '2026 · repo pubblico',
      sourceText: 'Fonte: GitHub pubblico',
      stats: [{ label: 'Ripetizione', value: 'FSRS' }],
      problemTitle: 'Parole con un contesto',
      problem:
        "Le app di lingue sono generiche e usano poco l'AI per dare contesto alle parole.",
      architecture: [
        step('Expo Router', 'schermate per funzione'),
        step('Moduli per feature', 'ripasso, chat, letture'),
        step('expo-sqlite', 'dati in locale', true),
        step('Gemini', 'chiamato dal client'),
      ],
      architectureNote: 'ts-fsrs per la ripetizione dilazionata.',
      aiProduct:
        'Gemini con output tipizzato Zod; ogni chiamata registra token e costo in una tabella dedicata.',
      aiDev: 'Specifiche e piani scritti in docs/ prima del codice.',
      limits: [
        "La chiave API sta nell'app: va spostata su un backend.",
        'Nessun test né CI; nessuna sincronizzazione.',
      ],
    },
  },
  {
    key: 'bussola',
    fields: {
      kind: 'personal',
      stage: 'development',
      visibility: 'public',
      colorToken: 'gray',
      tagColorToken: 'yellow',
      isHidden: false,
      aiShare: toShare('bussola-agent-commits', 'bussola-commits'),
      startedOn: { year: 2026, month: 10 },
      endedOn: null,
      organization: '',
      links: NO_LINKS,
    },
    content: {
      title: 'Bussola',
      line: 'Chat finanziaria con fonti',
      proof: '',
      subtitle:
        'Finanza personale con al centro la chat «Chiedi ai tuoi soldi…»: quanto puoi spendere, quanto ti resta, sempre con le fonti.',
      whenText: 'da ott 2026 · repo privato',
      sourceText: 'Fonte: GitHub (repo privato)',
      stats: [{ label: 'Commit', value: '{{m:bussola-commits}}' }],
      problemTitle: 'Risposte sui soldi che non inventano',
      problem:
        'Volevo gestire le mie finanze senza fogli di calcolo, con risposte che non inventano numeri.',
      architecture: [
        step('Expo', 'solo interfaccia'),
        step('FastAPI', "l'unico che calcola", true),
        step('Postgres + Supabase', 'auth, storage, code'),
        step('Fly.io', 'deploy'),
      ],
      architectureNote:
        "Ogni modifica proposta dall'assistente resta una bozza finché la persona non conferma.",
      aiProduct:
        'Agente Anthropic con una regola fissa: ogni numero di una risposta deve venire da un tool o da un dato, altrimenti la frase si toglie.',
      aiShareLabel: LABEL_SIGNED,
      aiDev:
        '{{m:bussola-agent-commits}} commit su {{m:bussola-commits}} co-firmati con Claude: un agente a contesto vuoto per ticket, review su due assi. Caso reale: dopo il merge ho trovato dei buchi e li ho chiusi con test.',
      limits: [
        'Scheletro funzionante, nessun utente esterno.',
        'Le eval sul modello reale stanno fuori dalla CI delle PR.',
      ],
    },
  },
  {
    key: 'comanda',
    fields: {
      kind: 'personal',
      stage: 'design',
      visibility: 'public',
      colorToken: 'surface',
      tagColorToken: 'neutral',
      isHidden: false,
      aiShare: toShare('comanda-agent-commits', 'comanda-commits'),
      startedOn: { year: 2026, month: 11 },
      endedOn: null,
      organization: '',
      links: NO_LINKS,
    },
    content: {
      title: 'Comanda',
      line: 'SaaS per ristoranti',
      proof: '',
      subtitle:
        'SaaS per ristoranti: vetrina con ordine diretto, cucina, sala, CRM e back-office. Abbonamento fisso, nessuna commissione nel piano base.',
      whenText: 'nov 2026',
      sourceText: 'Fonte: GitHub e canvas di design',
      stats: [
        { label: 'Commit', value: '{{m:comanda-commits}}' },
        { label: 'UI', value: 'Astryx' },
      ],
      problemTitle: 'Un sistema unico per locali di ogni tipo',
      problem:
        'È nata da una richiesta di un cliente attuale: pizzerie, trattorie, sushi, bar con lo stesso strumento.',
      architecture: [
        step('TanStack Start', 'vetrina, cucina, sala'),
        step('Convex', 'dati in tempo reale', true),
        step('Stripe Connect', 'pagamenti dei locali'),
        step('Astryx', 'design system, tema cucina'),
      ],
      architectureNote:
        'Lo sviluppo parte quando arriva il riscontro del cliente sul design.',
      aiProduct:
        'Nel design: suggerimenti e revisione AI durante l’import del menu.',
      aiShareLabel: LABEL_SIGNED,
      aiDev:
        'Specifica, user story, flussi e schermate di design fatte con Claude; {{m:comanda-agent-commits}} commit su {{m:comanda-commits}} co-firmati.',
      limits: ['Nessun codice di prodotto.', 'Nessun utente.'],
    },
  },
]

function toDraftEditFromSeedProject(
  { key, fields, content }: SeedProject,
  position: number,
): DraftEdit {
  return {
    collection: 'project',
    key,
    fields: { ...fields, order: position + 1 },
    localeEdit: { locale: 'it', content },
  }
}

/**
 * Saves and publishes the seed projects that are not live yet, in one release
 * (none left: nothing happens, so retries are safe). Each project is checked
 * on its own, so a deployment that already holds some of them (the Home seed
 * of ticket 08 published the first five) gets the missing ones and keeps
 * what the owner may have edited. The metrics their figures name are created
 * first (they do nothing once any metric exists). A seed that does not
 * publish is a bug: it throws.
 */
export async function publishSeedProjectsOnce(ctx: MutationCtx, now: number) {
  const missing = (
    await Promise.all(
      SEED_PROJECTS.map(
        async (project, position) =>
          (await findPublishedPointer(ctx, {
            collection: 'project',
            key: project.key,
          })) === null && { project, position },
      ),
    )
  ).filter((entry) => entry !== false)
  if (missing.length === 0) {
    return
  }
  await seedMetricsOnce(ctx, now)
  const selection = await Promise.all(
    missing.map(async ({ project, position }) => {
      const { revision } = await saveDraftEdit(
        ctx,
        toDraftEditFromSeedProject(project, position),
        now,
      )
      return { collection: 'project' as const, key: project.key, revision }
    }),
  )
  const outcome = await publishSelection(
    ctx,
    {
      selection,
      note: 'Progetti iniziali',
      requestId: `seed:projects:${selection.map(({ key }) => key).join('+')}`,
    },
    now,
  )
  if (outcome.status !== 'published') {
    const findings = 'findings' in outcome ? outcome.findings : []
    const messages = findings.map(
      (finding) => `${finding.key} ${finding.field}: ${finding.message}`,
    )
    throw new Error(
      `The seed projects were not published (${outcome.status}): ${messages.join('; ')}`,
    )
  }
}
