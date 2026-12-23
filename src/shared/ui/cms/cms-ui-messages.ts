/**
 * The words the shared CMS parts say by themselves. They sit beside the
 * parts because `shared/ui` does not import `shared/i18n`.
 */
export const CMS_UI_MESSAGES = {
  close: 'Chiudi',
  changed: 'Modificato in bozza',
  loading: 'Caricamento del CMS…',
  severities: { block: 'Blocca la pubblicazione', warn: 'Avviso' },
} as const
