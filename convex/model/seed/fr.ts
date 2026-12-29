import type { SeedLocale } from './seedlocale'
import { step } from './step'

/**
 * The seed in French: the Italian seed's meaning, nothing added or left
 * out. References `{{m:…}}`, keys, slugs and links stay as they are; the
 * reader, where addressed, is « vous ».
 */

const NO_COPY = { title: '', body: '', points: [], ctas: [] }
const SIGNED = 'des commits cosignés avec Claude'
const WITH_AGENT = 'des commits avec un agent'
const PATH_TITLE = 'De Ferrare,\nun pas après l’autre.'

export const SEED_FR = {
  profile: {
    statusLabel: 'Software Engineer @ Madisoft · Ferrare',
    availabilityLabel: 'Disponible',
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
    subtitle: 'Frontend et full-stack en TypeScript.',
    contactLabel: 'Écrivez-moi',
    languages: 'Français langue maternelle · italien · anglais.',
    percorsoTitle: PATH_TITLE,
    percorsoLead: 'Entreprises, diplômes et mes projets en dehors du travail.',
    percorsoOpeningIndexLabel: 'Début',
    percorsoClosingIndexLabel: 'Compétences',
    stats: [
      { label: 'Téléchargements/an · SDK', value: '{{m:sdk-downloads}}' },
      { label: 'Diplômes', value: 'Unife' },
      { label: 'Langues', value: 'FR · IT · EN' },
      {
        label: 'Téléchargements/an · expo-mutual-tls',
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
          { label: 'Tous les projets', href: '/lavori' },
          { label: 'CV · PDF', href: '/cv' },
        ],
      },
      {
        ...NO_COPY,
        chapterKey: 'discipline',
        eyebrow: 'Disciplines',
        title: 'Les couches\nd’un même travail.',
        body: 'Frontend, backend, mobile natif et IA avec des règles. Chaque plaque renvoie à un projet que l’on peut vérifier.',
      },
      {
        ...NO_COPY,
        chapterKey: 'lavori',
        eyebrow: 'Projets choisis',
        indexLabel: 'Projets',
        title: 'Chaque plaque est un projet.',
        ctas: [{ label: 'Tous les projets', href: '/lavori' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'ai',
        eyebrow: 'Comment j’utilise l’IA',
        indexLabel: 'IA',
        title: 'Les agents proposent,\nje relis.',
        body: 'Je lis le diff avant le merge et je cherche ces problèmes :',
        points: [
          'Erreurs d’architecture',
          'Code mort et modifications parallèles',
          'Règles perdues quand le contexte est plein',
          'Décisions prises sans demander',
          'Merges entre worktrees qui s’écrasent',
        ],
        ctas: [{ label: 'Lire la note avec un cas réel', href: '/note' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'percorso',
        eyebrow: 'Parcours',
        title: PATH_TITLE,
        ctas: [{ label: 'Parcours complet', href: '/percorso' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'contatti',
        eyebrow: 'Contact',
        title: 'Parlons de\nvotre projet.',
      },
    ],
  },
  scene: {
    faces: [
      { faceKey: 'frontend', label: 'Frontend' },
      { faceKey: 'backend', label: 'Backend' },
      { faceKey: 'mobile', label: 'Mobile natif' },
      { faceKey: 'ai', label: 'IA maîtrisée' },
    ],
  },
  milestones: {
    unife: {
      title: 'Licence et master · Unife',
      faceLabel: 'Unife',
      indexLabel: 'Études',
      percorsoTitle: 'Université de Ferrare',
      note: 'Licence en informatique et électronique, puis master en ingénierie informatique et automatique.',
      bullets: [
        'Licence 2020–2023',
        'Master 2023–2025, en parallèle du travail',
      ],
      tags: ['Informatique', 'Automatique'],
    },
    'a-cube': {
      title: 'Full Stack Developer · A-Cube',
      faceLabel: 'A-Cube',
      note: 'Les premiers mois en parallèle de la licence.',
      bullets: [
        'SDK e-receipts : {{m:sdk-commits}} commits, {{m:sdk-downloads}} téléchargements/an',
        'expo-mutual-tls : Swift et Kotlin, {{m:expo-mtls-downloads}} téléchargements/an',
        'Interfaces PSD2 et une app Stripe dans des repos privés',
      ],
      tags: ['TypeScript', 'React Native', 'PHP/Symfony'],
    },
    madisoft: {
      title: 'Software Engineer · Madisoft',
      faceLabel: 'Madisoft',
      note: 'Responsable du frontend.',
      bullets: [
        '{{m:madisoft-prs}} PR mergées',
        'Règles de lint bloquantes pour les frontières entre modules et l’accessibilité',
        'Règles et skills pour les agents IA du frontend',
      ],
      tags: ['React', 'RTK Query', 'Vitest', 'Symfony'],
    },
    'progetti-miei': {
      title: 'Hors travail : mes projets',
      faceLabel: 'Mes projets',
      percorsoTitle: 'Mes projets, vers une startup',
      note: 'Le soir et le week-end, en dehors des heures de travail.',
      bullets: [
        'LECO : plateforme d’apprentissage, {{m:leco-commits}} commits, Sentry en production',
        'Bussola : finances personnelles avec un chat qui cite ses sources',
        'Comanda : SaaS pour restaurants, design prêt',
      ],
      tags: ['Laravel', 'TanStack', 'FastAPI', 'GCP'],
    },
  },
  projects: {
    madisoft: {
      title: 'Madisoft',
      line: 'Responsable du frontend',
      proof: '{{m:madisoft-prs}} PR',
      subtitle:
        'Responsable du frontend : mise en place, règles, tests. Le produit reste confidentiel : je raconte comment je le construis, pas ce qu’il fait.',
      whenText: 'mars 2026 — aujourd’hui · repo privé',
      sourceText: 'Source : GitHub (repo privé)',
      problemTitle: 'Un frontend solide pour une équipe et des agents',
      problem:
        'Le frontend devait grandir vite sans perdre en cohérence, avec des personnes et des agents IA qui y travaillent ensemble chaque jour.',
      architecture: [
        step(
          'React + Vite',
          'modules par feature, design system de l’entreprise',
        ),
        step(
          'Frontières dans le lint',
          'entre modules et pour l’accessibilité, bloquantes',
          true,
        ),
        step('RTK Query + MSW', 'contrats frontend/backend documentés'),
        step('API Symfony', 'le backend de l’équipe'),
      ],
      architectureNote:
        'Gardes au commit et au push avec husky et lint-staged ; CI en blocs parallèles ; couverture sur chaque PR.',
      stats: [{ label: 'PR mergées', value: '{{m:madisoft-prs}}' }],
      aiProduct:
        'Je n’en parle pas : cela concerne le produit, qui est confidentiel.',
      aiDev:
        'J’ai écrit AGENTS.md, un CODING_STANDARDS et une skill avec les documents du projet ; des hooks limitent ce que les agents peuvent faire.',
      limits: [
        'Les détails du produit sont confidentiels.',
        'Le titre est Software Engineer : « responsable du frontend » décrit le travail, pas un titre officiel.',
      ],
    },
    sdk: {
      title: 'SDK e-receipts',
      line: 'TypeScript pour Node et React Native',
      proof: '{{m:sdk-downloads}} téléchargements/an',
      subtitle:
        'Une bibliothèque TypeScript pour Node et React Native : même logique, un adapter par plateforme, mTLS sur mobile.',
      sourceText: 'Sources : npm et GitHub',
      stats: [
        { label: 'Téléchargements npm/an', value: '{{m:sdk-downloads}}' },
        { label: 'Mes commits', value: '{{m:sdk-commits}}' },
      ],
      problemTitle: 'Un seul SDK, serveur et mobile',
      problem:
        'A-Cube avait besoin d’un SDK unique pour les tickets de caisse électroniques, utilisable depuis des serveurs Node comme depuis des apps React Native.',
      architecture: [
        step('domain', 'règles et modèles'),
        step('application', 'services et ports', true),
        step('adapters', 'node | react-native'),
        step('mTLS sur mobile', 'via expo-mutual-tls'),
      ],
      architectureNote: 'Architecture hexagonale ; Zod, RxJS, axios, idb.',
      aiProduct: 'Aucune.',
      aiShareLabel: 'des commits avec Claude Code',
      aiDev:
        '{{m:sdk-agent-commits}} commits sur {{m:sdk-commits:total}} faits avec Claude Code ; le reste sans agents.',
      limits: [
        'Pas de CI dans le repo public.',
        'Les versions npm sorties après mon départ d’A-Cube ne sont pas de moi.',
      ],
    },
    expo: {
      title: 'Expo Mutual TLS',
      line: 'Swift + Kotlin, une seule API',
      proof:
        '{{m:expo-mtls-downloads}} téléchargements · {{m:expo-mtls-commits}}',
      subtitle:
        'Un module Expo qui authentifie l’app avec un certificat client, avec une seule API TypeScript pour iOS et Android.',
      sourceText: 'Sources : npm et GitHub',
      stats: [
        { label: 'Téléchargements npm/an', value: '{{m:expo-mtls-downloads}}' },
        { label: 'Mes commits', value: '{{m:expo-mtls-commits}}' },
      ],
      problemTitle: 'Un certificat client, aussi depuis React Native',
      problem:
        'Le SDK e-receipts devait parler à un serveur qui demande un certificat client. Il n’existait pas de module Expo avec la même API sur iOS et Android.',
      architecture: [
        step('API TypeScript', 'ExpoMutualTlsModule.ts'),
        step('Expo Modules', 'un seul pont vers le code natif'),
        step('iOS · Swift', 'SSLContextManager + Keychain', true),
        step('Android · Kotlin', 'Keystore + PemCertificateParser'),
      ],
      architectureNote:
        'Événements communs aux deux plateformes : onCertificateExpiry, onError, onDebugLog.',
      aiProduct: 'Aucune : c’est un module de réseau et de sécurité.',
      aiShareLabel: WITH_AGENT,
      aiDev:
        'Aucun commit cosigné par des agents : Swift et Kotlin écrits sans agents.',
      limits: [
        'La biométrie (ou le code PIN) n’est demandée que sur Android ; pas encore sur iOS.',
        'Le repo n’a ni tests automatisés ni CI.',
      ],
    },
    pizzeria: {
      title: 'Commandes par QR code pour une pizzeria',
      line: 'Cuisine en temps réel',
      proof: '',
      subtitle:
        'Commandes depuis la table avec le QR code, écrans de cuisine mis à jour en temps réel et validation des horaires de commande.',
      whenText: '2026 · en production',
      sourceText: 'Source : GitHub (repo du client)',
      stats: [
        {
          label: 'Cosignés avec Claude',
          value: '{{m:pizzeria-agent-commits}}',
        },
        { label: 'CI', value: 'sur chaque PR' },
      ],
      problemTitle:
        'De la table à la cuisine, sans rien transmettre de vive voix',
      problem: '',
      architecture: [
        step('Next', 'site, table et comptoir'),
        step('Drizzle + Neon', 'Postgres serverless'),
        step('SSE', 'écrans de cuisine en temps réel', true),
        step('next-auth', 'connexion du personnel'),
      ],
      architectureNote:
        'Règles obligatoires dans CODING_STANDARDS, frontières entre dossiers dans le lint, knip dans le contrôle pre-commit et en CI.',
      aiProduct: 'Aucune.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:pizzeria-agent-commits}} commits sur {{m:pizzeria-commits}} cosignés avec Claude, dans un cadre de règles et de CI obligatoires. Un cas réel : une réponse du client pouvait modifier une commande déjà décidée ; corrigé par des conditions dans la même transaction.',
      limits: [
        'Aucune métrique d’usage publiée.',
        'Le nom du client n’est pas public.',
      ],
    },
    leco: {
      title: 'LECO',
      line: 'Laravel · TanStack · GCP',
      proof: '{{m:leco-commits}} commits · Sentry',
      subtitle:
        'Une plateforme d’apprentissage avec un fil d’actualité, des questions-réponses et des cours, construite seul : API, frontend, back-office et infrastructure.',
      whenText: 'avr.–août 2026 · soirs et week-ends',
      sourceText: 'Source : GitHub (repos privés)',
      stats: [
        { label: 'Mes commits', value: '{{m:leco-commits}}' },
        { label: 'Fichiers de test', value: '{{m:leco-test-files}}' },
      ],
      problemTitle: 'Étudier sans jongler entre dix outils',
      problem:
        'Je voulais une plateforme où l’on trouve au même endroit un fil d’actualité, des questions avec leurs réponses et des cours. C’est le premier de mes projets qui vise à devenir une startup.',
      architecture: [
        step('App et back-office', 'TanStack Start'),
        step(
          'API Laravel',
          'domaines et actions séparés, API versionnée, OpenAPI',
          true,
        ),
        step('Postgres + Redis', 'données et files d’attente'),
        step('GCP + Cloudflare', 'Terraform, ADR, Sentry'),
      ],
      architectureNote:
        'Déploiements depuis la CI, avec un contrôle qui bloque les modifications manuelles de l’infrastructure.',
      aiProduct:
        'Embeddings du fil avec Gemini, Anthropic en secours. Calculés en arrière-plan, jamais pendant la requête ; si le fournisseur tombe, le classement redevient neutre.',
      aiShareLabel: SIGNED,
      aiDev:
        'AGENTS.md et CLAUDE.md dans chaque repo, CI obligatoire ; {{m:leco-agent-commits}} commits sur {{m:leco-all-commits}} cosignés avec Claude.',
      limits: [
        'Il n’y a pas encore de métriques d’usage publiques.',
        'Construit en dehors du travail : beaucoup de volume, une seule personne.',
      ],
    },
    parseur: {
      title: 'Parseur',
      line: 'OpenAI + Claude, sortie Zod',
      proof: 'En ligne',
      subtitle:
        'Il extrait des données structurées de PDF et d’images avec OpenAI et Claude, et demande une relecture humaine quand il n’est pas sûr.',
      whenText: 'oct. 2025',
      sourceText: 'Source : GitHub public',
      stats: [{ label: 'Commits', value: '{{m:parseur-commits}}' }],
      problemTitle: 'Des documents sans règles pour chaque mise en page',
      problem:
        'Les pipelines OCR classiques sont fragiles et demandent des règles manuelles pour chaque mise en page.',
      architecture: [
        step('Next', 'upload et relecture'),
        step(
          'Inngest',
          'télécharger → classer → extraire → valider → corriger',
          true,
        ),
        step('OpenAI + Anthropic', 'sortie Zod, stratégies multi-fournisseurs'),
        step('Prisma + Neon · S3/MinIO', 'données et fichiers'),
      ],
      architectureNote: 'Retry à chaque étape de la pipeline.',
      aiProduct:
        'C’est le cœur du produit : sortie validée avec Zod, règles déterministes qui pèsent plus que le modèle, statut « à relire » quand la confiance est basse.',
      aiShareLabel: WITH_AGENT,
      aiDev: 'Aucun commit cosigné par des agents.',
      limits: [
        'Un prototype de quelques jours.',
        'Le coût par appel n’est pas suivi ; aucune comparaison mesurée entre les modèles.',
      ],
    },
    wortschatz: {
      title: 'Wortschatz',
      line: 'FSRS · Gemini avec suivi des coûts',
      proof: 'Repo public',
      subtitle:
        'L’allemand pour les italophones : vocabulaire, répétition espacée, conversation et lectures graduées.',
      whenText: '2026 · repo public',
      sourceText: 'Source : GitHub public',
      stats: [{ label: 'Répétition', value: 'FSRS' }],
      problemTitle: 'Des mots avec un contexte',
      problem:
        'Les apps de langues sont génériques et utilisent peu l’IA pour donner un contexte aux mots.',
      architecture: [
        step('Expo Router', 'écrans par fonction'),
        step('Modules par feature', 'révision, chat, lectures'),
        step('expo-sqlite', 'données en local', true),
        step('Gemini', 'appelé depuis le client'),
      ],
      architectureNote: 'ts-fsrs pour la répétition espacée.',
      aiProduct:
        'Gemini avec une sortie typée par Zod ; chaque appel enregistre les tokens et le coût dans une table dédiée.',
      aiDev: 'Spécifications et plans écrits dans docs/ avant le code.',
      limits: [
        'La clé d’API est dans l’app : elle doit passer sur un backend.',
        'Ni tests ni CI ; pas de synchronisation.',
      ],
    },
    bussola: {
      title: 'Bussola',
      line: 'Chat financier avec sources',
      proof: '',
      subtitle:
        'Des finances personnelles autour du chat « Demandez à votre argent… » : combien vous pouvez dépenser, combien il vous reste, toujours avec les sources.',
      whenText: 'depuis oct. 2026 · repo privé',
      sourceText: 'Source : GitHub (repo privé)',
      stats: [{ label: 'Commits', value: '{{m:bussola-commits}}' }],
      problemTitle: 'Des réponses sur l’argent qui n’inventent rien',
      problem:
        'Je voulais gérer mes finances sans tableurs, avec des réponses qui n’inventent pas de chiffres.',
      architecture: [
        step('Expo', 'interface seulement'),
        step('FastAPI', 'le seul qui calcule', true),
        step('Postgres + Supabase', 'auth, stockage, files d’attente'),
        step('Fly.io', 'déploiement'),
      ],
      architectureNote:
        'Chaque modification proposée par l’assistant reste un brouillon tant que la personne ne la confirme pas.',
      aiProduct:
        'Un agent Anthropic avec une règle fixe : chaque chiffre d’une réponse doit venir d’un outil ou d’une donnée, sinon la phrase est retirée.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:bussola-agent-commits}} commits sur {{m:bussola-commits}} cosignés avec Claude : un agent au contexte vide par ticket, une relecture sur deux axes. Un cas réel : après le merge, j’ai trouvé des trous et je les ai comblés avec des tests.',
      limits: [
        'Un squelette qui fonctionne, aucun utilisateur externe.',
        'Les evals sur le vrai modèle tournent en dehors de la CI des PR.',
      ],
    },
    comanda: {
      title: 'Comanda',
      line: 'SaaS pour restaurants',
      proof: '',
      subtitle:
        'SaaS pour restaurants : vitrine avec commande directe, cuisine, salle, CRM et back-office. Abonnement fixe, aucune commission dans l’offre de base.',
      whenText: 'nov. 2026',
      sourceText: 'Source : GitHub et canvas de design',
      stats: [
        { label: 'Commits', value: '{{m:comanda-commits}}' },
        { label: 'UI', value: 'Astryx' },
      ],
      problemTitle: 'Un seul système pour tous les types d’établissements',
      problem:
        'Il est né de la demande d’un client actuel : pizzerias, trattorias, restaurants de sushis et bars avec le même outil.',
      architecture: [
        step('TanStack Start', 'vitrine, cuisine, salle'),
        step('Convex', 'données en temps réel', true),
        step('Stripe Connect', 'paiements des établissements'),
        step('Astryx', 'design system, thème cuisine'),
      ],
      architectureNote:
        'Le développement commence quand le retour du client sur le design arrive.',
      aiProduct:
        'Dans le design : suggestions et relecture par l’IA pendant l’import du menu.',
      aiShareLabel: SIGNED,
      aiDev:
        'Spécification, user stories, parcours et écrans de design faits avec Claude ; {{m:comanda-agent-commits}} commits sur {{m:comanda-commits}} cosignés.',
      limits: ['Aucun code produit.', 'Aucun utilisateur.'],
    },
  },
  note: {
    title: 'Ce que je cherche quand je relis le code d’un agent',
    summary:
      'Cinq erreurs typiques des agents, comment je les repère et pourquoi aucune relecture n’est parfaite.',
    body: [
      'J’utilise des agents tous les jours. Ce qu’ils font marche presque toujours à l’écran. Le problème, c’est ce qui ne se voit pas à l’écran.',
      '## Pourquoi lire le diff',
      'Se fier seulement au résultat dans l’interface ou à la réponse de l’API ne suffit pas, parce qu’on ne peut pas les tester sous tous les angles. Lire le code, même vite, c’est ce qui sépare « ça marche » de « c’est juste ». Voici les cinq problèmes que je cherche.',
      '## Erreurs d’architecture {toc="Architecture" numbered="true"}',
      'Quand personne ne contrôle, l’agent introduit des erreurs d’architecture : une petite modification qui traverse des couches qu’elle ne devrait pas toucher. C’est pour ça que j’impose les frontières entre modules dans le lint. Je ne me fie pas aux bonnes intentions, ni aux miennes ni à celles de l’agent.',
      '## Code mort et modifications parallèles {toc="Code mort" numbered="true"}',
      'Pour faire une seule modification, l’agent en ajoute parfois d’autres à côté, qui n’ont aucune raison d’exister. Le résultat, c’est du code mort : des fichiers, des exports et des dépendances que personne n’utilise. Un outil comme knip dans le contrôle pre-commit les fait ressortir tout de suite.',
      '## Règles perdues quand le contexte est plein {toc="Règles perdues" numbered="true"}',
      'Quand le contexte est plein, l’agent n’arrive plus à suivre les règles de développement et écrit du code qui ne respecte pas le clean code prévu par le standard. La règle que j’en ai tirée : les règles vont dans le repo et dans le lint, pas dans la mémoire de l’agent.',
      '## Décisions prises sans demander {toc="Sans demander" numbered="true"}',
      'Si l’agent tourne en mode automatique, ou avec ses permissions contournées, il a le droit de prendre des décisions sans vous demander. C’est pour ça que je relis la logique, pas seulement le résultat.',
      '## Merges entre worktrees qui s’écrasent {toc="Merges de worktrees" numbered="true"}',
      'Avec plusieurs agents ou plusieurs sessions en parallèle, chacun travaille dans son propre worktree. Au moment de tout réunir dans une PR ou dans plusieurs, c’est l’agent qui fait le merge et le rebase. Si les features ne sont pas indépendantes, il écrase souvent une logique avec une autre, parce qu’il ne sait pas laquelle doit l’emporter. C’est comme ça qu’apparaissent des trous dans la logique.',
      ':::case{title="La méthode : relecture en boucle avec des agents au contexte vide" toc="La méthode"}\nCelui qui a écrit le code ne le relit pas. J’utilise un autre agent, qui ne sait rien de ce qui a été fait et part d’un contexte vide. Il ne suit que le problème et la solution de base, et c’est pour ça qu’il lit le code avec plus d’attention et trouve les parties qui ne vont pas.\n:::',
      '## Aucune relecture n’est parfaite',
      'Sur une feature de Bussola, j’avais tout fait : relecture de l’interface, relecture avec la boucle d’agents, aucun bug de logique trouvé. Je l’ai mergée. C’est seulement en travaillant sur la feature suivante que je me suis rendu compte qu’un choix de logique que j’avais fait moi-même n’était pas le bon.',
      'Je l’ai corrigé avec un hotfix. Dans d’autres cas, je mets la correction directement dans la feature en cours. Dans les deux cas, j’ajoute le test qui l’aurait arrêté.',
      '> **En une phrase :** l’agent écrit vite, la relecture décide de ce qui reste, et chaque erreur qui passe devient un test.',
    ].join('\n\n'),
  },
} satisfies SeedLocale
