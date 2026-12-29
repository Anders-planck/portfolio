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
  /** Under the buttons that need the network (Stati, «Senza rete»). */
  offlineActions:
    'Senza rete non si pubblica e non si chiudono gli accessi: riprova quando torna.',
} as const
