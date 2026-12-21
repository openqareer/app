import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ARBEITSUCHEND_MELDEN: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'arbeitsuchend-melden',
  title: 'Arbeitsuchend melden: Fristen, Ablauf, häufige Fehler',
  description:
    'Wann Sie sich arbeitsuchend melden müssen, was der Unterschied zur Arbeitslosmeldung ist, wie es online geht und was eine verspätete Meldung kostet.',
  h1: 'Arbeitsuchend melden: Fristen, Ablauf, häufige Fehler',
  crumb: 'Arbeitsuchend melden',
  eyebrow: 'Jobverlust',
  lead: 'Nach einer Kündigung denkt man an vieles, nur nicht an ein Formular der Agentur für Arbeit. Dabei läuft die Frist dafür sofort, und sie ist manchmal nur drei Tage lang.',
  short: {
    text: 'Melden Sie sich spätestens drei Monate vor dem Ende Ihres Arbeitsverhältnisses arbeitsuchend. Erfahren Sie später davon, haben Sie drei Tage Zeit. Das geht online, telefonisch unter 0800 4 555500 oder persönlich. Es ersetzt die Arbeitslosmeldung nicht: Diese folgt spätestens am ersten Tag ohne Arbeit. Wer sich zu spät arbeitsuchend meldet, riskiert eine Woche Sperrzeit beim Arbeitslosengeld.',
    table: {
      caption: 'Zwei Meldungen und ein Antrag',
      head: ['Schritt', 'Wann', 'Wie'],
      rows: [
        [
          'Arbeitsuchend melden',
          '3 Monate vor dem Ende oder binnen 3 Tagen',
          'Online, telefonisch, persönlich',
        ],
        [
          'Arbeitslos melden',
          'Spätestens am 1. Tag ohne Arbeit, frühestens 3 Monate vorher',
          'Online mit Ausweisfunktion oder persönlich',
        ],
        [
          'Arbeitslosengeld beantragen',
          'Am besten gleich mit der Arbeitslosmeldung',
          'Online oder über Ihre Agentur',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Neue Stelle suchen, solange die Frist läuft',
    href: '/signup',
    note: 'Sie laden Ihren Lebenslauf hoch und sehen Stellen, die dazu passen. Die Meldung bei der Agentur erledigen Sie dort selbst.',
    signedIn: true,
  },
  sections: [
    {
      id: 'frist',
      title: 'Die Frist an drei Beispielen',
      blocks: [
        {
          kind: 'table',
          caption: 'Bis wann Sie sich melden',
          head: ['Situation', 'Letzter Termin'],
          rows: [
            ['Befristeter Vertrag endet am 30. Juni', '30. März'],
            ['Kündigung am 10. März zum 31. August', '31. Mai'],
            ['Kündigung am 10. März zum 15. April', '13. März'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Die Pflicht gilt auch dann, wenn Sie gegen die Kündigung klagen oder der Arbeitgeber eine Verlängerung in Aussicht stellt. Wer auf ein „Das wird schon“ wartet, verpasst die Frist. Ausgenommen sind betriebliche Ausbildungen.',
          sourceIds: ['p38'],
        },
        {
          kind: 'paragraph',
          text: 'Bei einem befristeten Vertrag schickt niemand eine Kündigung, die Sie daran erinnert. Tragen Sie den Termin am Tag der Unterschrift in den Kalender ein.',
        },
      ],
    },
    {
      id: 'ablauf',
      title: 'So läuft die Meldung ab',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Öffnen Sie auf arbeitsagentur.de die eServices und dort „Arbeitsuchend oder arbeitslos melden“.',
            'Geben Sie persönliche Daten und den letzten Tag Ihres Arbeitsverhältnisses ein.',
            'Speichern Sie die Bestätigung als PDF. Beim Anruf notieren Sie Datum, Uhrzeit und Namen.',
            'Vereinbaren Sie das Beratungsgespräch. Es kann auch per Video stattfinden, wenn beide Seiten einverstanden sind.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Melden Sie sich nur auf einem Weg, darum bittet die Bundesagentur ausdrücklich. Doppelte Meldungen verlangsamen die Bearbeitung eher.',
          sourceIds: ['ba1'],
        },
        {
          kind: 'checklist',
          title: 'Für das Beratungsgespräch',
          items: [
            'Kündigung oder befristeter Vertrag;',
            'aktueller Lebenslauf;',
            'Zeugnisse und Nachweise zu Weiterbildungen;',
            'zwei oder drei Stellen, die Sie sich vorstellen können;',
            'Fragen zu Förderung oder Kursen.',
          ],
        },
      ],
    },
    {
      id: 'arbeitslos',
      title: 'Arbeitslos melden ist ein eigener Schritt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Arbeitslosengeld gibt es frühestens ab dem Tag, an dem Sie sich arbeitslos gemeldet haben. Haben Sie bis zum letzten Arbeitstag nichts Neues, holen Sie diese Meldung spätestens am Tag danach nach.',
          sourceIds: ['ba2', 'p141'],
        },
        {
          kind: 'paragraph',
          text: 'Online brauchen Sie dafür einen Personalausweis mit eingeschalteter Online-Funktion oder einen gleichwertigen Ausweis. Die Funktion oder eine vergessene PIN richtet Ihr Bürgeramt kostenlos ein. Prüfen Sie das früh: Am ersten Tag ohne Arbeit ist es dafür zu spät. Persönlich in der Agentur geht es auch ohne.',
          sourceIds: ['ba2'],
        },
        {
          kind: 'example',
          title: 'Kalender für ein Vertragsende am 30. Juni',
          text: 'Bis 30. März: arbeitsuchend melden.\nApril: Online-Ausweis und PIN testen, Zwischenzeugnis verlangen.\nAb 1. April möglich, spätestens 1. Juli: arbeitslos melden und Arbeitslosengeld beantragen.\nNeue Stelle gefunden: der Agentur sofort mitteilen.',
          why: 'Zwei Meldungen, zwei Termine. Die meisten Fehler entstehen, weil jemand die erste für ausreichend hält.',
        },
      ],
    },
    {
      id: 'sperrzeit',
      title: 'Was eine Sperrzeit kostet',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Bei verspäteter Arbeitsuchendmeldung dauert sie eine Woche. In dieser Zeit ruht der Anspruch, und die Woche wird Ihnen auch von der gesamten Bezugsdauer abgezogen. Hatten Sie einen wichtigen Grund, etwa einen Krankenhausaufenthalt, legen Sie Nachweise vor.',
          sourceIds: ['p159', 'mb'],
        },
        {
          kind: 'paragraph',
          text: 'Davon zu trennen ist die Sperrzeit von in der Regel zwölf Wochen, wenn Sie selbst kündigen oder einem Aufhebungsvertrag zustimmen, ohne einen wichtigen Grund zu haben. Lassen Sie sich vor der Unterschrift beraten.',
          sourceIds: ['p159'],
        },
        {
          kind: 'paragraph',
          text: 'Mit einem Bescheid sind Sie nicht einverstanden? In dem Schreiben steht, wie und bis wann Sie widersprechen können.',
        },
      ],
    },
    {
      id: 'suche',
      title: 'Die Zeit bis zum letzten Arbeitstag nutzen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nach einer Kündigung muss der Arbeitgeber Ihnen auf Verlangen angemessen Zeit für die Stellensuche geben, zum Beispiel für ein Vorstellungsgespräch. Fragen Sie vorher und nennen Sie Datum und Dauer.',
          sourceIds: ['p629'],
        },
        {
          kind: 'paragraph',
          text: 'Fordern Sie außerdem Ihr Arbeitszeugnis an und bewerben Sie sich, solange Sie noch angestellt sind.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Jobsuche der Arbeitsagentur nutzen',
              href: '/de/blog/arbeitsagentur-jobsuche',
            },
            { label: 'Arbeitszeugnis verstehen', href: '/de/blog/arbeitszeugnis-formulierungen' },
          ],
        },
      ],
      action: {
        label: 'Bewerbungsunterlagen auf den neuesten Stand bringen',
        href: '/signup',
        note: 'Für jede Stelle entsteht eine eigene Fassung von Lebenslauf und Anschreiben. Im kostenlosen Tarif sind es zwei im Monat.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Muss ich mich melden, wenn ich schon eine neue Stelle habe?',
      answer:
        'Schließt sie nahtlos an und ist der Vertrag unterschrieben, brauchen Sie kein Arbeitslosengeld. Gibt es eine Lücke oder nur eine mündliche Zusage, melden Sie sich trotzdem.',
    },
    {
      question: 'Zählen bei den drei Tagen auch Wochenenden?',
      answer:
        'Verlassen Sie sich nicht auf eine Ausnahme. Online können Sie sich jederzeit melden, am einfachsten noch am selben Tag.',
    },
    {
      question: 'Erfährt mein Arbeitgeber von der Meldung?',
      answer:
        'Bei einer Kündigung oder Befristung weiß er ohnehin, dass das Arbeitsverhältnis endet. Haben Sie Bedenken, sprechen Sie sie im Beratungsgespräch an.',
    },
    {
      question: 'Kann ich mich arbeitsuchend melden, obwohl mir niemand gekündigt hat?',
      answer:
        'Ja. Die Agentur berät auch Beschäftigte, die wechseln möchten. Eine Pflicht dazu haben Sie dann nicht.',
    },
  ],
  sources: [
    {
      id: 'p38',
      title: '§ 38 SGB III: Rechte und Pflichten der Arbeitsuchenden',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__38.html',
      date: '2026-12-21',
    },
    {
      id: 'p141',
      title: '§ 141 SGB III: Arbeitslosmeldung',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__141.html',
      date: '2026-12-21',
    },
    {
      id: 'p159',
      title: '§ 159 SGB III: Ruhen bei Sperrzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__159.html',
      date: '2026-12-21',
    },
    {
      id: 'p629',
      title: '§ 629 BGB: Freizeit zur Stellungssuche',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__629.html',
      date: '2026-12-21',
    },
    {
      id: 'ba1',
      title: 'Wie Sie sich arbeitsuchend melden',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/arbeitslosengeld/ihre-schritte-wenn-sie-arbeitslos-werden/wie-sie-sich-arbeitsuchend-melden',
      date: '2026-12-21',
    },
    {
      id: 'ba2',
      title: 'Wie Sie sich arbeitslos melden',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/arbeitslosengeld/ihre-schritte-wenn-sie-arbeitslos-werden/wie-sie-sich-arbeitslos-melden',
      date: '2026-12-21',
    },
    {
      id: 'mb',
      title: 'Merkblatt 1 für Arbeitslose',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/datei/merkblatt-fuer-arbeitslose_ba015368.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['arbeitsagentur-jobsuche', 'arbeitszeugnis-formulierungen', 'jobwechsel-mit-50'],
  queries: [
    'arbeitsuchend melden',
    'arbeitsuchend melden frist',
    'arbeitsuchend melden online',
    'arbeitslos melden',
  ],
};
