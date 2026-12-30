import type { LocalizedGuide } from '../localized';

/** DE, Markt Deutschland. Quellen geprüft am 30.12.2026. */
export const DE_GUIDE_RESUME: LocalizedGuide = {
  language: 'de',
  kind: 'guides',
  slug: 'lebenslauf-schreiben',
  title: 'Lebenslauf schreiben: Aufbau, Inhalte und Beispiele',
  description:
    'So schreiben Sie einen Lebenslauf, der Ergebnisse zeigt: Aufbau in Tabellenform, Länge, Foto, Lücken und Formulierungen mit Beispielen zum Übernehmen.',
  h1: 'Lebenslauf schreiben: so wird er gelesen',
  crumb: 'Lebenslauf schreiben',
  eyebrow: 'Ratgeber',
  lead: 'Wer Ihren Lebenslauf liest, sucht den Beleg, dass Sie diese Arbeit schon gemacht haben. Dieser Beleg gehört auf die erste Seite, möglichst weit nach oben.',
  short: {
    text: 'Schreiben Sie tabellarisch, höchstens zwei Seiten, die jüngste Station zuerst. Nach den Kontaktdaten folgen ein Kurzprofil, die Berufserfahrung mit Ergebnissen, die Ausbildung und Ihre Kenntnisse. Ein Foto ist freiwillig. Unterbrechungen von mehr als zwei Monaten sollten benannt sein.',
    table: {
      caption: 'Was in den Lebenslauf gehört',
      head: ['Angabe', 'Empfehlung'],
      rows: [
        ['Länge', 'Eine bis zwei A4-Seiten'],
        ['Foto', 'Freiwillig'],
        ['Religion, Familie, Staatsangehörigkeit', 'Nicht erforderlich'],
        ['Unterschrift', 'Nicht zwingend'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Lebenslauf online prüfen',
    href: '/de/tools/resume',
    note: 'Der Editor prüft, ob Bewerbungssysteme den Lebenslauf gut lesen können.',
    signedIn: false,
  },
  sections: [
    {
      id: 'aufbau',
      title: 'Aufbau und Länge',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Bundesagentur für Arbeit empfiehlt die tabellarische Form auf einer bis maximal zwei A4-Seiten und beginnt mit der jüngsten Station. Religion, Familie und Staatsangehörigkeit müssen Sie nicht angeben, außer der Arbeitgeber fragt danach.',
          sourceIds: ['ba'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Name und Kontaktdaten.',
            'Kurzprofil: Beruf, Erfahrung, stärkster Beleg, gesuchte Stelle.',
            'Berufserfahrung mit Zeitraum, Arbeitgeber, Position und drei bis fünf Punkten.',
            'Ausbildung, Studium und Weiterbildungen.',
            'Sprachen mit Niveau, Programme, Zertifikate.',
          ],
        },
      ],
    },
    {
      id: 'ergebnisse',
      title: 'Aus Aufgaben Ergebnisse machen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Eine Aufgabe beschreibt die Stelle. Ein Ergebnis beschreibt Sie. Nennen Sie, was Sie getan haben und was sich dadurch geändert hat, mit einer Zahl, die Sie im Gespräch erklären können.',
        },
        {
          kind: 'compare',
          weak: 'Zuständig für den Einkauf.',
          strong:
            'Lieferantenbasis von 60 auf 35 Partner gebündelt und die Durchlaufzeit der Bestellungen um eine Woche verkürzt.',
        },
        {
          kind: 'compare',
          weak: 'Mitarbeit an verschiedenen IT-Projekten.',
          strong:
            'Umstellung von 300 Arbeitsplätzen auf Microsoft 365 geplant und als Teilprojektleiterin begleitet.',
        },
      ],
    },
    {
      id: 'foto-luecken',
      title: 'Foto, Lücken, Unterschrift',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Das Foto ist kein Muss mehr. Legen Sie eines bei, gehört es oben auf den Lebenslauf oder auf das Deckblatt, ein Selfie oder Urlaubsbild eignet sich nicht. Unterbrechungen von mehr als zwei Monaten sollten Sie mit dem angeben, was Sie in der Zeit getan haben.',
          sourceIds: ['ba'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Lebenslauf mit Foto', href: '/de/blog/lebenslauf-mit-foto' },
            {
              label: 'Lücke im Lebenslauf erklären',
              href: '/de/blog/luecke-im-lebenslauf-erklaeren',
            },
          ],
        },
      ],
    },
    {
      id: 'anpassen',
      title: 'Für jede Stelle anpassen',
      blocks: [
        {
          kind: 'checklist',
          title: 'Vor dem Versenden',
          items: [
            'Die gesuchte Position steht im Kurzprofil.',
            'Die wichtigsten Anforderungen der Anzeige sind auf Seite eins zu erkennen.',
            'Zeiträume sind durchgehend mit Monat und Jahr angegeben.',
            'Jede genannte Kenntnis können Sie belegen.',
            'Die Datei ist ein PDF mit Ihrem Namen im Dateinamen.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Lebenslauf ATS-konform gestalten', href: '/de/blog/lebenslauf-ats-konform' },
            { label: 'Lebenslauf auf Englisch', href: '/de/blog/lebenslauf-auf-englisch' },
          ],
        },
      ],
      action: {
        label: 'Lebenslauf für eine Stelle anpassen',
        href: '/signup',
        note: 'Der Dienst rückt nach vorn, was die Anzeige verlangt, und nutzt nur bestätigte Angaben aus Ihrem Lebenslauf.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Wie lang darf ein Lebenslauf sein?',
      answer: 'Eine bis zwei A4-Seiten. Kürzen Sie bei älteren Stationen, nicht bei den jüngsten.',
    },
    {
      question: 'Muss ich den Lebenslauf unterschreiben?',
      answer:
        'Nein, zwingend ist das nicht. Mit Datum und Unterschrift zeigen Sie, dass die Fassung aktuell und richtig ist.',
    },
    {
      question: 'Was gehört ins Kurzprofil?',
      answer:
        'Drei bis vier Zeilen: Ihr Beruf, die Jahre Erfahrung, ein Ergebnis und die Stelle, die Sie suchen.',
    },
    {
      question: 'Gehören Hobbys in den Lebenslauf?',
      answer:
        'Nur wenn sie etwas zur Stelle beitragen, etwa ein Ehrenamt mit Verantwortung. Sonst nutzen Sie den Platz für Erfahrung.',
    },
  ],
  sources: [
    {
      id: 'ba',
      title: 'Lebenslauf',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/bildung/bewerbung/lebenslauf',
      date: '2026-12-30',
    },
  ],
  related: ['lebenslauf-ats-konform', 'lebenslauf-mit-foto', 'luecke-im-lebenslauf-erklaeren'],
  queries: ['lebenslauf schreiben', 'lebenslauf aufbau', 'tabellarischer lebenslauf'],
};
