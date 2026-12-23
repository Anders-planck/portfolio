/**
 * The Astryx messages its own `it-IT` catalog has no Italian for. The CMS
 * gives them to the provider; a test fails when a component it uses has one
 * that is not here.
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
  '@astryx.tokenizer.allRemoved': 'Tutti gli elementi rimossi',
  '@astryx.tokenizer.create': 'Crea "{value}"',
  '@astryx.tokenizer.overflowCount': 'altri {count, number}',
  '@astryx.tokenizer.selectedCount': '{count, number} selezionati',
}
