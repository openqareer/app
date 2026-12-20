import type { LocalizedGuide } from '../../guides/localized';

export const DE_LUECKE_IM_LEBENSLAUF: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  translationOf: 'career-gap-in-resume',
  slug: 'luecke-im-lebenslauf-erklaeren',
  title: 'Lücke im Lebenslauf erklären: ehrlich und kurz',
  description:
    'Wie Sie eine Lücke im Lebenslauf darstellen und im Gespräch beantworten: Formulierungen zu Kündigung, Familie, Krankheit, Weiterbildung und Reisen.',
  h1: 'Lücke im Lebenslauf erklären: Formulierungen und Antworten',
  crumb: 'Lücke im Lebenslauf',
  eyebrow: 'Lebenslauf',
  lead: 'Problematisch ist weniger die Lücke als die offene Frage dahinter. Eine knappe, wahre Zeile beantwortet sie, bevor jemand rät.',
  short: {
    text: 'Geben Sie Zeiträume richtig an, ergänzen Sie eine kurze Zeile zum Grund und nennen Sie, was Sie in der Zeit Passendes getan haben, etwa eine Weiterbildung, freie Aufträge oder Ehrenamt. Im Gespräch reichen zwei bis drei Sätze. Private Einzelheiten, besonders zur Gesundheit, müssen Sie nicht ausbreiten.',
    table: {
      caption: 'Eine Zeile für häufige Gründe',
      head: ['Grund', 'Formulierung', 'Ergänzung'],
      rows: [
        ['Stellenabbau', 'Betriebsbedingte Kündigung', 'Was danach folgte'],
        ['Familie', 'Familienzeit', 'Heutige Verfügbarkeit'],
        ['Krankheit', 'Auszeit, heute voll einsatzfähig', 'Keine Diagnose'],
        ['Weiterbildung', 'Weiterbildung im genannten Gebiet', 'Zertifikat oder Projekt'],
        ['Reisen', 'Geplante Auszeit', 'Wofür Sie jetzt bereit sind'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Lebenslauf aus belegten Angaben erstellen',
    href: '/signup',
    note: 'Der Dienst erfindet keine Stationen. Sie prüfen die Fassung und verschicken sie selbst.',
    signedIn: true,
  },
  sections: [
    {
      id: 'zeitraeume',
      title: 'Braucht die Lücke eine Zeile?',
      symptom: 'Sie möchten die Daten lieber strecken.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Verschieben Sie keine Daten: Zeugnisse und Nachfragen bringen die tatsächlichen Zeiträume ans Licht. Eine kurze Pause zwischen zwei Stellen braucht meist keine Erklärung. Eine lange oder aktuelle Pause bekommt einen eigenen Eintrag mit Zeitraum und einer Zeile.',
        },
      ],
    },
    {
      id: 'formulierungen',
      title: 'Formulierungen zum Anpassen',
      symptom: 'Sie wissen nicht, wie Sie die Zeit nennen sollen.',
      blocks: [
        {
          kind: 'example',
          title: 'Nach Stellenabbau',
          text: '03/2025 – 02/2026: Berufliche Neuorientierung nach betriebsbedingter Kündigung. Weiterbildung in Datenanalyse und zwei freie Projekte.',
          why: 'Sachlich, ohne Schuldzuweisung, mit aktuellem Bezug.',
        },
        {
          kind: 'compare',
          weak: 'Aus persönlichen Gründen, es war ein sehr schweres Jahr mit vielen Problemen.',
          strong:
            '01/2025 – 09/2025: Private Auszeit, inzwischen abgeschlossen. Jetzt auf der Suche nach einer Stelle im Projektmanagement.',
        },
      ],
      action: {
        label: 'Eine Fassung für eine bestimmte Stelle erstellen',
        href: '/signup',
        note: 'Der Dienst passt Lebenslauf und Anschreiben an, ausschließlich mit bestätigten Fakten.',
        signedIn: true,
      },
    },
    {
      id: 'gespraech',
      title: 'Die Frage im Gespräch beantworten',
      symptom: 'Sie beginnen zu erklären und finden kein Ende.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Ein Satz zum Geschehen.',
            'Ein Satz zu dem, was Sie Passendes getan haben.',
            'Ein Satz zur Stelle, dann Punkt.',
          ],
        },
      ],
      action: {
        label: 'Antwort in einem KI-Probegespräch üben',
        href: '/signup',
        note: 'In den kostenpflichtigen Tarifen. Die Übung sagt nichts über den Ausgang voraus.',
        signedIn: true,
      },
    },
    {
      id: 'grenzen',
      title: 'Was Sie nicht erzählen müssen',
      symptom: 'Sie glauben, alles offenlegen zu müssen.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Bei Gesundheit und Familie können Sie knapp bleiben und auf Ihre Einsatzfähigkeit verweisen. Bei rechtlichen Zweifeln zu Fragen im Gespräch hilft eine Beratungsstelle oder anwaltlicher Rat.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Ab wann gilt etwas als Lücke?',
      answer:
        'Eine feste Grenze gibt es nicht. Je länger und aktueller die Pause, desto eher lohnt eine Zeile.',
    },
    {
      question: 'Darf ich nur Jahreszahlen angeben?',
      answer:
        'Üblich sind Monat und Jahr. Reine Jahreszahlen fallen auf und führen leicht zu Nachfragen.',
    },
    {
      question: 'Was, wenn ich in der Zeit nichts Berufliches getan habe?',
      answer:
        'Sagen Sie, was der Grund war und was Sie jetzt zur Vorbereitung tun. Erfinden Sie nichts.',
    },
  ],
  sources: [],
  related: ['keine-antwort-auf-bewerbung', 'lebenslauf-ats-konform'],
  queries: ['lücke im lebenslauf erklären', 'lücke im lebenslauf was schreiben'],
};
