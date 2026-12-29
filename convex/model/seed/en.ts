import type { SeedLocale } from './seedlocale'
import { step } from './step'

/**
 * The seed in English: the Italian seed's meaning, nothing added or left
 * out. References `{{m:…}}`, keys, slugs and links stay as they are.
 */

const NO_COPY = { title: '', body: '', points: [], ctas: [] }
const SIGNED = 'of commits co-signed with Claude'
const WITH_AGENT = 'of commits with an agent'
const PATH_TITLE = 'From Ferrara,\none step at a time.'

export const SEED_EN = {
  profile: {
    statusLabel: 'Software Engineer @ Madisoft · Ferrara',
    availabilityLabel: 'Available',
    titleLine1: 'Software',
    titleLine2: 'Engineer.',
    subtitle: 'Frontend and full-stack in TypeScript.',
    contactLabel: 'Get in touch',
    languages: 'Native French · Italian · English.',
    percorsoTitle: PATH_TITLE,
    percorsoLead: 'Companies, degrees and my after-hours projects.',
    percorsoOpeningIndexLabel: 'Start',
    percorsoClosingIndexLabel: 'Skills',
    stats: [
      { label: 'Downloads/year · SDK', value: '{{m:sdk-downloads}}' },
      { label: 'Degrees', value: 'Unife' },
      { label: 'Languages', value: 'FR · IT · EN' },
      {
        label: 'Downloads/year · expo-mutual-tls',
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
          { label: 'All work', href: '/lavori' },
          { label: 'CV · PDF', href: '/cv' },
        ],
      },
      {
        ...NO_COPY,
        chapterKey: 'discipline',
        eyebrow: 'Disciplines',
        title: 'The layers\nof the same work.',
        body: 'Frontend, backend, native mobile and AI with rules. Each slab points to a project that can be verified.',
      },
      {
        ...NO_COPY,
        chapterKey: 'lavori',
        eyebrow: 'Selected work',
        indexLabel: 'Work',
        title: 'Each slab is a project.',
        ctas: [{ label: 'All work', href: '/lavori' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'ai',
        eyebrow: 'How I use AI',
        indexLabel: 'AI',
        title: 'Agents propose,\nI review.',
        body: 'I read the diff before the merge and look for these problems:',
        points: [
          'Architecture mistakes',
          'Dead code and parallel changes',
          'Rules lost when the context is full',
          'Decisions made without asking',
          'Merges between worktrees that overwrite each other',
        ],
        ctas: [{ label: 'Read the note with a real case', href: '/note' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'percorso',
        eyebrow: 'Path',
        title: PATH_TITLE,
        ctas: [{ label: 'Full path', href: '/percorso' }],
      },
      {
        ...NO_COPY,
        chapterKey: 'contatti',
        eyebrow: 'Contact',
        title: 'Let’s talk about\nyour project.',
      },
    ],
  },
  scene: {
    faces: [
      { faceKey: 'frontend', label: 'Frontend' },
      { faceKey: 'backend', label: 'Backend' },
      { faceKey: 'mobile', label: 'Native mobile' },
      { faceKey: 'ai', label: 'Controlled AI' },
    ],
  },
  milestones: {
    unife: {
      title: 'Bachelor’s and master’s · Unife',
      faceLabel: 'Unife',
      indexLabel: 'Studies',
      percorsoTitle: 'University of Ferrara',
      note: 'Bachelor’s in Computer Science and Electronics, then a master’s in Computer and Automation Engineering.',
      bullets: ['Bachelor’s 2020–2023', 'Master’s 2023–2025, alongside work'],
      tags: ['Computer Science', 'Automation'],
    },
    'a-cube': {
      title: 'Full Stack Developer · A-Cube',
      faceLabel: 'A-Cube',
      note: 'The first months alongside my bachelor’s.',
      bullets: [
        'SDK e-receipts: {{m:sdk-commits}} commits, {{m:sdk-downloads}} downloads/year',
        'expo-mutual-tls: Swift and Kotlin, {{m:expo-mtls-downloads}} downloads/year',
        'PSD2 interfaces and a Stripe app in private repos',
      ],
      tags: ['TypeScript', 'React Native', 'PHP/Symfony'],
    },
    madisoft: {
      title: 'Software Engineer · Madisoft',
      faceLabel: 'Madisoft',
      note: 'In charge of the frontend.',
      bullets: [
        '{{m:madisoft-prs}} merged PRs',
        'Blocking lint rules for module boundaries and accessibility',
        'Rules and skills for the frontend’s AI agents',
      ],
      tags: ['React', 'RTK Query', 'Vitest', 'Symfony'],
    },
    'progetti-miei': {
      title: 'After hours: my own projects',
      faceLabel: 'My projects',
      percorsoTitle: 'My own projects, toward a startup',
      note: 'Evenings and weekends, outside working hours.',
      bullets: [
        'LECO: learning platform, {{m:leco-commits}} commits, Sentry in production',
        'Bussola: personal finance with a chat that cites its sources',
        'Comanda: SaaS for restaurants, design ready',
      ],
      tags: ['Laravel', 'TanStack', 'FastAPI', 'GCP'],
    },
  },
  projects: {
    madisoft: {
      title: 'Madisoft',
      line: 'In charge of the frontend',
      proof: '{{m:madisoft-prs}} PRs',
      subtitle:
        'In charge of the frontend: setup, rules, tests. The product stays confidential: I describe how I build it, not what it does.',
      whenText: 'Mar 2026 — today · private repo',
      sourceText: 'Source: GitHub (private repo)',
      problemTitle: 'A frontend that holds up for a team and agents',
      problem:
        'The frontend had to grow fast without losing consistency, with people and AI agents working on it together every day.',
      architecture: [
        step('React + Vite', 'feature modules, company design system'),
        step(
          'Lint boundaries',
          'between modules and for accessibility, blocking',
          true,
        ),
        step('RTK Query + MSW', 'documented frontend/backend contracts'),
        step('Symfony API', 'the team’s backend'),
      ],
      architectureNote:
        'Commit and push guards with husky and lint-staged; CI in parallel blocks; coverage on every PR.',
      stats: [{ label: 'Merged PRs', value: '{{m:madisoft-prs}}' }],
      aiProduct:
        'I don’t talk about it: it concerns the product, which is confidential.',
      aiDev:
        'I wrote AGENTS.md, a CODING_STANDARDS and a skill with the project’s documents; hooks limit what the agents can do.',
      limits: [
        'Product details are confidential.',
        'The title is Software Engineer: “in charge of the frontend” describes the work, not a formal title.',
      ],
    },
    sdk: {
      title: 'SDK e-receipts',
      line: 'TypeScript for Node and React Native',
      proof: '{{m:sdk-downloads}} downloads/year',
      subtitle:
        'A TypeScript library for Node and React Native: same logic, one adapter per platform, mTLS on mobile.',
      sourceText: 'Sources: npm and GitHub',
      stats: [
        { label: 'npm downloads/year', value: '{{m:sdk-downloads}}' },
        { label: 'My commits', value: '{{m:sdk-commits}}' },
      ],
      problemTitle: 'One SDK for server and mobile',
      problem:
        'A-Cube needed a single SDK for electronic receipts, usable from Node servers and from React Native apps.',
      architecture: [
        step('domain', 'rules and models'),
        step('application', 'services and ports', true),
        step('adapters', 'node | react-native'),
        step('mTLS on mobile', 'through expo-mutual-tls'),
      ],
      architectureNote: 'Hexagonal architecture; Zod, RxJS, axios, idb.',
      aiProduct: 'None.',
      aiShareLabel: 'of commits with Claude Code',
      aiDev:
        '{{m:sdk-agent-commits}} of {{m:sdk-commits:total}} commits made with Claude Code; the rest without agents.',
      limits: [
        'No CI in the public repo.',
        'npm versions released after I left A-Cube are not mine.',
      ],
    },
    expo: {
      title: 'Expo Mutual TLS',
      line: 'Swift + Kotlin, one API',
      proof: '{{m:expo-mtls-downloads}} downloads · {{m:expo-mtls-commits}}',
      subtitle:
        'An Expo module that authenticates the app with a client certificate, with a single TypeScript API for iOS and Android.',
      sourceText: 'Sources: npm and GitHub',
      stats: [
        { label: 'npm downloads/year', value: '{{m:expo-mtls-downloads}}' },
        { label: 'My commits', value: '{{m:expo-mtls-commits}}' },
      ],
      problemTitle: 'A client certificate, from React Native too',
      problem:
        'The e-receipts SDK had to talk to a server that asks for a client certificate. There was no Expo module with the same API on iOS and Android.',
      architecture: [
        step('TypeScript API', 'ExpoMutualTlsModule.ts'),
        step('Expo Modules', 'a single bridge to native code'),
        step('iOS · Swift', 'SSLContextManager + Keychain', true),
        step('Android · Kotlin', 'Keystore + PemCertificateParser'),
      ],
      architectureNote:
        'Events shared by both platforms: onCertificateExpiry, onError, onDebugLog.',
      aiProduct: 'None: it is a networking and security module.',
      aiShareLabel: WITH_AGENT,
      aiDev:
        'No commits co-signed by agents: Swift and Kotlin written without agents.',
      limits: [
        'Biometrics (or the PIN) is required only on Android; not yet on iOS.',
        'The repo has no automated tests or CI.',
      ],
    },
    pizzeria: {
      title: 'QR ordering for a pizzeria',
      line: 'Real-time kitchen',
      proof: '',
      subtitle:
        'Orders from the table by QR, kitchen screens updated in real time, and approval of order times.',
      whenText: '2026 · in production',
      sourceText: 'Source: GitHub (client’s repo)',
      stats: [
        {
          label: 'Co-signed with Claude',
          value: '{{m:pizzeria-agent-commits}}',
        },
        { label: 'CI', value: 'on every PR' },
      ],
      problemTitle: 'From table to kitchen, with nothing passed on by voice',
      problem: '',
      architecture: [
        step('Next', 'site, table and counter'),
        step('Drizzle + Neon', 'serverless Postgres'),
        step('SSE', 'real-time kitchen screens', true),
        step('next-auth', 'staff sign-in'),
      ],
      architectureNote:
        'Binding rules in CODING_STANDARDS, folder boundaries in the lint, knip in the pre-commit check and in CI.',
      aiProduct: 'None.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:pizzeria-agent-commits}} of {{m:pizzeria-commits}} commits co-signed with Claude, within mandatory rules and CI. A real case: a customer’s reply could change an order already decided; closed with conditions in the same transaction.',
      limits: [
        'No usage metrics published.',
        'The client’s name is not public.',
      ],
    },
    leco: {
      title: 'LECO',
      line: 'Laravel · TanStack · GCP',
      proof: '{{m:leco-commits}} commits · Sentry',
      subtitle:
        'A learning platform with a feed, questions and answers, and courses, built on my own: API, frontend, back office and infrastructure.',
      whenText: 'Apr–Aug 2026 · evenings and weekends',
      sourceText: 'Source: GitHub (private repos)',
      stats: [
        { label: 'My commits', value: '{{m:leco-commits}}' },
        { label: 'Test files', value: '{{m:leco-test-files}}' },
      ],
      problemTitle: 'Studying without jumping between ten tools',
      problem:
        'I wanted a platform where students find a feed, questions with answers and courses in one place. It is the first of my projects meant to become a startup.',
      architecture: [
        step('App and back office', 'TanStack Start'),
        step(
          'Laravel API',
          'separate domains and actions, versioned API, OpenAPI',
          true,
        ),
        step('Postgres + Redis', 'data and queues'),
        step('GCP + Cloudflare', 'Terraform, ADR, Sentry'),
      ],
      architectureNote:
        'Deploys from CI, with a check that blocks manual changes to the infrastructure.',
      aiProduct:
        'Feed embeddings with Gemini, Anthropic as a fallback. Computed in the background, never during the request; if the provider goes down, the ranking goes back to neutral.',
      aiShareLabel: SIGNED,
      aiDev:
        'AGENTS.md and CLAUDE.md in every repo, mandatory CI; {{m:leco-agent-commits}} of {{m:leco-all-commits}} commits co-signed with Claude.',
      limits: [
        'There are no public usage metrics yet.',
        'Built after hours: high volume, one person.',
      ],
    },
    parseur: {
      title: 'Parseur',
      line: 'OpenAI + Claude, Zod output',
      proof: 'Online',
      subtitle:
        'It extracts structured data from PDFs and images with OpenAI and Claude, and asks for human review when it is not sure.',
      whenText: 'Oct 2025',
      sourceText: 'Source: public GitHub',
      stats: [{ label: 'Commits', value: '{{m:parseur-commits}}' }],
      problemTitle: 'Documents without rules for every layout',
      problem:
        'Traditional OCR pipelines are fragile and need manual rules for every layout.',
      architecture: [
        step('Next', 'upload and review'),
        step(
          'Inngest',
          'download → classify → extract → validate → correct',
          true,
        ),
        step('OpenAI + Anthropic', 'Zod output, multi-provider strategies'),
        step('Prisma + Neon · S3/MinIO', 'data and files'),
      ],
      architectureNote: 'Retries on every step of the pipeline.',
      aiProduct:
        'It is the core of the product: output validated with Zod, deterministic rules that weigh more than the model, a “to review” status when confidence is low.',
      aiShareLabel: WITH_AGENT,
      aiDev: 'No commits co-signed by agents.',
      limits: [
        'A prototype built in a few days.',
        'Cost per call is not tracked; no measured comparison between the models.',
      ],
    },
    wortschatz: {
      title: 'Wortschatz',
      line: 'FSRS · Gemini with cost tracking',
      proof: 'Public repo',
      subtitle:
        'German for Italian speakers: vocabulary, spaced repetition, conversation and graded readings.',
      whenText: '2026 · public repo',
      sourceText: 'Source: public GitHub',
      stats: [{ label: 'Repetition', value: 'FSRS' }],
      problemTitle: 'Words with context',
      problem:
        'Language apps are generic and make little use of AI to give words context.',
      architecture: [
        step('Expo Router', 'screens by function'),
        step('Feature modules', 'review, chat, readings'),
        step('expo-sqlite', 'local data', true),
        step('Gemini', 'called from the client'),
      ],
      architectureNote: 'ts-fsrs for spaced repetition.',
      aiProduct:
        'Gemini with Zod-typed output; every call records tokens and cost in a dedicated table.',
      aiDev: 'Specs and plans written in docs/ before the code.',
      limits: [
        'The API key lives in the app: it has to move to a backend.',
        'No tests or CI; no sync.',
      ],
    },
    bussola: {
      title: 'Bussola',
      line: 'Finance chat with sources',
      proof: '',
      subtitle:
        'Personal finance built around the “Ask your money…” chat: how much you can spend, how much you have left, always with sources.',
      whenText: 'since Oct 2026 · private repo',
      sourceText: 'Source: GitHub (private repo)',
      stats: [{ label: 'Commits', value: '{{m:bussola-commits}}' }],
      problemTitle: 'Money answers that don’t make things up',
      problem:
        'I wanted to manage my finances without spreadsheets, with answers that don’t make up numbers.',
      architecture: [
        step('Expo', 'interface only'),
        step('FastAPI', 'the only part that calculates', true),
        step('Postgres + Supabase', 'auth, storage, queues'),
        step('Fly.io', 'deploy'),
      ],
      architectureNote:
        'Every change the assistant proposes stays a draft until the person confirms it.',
      aiProduct:
        'An Anthropic agent with one fixed rule: every number in an answer must come from a tool or from data, otherwise the sentence is removed.',
      aiShareLabel: SIGNED,
      aiDev:
        '{{m:bussola-agent-commits}} of {{m:bussola-commits}} commits co-signed with Claude: one agent with an empty context per ticket, review on two axes. A real case: after the merge I found gaps and closed them with tests.',
      limits: [
        'A working skeleton, no outside users.',
        'Evals on the real model run outside the PR CI.',
      ],
    },
    comanda: {
      title: 'Comanda',
      line: 'SaaS for restaurants',
      proof: '',
      subtitle:
        'SaaS for restaurants: storefront with direct ordering, kitchen, dining room, CRM and back office. Flat subscription, no commission on the basic plan.',
      whenText: 'Nov 2026',
      sourceText: 'Source: GitHub and design canvas',
      stats: [
        { label: 'Commits', value: '{{m:comanda-commits}}' },
        { label: 'UI', value: 'Astryx' },
      ],
      problemTitle: 'One system for every kind of venue',
      problem:
        'It came from a request by a current client: pizzerias, trattorias, sushi places and bars with the same tool.',
      architecture: [
        step('TanStack Start', 'storefront, kitchen, dining room'),
        step('Convex', 'real-time data', true),
        step('Stripe Connect', 'venue payments'),
        step('Astryx', 'design system, kitchen theme'),
      ],
      architectureNote:
        'Development starts once the client’s feedback on the design arrives.',
      aiProduct:
        'In the design: AI suggestions and review while importing the menu.',
      aiShareLabel: SIGNED,
      aiDev:
        'Spec, user stories, flows and design screens made with Claude; {{m:comanda-agent-commits}} of {{m:comanda-commits}} commits co-signed.',
      limits: ['No product code.', 'No users.'],
    },
  },
  note: {
    title: 'What I look for when I review an agent’s code',
    summary:
      'Five typical agent mistakes, how I catch them, and why no review is perfect.',
    body: [
      'I use agents every day. What they do almost always works on screen. The problem is what doesn’t show on screen.',
      '## Why read the diff',
      'Relying only on the result in the UI or on the API’s response is not enough, because you can’t test them from every angle. Reading the code, even quickly, is what separates “it works” from “it’s right”. Here are the five problems I look for.',
      '## Architecture mistakes {toc="Architecture" numbered="true"}',
      'When nobody checks it, the agent introduces architecture mistakes: a small change that crosses layers it shouldn’t touch. That’s why I enforce module boundaries in the lint. I don’t trust good intentions, neither mine nor the agent’s.',
      '## Dead code and parallel changes {toc="Dead code" numbered="true"}',
      'To make a single change, the agent sometimes adds others alongside it that have no reason to exist. The result is dead code: files, exports and dependencies nobody uses. A tool like knip in the pre-commit check brings them out right away.',
      '## Rules lost when the context is full {toc="Lost rules" numbered="true"}',
      'When the context is full, the agent can no longer follow the development rules and writes code that ignores the clean-code rules in the coding standard. The rule I took from it: rules belong in the repo and in the lint, not in the agent’s memory.',
      '## Decisions made without asking {toc="Without asking" numbered="true"}',
      'If you use the agent in automatic mode, or with its permissions bypassed, it is allowed to make decisions without asking you. That’s why I reread the logic, not just the result.',
      '## Merges between worktrees that overwrite each other {toc="Worktree merges" numbered="true"}',
      'With several agents or several sessions in parallel, each one works in its own worktree. When it’s time to bring everything together in one PR or several, the agent does the merge and the rebase. If the features are not independent, it often overwrites one piece of logic with another, because it doesn’t know which one should win. That’s how logic gaps appear.',
      ':::case{title="The method: review in a loop with empty-context agents" toc="The method"}\nWhoever wrote the code doesn’t review it. I use another agent, which knows nothing about what was done and starts with an empty context. It follows only the problem and the basic solution, and that’s why it reads the code more carefully and finds the parts that are wrong.\n:::',
      '## No review is perfect',
      'On a Bussola feature I had done everything: a review of the UI, a review with the agent loop, no logic bug found. I merged it. Only while working on the next feature did I notice that a logic choice I had made myself was not the right one.',
      'I fixed it with a hotfix. In other cases I put the fix straight into the feature I’m working on. Either way, I add the test that would have stopped it.',
      '> **In one sentence:** the agent writes fast, the review decides what stays, and every mistake that gets through becomes a test.',
    ].join('\n\n'),
  },
} satisfies SeedLocale
