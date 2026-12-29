/**
 * The Astryx messages its own `it-IT` catalog has no Italian for. The
 * catalog query loads this table with that catalog, for Italian only; a test
 * fails when a component the app uses has one that is not here.
 */
export const ASTRYX_ITALIAN_OVERRIDES: Readonly<Record<string, string>> = {
  '@astryx.codeBlock.copyFailed': 'Copia negli appunti non riuscita.',
  '@astryx.codeBlock.diffLabel': 'diff {language}',
  '@astryx.dateInput.calendarDescription': 'Le date usano il {calendar}',
  '@astryx.dateInput.formatHint': 'es. {example}',
  '@astryx.dateInput.nonexistentDate':
    '{named, select, yes {Inserisci una data che esiste ({calendar})} other {Inserisci una data che esiste}}',
  '@astryx.dateInput.outOfRangeDate':
    '{bounds, select, both {Inserisci una data dal {min} al {max}} min {Inserisci una data a partire dal {min}} max {Inserisci una data non oltre il {max}} other {Inserisci una data disponibile}}',
  '@astryx.dropdownMenu.backTo': 'Torna a {parent}',
  '@astryx.field.errorFallback': 'Valore non valido',
  '@astryx.field.labelTooltip': 'Informazioni su {label}',
  '@astryx.infoTip.label': 'Altre informazioni',
  '@astryx.inputClearButton.tooltip': 'Cancella',
  '@astryx.kbd.shortcut': '{shortcut} + {key}',
  '@astryx.list.reorderCancelled':
    'Riordino annullato, di nuovo in posizione {position, number} di {total, number}',
  '@astryx.list.reorderDone': 'Fine',
  '@astryx.list.reorderDropped':
    'Rilasciato, posizione {position, number} di {total, number}',
  '@astryx.list.reorderHandle': 'Riordina {label}',
  '@astryx.list.reorderHandleAt': 'Riordina elemento {position, number}',
  '@astryx.list.reorderHandleVerb': 'Riordina',
  '@astryx.list.reorderHint':
    'Trascina per spostare questo elemento, oppure premi Spazio o Invio e poi i tasti freccia per spostarlo di un posto alla volta. Premi Esc quando hai finito.',
  '@astryx.list.reorderItemAt': 'Elemento {position, number}',
  '@astryx.list.reorderModeDone':
    'Fine, {label} in posizione {position, number} di {total, number}',
  '@astryx.list.reorderMoveDown': 'Sposta giù',
  '@astryx.list.reorderMoveUp': 'Sposta su',
  '@astryx.list.reorderPickedUp':
    'Afferrato, posizione {position, number} di {total, number}.',
  '@astryx.list.reorderPlace':
    '{label}, posizione {position, number} di {total, number}, dopo {previous}, prima di {next}',
  '@astryx.list.reorderPlaceEnd':
    '{label}, posizione {position, number} di {total, number}, dopo {previous}, in fondo',
  '@astryx.list.reorderPlaceTop':
    '{label}, posizione {position, number} di {total, number}, in cima, prima di {next}',
  '@astryx.list.reorderRefused': 'Non si può andare oltre {label}',
  '@astryx.multiSelector.createOption': 'Crea "{query}"',
  '@astryx.multiSelector.optionCreated': '{label} creata',
  '@astryx.multiSelector.selectedCount':
    '{count, plural, one {# selezionata} other {# selezionate}}',
  '@astryx.numberInput.invalidNumber': 'Numero non valido',
  '@astryx.scrollRegion.label': 'Contenuto',
  '@astryx.slider.maximumThumb': 'Valore massimo',
  '@astryx.slider.minimumThumb': 'Valore minimo',
  '@astryx.slider.required': 'Obbligatorio',
  '@astryx.switch.loading': 'Caricamento',
  '@astryx.table.loadMore': 'Carica altre righe',
  '@astryx.tableRowExpansion.collapseRowNamed': 'Comprimi {label}',
  '@astryx.tableRowExpansion.expandRowNamed': 'Espandi {label}',
  '@astryx.tableTree.collapseRowNamed': 'Comprimi {label}',
  '@astryx.tableTree.expandRowNamed': 'Espandi {label}',
  '@astryx.textArea.counter': '{count, number}/{limit, number}',
  '@astryx.timestamp.copyFailed': 'Copia negli appunti non riuscita.',
  '@astryx.timestamp.relativeLabel': '{relative}, {date}',
  '@astryx.tokenizer.add': 'Aggiungi',
  '@astryx.tokenizer.addValue': 'Aggiungi {value}',
  '@astryx.tokenizer.allRemoved': 'Tutti gli elementi rimossi',
  '@astryx.tokenizer.clearAllDescription':
    'Toglie tutti gli elementi selezionati da {label}.',
  '@astryx.tokenizer.clearAllTitle': 'Togliere tutti gli elementi selezionati?',
  '@astryx.tokenizer.clearSelection': 'Cancella la selezione',
  '@astryx.tokenizer.create': 'Crea "{value}"',
  '@astryx.tokenizer.discardChanges': 'Annulla le modifiche',
  '@astryx.tokenizer.discardChangesDescription':
    'Le modifiche a {label} non sono state salvate.',
  '@astryx.tokenizer.discardChangesTitle': 'Annullare le modifiche?',
  '@astryx.tokenizer.keepEditing': 'Continua a modificare',
  '@astryx.tokenizer.noResultsDescription': 'Prova con un’altra ricerca.',
  '@astryx.tokenizer.nothingToClear': 'Nessun elemento selezionato',
  '@astryx.tokenizer.overflowCount': 'altri {count, number}',
  '@astryx.tokenizer.save': 'Salva',
  '@astryx.tokenizer.search': 'Cerca {label}',
  '@astryx.tokenizer.searchPlaceholder': 'Cerca…',
  '@astryx.tokenizer.selectedCount':
    '{count, plural, one {# selezionato} other {# selezionati}}',
  '@astryx.tokenizer.selectionLimit':
    'Seleziona al massimo {count, plural, one {# elemento} other {# elementi}}',
}
