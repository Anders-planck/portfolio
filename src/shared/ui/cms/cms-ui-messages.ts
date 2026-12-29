/**
 * The words the shared CMS parts say by themselves. They sit beside the
 * parts because `shared/ui` does not import `shared/i18n`.
 */
export const CMS_UI_MESSAGES = {
  close: 'Chiudi',
  assistant: 'Assistente AI',
  assistantRule: 'propone · decidi tu',
  changed: 'Modificato in bozza',
  sectionChanged: 'Modificata',
  loading: 'Caricamento del CMS…',
  severities: { block: 'Blocca la pubblicazione', warn: 'Avviso' },
  /** Under a button that needs the network, each of its own action. */
  offline: {
    publish: 'Senza rete non si pubblica: riprova quando torna.',
    sessions: 'Senza rete non si chiudono gli accessi: riprova quando torna.',
    signOut: 'Senza rete non si esce.',
  },
} as const
