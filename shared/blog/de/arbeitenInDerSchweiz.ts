import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 22.12.2026. */
export const DE_ARBEITEN_IN_DER_SCHWEIZ: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'arbeiten-in-der-schweiz',
  title: 'Arbeiten in der Schweiz als Deutscher: Ausweis, Steuer',
  description:
    'Arbeiten in der Schweiz als Deutsche oder Deutscher: Ausweis B, L oder G, Grenzgänger mit Homeoffice, Quellensteuer, Krankenversicherung und Stellensuche.',
  h1: 'Arbeiten in der Schweiz als Deutsche oder Deutscher',
  crumb: 'Arbeiten in der Schweiz',
  eyebrow: 'Ausland',
  lead: 'Die Bewilligung ist für Deutsche selten das Problem. Teuer werden eher versäumte Fristen bei Krankenversicherung und Steuer.',
  short: {
    text: 'Mit deutschem Pass dürfen Sie in der Schweiz arbeiten, sobald Sie eine Stelle haben. Ziehen Sie um, bekommen Sie je nach Vertragsdauer den Ausweis B oder L. Bleiben Sie in Deutschland wohnen und kehren mindestens einmal pro Woche zurück, brauchen Sie den Ausweis G für Grenzgänger. Für die Krankenversicherung haben Sie drei Monate Zeit. Als Grenzgänger versteuern Sie Ihren Lohn grundsätzlich in Deutschland.',
    table: {
      caption: 'Welche Bewilligung Sie brauchen',
      head: ['Ihre Situation', 'Was Sie brauchen', 'Gültigkeit'],
      rows: [
        ['Umzug, Vertrag unbefristet oder ab 365 Tagen', 'Ausweis B EU/EFTA', 'Fünf Jahre'],
        ['Umzug, Vertrag über drei Monate bis 364 Tage', 'Ausweis L EU/EFTA', 'Dauer des Vertrags'],
        [
          'Wohnsitz bleibt in Deutschland, Vertrag über ein Jahr',
          'Ausweis G EU/EFTA',
          'Fünf Jahre',
        ],
        [
          'Wohnsitz bleibt in Deutschland, Vertrag kürzer als ein Jahr',
          'Ausweis G EU/EFTA',
          'Dauer des Vertrags',
        ],
        [
          'Anstellung bis drei Monate im Kalenderjahr',
          'Online-Meldung durch den Arbeitgeber',
          'Keine Bewilligung nötig',
        ],
      ],
    },
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
  primaryAction: {
    label: 'OpenQareer kennenlernen',
    href: '/de',
    note: 'Eine Bewilligung oder Steuerberatung bekommen Sie hier nicht. Der Dienst hilft bei Lebenslauf und Vorbereitung auf das Gespräch.',
    signedIn: true,
  },
  sections: [
    {
      id: 'ausweis',
      title: 'Umziehen: Ausweis B oder L',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Grundlage ist das Freizügigkeitsabkommen zwischen der Schweiz und der EU. Eine eigene Arbeitserlaubnis gibt es für Sie nicht: Die Aufenthaltsbewilligung ist zugleich die Arbeitsbewilligung.',
          sourceIds: ['faq'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Arbeitsvertrag oder schriftliche Einstellungserklärung mit Dauer und Pensum besorgen.',
            'Nach der Ankunft innerhalb von 14 Tagen bei der Wohngemeinde anmelden, auf jeden Fall vor dem ersten Arbeitstag.',
            'Dort die Bewilligung beantragen, mit Personalausweis oder Pass und dem Vertrag.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Der Ausweis B gilt fünf Jahre und wird verlängert, wenn die Voraussetzungen weiter erfüllt sind. Mit ihm dürfen Sie Stelle und Kanton wechseln. Verlieren Sie Ihre Arbeit, können Sie grundsätzlich sechs Monate zur Stellensuche bleiben, müssen das aber beim Kanton beantragen. Der Ausweis L gilt so lange wie Ihr Vertrag.',
          sourceIds: ['ausweisB', 'ausweisL', 'faq'],
        },
      ],
    },
    {
      id: 'grenzgaenger',
      title: 'In Deutschland wohnen, in der Schweiz arbeiten',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Früher gab es feste Grenzzonen, für Staatsangehörige der EU sind sie entfallen. Sie können in Kassel wohnen und in Bern arbeiten, solange Sie mindestens einmal pro Woche an Ihren Hauptwohnsitz zurückkehren. Ein Zimmer für die Arbeitswoche ist möglich, dann melden Sie sich in der Gemeinde als Wochenaufenthalter an.',
          sourceIds: ['ausweisG', 'faq'],
        },
        {
          kind: 'paragraph',
          text: 'Zuständig für den Ausweis G ist der Kanton, in dem Sie arbeiten. In manchen Kantonen stellt der Arbeitgeber den Antrag. Klären Sie mit der Personalabteilung, wer sich darum kümmert und welche Unterlagen fehlen.',
          sourceIds: ['bw'],
        },
      ],
    },
    {
      id: 'steuer',
      title: 'Steuer: 4,5 Prozent sind nur der Anfang',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Als Grenzgänger zahlen Sie Einkommensteuer grundsätzlich in Deutschland. Die Schweiz darf 4,5 Prozent vom Bruttolohn als Quellensteuer einbehalten. Damit es nicht mehr wird, braucht der Arbeitgeber eine Ansässigkeitsbescheinigung von Ihrem deutschen Finanzamt, den Vordruck Gre-1.',
          sourceIds: ['finanzamt'],
        },
        {
          kind: 'paragraph',
          text: 'Die einbehaltenen 4,5 Prozent werden in Deutschland angerechnet. Den Rest holt sich das Finanzamt über Vorauszahlungen, fällig am 10. März, 10. Juni, 10. September und 10. Dezember. Legen Sie deshalb vom ersten Lohn an Geld zurück. Mit der Steuererklärung geben Sie die Anlage N-Gre ab.',
          sourceIds: ['finanzamt'],
        },
        {
          kind: 'paragraph',
          text: 'Steuerlich gelten Sie nicht mehr als Grenzgänger, wenn einer dieser beiden Fälle eintritt:',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Sie fahren an weniger als 20 Prozent der vereinbarten Arbeitstage zur Arbeit in die Schweiz und zurück (Regel ab 2026)',
            'Sie kommen an mehr als 60 Arbeitstagen im Jahr aus beruflichen Gründen abends nicht nach Hause',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Dann werden die Tage in der Schweiz dort und die Tage im deutschen Homeoffice hier besteuert. Wer unter der Woche in Zürich übernachtet, sollte die Nächte mitzählen und frühzeitig steuerlichen Rat einholen. Ausweis G und steuerlicher Status sind zwei verschiedene Dinge.',
          sourceIds: ['finanzamt'],
        },
        {
          kind: 'paragraph',
          text: 'Ziehen Sie in die Schweiz, zieht der Arbeitgeber die Steuer jeden Monat direkt vom Lohn ab, solange Sie keine Niederlassungsbewilligung C haben. Die Höhe hängt vom Kanton ab.',
          sourceIds: ['eures'],
        },
      ],
    },
    {
      id: 'krankenversicherung',
      title: 'Krankenversicherung: drei Monate Zeit',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Wer in der Schweiz arbeitet, muss sich grundsätzlich dort versichern, auch als Grenzgänger. Mit Wohnsitz in Deutschland dürfen Sie wählen. Wollen Sie in Deutschland versichert bleiben, stellen Sie innerhalb von drei Monaten nach Arbeitsbeginn beim Arbeitskanton ein Gesuch um Befreiung.',
          sourceIds: ['bag'],
        },
        {
          kind: 'paragraph',
          text: 'Einfach nichts zu tun ist keine gültige Wahl, das hat das Schweizer Bundesgericht 2015 entschieden. Wer die Frist zur Anmeldung verpasst, kann einer Kasse zugewiesen werden und muss mit einem Zuschlag auf die Prämie rechnen. Holen Sie beide Preise in der ersten Arbeitswoche ein.',
          sourceIds: ['bag'],
        },
        {
          kind: 'paragraph',
          text: 'Wer in die Schweiz zieht, hat für den Abschluss einer Krankenversicherung ebenfalls drei Monate Zeit.',
          sourceIds: ['eures'],
        },
      ],
    },
    {
      id: 'homeoffice',
      title: 'Homeoffice in Deutschland',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es gelten zwei Grenzen nebeneinander. In der Sozialversicherung bleiben Sie in der Schweiz, wenn Sie weniger als 50 Prozent Ihrer Arbeitszeit von Deutschland aus arbeiten. Das setzt voraus, dass Sie dort keine weitere Tätigkeit ausüben. Für die Steuer zählt die 20-Prozent-Regel von oben.',
          sourceIds: ['bsv', 'finanzamt'],
        },
        {
          kind: 'example',
          title: 'Zwei Tage zu Hause, drei Tage in Basel',
          text: 'Vollzeit, fünf Tage pro Woche. Homeoffice in Lörrach: zwei Tage, also 40 Prozent. Fahrten nach Basel: drei Tage, also 60 Prozent.',
          why: '40 Prozent liegen unter der Grenze von 50, 60 Prozent über der von 20. Beide Bedingungen sind erfüllt. Bei drei Tagen Homeoffice wäre die Sozialversicherung neu zu klären.',
        },
        {
          kind: 'paragraph',
          text: 'Lassen Sie sich die Homeoffice-Tage in den Vertrag schreiben. Der Arbeitgeber muss dem Modell ohnehin zustimmen.',
        },
      ],
    },
    {
      id: 'suche',
      title: 'Stellen finden und sich bewerben',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Zwei Anlaufstellen für den Anfang sind jobs.ch und der Job-Room der öffentlichen Arbeitsvermittlung auf arbeit.swiss. Vor dem Umzug können Sie sich außerdem an die EURES-Beratung in Deutschland wenden.',
          sourceIds: ['jobs', 'alv', 'eures'],
        },
        {
          kind: 'paragraph',
          text: 'Das Schweizer Dossier ist umfangreich: Motivationsschreiben auf höchstens einer Seite, Lebenslauf mit Foto auf höchstens zwei, dazu Abschlüsse und Arbeitszeugnisse. EURES empfiehlt, den vergleichbaren Schweizer Abschluss zu nennen. Kennen Sie ihn nicht, erklären Sie Ihren eigenen.',
          sourceIds: ['eures'],
        },
        {
          kind: 'compare',
          weak: 'Ausbildung zur Industriekauffrau, IHK',
          strong:
            'Industriekauffrau (IHK), dreijährige duale Ausbildung in Betrieb und Berufsschule',
        },
        {
          kind: 'paragraph',
          text: 'In reglementierten Berufen, etwa in der Medizin oder der Pflege, muss der Abschluss anerkannt werden. Erkundigen Sie sich, bevor Sie kündigen.',
          sourceIds: ['faq'],
        },
        {
          kind: 'example',
          title: 'Satz zum Wohnort im Motivationsschreiben',
          text: 'Ich wohne in Konstanz und behalte meinen Wohnsitz. Mit der Bahn bin ich in etwa einer Stunde in Winterthur. Beginnen kann ich am 1. Mai.',
          why: 'Der Arbeitgeber sieht sofort, welche Bewilligung nötig ist und ob der Weg realistisch ist.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Arbeitszeugnis lesen und prüfen',
              href: '/de/blog/arbeitszeugnis-formulierungen',
            },
            { label: 'Lebenslauf mit Foto', href: '/de/blog/lebenslauf-mit-foto' },
          ],
        },
      ],
    },
    {
      id: 'vertrag',
      title: 'Vertrag: vier Punkte vor der Unterschrift',
      blocks: [
        {
          kind: 'table',
          caption: 'Kündigungsfristen nach Schweizer Obligationenrecht',
          head: ['Zeitpunkt', 'Frist, wenn der Vertrag nichts anderes regelt'],
          rows: [
            ['Probezeit (ein Monat, höchstens drei)', '7 Kalendertage'],
            ['Erstes Dienstjahr', '1 Monat zum Monatsende'],
            ['Zweites bis neuntes Dienstjahr', '2 Monate zum Monatsende'],
            ['Ab dem zehnten Dienstjahr', '3 Monate zum Monatsende'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Prüfen Sie außerdem das Pensum in Prozent, die Wochenstunden und die Abzüge für die Pensionskasse. Fragen Sie, ob der Jahreslohn in zwölf oder dreizehn Teilen ausgezahlt wird.',
          sourceIds: ['seco'],
        },
        {
          kind: 'paragraph',
          text: 'Einen landesweiten gesetzlichen Mindestlohn gibt es nicht. Der mittlere Bruttolohn lag 2024 laut EURES bei 7.024 Franken im Monat, mit großen Unterschieden zwischen den Branchen. Rechnen Sie Krankenversicherung, Miete oder Fahrtkosten gegen, bevor Sie mit Ihrem deutschen Gehalt vergleichen.',
          sourceIds: ['eures'],
        },
      ],
      action: {
        label: 'Startseite ansehen',
        href: '/de',
        note: 'Dort steht, welche Schritte der Bewerbung der Dienst übernimmt und welche bei Ihnen bleiben.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Brauche ich ein Visum oder eine Arbeitserlaubnis?',
      answer:
        'Mit deutschem Pass nicht. Sie brauchen eine Aufenthalts- oder Grenzgängerbewilligung, bei bis zu drei Monaten im Kalenderjahr genügt die Meldung durch den Arbeitgeber. Wer keinen Pass eines EU- oder EFTA-Staats hat, für den gelten andere Regeln.',
    },
    {
      question: 'Muss ich in Grenznähe wohnen, um Grenzgänger zu sein?',
      answer:
        'Für den Ausweis G nicht. Entscheidend ist, dass Sie mindestens einmal pro Woche an Ihren Wohnsitz zurückkehren. Für die Steuer zählen zusätzlich die 60 Tage ohne Rückkehr.',
    },
    {
      question: 'Kann ich erst einreisen und dann suchen?',
      answer:
        'Ja. Bis zu drei Monate geht das ohne Bewilligung. Diese Zeit wird mitgezählt: Treten Sie danach eine Stelle an, ist vorher ein Bewilligungsgesuch nötig.',
    },
    {
      question: 'Kann ich zwischen deutscher und Schweizer Krankenversicherung später wechseln?',
      answer:
        'Verlassen Sie sich nicht darauf. Lassen Sie sich vor dem Gesuch vom Arbeitskanton und von Ihrer Krankenkasse schriftlich erklären, unter welchen Umständen ein Wechsel möglich wäre.',
    },
    {
      question: 'Wann soll ich in Deutschland kündigen?',
      answer:
        'Wenn der Schweizer Vertrag unterschrieben ist und der Starttermin zu Ihrer Kündigungsfrist passt. Bei reglementierten Berufen warten Sie zusätzlich auf die Anerkennung.',
    },
  ],
  sources: [
    {
      id: 'faq',
      title: 'FAQ zur Personenfreizügigkeit',
      publisher: 'Staatssekretariat für Migration SEM',
      url: 'https://www.sem.admin.ch/de/faq-personenfreizuegigkeit',
      date: '2026-12-22',
    },
    {
      id: 'ausweisB',
      title: 'Ausweis B EU/EFTA',
      publisher: 'Staatssekretariat für Migration SEM',
      url: 'https://www.sem.admin.ch/de/ausweis-b-eu-efta-aufenthaltsbewilligung',
      date: '2026-12-22',
    },
    {
      id: 'ausweisL',
      title: 'Ausweis L EU/EFTA',
      publisher: 'Staatssekretariat für Migration SEM',
      url: 'https://www.sem.admin.ch/de/ausweis-l-eu-efta-kurzaufenthaltsbewilligung',
      date: '2026-12-22',
    },
    {
      id: 'ausweisG',
      title: 'Ausweis G EU/EFTA',
      publisher: 'Staatssekretariat für Migration SEM',
      url: 'https://www.sem.admin.ch/de/ausweis-g-eu-efta-grenzgaengerbewilligung',
      date: '2026-12-22',
    },
    {
      id: 'bw',
      title: 'Grenzgängerausweis für eine Beschäftigung in der Schweiz',
      publisher: 'Serviceportal Baden-Württemberg, Stadt Heidelberg',
      url: 'https://www.heidelberg.de/,Lde/-/Verfahrensbeschreibung/grenzgaengerausweis-fuer-eine-beschaeftigung-in-der-schweiz-beantragen/vbid418',
      date: '2026-12-22',
    },
    {
      id: 'finanzamt',
      title: 'Grenzgänger: DBA Schweiz',
      publisher: 'Finanzämter Baden-Württemberg',
      url: 'https://finanzamt-bw.fv-bwl.de/,Lde/Service/Grenzgaenger',
      date: '2026-12-22',
    },
    {
      id: 'bag',
      title: 'Krankenversicherung: Grenzgängerinnen und Grenzgänger',
      publisher: 'Bundesamt für Gesundheit BAG',
      url: 'https://www.bag.admin.ch/de/krankenversicherung-grenzgaengerinnen-und-grenzgaenger-in-der-schweiz',
      date: '2026-12-22',
    },
    {
      id: 'bsv',
      title: 'Telearbeit',
      publisher: 'Bundesamt für Sozialversicherungen BSV',
      url: 'https://www.bsv.admin.ch/de/telearbeit',
      date: '2026-12-22',
    },
    {
      id: 'seco',
      title: 'FAQ zum privaten Arbeitsrecht: Kündigung',
      publisher: 'Staatssekretariat für Wirtschaft SECO',
      url: 'https://www.seco.admin.ch/seco/de/home/Arbeit/Personenfreizugigkeit_Arbeitsbeziehungen/Arbeitsrecht/FAQ_zum_privaten_Arbeitsrecht/kuendigung.html',
      date: '2026-12-22',
    },
    {
      id: 'eures',
      title: 'Leben und Arbeiten in der Schweiz',
      publisher: 'EURES, Europäische Union',
      url: 'https://eures.europa.eu/living-and-working/living-and-working-conditions/living-and-working-conditions-switzerland_de',
      date: '2026-12-22',
    },
    {
      id: 'alv',
      title: 'Arbeitslosenversicherung und öffentliche Arbeitsvermittlung',
      publisher: 'arbeit.swiss, SECO',
      url: 'https://www.arbeit.swiss/de',
      date: '2026-12-22',
    },
    {
      id: 'jobs',
      title: 'Stellenbörse jobs.ch',
      publisher: 'jobs.ch',
      url: 'https://www.jobs.ch/de/',
      date: '2026-12-22',
    },
  ],
  related: ['arbeitszeugnis-formulierungen', 'lebenslauf-mit-foto', 'kuendigung-schreiben'],
  queries: [
    'arbeiten in der schweiz',
    'arbeiten in der schweiz als deutscher',
    'arbeiten in der schweiz wohnen in deutschland',
    'grenzgänger schweiz',
    'ausweis g',
  ],
};
