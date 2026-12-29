import type { SeedLocale } from './seedlocale'
import { step } from './step'

/**
 * The seed in German: the Italian seed's meaning, nothing added or left
 * out. References `{{m:…}}`, keys, slugs and links stay as they are; the
 * reader, where addressed, is „du“, as in the site's own words.
 */

const NO_COPY = { title: '', body: '', points: [], ctas: [] }
const SIGNED = 'der Commits mit Claude mitsigniert'
const WITH_AGENT = 'der Commits mit einem Agenten'
const PATH_TITLE = 'Von Ferrara aus,\nSchritt für Schritt.'

export const SEED_DE = {
  profile: {
    statusLabel: 'Software Engineer @ Madisoft · Ferrara',
    availabilityLabel: 'Verfügbar',
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
    subtitle: 'Frontend und Full-Stack mit TypeScript.',
    contactLabel: 'Schreib mir',
    languages: 'Französisch als Muttersprache · Italienisch · Englisch.',
    percorsoTitle: PATH_TITLE,
    percorsoLead: 'Unternehmen, Abschlüsse und meine Projekte nach Feierabend.',
    percorsoOpeningIndexLabel: 'Anfang',
    percorsoClosingIndexLabel: 'Kompetenzen',
    stats: [
      { label: 'Downloads/Jahr · SDK', value: '{{m:sdk-downloads}}' },
      { label: 'Abschlüsse', value: 'Unife' },
      { label: 'Sprachen', value: 'FR · IT · EN' },
      {
        label: 'Downloads/Jahr · expo-mutual-tls',
        value: '{{m:expo-mtls-downloads}}',
      },
    ],
  },
  page: {
    chapters: [
      {
        ...NO_COPY,
        chapterKey: 'hero',
        eyebrow: 'Hero',
        ctas: [
          { label: 'Alle Projekte', href: '/lavori' },
          { label: 'CV · PDF', href: '/cv' },
        ],
      },
      {
        ...NO_COPY,
        chapterKey: 'discipline',
        eyebrow: 'Disziplinen',
        title: 'Die Schichten\nderselben Arbeit.',
        body: 'Frontend, Backend, Native Mobile und KI mit Regeln. Jede Platte verweist auf ein Projekt, das sich überprüfen lässt.',
      },
      {
        ...NO_COPY,
        chapterKey: 'lavori',
        eyebrow: 'Ausgewählte Projekte',
        indexLabel: 'Projekte',
        title: 'Jede Platte ist ein Projekt.',
        ctas: [{ label: 'Alle Projekte', href: '/lavori' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'ai',
        eyebrow: 'Wie ich KI nutze',
        indexLabel: 'KI',
        title: 'Agenten schlagen vor,\nich prüfe.',
        body: 'Ich lese den Diff vor dem Merge und suche nach diesen Problemen:',
        points: [
          'Architekturfehler',
          'Toter Code und parallele Änderungen',
          'Regeln, die bei vollem Kontext verloren gehen',
          'Entscheidungen im Alleingang',
          'Merges zwischen Worktrees, die sich überschreiben',
        ],
        ctas: [
          { label: 'Die Notiz mit einem echten Fall lesen', href: '/note' },
        ],
      },
      {
        ...NO_COPY,
        chapterKey: 'percorso',
        eyebrow: 'Werdegang',
        title: PATH_TITLE,
        ctas: [{ label: 'Der ganze Werdegang', href: '/percorso' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'contatti',
        eyebrow: 'Kontakt',
        title: 'Sprechen wir über\ndein Projekt.',
      },
    ],
  },
  scene: {
    faces: [
      { faceKey: 'frontend', label: 'Frontend' },
      { faceKey: 'backend', label: 'Backend' },
      { faceKey: 'mobile', label: 'Native Mobile' },
      { faceKey: 'ai', label: 'Kontrollierte KI' },
    ],
  },
  milestones: {
    unife: {
      title: 'Bachelor und Master · Unife',
      faceLabel: 'Unife',
      indexLabel: 'Studium',
      percorsoTitle: 'Universität Ferrara',
      note: 'Bachelor in Informatik und Elektronik, danach Master in Informatik- und Automatisierungstechnik.',
      bullets: ['Bachelor 2020–2023', 'Master 2023–2025, parallel zur Arbeit'],
      tags: ['Informatik', 'Automatisierung'],
    },
    'a-cube': {
      title: 'Full Stack Developer · A-Cube',
      faceLabel: 'A-Cube',
      note: 'Die ersten Monate parallel zum Bachelor.',
      bullets: [
        'SDK e-receipts: {{m:sdk-commits}} Commits, {{m:sdk-downloads}} Downloads/Jahr',
        'expo-mutual-tls: Swift und Kotlin, {{m:expo-mtls-downloads}} Downloads/Jahr',
        'PSD2-Schnittstellen und eine Stripe-App in privaten Repos',
      ],
      tags: ['TypeScript', 'React Native', 'PHP/Symfony'],
    },
    madisoft: {
      title: 'Software Engineer · Madisoft',
      faceLabel: 'Madisoft',
      note: 'Verantwortlich für das Frontend.',
      bullets: [
        '{{m:madisoft-prs}} gemergte PRs',
        'Modulgrenzen und Barrierefreiheit als blockierende Lint-Regeln',
        'Regeln und Skills für die KI-Agenten im Frontend',
      ],
      tags: ['React', 'RTK Query', 'Vitest', 'Symfony'],
    },
    'progetti-miei': {
      title: 'Nach Feierabend: eigene Projekte',
      faceLabel: 'Eigene Projekte',
      percorsoTitle: 'Eigene Projekte, auf dem Weg zum Startup',
      note: 'Abends und am Wochenende, außerhalb der Arbeitszeit.',
      bullets: [
        'LECO: Lernplattform, {{m:leco-commits}} Commits, Sentry in Produktion',
        'Bussola: persönliche Finanzen mit einem Chat, der seine Quellen nennt',
        'Comanda: SaaS für Restaurants, Design fertig',
      ],
      tags: ['Laravel', 'TanStack', 'FastAPI', 'GCP'],
    },
  },
  projects: {
    madisoft: {
      title: 'Madisoft',
      line: 'Verantwortlich für das Frontend',
      proof: '{{m:madisoft-prs}} PRs',
      subtitle:
        'Verantwortlich für das Frontend: Aufbau, Regeln, Tests. Das Produkt bleibt vertraulich: Ich erzähle, wie ich es baue, nicht, was es tut.',
      whenText: 'März 2026 — heute · privates Repo',
      sourceText: 'Quelle: GitHub (privates Repo)',
      problemTitle: 'Ein Frontend, das ein Team und Agenten trägt',
      problem:
        'Das Frontend musste schnell wachsen, ohne an Konsistenz zu verlieren, während Menschen und KI-Agenten jeden Tag gemeinsam daran arbeiten.',
      architecture: [
        step(
          'React + Vite',
          'Module pro Feature, Design-System des Unternehmens',
        ),
        step(
          'Grenzen im Lint',
          'zwischen Modulen und für Barrierefreiheit, blockierend',
          true,
        ),
        step('RTK Query + MSW', 'dokumentierte Frontend/Backend-Verträge'),
        step('Symfony-API', 'das Backend des Teams'),
      ],
      architectureNote:
        'Prüfungen bei Commit und Push mit husky und lint-staged; CI in parallelen Blöcken; Coverage bei jedem PR.',
      stats: [{ label: 'Gemergte PRs', value: '{{m:madisoft-prs}}' }],
      aiProduct:
        'Darüber spreche ich nicht: Es betrifft das Produkt, und das ist vertraulich.',
      aiDev:
        'Ich habe AGENTS.md, ein CODING_STANDARDS und einen Skill mit den Projektdokumenten geschrieben; Hooks begrenzen, was die Agenten tun können.',
      limits: [
        'Details zum Produkt sind vertraulich.',
        'Der Titel ist Software Engineer: „Verantwortlich für das Frontend“ beschreibt die Arbeit, keinen offiziellen Titel.',
      ],
    },
    sdk: {
      title: 'SDK e-receipts',
      line: 'TypeScript für Node und React Native',
      proof: '{{m:sdk-downloads}} Downloads/Jahr',
      subtitle:
        'Eine TypeScript-Bibliothek für Node und React Native: dieselbe Logik, ein Adapter pro Plattform, mTLS auf Mobilgeräten.',
      sourceText: 'Quellen: npm und GitHub',
      stats: [
        { label: 'npm-Downloads/Jahr', value: '{{m:sdk-downloads}}' },
        { label: 'Meine Commits', value: '{{m:sdk-commits}}' },
      ],
      problemTitle: 'Ein SDK für Server und Mobile',
      problem:
        'A-Cube brauchte ein einziges SDK für elektronische Kassenbelege, nutzbar sowohl von Node-Servern als auch von React-Native-Apps.',
      architecture: [
        step('domain', 'Regeln und Modelle'),
        step('application', 'Services und Ports', true),
        step('adapters', 'node | react-native'),
        step('mTLS auf Mobilgeräten', 'über expo-mutual-tls'),
      ],
      architectureNote: 'Hexagonale Architektur; Zod, RxJS, axios, idb.',
      aiProduct: 'Keine.',
      aiShareLabel: 'der Commits mit Claude Code',
      aiDev:
        '{{m:sdk-agent-commits}} von {{m:sdk-commits:total}} Commits mit Claude Code gemacht; der Rest ohne Agenten.',
      limits: [
        'Keine CI im öffentlichen Repo.',
        'npm-Versionen, die nach meinem Weggang von A-Cube erschienen sind, stammen nicht von mir.',
      ],
    },
    expo: {
      title: 'Expo Mutual TLS',
      line: 'Swift + Kotlin, eine einzige API',
      proof: '{{m:expo-mtls-downloads}} Downloads · {{m:expo-mtls-commits}}',
      subtitle:
        'Ein Expo-Modul, das die App mit einem Client-Zertifikat authentifiziert, mit einer einzigen TypeScript-API für iOS und Android.',
      sourceText: 'Quellen: npm und GitHub',
      stats: [
        { label: 'npm-Downloads/Jahr', value: '{{m:expo-mtls-downloads}}' },
        { label: 'Meine Commits', value: '{{m:expo-mtls-commits}}' },
      ],
      problemTitle: 'Ein Client-Zertifikat, auch aus React Native',
      problem:
        'Das SDK e-receipts musste mit einem Server sprechen, der ein Client-Zertifikat verlangt. Es gab kein Expo-Modul mit derselben API auf iOS und Android.',
      architecture: [
        step('TypeScript-API', 'ExpoMutualTlsModule.ts'),
        step('Expo Modules', 'eine einzige Brücke zum nativen Code'),
        step('iOS · Swift', 'SSLContextManager + Keychain', true),
        step('Android · Kotlin', 'Keystore + PemCertificateParser'),
      ],
      architectureNote:
        'Gemeinsame Events für beide Plattformen: onCertificateExpiry, onError, onDebugLog.',
      aiProduct: 'Keine: Es ist ein Netzwerk- und Sicherheitsmodul.',
      aiShareLabel: WITH_AGENT,
      aiDev:
        'Keine von Agenten mitsignierten Commits: Swift und Kotlin ohne Agenten geschrieben.',
      limits: [
        'Biometrie (oder PIN) wird nur auf Android verlangt; auf iOS noch nicht.',
        'Das Repo hat weder automatische Tests noch CI.',
      ],
    },
    pizzeria: {
      title: 'QR-Bestellungen für eine Pizzeria',
      line: 'Küche in Echtzeit',
      proof: '',
      subtitle:
        'Bestellungen vom Tisch per QR, Küchenbildschirme in Echtzeit aktualisiert und Freigabe der Bestellzeiten.',
      whenText: '2026 · in Produktion',
      sourceText: 'Quelle: GitHub (Repo des Kunden)',
      stats: [
        {
          label: 'Mit Claude mitsigniert',
          value: '{{m:pizzeria-agent-commits}}',
        },
        { label: 'CI', value: 'bei jedem PR' },
      ],
      problemTitle: 'Vom Tisch in die Küche, ohne mündliche Weitergabe',
      problem: '',
      architecture: [
        step('Next', 'Website, Tisch und Theke'),
        step('Drizzle + Neon', 'Serverless Postgres'),
        step('SSE', 'Küchenbildschirme in Echtzeit', true),
        step('next-auth', 'Anmeldung des Personals'),
      ],
      architectureNote:
        'Verbindliche Regeln in CODING_STANDARDS, Ordnergrenzen im Lint, knip im Pre-Commit-Check und in der CI.',
      aiProduct: 'Keine.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:pizzeria-agent-commits}} von {{m:pizzeria-commits}} Commits mit Claude mitsigniert, innerhalb verbindlicher Regeln und CI. Ein echter Fall: Eine Antwort des Kunden konnte eine bereits entschiedene Bestellung ändern; behoben mit Bedingungen in derselben Transaktion.',
      limits: [
        'Keine Nutzungsmetriken veröffentlicht.',
        'Der Name des Kunden ist nicht öffentlich.',
      ],
    },
    leco: {
      title: 'LECO',
      line: 'Laravel · TanStack · GCP',
      proof: '{{m:leco-commits}} Commits · Sentry',
      subtitle:
        'Eine Lernplattform mit Feed, Fragen und Antworten sowie Kursen, allein gebaut: API, Frontend, Backoffice und Infrastruktur.',
      whenText: 'Apr.–Aug. 2026 · abends und am Wochenende',
      sourceText: 'Quelle: GitHub (private Repos)',
      stats: [
        { label: 'Meine Commits', value: '{{m:leco-commits}}' },
        { label: 'Testdateien', value: '{{m:leco-test-files}}' },
      ],
      problemTitle: 'Lernen, ohne zwischen zehn Tools zu springen',
      problem:
        'Ich wollte eine Plattform, auf der Lernende Feed, Fragen mit Antworten und Kurse an einem Ort finden. Es ist das erste meiner Projekte mit dem Ziel, ein Startup zu werden.',
      architecture: [
        step('App und Backoffice', 'TanStack Start'),
        step(
          'Laravel-API',
          'getrennte Domänen und Aktionen, versionierte API, OpenAPI',
          true,
        ),
        step('Postgres + Redis', 'Daten und Queues'),
        step('GCP + Cloudflare', 'Terraform, ADR, Sentry'),
      ],
      architectureNote:
        'Deploys aus der CI, mit einer Prüfung, die manuelle Änderungen an der Infrastruktur blockiert.',
      aiProduct:
        'Feed-Embeddings mit Gemini, Anthropic als Reserve. Im Hintergrund berechnet, nie während der Anfrage; fällt der Anbieter aus, wird das Ranking wieder neutral.',
      aiShareLabel: SIGNED,
      aiDev:
        'AGENTS.md und CLAUDE.md in jedem Repo, verpflichtende CI; {{m:leco-agent-commits}} von {{m:leco-all-commits}} Commits mit Claude mitsigniert.',
      limits: [
        'Es gibt noch keine öffentlichen Nutzungsmetriken.',
        'Nach Feierabend gebaut: viel Umfang, eine einzige Person.',
      ],
    },
    parseur: {
      title: 'Parseur',
      line: 'OpenAI + Claude, Zod-Ausgabe',
      proof: 'Online',
      subtitle:
        'Es extrahiert strukturierte Daten aus PDFs und Bildern mit OpenAI und Claude und bittet um eine menschliche Prüfung, wenn es nicht sicher ist.',
      whenText: 'Okt. 2025',
      sourceText: 'Quelle: öffentliches GitHub',
      stats: [{ label: 'Commits', value: '{{m:parseur-commits}}' }],
      problemTitle: 'Dokumente ohne Regeln für jedes Layout',
      problem:
        'Klassische OCR-Pipelines sind fragil und brauchen manuelle Regeln für jedes Layout.',
      architecture: [
        step('Next', 'Upload und Prüfung'),
        step(
          'Inngest',
          'laden → klassifizieren → extrahieren → validieren → korrigieren',
          true,
        ),
        step('OpenAI + Anthropic', 'Zod-Ausgabe, Multi-Provider-Strategien'),
        step('Prisma + Neon · S3/MinIO', 'Daten und Dateien'),
      ],
      architectureNote: 'Retries bei jedem Schritt der Pipeline.',
      aiProduct:
        'Es ist der Kern des Produkts: mit Zod validierte Ausgabe, deterministische Regeln, die mehr zählen als das Modell, Status „zu prüfen“ bei geringer Konfidenz.',
      aiShareLabel: WITH_AGENT,
      aiDev: 'Keine von Agenten mitsignierten Commits.',
      limits: [
        'Ein Prototyp aus wenigen Tagen.',
        'Die Kosten pro Aufruf werden nicht erfasst; kein gemessener Vergleich zwischen den Modellen.',
      ],
    },
    wortschatz: {
      title: 'Wortschatz',
      line: 'FSRS · Gemini mit Kostenerfassung',
      proof: 'Öffentliches Repo',
      subtitle:
        'Deutsch für Italienischsprachige: Wortschatz, verteilte Wiederholung, Konversation und gestufte Lektüre.',
      whenText: '2026 · öffentliches Repo',
      sourceText: 'Quelle: öffentliches GitHub',
      stats: [{ label: 'Wiederholung', value: 'FSRS' }],
      problemTitle: 'Wörter mit Kontext',
      problem:
        'Sprach-Apps sind generisch und nutzen KI kaum, um Wörtern einen Kontext zu geben.',
      architecture: [
        step('Expo Router', 'Bildschirme nach Funktion'),
        step('Module pro Feature', 'Wiederholung, Chat, Lektüre'),
        step('expo-sqlite', 'lokale Daten', true),
        step('Gemini', 'vom Client aufgerufen'),
      ],
      architectureNote: 'ts-fsrs für die verteilte Wiederholung.',
      aiProduct:
        'Gemini mit Zod-typisierter Ausgabe; jeder Aufruf speichert Tokens und Kosten in einer eigenen Tabelle.',
      aiDev: 'Spezifikationen und Pläne in docs/ geschrieben, vor dem Code.',
      limits: [
        'Der API-Schlüssel steckt in der App: Er muss in ein Backend.',
        'Keine Tests und keine CI; keine Synchronisierung.',
      ],
    },
    bussola: {
      title: 'Bussola',
      line: 'Finanz-Chat mit Quellen',
      proof: '',
      subtitle:
        'Persönliche Finanzen rund um den Chat „Frag dein Geld …“: wie viel du ausgeben kannst, wie viel dir bleibt, immer mit Quellen.',
      whenText: 'seit Okt. 2026 · privates Repo',
      sourceText: 'Quelle: GitHub (privates Repo)',
      stats: [{ label: 'Commits', value: '{{m:bussola-commits}}' }],
      problemTitle: 'Antworten zum Geld, die nichts erfinden',
      problem:
        'Ich wollte meine Finanzen ohne Tabellen verwalten, mit Antworten, die keine Zahlen erfinden.',
      architecture: [
        step('Expo', 'nur Oberfläche'),
        step('FastAPI', 'der einzige Teil, der rechnet', true),
        step('Postgres + Supabase', 'Auth, Storage, Queues'),
        step('Fly.io', 'Deploy'),
      ],
      architectureNote:
        'Jede vom Assistenten vorgeschlagene Änderung bleibt ein Entwurf, bis die Person sie bestätigt.',
      aiProduct:
        'Ein Anthropic-Agent mit einer festen Regel: Jede Zahl in einer Antwort muss aus einem Tool oder aus Daten kommen, sonst wird der Satz entfernt.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:bussola-agent-commits}} von {{m:bussola-commits}} Commits mit Claude mitsigniert: ein Agent mit leerem Kontext pro Ticket, Review auf zwei Achsen. Ein echter Fall: Nach dem Merge habe ich Lücken gefunden und sie mit Tests geschlossen.',
      limits: [
        'Ein funktionierendes Grundgerüst, keine externen Nutzer.',
        'Die Evals mit dem echten Modell laufen außerhalb der PR-CI.',
      ],
    },
    comanda: {
      title: 'Comanda',
      line: 'SaaS für Restaurants',
      proof: '',
      subtitle:
        'SaaS für Restaurants: Storefront mit Direktbestellung, Küche, Gastraum, CRM und Backoffice. Festes Abo, keine Provision im Basistarif.',
      whenText: 'Nov. 2026',
      sourceText: 'Quelle: GitHub und Design-Canvas',
      stats: [
        { label: 'Commits', value: '{{m:comanda-commits}}' },
        { label: 'UI', value: 'Astryx' },
      ],
      problemTitle: 'Ein System für Lokale jeder Art',
      problem:
        'Es entstand aus der Anfrage eines aktuellen Kunden: Pizzerien, Trattorien, Sushi-Lokale und Bars mit demselben Werkzeug.',
      architecture: [
        step('TanStack Start', 'Storefront, Küche, Gastraum'),
        step('Convex', 'Daten in Echtzeit', true),
        step('Stripe Connect', 'Zahlungen der Lokale'),
        step('Astryx', 'Design-System, Küchen-Theme'),
      ],
      architectureNote:
        'Die Entwicklung beginnt, sobald das Feedback des Kunden zum Design da ist.',
      aiProduct:
        'Im Design: KI-Vorschläge und KI-Prüfung beim Import der Speisekarte.',
      aiShareLabel: SIGNED,
      aiDev:
        'Spezifikation, User Stories, Abläufe und Design-Screens mit Claude erstellt; {{m:comanda-agent-commits}} von {{m:comanda-commits}} Commits mitsigniert.',
      limits: ['Kein Produktcode.', 'Keine Nutzer.'],
    },
  },
  note: {
    title: 'Worauf ich achte, wenn ich den Code eines Agenten prüfe',
    summary:
      'Fünf typische Fehler von Agenten, wie ich sie abfange und warum kein Review perfekt ist.',
    body: [
      'Ich nutze jeden Tag Agenten. Was sie tun, funktioniert auf dem Bildschirm fast immer. Das Problem ist das, was man auf dem Bildschirm nicht sieht.',
      '## Warum den Diff lesen',
      'Sich nur auf das Ergebnis in der Oberfläche oder auf die Antwort der API zu verlassen, reicht nicht, weil man sie nicht aus jedem Blickwinkel testen kann. Den Code zu lesen, auch nur schnell, trennt „es funktioniert“ von „es ist richtig“. Das sind die fünf Probleme, nach denen ich suche.',
      '## Architekturfehler {toc="Architektur" numbered="true"}',
      'Wenn niemand prüft, baut der Agent Architekturfehler ein: eine kleine Änderung, die Schichten durchquert, die sie nicht berühren sollte. Deshalb erzwinge ich die Grenzen zwischen Modulen im Lint. Ich verlasse mich nicht auf gute Absichten, weder auf meine noch auf die des Agenten.',
      '## Toter Code und parallele Änderungen {toc="Toter Code" numbered="true"}',
      'Um eine einzige Änderung zu machen, fügt der Agent manchmal weitere daneben ein, die keinen Grund haben zu existieren. Das Ergebnis ist toter Code: Dateien, Exports und Abhängigkeiten, die niemand nutzt. Ein Tool wie knip im Pre-Commit-Check bringt sie sofort ans Licht.',
      '## Regeln, die bei vollem Kontext verloren gehen {toc="Verlorene Regeln" numbered="true"}',
      'Wenn der Kontext voll ist, kann der Agent die Entwicklungsregeln nicht mehr befolgen und schreibt Code, der sich nicht an das Clean Code hält, das der Coding-Standard vorsieht. Die Regel, die ich daraus gezogen habe: Regeln gehören ins Repo und in den Lint, nicht ins Gedächtnis des Agenten.',
      '## Entscheidungen im Alleingang {toc="Alleingang" numbered="true"}',
      'Wenn der Agent im automatischen Modus läuft oder seine Berechtigungen umgangen werden, darf er Entscheidungen treffen, ohne dich zu fragen. Deshalb lese ich die Logik noch einmal, nicht nur das Ergebnis.',
      '## Merges zwischen Worktrees, die sich überschreiben {toc="Worktree-Merges" numbered="true"}',
      'Mit mehreren Agenten oder mehreren Sitzungen parallel arbeitet jeder in seinem eigenen Worktree. Wenn alles in einem PR oder in mehreren zusammenkommen soll, macht der Agent den Merge und den Rebase. Sind die Features nicht unabhängig, überschreibt er oft eine Logik mit einer anderen, weil er nicht weiß, welche gewinnen soll. So entstehen Lücken in der Logik.',
      ':::case{title="Die Methode: Review in Schleife mit Agenten mit leerem Kontext" toc="Die Methode"}\nWer den Code geschrieben hat, prüft ihn nicht. Ich nutze einen anderen Agenten, der nichts von dem weiß, was gemacht wurde, und mit leerem Kontext startet. Er folgt nur dem Problem und der Grundlösung, und deshalb liest er den Code aufmerksamer und findet die Stellen, die nicht stimmen.\n:::',
      '## Kein Review ist perfekt',
      'Bei einem Feature von Bussola hatte ich alles gemacht: Review der Oberfläche, Review mit der Agenten-Schleife, kein Logikfehler gefunden. Ich habe es gemergt. Erst bei der Arbeit am nächsten Feature habe ich gemerkt, dass eine Logikentscheidung, die ich selbst getroffen hatte, nicht die richtige war.',
      'Ich habe sie mit einem Hotfix korrigiert. In anderen Fällen baue ich die Korrektur direkt in das Feature ein, an dem ich gerade arbeite. In beiden Fällen füge ich den Test hinzu, der sie aufgehalten hätte.',
      '> **In einem Satz:** Der Agent schreibt schnell, das Review entscheidet, was bleibt, und jeder Fehler, der durchkommt, wird zu einem Test.',
    ].join('\n\n'),
  },
} satisfies SeedLocale
