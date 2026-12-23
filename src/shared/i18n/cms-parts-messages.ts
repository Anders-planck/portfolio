/** The reference page of the panel and the dialog: the boards' sample words. */
export const CMS_PARTS_MESSAGES = {
  title: 'Parti comuni',
  description: 'Righe, pannello e conferma, con i testi delle tavole.',
  label: 'Sezioni del progetto',
  draftBadge: 'Modificata',
  empty: 'Vuoto',
  sections: [
    [
      'Aa',
      'Scheda',
      'Titolo, tipo, periodo, collegamenti',
      'Come si presenta il progetto',
    ],
    [
      '123',
      'Numeri',
      '2.415 download · 31/31 commit',
      '«In breve», al massimo otto',
    ],
    ['01', 'Problema', 'Titolo e testo', 'Capitolo 01 · faccia 1 del blocco'],
    ['02', 'Architettura', '4 passaggi', 'Capitolo 02'],
    ['03', 'AI', 'Nessun commit con un agente', 'Capitolo 03'],
    ['04', 'Limiti e lezioni', '3 limiti', 'Capitolo 04'],
    ['03', 'Lastra 3D', 'Accento', 'La lastra del progetto'],
    ['G', 'SEO', 'Titolo, descrizione, indirizzo', 'Nei motori di ricerca'],
    ['', 'Controlli', 'Un avviso, nessun blocco', 'Prima di pubblicare'],
  ],
  fieldTitle: 'Titolo',
  titleValue: 'Expo Mutual TLS',
  fieldSummary: 'Sottotitolo',
  summaryValue:
    'Un modulo Expo che autentica l’app con un certificato client, con un’unica API TypeScript per iOS e Android.',
  assistantDetail: 'Riscrive, accorcia, chiarisce o verifica le affermazioni.',
  rewrite: 'Riscrivi',
  // Numeri only: something that opens over the panel, to try the keyboard.
  fieldDate: 'Letto il',
  refresh: 'Rileggi',
  refreshHint: 'Legge di nuovo dalla fonte',
  checkbox: 'Includi Expo Mutual TLS',
  switchOn: 'Visibile',
  switchOff: 'In corso',
  locale: 'Lingua',
  locales: ['IT', 'EN', 'FR', 'DE'],
  openDialog: 'Elimina il progetto senza titolo',
  confirm: {
    title: 'Eliminare Progetto senza titolo?',
    description:
      'La bozza va nel Cestino con tutte le sue lingue: da lì puoi ripristinarla.',
    cancel: 'Annulla',
    action: 'Elimina il progetto',
  },
} as const
