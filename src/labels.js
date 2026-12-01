// German names of the classifier's labels, keyed by label id (the ids of scooters-backend's labels file).
// Draft translations: check before publishing.
export const LABEL_DE = {
  1: 'Auf Grünfläche oder Baumscheibe',
  2: 'Blockiert einen Eingang',
  3: 'Steht im Gehbereich',
  4: 'Auf dem Radweg',
  5: 'Umgekippt',
  7: 'Blockiert einen Fußgängerüberweg',
  8: 'Zu nah an einer Ecke',
  9: 'Blockiert den Zugang zu Stadtmobiliar',
  10: 'Blockiert einen Fahrradständer',
  11: 'Blockiert eine Einfahrt',
  12: 'In einer engen Stelle abgestellt',
  13: 'Auf der Fahrbahn',
  15: 'Ungewöhnlicher Abstellort',
  17: 'Am Fahrradständer',
  18: 'In ausgewiesener Abstellzone',
  20: 'Auf einer Verkehrsinsel',
  25: 'Schlecht in seiner Zone ausgerichtet',
  27: 'Blockiert eine Treppe',
  28: 'Blockiert einen Vorderradständer',
  29: 'In einer Nische abgestellt',
  30: 'In der Vorzone',
  31: 'In der Ausstattungszone',
  33: 'Zu wenig Umgebung zu sehen',
  35: 'Auf dem Blindenleitsystem',
  36: 'Kein gültiges Rollerfoto',
  37: 'Blockiert eine Straßenbahnhaltestelle',
}

// The answer to the person who took the photo, per verdict (and can't-tell reason).
export const MESSAGES = {
  accept: {
    en: 'The scooter is parked acceptably.',
    de: 'Der Roller ist ordnungsgemäß abgestellt.',
  },
  reject: {
    en: 'Please move the scooter.',
    de: 'Bitte stellen Sie den Roller um.',
  },
  cant_tell_invalid: {
    en: 'This photo shows no rental vehicle.',
    de: 'Auf diesem Foto ist kein Leihfahrzeug zu sehen.',
  },
  cant_tell_insufficient_context: {
    en: 'Please take a wider photo.',
    de: 'Bitte machen Sie ein Foto mit mehr Umgebung.',
  },
}
