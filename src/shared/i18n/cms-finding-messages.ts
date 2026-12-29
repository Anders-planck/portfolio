/**
 * What each publish rule says to the owner, one entry for every name in
 * `convex/model/rules/names.ts` (a test keeps them in step).
 */
export const CMS_FINDING_MESSAGES = {
  'note-slug':
    'Lo slug deve essere fatto di parole minuscole unite da trattini.',
  'note-slug-taken': 'Un’altra nota usa già questo slug.',
  'slug-address':
    'L’indirizzo deve essere fatto di parole minuscole unite da trattini, da 2 a 64 caratteri.',
  'slug-duplicate':
    'Un altro documento ha già questo indirizzo in questa lingua.',
  'slug-taken': 'Un altro documento ha già questo indirizzo.',
  /** Said with its language after it (`toFindingSentence`). */
  'note-title': 'Manca il titolo',
  /** Said with its language after it (`toFindingSentence`). */
  'note-summary': 'Manca la sintesi',
  'note-unknown-directive':
    'Una direttiva non esiste: usa case, metric o figure.',
  'note-malformed-directive':
    'Una riga che inizia con :: non è una direttiva valida: scrivi ::nome[etichetta]{chiave="valore"}, senza spazi né testo dopo.',
  'note-unclosed-fence': 'Un blocco di codice aperto con ``` non è chiuso.',
  'note-limit': 'Ci sono troppe note: eliminane qualcuna prima di pubblicare.',
  'note-missing-attribute':
    'A una direttiva manca un attributo: title per case, key per metric, media per figure.',
  'note-unclosed-directive': 'Un blocco :::case non è chiuso da :::.',
  'note-nested-block':
    'Dentro un case vanno solo paragrafi, elenchi, citazioni e codice.',
  'missing-media':
    'Una figura nomina un media che non esiste: copia la direttiva dalla pagina Media.',
  'wrong-media-kind': 'Una figura deve mostrare un’immagine, non un PDF.',
  'missing-alt':
    'L’immagine della figura non ha il testo alternativo in questa lingua: scrivilo in Media.',
  'free-numeral':
    'C’è un numero scritto a mano: usa un riferimento {{m:chiave}}.',
  'unknown-metric': 'Il riferimento nomina una metrica che non esiste.',
  'metric-without-value':
    'La fonte non ha ancora un valore: aggiornala o registra un conteggio in Fonti dei numeri, oppure togli il riferimento.',
  'malformed-metric-reference':
    'Un riferimento a metrica è scritto male: {{m:chiave}}.',
  placeholder: 'C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
  'reserved-term': 'Qui c’è un termine riservato: riscrivi il testo senza.',
  'project-ai-section': 'La sezione AI è vuota.',
  /** Said with its language after it (`toFindingSentence`). */
  'project-title': 'Manca il titolo',
  /** Said with its language after it (`toFindingSentence`). */
  'project-problem-title': 'Manca il titolo del problema',
  'project-period': 'La fine è prima dell’inizio.',
  'translation-coverage': 'Manca la traduzione.',
  'image-weight':
    'L’immagine è pesante: caricane una versione più leggera in Media.',
  'unreviewed-ai': 'Testo scritto dall’AI e non ancora rivisto.',
  'note-linked-project':
    'Un progetto collegato non è pubblicato o è nascosto: toglilo dalla nota o rendilo visibile.',
  /** Said with its field and language after it (`toFindingSentence`). */
  'profile-text': 'Manca il testo',
  /** Said with its field and language after it (`toFindingSentence`). */
  'chapter-title': 'Manca il testo',
  /** Said alone: the page is its own place (`toFindingSentence`). */
  'page-chapters': 'La pagina non ha capitoli visibili.',
  'milestone-name':
    'Alla tappa manca un nome in italiano: scrivi il ruolo e il nome breve.',
  'milestone-face':
    'Un’altra tappa pubblicata sta sulla stessa faccia del blocco: scegline un’altra.',
  'scene-faces': 'Il blocco deve avere quattro facce.',
  'scene-motion-chapter':
    'La scena muove il blocco per un capitolo che la home non ha: pubblica anche Pagine e capitoli, oppure cambia un movimento in Scena 3D per togliere quello di troppo.',
  'seo-single-line': 'Scrivi il testo SEO su una riga sola, senza a capo.',
  'seo-placeholder':
    'Solo il titolo di Progetto e Nota può contenere {title}: togli le altre parentesi graffe.',
  'seo-length': 'Il testo SEO è più lungo di quanto Google mostra: accorcialo.',
  'site-menu':
    'Il menu deve avere Lavori, Note e Percorso, ciascuno una volta sola.',
  'invalid-email':
    'Non è un indirizzo email: scrivi nome@dominio.it, oppure lascia il campo vuoto.',
  'unsafe-address':
    'Un indirizzo non si può aprire: usa https://, mailto: o un /percorso del sito.',
  'appearance-range':
    'Un valore di tema o animazioni è fuori dai limiti: riportalo entro i limiti del cursore.',
  'appearance-font-name':
    'Nel nome di un font ci possono essere solo lettere, cifre, trattini e spazi singoli.',
  'redirect-address':
    'Un indirizzo da reindirizzare deve essere un percorso del sito, come /lavori: inizia con /, senza http, con lettere, cifre, trattini e :nomi (quello vecchio non può essere solo /).',
  'redirect-reserved':
    'Il CMS e i prefissi delle lingue non si reindirizzano: cambia l’indirizzo vecchio, che non può nemmeno iniziare con un :nome.',
  'redirect-duplicate':
    'Un altro reindirizzamento prende già questo indirizzo vecchio: togline uno.',
  'redirect-param':
    'L’indirizzo nuovo usa un :nome che quello vecchio non ha: toglilo o aggiungilo anche al vecchio.',
  'redirect-chain':
    'L’indirizzo nuovo viene a sua volta reindirizzato: scrivi la pagina di arrivo.',
  'redirect-limit': 'Ci sono troppi reindirizzamenti: togline qualcuno.',
  'redirect-live':
    'È una pagina online: questo indirizzo la coprirebbe. Eliminalo.',
}

/** The findings worded to have their place after them, as sentences alone. */
export const CMS_FINDING_LINES: Readonly<Record<string, string>> = {
  'note-title': 'Manca il titolo.',
  'note-summary': 'Manca la sintesi.',
  'project-title': 'Manca il titolo.',
  'project-problem-title': 'Manca il titolo del problema.',
  'profile-text': 'Manca il testo.',
  'chapter-title': 'Manca il testo.',
}
