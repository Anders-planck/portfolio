/**
 * The Astryx messages its own `de-DE` catalog has no words for. The catalog
 * query loads this table with that catalog, for that locale only; a test
 * fails when a component a public page uses has one that is not here.
 */
export const ASTRYX_GERMAN_OVERRIDES: Readonly<Record<string, string>> = {
  '@astryx.codeBlock.copyFailed':
    'Kopieren in die Zwischenablage fehlgeschlagen.',
  '@astryx.codeBlock.diffLabel': '{language}-Diff',
  '@astryx.dateInput.calendarDescription':
    'Kalender für Datumsangaben: {calendar}',
  '@astryx.dateInput.formatHint': 'z. B. {example}',
  '@astryx.dateInput.nonexistentDate':
    '{named, select, yes {Ein existierendes Datum eingeben ({calendar})} other {Ein existierendes Datum eingeben}}',
  '@astryx.dateInput.outOfRangeDate':
    '{bounds, select, both {Ein Datum vom {min} bis {max} eingeben} min {Ein Datum ab dem {min} eingeben} max {Ein Datum bis zum {max} eingeben} other {Ein verfügbares Datum eingeben}}',
  '@astryx.dropdownMenu.backTo': 'Zurück zu {parent}',
  '@astryx.field.errorFallback': 'Ungültiger Wert',
  '@astryx.field.labelTooltip': 'Info zu {label}',
  '@astryx.infoTip.label': 'Weitere Informationen',
  '@astryx.inputClearButton.tooltip': 'Löschen',
  '@astryx.kbd.shortcut': '{shortcut} + {key}',
  '@astryx.list.reorderCancelled':
    'Neuanordnung abgebrochen, zurück auf Position {position, number} von {total, number}',
  '@astryx.list.reorderDone': 'Fertig',
  '@astryx.list.reorderDropped':
    'Abgelegt, Position {position, number} von {total, number}',
  '@astryx.list.reorderHandle': '{label} neu anordnen',
  '@astryx.list.reorderHandleAt': 'Element {position, number} neu anordnen',
  '@astryx.list.reorderHandleVerb': 'Neu anordnen',
  '@astryx.list.reorderHint':
    'Ziehen, um dieses Element zu verschieben, oder Leertaste bzw. Eingabetaste und dann die Pfeiltasten drücken, um es jeweils um eine Stelle zu verschieben. Zum Beenden Escape drücken.',
  '@astryx.list.reorderItemAt': 'Element {position, number}',
  '@astryx.list.reorderModeDone':
    'Fertig, {label} auf Position {position, number} von {total, number}',
  '@astryx.list.reorderMoveDown': 'Nach unten',
  '@astryx.list.reorderMoveUp': 'Nach oben',
  '@astryx.list.reorderPickedUp':
    'Aufgenommen, Position {position, number} von {total, number}.',
  '@astryx.list.reorderPlace':
    '{label}, Position {position, number} von {total, number}, nach {previous}, vor {next}',
  '@astryx.list.reorderPlaceEnd':
    '{label}, Position {position, number} von {total, number}, nach {previous}, am Ende',
  '@astryx.list.reorderPlaceTop':
    '{label}, Position {position, number} von {total, number}, am Anfang, vor {next}',
  '@astryx.list.reorderRefused': 'Nicht über {label} hinaus verschiebbar',
  '@astryx.multiSelector.createOption': '„{query}“ erstellen',
  '@astryx.multiSelector.optionCreated': '{label} erstellt',
  '@astryx.multiSelector.selectedCount':
    '{count, plural, one {# ausgewählt} other {# ausgewählt}}',
  '@astryx.numberInput.invalidNumber': 'Ungültige Zahl',
  '@astryx.scrollRegion.label': 'Inhalt',
  '@astryx.timestamp.copyFailed':
    'Kopieren in die Zwischenablage fehlgeschlagen.',
  '@astryx.timestamp.relativeLabel': '{relative}, {date}',
  '@astryx.tokenizer.add': 'Hinzufügen',
  '@astryx.tokenizer.addValue': '{value} hinzufügen',
  '@astryx.tokenizer.allRemoved': 'Alle Elemente entfernt',
  '@astryx.tokenizer.clearAllDescription':
    'Damit werden alle ausgewählten Elemente aus {label} entfernt.',
  '@astryx.tokenizer.clearAllTitle': 'Alle ausgewählten Elemente entfernen?',
  '@astryx.tokenizer.clearSelection': 'Auswahl aufheben',
  '@astryx.tokenizer.create': '„{value}“ erstellen',
  '@astryx.tokenizer.discardChanges': 'Änderungen verwerfen',
  '@astryx.tokenizer.discardChangesDescription':
    'Die Änderungen an {label} wurden nicht gespeichert.',
  '@astryx.tokenizer.discardChangesTitle': 'Änderungen verwerfen?',
  '@astryx.tokenizer.keepEditing': 'Weiter bearbeiten',
  '@astryx.tokenizer.noResultsDescription': 'Eine andere Suche versuchen.',
  '@astryx.tokenizer.nothingToClear': 'Nichts ausgewählt',
  '@astryx.tokenizer.overflowCount': '+{count, number} weitere',
  '@astryx.tokenizer.save': 'Speichern',
  '@astryx.tokenizer.search': '{label} durchsuchen',
  '@astryx.tokenizer.searchPlaceholder': 'Suchen…',
  '@astryx.tokenizer.selectedCount': '{count, number} ausgewählt',
  '@astryx.tokenizer.selectionLimit':
    'Bis zu {count, plural, one {# Element} other {# Elemente}} auswählen',
}
