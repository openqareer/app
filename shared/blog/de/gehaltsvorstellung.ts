import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_GEHALTSVORSTELLUNG: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'gehaltsvorstellung-in-der-bewerbung',
  title: 'Gehaltsvorstellung in der Bewerbung: Zahl und Formulierung',
  description:
    'Wann die Gehaltsvorstellung in die Bewerbung gehört, wie Sie das Bruttojahresgehalt berechnen, fünf fertige Sätze und was Sie bei einer zu niedrigen Zahl tun.',
  h1: 'Gehaltsvorstellung in der Bewerbung: Zahl, Satz, Spielraum',
  crumb: 'Gehaltsvorstellung',
  eyebrow: 'Gehalt',
  lead: 'Die Anzeige verlangt eine Gehaltsvorstellung, und Sie sitzen vor dem letzten Absatz. Für die Antwort brauchen Sie eine Zahl, die Sie begründen können, und einen Satz.',
  short: {
    text: 'Nennen Sie Ihre Gehaltsvorstellung, wenn die Anzeige danach fragt, und zwar als Bruttojahresgehalt am Ende des Anschreibens: „Meine Gehaltsvorstellung liegt bei 54.000 Euro brutto im Jahr.“ Rechnen Sie Weihnachts- und Urlaubsgeld in die Summe ein. Fragt die Anzeige nicht, lassen Sie das Thema weg. Fehlt eine verlangte Angabe, wirkt es, als hätten Sie die Anzeige nicht gelesen.',
    table: {
      caption: 'Was Sie je nach Anzeige schreiben',
      head: ['In der Anzeige steht', 'Ihre Angabe'],
      rows: [
        ['Gehaltsvorstellung erbeten', 'Bruttojahresgehalt, eine Zahl oder enge Spanne'],
        ['Nichts zum Gehalt', 'Nichts'],
        ['Entgeltgruppe, zum Beispiel E 9b', 'Keine Zahl, die Tabelle gilt'],
        ['Stundenlohn genannt', 'Stundenlohn brutto'],
        ['Pflichtfeld im Formular', 'Dieselbe Zahl wie im Anschreiben'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Sehen, welche Rollen Ihre Erfahrung trägt',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf und zeigt passende Rollen und Stellen. Das Gehalt legen Sie selbst fest.',
    signedIn: true,
  },
  sections: [
    {
      id: 'berechnen',
      title: 'So kommen Sie auf Ihre Zahl',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Rechnen Sie Ihr heutiges Jahresbrutto aus: Monatsgehalt mal Zahl der Gehälter, dazu feste Zulagen und der Bonus, den Sie zuletzt bekommen haben.',
            'Schlagen Sie Ihren Beruf im Entgeltatlas der Bundesagentur für Arbeit nach, für Ihr Bundesland und Ihre Altersgruppe.',
            'Suchen Sie fünf ähnliche Anzeigen mit Gehaltsangabe und notieren Sie die Spannen.',
            'Legen Sie zwei Beträge fest: den, den Sie nennen, und den, unter dem Sie absagen. Der zweite bleibt bei Ihnen.',
          ],
        },
        {
          kind: 'example',
          title: 'Rechnung mit 13. Gehalt',
          text: '4.000 Euro im Monat × 13 Gehälter = 52.000 Euro. Dazu 1.000 Euro Urlaubsgeld: 53.000 Euro brutto im Jahr.',
          why: 'Wer nur mit zwölf Gehältern rechnet, landet bei 48.000 Euro und bietet sich 5.000 Euro unter dem heutigen Stand an.',
        },
        {
          kind: 'paragraph',
          text: 'Ob es Weihnachtsgeld gibt, hängt stark vom Arbeitgeber ab. In einer Umfrage des Portals Lohnspiegel vom Herbst 2026 bekamen es 78 Prozent der Beschäftigten mit Tarifvertrag und 42 Prozent der Beschäftigten ohne. Zwei Angebote mit gleichem Monatsgehalt können deshalb um ein ganzes Gehalt auseinanderliegen.',
          sourceIds: ['wsi'],
        },
        {
          kind: 'paragraph',
          text: 'Der Entgeltatlas zeigt den Median: Die Hälfte verdient mehr, die Hälfte weniger. Er zählt nur Vollzeitbeschäftigte und fasst verwandte Berufe zusammen. Nehmen Sie den Wert als Anhaltspunkt, Ihre Aufgaben kennt er nicht. Über alle Berufe hinweg lag der Median 2025 bei 4.217 Euro im Monat, in Hamburg bei 4.768 Euro und in Mecklenburg-Vorpommern bei 3.497 Euro.',
          sourceIds: ['atlas', 'ba'],
        },
      ],
    },
    {
      id: 'formulierungen',
      title: 'Fünf Sätze zum Übernehmen',
      blocks: [
        {
          kind: 'table',
          caption: 'Formulierungen für den Schluss des Anschreibens',
          head: ['Situation', 'Satz'],
          rows: [
            ['Eine Zahl', 'Meine Gehaltsvorstellung liegt bei 54.000 Euro brutto im Jahr.'],
            [
              'Spanne',
              'Je nach Umfang der Aufgaben stelle ich mir 53.000 bis 56.000 Euro brutto im Jahr vor.',
            ],
            [
              'Mit Eintrittstermin',
              'Ich kann zum 1. April 2027 beginnen, meine Gehaltsvorstellung beträgt 54.000 Euro brutto im Jahr.',
            ],
            [
              'Teilzeit',
              'Für 30 Wochenstunden stelle ich mir 40.500 Euro brutto im Jahr vor, das entspricht 54.000 Euro bei 40 Stunden.',
            ],
            ['Stundenlohn', 'Meine Gehaltsvorstellung liegt bei 19 Euro brutto pro Stunde.'],
          ],
        },
        {
          kind: 'compare',
          weak: 'Über das Gehalt werden wir uns sicher einig, ich bin da flexibel.',
          strong: 'Meine Gehaltsvorstellung liegt bei 54.000 Euro brutto im Jahr.',
        },
        {
          kind: 'paragraph',
          text: 'Eine Begründung gehört ins Gespräch. Im Anschreiben genügt der Satz, auch der Bewerbungskompass der Agentur für Arbeit rät dazu, solche Angaben sachlich zu halten und auf Rechtfertigungen zu verzichten.',
          sourceIds: ['kompass'],
        },
      ],
    },
    {
      id: 'spielraum',
      title: 'Wie viel Spielraum einplanen?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ratgeber nennen für einen Wechsel oft 10 bis 20 Prozent mehr. Eine Regel ist das nicht. Entscheidend ist, was die Stelle am Markt kostet: Wer heute unter dem Üblichen verdient, darf mehr verlangen, und wer schon weit oben liegt, bekommt vielleicht gar keinen Aufschlag.',
          sourceIds: ['kb'],
        },
        {
          kind: 'paragraph',
          text: 'Nennen Sie einen Betrag, mit dem Sie zufrieden wären, und legen Sie ein paar Prozent darauf, falls verhandelt wird. Bei einer Spanne sollte schon der untere Wert für Sie passen, denn dort beginnt das Gespräch meistens.',
        },
        {
          kind: 'checklist',
          title: 'Zählt zum Paket, steht aber nicht in der Zahl',
          items: [
            'Homeoffice und Fahrtkosten;',
            'Urlaubstage über das Übliche hinaus;',
            'betriebliche Altersvorsorge;',
            'Dienstwagen oder Jobticket;',
            'bezahlte Weiterbildung;',
            'wie Überstunden abgegolten werden.',
          ],
        },
      ],
      action: {
        label: 'Anschreiben für eine Stelle vorbereiten',
        href: '/signup',
        note: 'Der Dienst schreibt es aus bestätigten Angaben in Ihrem Lebenslauf. Sie prüfen, ergänzen Ihre Zahl und senden selbst.',
        signedIn: true,
      },
    },
    {
      id: 'heikel',
      title: 'Zahl zu niedrig, Frage nach dem alten Gehalt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sie haben zu wenig angegeben und merken es im Gespräch? Dann erklären Sie, was neu ist: „In der Anzeige ging es um zwei Mitarbeitende, jetzt sprechen wir über sieben. Dafür halte ich 60.000 Euro für angemessen.“ Ohne neuen Umstand lässt sich die Zahl nur schwer anheben.',
        },
        {
          kind: 'paragraph',
          text: 'Nach der EU-Richtlinie zur Entgelttransparenz sollen Bewerber das Einstiegsgehalt oder die Spanne vorab erfahren, und Arbeitgeber dürfen nicht nach dem bisherigen Gehalt fragen. Deutschland hätte sie bis zum 7. Juni 2026 umsetzen müssen. Im Oktober 2026 lag noch kein Gesetzentwurf vor, verlassen können Sie sich darauf also noch nicht.',
          sourceIds: ['eu', 'stand'],
        },
        {
          kind: 'example',
          title: 'Antwort auf „Was verdienen Sie heute?“',
          text: 'Mir ist wichtig, dass das Gehalt zu dieser Aufgabe passt. Dafür stelle ich mir 54.000 Euro brutto im Jahr vor. Welche Spanne haben Sie eingeplant?',
          why: 'Sie weichen nicht aus, denn Ihre Zahl liegt auf dem Tisch. Eine falsche Angabe zum heutigen Gehalt lassen Sie bleiben, sie kann später auffallen.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Brutto oder netto?',
      answer:
        'Brutto. Ihr Netto hängt von Steuerklasse, Kindern und Krankenkasse ab, und das kann der Arbeitgeber nicht ausrechnen.',
    },
    {
      question: 'Was heißt „p. a.“ bei der Gehaltsvorstellung?',
      answer:
        '„Per annum“, also pro Jahr. „54.000 Euro brutto p. a.“ ist korrekt, „brutto im Jahr“ liest sich leichter.',
    },
    {
      question: 'Wo steht die Gehaltsvorstellung im Anschreiben?',
      answer:
        'Im letzten Absatz vor der Grußformel, am besten zusammen mit dem Eintrittstermin. Im Lebenslauf hat sie nichts verloren.',
    },
    {
      question: 'Darf ich schreiben, dass ich das lieber im Gespräch kläre?',
      answer:
        'Sie dürfen. Wenn die Anzeige ausdrücklich eine Angabe verlangt, riskieren Sie damit aber eine Rückfrage oder eine Absage.',
    },
  ],
  sources: [
    {
      id: 'wsi',
      title: 'Etwa die Hälfte der Beschäftigten bekommt Weihnachtsgeld',
      publisher: 'Hans-Böckler-Stiftung, WSI',
      url: 'https://idw-online.de/de/news880820',
      date: '2026-11-13',
    },
    {
      id: 'atlas',
      title: 'Hilfe zum Entgeltatlas',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/hilfe-entgeltatlas',
      date: '2026-12-21',
    },
    {
      id: 'ba',
      title: 'Entgelte der Vollzeitbeschäftigten sind im Jahr 2025 deutlich gestiegen',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/presse/2026-27-entgelte-der-vollzeitbeschaeftigten-sind-im-jahr-2025-deutlich-gestiegen',
      date: '2026-07-20',
    },
    {
      id: 'kompass',
      title: 'Bewerbungskompass für Arbeitsstellen, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
    {
      id: 'kb',
      title: 'Gehaltsvorstellung formulieren',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/gehaltsvorstellung-formulieren/',
      date: '2026-12-21',
    },
    {
      id: 'eu',
      title: 'Richtlinie (EU) 2023/970, Artikel 5 und 34',
      publisher: 'EUR-Lex',
      url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:32023L0970',
      date: '2026-12-21',
    },
    {
      id: 'stand',
      title: 'Entgelttransparenzgesetz: Aktueller Stand (Oktober 2026)',
      publisher: 'Gleichstellung Akademie',
      url: 'https://www.gleichstellungakademie.de/entgelttransparenzgesetz-aktueller-stand/',
      date: '2026-10-20',
    },
  ],
  related: ['bewerbung-ohne-anschreiben', 'jobwechsel-mit-50', 'keine-antwort-auf-bewerbung'],
  queries: [
    'gehaltsvorstellung bewerbung',
    'gehaltsvorstellung formulieren',
    'gehaltsvorstellung im anschreiben',
    'gehaltsvorstellung p.a',
  ],
};
