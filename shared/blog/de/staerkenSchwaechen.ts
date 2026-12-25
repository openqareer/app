import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_STAERKEN_SCHWAECHEN: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'staerken-und-schwaechen',
  title: 'Stärken und Schwächen im Vorstellungsgespräch',
  description:
    'Stärken und Schwächen nennen, ohne Floskeln: wie Sie sie finden, belegen und formulieren. Mit Beispielen aus fünf Berufen und Schwächen, die nicht schaden.',
  h1: 'Stärken und Schwächen im Vorstellungsgespräch',
  crumb: 'Stärken und Schwächen',
  eyebrow: 'Vorstellungsgespräch',
  lead: 'Teamfähig, belastbar, manchmal zu perfektionistisch: Diese Antwort kennt jeder, der Vorstellungsgespräche führt. Sie sagt nichts über Sie.',
  short: {
    text: 'Nennen Sie zwei oder drei Stärken, die in der Anzeige gebraucht werden, und zu jeder eine Situation, in der man sie gesehen hat. Bei der Schwäche wählen Sie etwas Echtes, das für die Stelle nicht entscheidend ist, und sagen, wie Sie damit umgehen. „Ich bin zu perfektionistisch“ und „Ich habe keine“ sind die beiden Antworten, die Sie vermeiden sollten.',
    table: {
      caption: 'Beispiele aus verschiedenen Berufen',
      head: ['Beruf', 'Stärke mit Beleg', 'Schwäche mit Umgang'],
      rows: [
        [
          'Erzieherin',
          'Ruhe: Eingewöhnung von sechs Kindern in einem Herbst',
          'Dokumentiert ungern, hat dafür feste 20 Minuten nach dem Mittagessen',
        ],
        [
          'Softwareentwickler',
          'Erklärt gut: hat drei Neue eingearbeitet',
          'Unterschätzt Aufwand, lässt Schätzungen gegenlesen',
        ],
        [
          'Disponentin',
          'Behält Überblick bei 40 Touren am Tag',
          'Wird bei Verspätungen kurz angebunden, ruft später noch einmal an',
        ],
        [
          'Koch',
          'Kalkuliert sauber, Wareneinsatz im Plan',
          'Delegiert spät, verteilt Posten jetzt vor Schichtbeginn',
        ],
        [
          'Controller',
          'Findet Fehler in fremden Tabellen',
          'Trägt ungern vor großen Runden vor, übt das im Bereichstreffen',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Eigene Stärken aus dem Lebenslauf ableiten',
    href: '/signup',
    note: 'Welche Fähigkeiten Ihre Stationen belegen, sehen Sie nach dem Hochladen. Daraus suchen Sie zwei für das Gespräch aus.',
    signedIn: true,
  },
  sections: [
    {
      id: 'finden',
      title: 'Stärken finden, die stimmen',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Womit kommen Kollegen zu Ihnen, obwohl es nicht Ihre Aufgabe ist?',
            'Was ging nach Ihrem Urlaub schief, weil Sie nicht da waren?',
            'Was steht in Ihrem letzten Zeugnis oder Jahresgespräch?',
            'Welche Arbeit fällt Ihnen leicht, über die andere stöhnen?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Fragen Sie zusätzlich zwei Menschen, die mit Ihnen gearbeitet haben. Ihre Worte sind meist genauer als die eigenen. Für eine erste Selbsteinschätzung bietet die Bundesagentur für Arbeit außerdem kostenlose Tests im Programm New Plan an.',
          sourceIds: ['ba'],
        },
      ],
    },
    {
      id: 'beleg',
      title: 'Aus dem Adjektiv eine Geschichte machen',
      blocks: [
        {
          kind: 'compare',
          weak: 'Ich bin sehr organisiert und belastbar.',
          strong:
            'In der Grippewelle fielen vier von neun Leuten aus. Ich habe die Dienste neu verteilt, und wir mussten keine Gruppe schließen.',
        },
        {
          kind: 'example',
          title: 'Antwort in 40 Sekunden',
          text: 'Zwei Dinge. Erstens kann ich gut erklären. Bei uns bekommt jede neue Kollegin mich als Patin, im letzten Jahr waren das drei. Zweitens bleibe ich ruhig, wenn Eltern laut werden. Ich höre erst zu und mache dann einen Termin, statt zwischen Tür und Angel zu diskutieren. In Ihrer Anzeige steht Elternarbeit ganz oben, deshalb nenne ich das.',
          why: 'Zwei Stärken, zwei Belege, eine Verbindung zur Stelle.',
        },
      ],
    },
    {
      id: 'schwaeche',
      title: 'Eine Schwäche wählen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Frage prüft vor allem, ob Sie sich selbst einschätzen können. Eine brauchbare Schwäche erfüllt drei Bedingungen: Sie stimmt, sie macht die Stelle nicht unmöglich, und Sie tun etwas dagegen.',
        },
        {
          kind: 'table',
          caption: 'Passt oder passt nicht',
          head: ['Schwäche', 'Unproblematisch für', 'Heikel für'],
          rows: [
            ['Spricht ungern vor vielen Leuten', 'Buchhaltung, Labor', 'Vertrieb, Schulung'],
            ['Englisch ist eingerostet', 'Regionaler Betrieb', 'Internationales Team'],
            ['Braucht Zeit für Entscheidungen', 'Qualitätsprüfung', 'Notaufnahme, Leitstelle'],
            [
              'Ungeduldig bei langen Abstimmungen',
              'Umsetzung, Montage',
              'Verwaltung, Gremienarbeit',
            ],
          ],
        },
        {
          kind: 'example',
          title: 'Schwäche ohne Drama',
          text: 'Ich unterschätze oft, wie lange etwas dauert. Beim letzten großen Release lag ich um zwei Wochen daneben. Seitdem lasse ich jede Schätzung von jemandem gegenlesen, der nicht im Thema ist. Es ist besser geworden, weg ist es nicht.',
          why: 'Der letzte Satz macht die Antwort glaubwürdig.',
        },
      ],
      action: {
        label: 'Antwort im Interviewtraining testen',
        href: '/de/tariffs',
        note: 'Laut gesprochen merkt man, welche Sätze auswendig gelernt klingen. In den Tarifen steht, wie viele Trainings enthalten sind.',
        signedIn: true,
      },
    },
    {
      id: 'varianten',
      title: 'Dieselbe Frage in anderen Worten',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '„Was würde Ihre letzte Chefin über Sie sagen?“',
            '„Worin mussten Sie sich zuletzt verbessern?“',
            '„Welche Aufgabe würden Sie gern abgeben?“',
            '„Wofür wurden Sie schon kritisiert?“',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Ihre vorbereiteten Beispiele passen auf alle vier. Bei der Chefin gilt: Sagen Sie nur, was sie auch wirklich sagen würde, denn sie könnte angerufen werden.',
          sourceIds: ['kb'],
        },
      ],
    },
    {
      id: 'lebenslauf',
      title: 'Gehören Stärken in den Lebenslauf?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Als Liste von Eigenschaften bringen sie wenig. Schreiben Sie lieber bei der Station, was Sie getan haben. „Einarbeitung neuer Kolleginnen, 2025 drei Personen“ zeigt mehr als „kommunikationsstark“. Balken und Sterne für Fähigkeiten lassen Sie weg, die Software liest sie nicht.',
          sourceIds: ['ba'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Wie viele Schwächen soll ich nennen?',
      answer: 'Eine. Auf Nachfrage eine zweite, deshalb sollten Sie zwei vorbereitet haben.',
    },
    {
      question: 'Darf ich eine Krankheit als Schwäche nennen?',
      answer:
        'Das müssen Sie nicht. Gesundheit ist Privatsache, solange sie die vereinbarte Arbeit nicht unmöglich macht.',
    },
    {
      question: 'Was sage ich als Berufseinsteiger?',
      answer:
        'Nehmen Sie Beispiele aus Ausbildung, Praktikum, Nebenjob oder Verein. Entscheidend ist, dass etwas passiert ist, das man erzählen kann.',
    },
    {
      question: 'Ist fehlende Erfahrung eine Schwäche?',
      answer:
        'Sie ist eine Lücke, die der Leser schon im Lebenslauf gesehen hat. Sie können sie nennen, sollten aber sagen, wie schnell Sie Ähnliches gelernt haben.',
    },
  ],
  sources: [
    {
      id: 'kb',
      title: 'Stärken und Schwächen im Vorstellungsgespräch',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/staerken-und-schwaechen-vorstellungsgespraech/',
      date: '2026-12-21',
    },
    {
      id: 'ba',
      title: 'Bewerbungskompass, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
  ],
  related: [
    'erzaehlen-sie-etwas-ueber-sich',
    'zweites-vorstellungsgespraech',
    'jobwechsel-gruende-im-gespraech',
  ],
  queries: [
    'stärken und schwächen vorstellungsgespräch',
    'schwächen vorstellungsgespräch beispiele',
    'stärken bewerbung',
  ],
};
