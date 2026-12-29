/**
 * The Astryx messages its own `fr-FR` catalog has no words for. The catalog
 * query loads this table with that catalog, for that locale only; a test
 * fails when a component a public page uses has one that is not here.
 */
export const ASTRYX_FRENCH_OVERRIDES: Readonly<Record<string, string>> = {
  '@astryx.codeBlock.copyFailed': 'Échec de la copie dans le presse-papiers.',
  '@astryx.codeBlock.diffLabel': 'diff {language}',
  '@astryx.dateInput.calendarDescription': 'Les dates utilisent le {calendar}',
  '@astryx.dateInput.formatHint': 'p. ex. {example}',
  '@astryx.dateInput.nonexistentDate':
    '{named, select, yes {Saisissez une date qui existe ({calendar})} other {Saisissez une date qui existe}}',
  '@astryx.dateInput.outOfRangeDate':
    '{bounds, select, both {Saisissez une date du {min} au {max}} min {Saisissez une date à partir du {min}} max {Saisissez une date jusqu’au {max}} other {Saisissez une date disponible}}',
  '@astryx.dropdownMenu.backTo': 'Retour à {parent}',
  '@astryx.field.errorFallback': 'Valeur non valide',
  '@astryx.field.labelTooltip': 'À propos de {label}',
  '@astryx.infoTip.label': 'Plus d’informations',
  '@astryx.inputClearButton.tooltip': 'Effacer',
  '@astryx.kbd.shortcut': '{shortcut} + {key}',
  '@astryx.list.reorderCancelled':
    'Réorganisation annulée, retour à la position {position, number} sur {total, number}',
  '@astryx.list.reorderDone': 'Terminé',
  '@astryx.list.reorderDropped':
    'Déposé, position {position, number} sur {total, number}',
  '@astryx.list.reorderHandle': 'Réorganiser {label}',
  '@astryx.list.reorderHandleAt': 'Réorganiser l’élément {position, number}',
  '@astryx.list.reorderHandleVerb': 'Réorganiser',
  '@astryx.list.reorderHint':
    'Faites glisser pour déplacer cet élément, ou appuyez sur Espace ou Entrée, puis sur les flèches pour le déplacer d’une place à la fois. Appuyez sur Échap quand vous avez terminé.',
  '@astryx.list.reorderItemAt': 'Élément {position, number}',
  '@astryx.list.reorderModeDone':
    'Terminé, {label} à la position {position, number} sur {total, number}',
  '@astryx.list.reorderMoveDown': 'Descendre',
  '@astryx.list.reorderMoveUp': 'Monter',
  '@astryx.list.reorderPickedUp':
    'Saisi, position {position, number} sur {total, number}.',
  '@astryx.list.reorderPlace':
    '{label}, position {position, number} sur {total, number}, après {previous}, avant {next}',
  '@astryx.list.reorderPlaceEnd':
    '{label}, position {position, number} sur {total, number}, après {previous}, à la fin',
  '@astryx.list.reorderPlaceTop':
    '{label}, position {position, number} sur {total, number}, au début, avant {next}',
  '@astryx.list.reorderRefused': 'Impossible de dépasser {label}',
  '@astryx.multiSelector.createOption': 'Créer « {query} »',
  '@astryx.multiSelector.optionCreated': '{label} créé',
  '@astryx.multiSelector.selectedCount':
    '{count, plural, one {# sélectionné} other {# sélectionnés}}',
  '@astryx.numberInput.invalidNumber': 'Nombre non valide',
  '@astryx.scrollRegion.label': 'Contenu',
  '@astryx.timestamp.copyFailed': 'Échec de la copie dans le presse-papiers.',
  '@astryx.timestamp.relativeLabel': '{relative}, {date}',
  '@astryx.tokenizer.add': 'Ajouter',
  '@astryx.tokenizer.addValue': 'Ajouter {value}',
  '@astryx.tokenizer.allRemoved': 'Tous les éléments ont été supprimés',
  '@astryx.tokenizer.clearAllDescription':
    'Cela supprime tous les éléments sélectionnés de {label}.',
  '@astryx.tokenizer.clearAllTitle': 'Effacer tous les éléments sélectionnés ?',
  '@astryx.tokenizer.clearSelection': 'Effacer la sélection',
  '@astryx.tokenizer.create': 'Créer « {value} »',
  '@astryx.tokenizer.discardChanges': 'Annuler les modifications',
  '@astryx.tokenizer.discardChangesDescription':
    'Vos modifications de {label} n’ont pas été enregistrées.',
  '@astryx.tokenizer.discardChangesTitle': 'Annuler les modifications ?',
  '@astryx.tokenizer.keepEditing': 'Continuer à modifier',
  '@astryx.tokenizer.noResultsDescription': 'Essayez une autre recherche.',
  '@astryx.tokenizer.nothingToClear': 'Aucune sélection',
  '@astryx.tokenizer.overflowCount': '+{count, number} de plus',
  '@astryx.tokenizer.save': 'Enregistrer',
  '@astryx.tokenizer.search': 'Rechercher {label}',
  '@astryx.tokenizer.searchPlaceholder': 'Rechercher…',
  '@astryx.tokenizer.selectedCount':
    '{count, plural, one {# sélectionné} other {# sélectionnés}}',
  '@astryx.tokenizer.selectionLimit':
    'Sélectionnez jusqu’à {count, plural, one {# élément} other {# éléments}}',
}
