import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_KUENDIGUNG_SCHREIBEN: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'kuendigung-schreiben',
  title: 'Kündigung schreiben: Muster, Frist und Übergabe',
  description:
    'Kündigung schreiben als Arbeitnehmer: kurzes Muster, richtige Frist, Unterschrift auf Papier und eine Übergabe, die sich später beweisen lässt.',
  h1: 'Kündigung schreiben: Muster, Frist und Übergabe',
  crumb: 'Kündigung schreiben',
  eyebrow: 'Jobwechsel',
  lead: 'Eine Kündigung braucht vier Sätze und eine Unterschrift. Die meisten Fehler passieren nicht im Text, sondern beim Datum und bei der Zustellung.',
  short: {
    text: 'Kündigen Sie auf Papier und unterschreiben Sie von Hand. E-Mail, Fax, Foto und elektronische Signatur sind unwirksam. In das Schreiben gehören Name und Anschrift beider Seiten, das Datum, der Satz „Ich kündige mein Arbeitsverhältnis fristgerecht zum …, hilfsweise zum nächstmöglichen Termin“ und die Bitte um Bestätigung. Einen Grund nennen Sie nicht. Übergeben Sie das Original persönlich und lassen Sie sich den Empfang quittieren.',
    table: {
      caption: 'Gültig oder ungültig',
      head: ['Form', 'Wirksam?'],
      rows: [
        ['Brief mit Unterschrift, persönlich übergeben', 'Ja'],
        ['Brief mit Unterschrift im Hausbriefkasten', 'Ja, sobald er zugeht'],
        ['E-Mail mit PDF', 'Nein'],
        ['Nachricht im Chat', 'Nein'],
        ['Qualifizierte elektronische Signatur', 'Nein'],
        ['Mündlich im Gespräch', 'Nein'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Noch ohne neuen Vertrag? Stellen ansehen',
    href: '/signup',
    note: 'Kündigen Sie möglichst erst, wenn die nächste Stelle unterschrieben ist. Bei der Suche danach hilft OpenQareer.',
    signedIn: true,
  },
  sections: [
    {
      id: 'muster',
      title: 'Muster zum Abschreiben',
      blocks: [
        {
          kind: 'example',
          title: 'Ordentliche Kündigung',
          text: 'Katharina Voss\nLindenweg 8, 24103 Kiel\n\nNordwerk Optik GmbH, Personalabteilung\nHafenstraße 20, 24103 Kiel\n\nKiel, 1. März 2027\n\nKündigung meines Arbeitsverhältnisses\n\nSehr geehrte Frau Paulsen,\n\nhiermit kündige ich mein Arbeitsverhältnis fristgerecht zum 31. März 2027, hilfsweise zum nächstmöglichen Termin.\n\nBitte bestätigen Sie mir den Erhalt und das Datum schriftlich. Außerdem bitte ich um ein qualifiziertes Arbeitszeugnis und um Mitteilung, wie viele Urlaubstage noch offen sind.\n\nMit freundlichen Grüßen\n\n(Unterschrift)\nKatharina Voss',
          why: 'Der Zusatz „hilfsweise“ hilft, wenn Sie sich bei der Frist verrechnet haben. Dann gilt der nächste zulässige Termin.',
        },
        {
          kind: 'paragraph',
          text: 'Ein Dank ist möglich, aber nicht nötig. Kritik gehört ins Gespräch, nicht in ein Dokument, das jahrelang in Ihrer Personalakte liegt.',
        },
      ],
    },
    {
      id: 'frist',
      title: 'Welche Frist gilt?',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Arbeitsvertrag lesen, besonders den Verweis auf einen Tarifvertrag.',
            'Prüfen, ob die Fristen für den Arbeitgeber auch für Sie verlängert wurden.',
            'Steht nichts darin, gelten vier Wochen zum 15. oder zum Monatsende.',
            'Den Tag, an dem das Schreiben ankommt, nicht mitzählen.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Wichtig ist, wann die Kündigung zugeht, nicht wann Sie sie geschrieben haben. Planen Sie bei Feiertagen und Betriebsferien einen Puffer ein.',
          sourceIds: ['p622', 'p130', 'p187'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Eintrittstermin ausrechnen, mit Beispielen',
              href: '/de/blog/eintrittstermin-formulieren',
            },
          ],
        },
      ],
    },
    {
      id: 'uebergabe',
      title: 'So übergeben Sie das Schreiben',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Im Streit müssen Sie den Zugang beweisen. Am sichersten ist die persönliche Übergabe an die Personalabteilung mit einem Vermerk auf Ihrer Kopie: „Original erhalten am …, Name, Unterschrift.“ Unterschreibt dort niemand, nehmen Sie eine Kollegin als Zeugin mit oder beauftragen einen Boten, der den Inhalt gelesen hat.',
        },
        {
          kind: 'compare',
          weak: 'Einschreiben mit Rückschein, das eine Woche ungeöffnet bei der Post liegt.',
          strong:
            'Bote wirft den Brief um 10 Uhr in den Firmenbriefkasten und notiert Datum und Uhrzeit.',
        },
        {
          kind: 'paragraph',
          text: 'Ohne Papier und eigenhändige Unterschrift ist die Kündigung unwirksam, ganz gleich, wie gut Sie den Versand belegen.',
          sourceIds: ['p623', 'p126'],
        },
      ],
    },
    {
      id: 'gespraech',
      title: 'Erst reden, dann abgeben',
      blocks: [
        {
          kind: 'example',
          title: 'Gespräch mit der Chefin',
          text: 'Ich möchte es Ihnen selbst sagen: Ich habe eine neue Stelle und gehe zum 31. März. Das Schreiben habe ich dabei. Für die Übergabe schlage ich vor, dass ich bis Freitag aufschreibe, was offen ist.',
          why: 'Ein Satz zur Sache, keine Verteidigung, sofort ein Angebot.',
        },
        {
          kind: 'paragraph',
          text: 'Rechnen Sie mit einem Gegenangebot und überlegen Sie vorher, ob Sie es annehmen würden. Mehr Geld löst nur das Problem, dass Sie zu wenig verdienen.',
        },
      ],
      action: {
        label: 'Gegenangebot in Ruhe bewerten',
        href: '/de/tariffs',
        note: 'Im Tarif Max gehört Unterstützung bei der Gehaltsverhandlung dazu. Was die anderen Tarife enthalten, steht daneben.',
        signedIn: true,
      },
    },
    {
      id: 'danach',
      title: 'Nach der Kündigung',
      blocks: [
        {
          kind: 'checklist',
          title: 'Bis zum letzten Tag',
          items: [
            'Bestätigung mit Enddatum abheften.',
            'Resturlaub beantragen oder Auszahlung klären.',
            'Private Dateien und Kontakte sichern, Firmendaten nicht.',
            'Schlüssel, Laptop und Karten gegen Quittung zurückgeben.',
            'Zeugnis innerhalb weniger Wochen anmahnen, falls es fehlt.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Haben Sie noch keine neue Stelle, melden Sie sich bei der Agentur für Arbeit arbeitsuchend. Bei einer eigenen Kündigung ohne wichtigen Grund droht eine Sperrzeit von zwölf Wochen.',
          sourceIds: ['p159'],
        },
        {
          kind: 'links',
          items: [{ label: 'Arbeitsuchend melden', href: '/de/blog/arbeitsuchend-melden' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Kann ich eine Kündigung zurücknehmen?',
      answer:
        'Einseitig nicht mehr, sobald sie angekommen ist. Ihr Arbeitgeber kann zustimmen, dass das Arbeitsverhältnis weiterläuft. Lassen Sie sich das schriftlich geben.',
    },
    {
      question: 'Darf ich während einer Krankschreibung kündigen?',
      answer: 'Ja. Auch die Frist läuft weiter.',
    },
    {
      question: 'Wann kann ich fristlos kündigen?',
      answer:
        'Nur bei einem wichtigen Grund, der das Weiterarbeiten bis zum Ende der Frist unzumutbar macht, und innerhalb von zwei Wochen, nachdem Sie davon erfahren haben. Lassen Sie sich vorher beraten.',
    },
    {
      question: 'An wen adressiere ich das Schreiben?',
      answer:
        'An das Unternehmen, so wie es im Arbeitsvertrag steht, zu Händen der Personalabteilung oder der Geschäftsführung. Die direkte Vorgesetzte allein ist nicht immer dafür zuständig.',
    },
  ],
  sources: [
    {
      id: 'p623',
      title: '§ 623 BGB: Schriftform der Kündigung',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__623.html',
      date: '2026-12-21',
    },
    {
      id: 'p126',
      title: '§ 126 BGB: Schriftform',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__126.html',
      date: '2026-12-21',
    },
    {
      id: 'p622',
      title: '§ 622 BGB: Kündigungsfristen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__622.html',
      date: '2026-12-21',
    },
    {
      id: 'p130',
      title: '§ 130 BGB: Zugang der Willenserklärung',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__130.html',
      date: '2026-12-21',
    },
    {
      id: 'p187',
      title: '§ 187 BGB: Fristbeginn',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__187.html',
      date: '2026-12-21',
    },
    {
      id: 'p159',
      title: '§ 159 SGB III: Ruhen bei Sperrzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__159.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'kuendigung-in-der-probezeit',
    'aufhebungsvertrag-oder-kuendigung',
    'eintrittstermin-formulieren',
  ],
  queries: [
    'kündigung schreiben',
    'kündigung arbeitnehmer muster',
    'kündigung schreiben vorlage arbeitsvertrag',
  ],
};
