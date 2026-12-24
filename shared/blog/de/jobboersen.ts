import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 24.12.2026. */
export const DE_JOB_BOARDS: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'jobboersen-deutschland',
  title: 'Jobbörsen in Deutschland: welches Portal für wen?',
  description:
    'Stepstone, Indeed, Arbeitsagentur, XING, LinkedIn, Kimeta, meinestadt.de und Fachportale im Vergleich: Stärken, Zielgruppen, Suche mit zwei Portalen.',
  h1: 'Jobbörsen in Deutschland: welches Portal für wen?',
  crumb: 'Jobbörsen in Deutschland',
  eyebrow: 'Jobsuche',
  lead: 'Jedes Portal sammelt andere Anzeigen und spricht andere Leute an. Zwei gut gewählte Portale und die Karriereseiten, regelmäßig geöffnet, bringen meist mehr als sechs Konten, die liegen bleiben.',
  short: {
    text: 'Beginnen Sie mit einem breiten Portal wie Stepstone oder Indeed und ergänzen Sie die Jobsuche der Bundesagentur für Arbeit. Für IT, öffentlichen Dienst oder die Suche im eigenen Ort gibt es Spezialisten. Über Netzwerke wie XING und LinkedIn können zusätzlich Recruiter auf Sie aufmerksam werden.',
    table: {
      caption: 'Portal nach Ziel',
      head: ['Sie suchen', 'Portal'],
      rows: [
        ['Breites Angebot', 'Stepstone, Indeed'],
        ['Ausbildung und Praktikum', 'Arbeitsagentur'],
        ['Kontakte, Recruiter', 'XING, LinkedIn'],
        ['Öffentlicher Dienst', 'service.bund.de'],
        ['IT-Berufsstart', 'get in IT'],
        ['Job in der Nähe', 'meinestadt.de'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Stellen passend zu Ihrer Erfahrung finden',
    href: '/signup',
    note: 'OpenQareer führt Anzeigen aus vielen Quellen zusammen und vergleicht sie mit Ihrem Lebenslauf.',
    signedIn: true,
  },
  sections: [
    {
      id: 'breit',
      title: 'Die breiten Portale',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Stepstone wirbt in seiner App mit über 100.000 Jobs täglich, von der Ausbildung über Werkstudentenstellen und Minijobs bis zur Festanstellung. Dazu gibt es Job-Alerts, einen Gehaltsrechner, Vorlagen für das Anschreiben und eine Schnellbewerbung.',
          sourceIds: ['stepstone'],
        },
        {
          kind: 'paragraph',
          text: 'Indeed zeigt auch Stellenanzeigen von anderen Online-Jobseiten. Nützlich sind die Filter für Homeoffice, Nebenjobs, Teilzeit und Beamtenstellen sowie die Unternehmensbewertungen und Gehaltsangaben. Wenn ein Arbeitgeber Ihre Bewerbung auf Indeed liest, können Sie sich benachrichtigen lassen.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'Die Jobsuche der Bundesagentur für Arbeit enthält Arbeitsstellen, Ausbildungs- und duale Studienplätze sowie Praktika und Trainees. Für Suchende ist sie kostenlos.',
          sourceIds: ['ba'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Filter der Arbeitsagentur nutzen', href: '/de/blog/arbeitsagentur-jobsuche' },
          ],
        },
      ],
    },
    {
      id: 'netzwerke',
      title: 'Netzwerke: XING und LinkedIn',
      blocks: [
        {
          kind: 'paragraph',
          text: 'XING nennt über 1 Million Jobs und mehr als 20.000 Recruiter. Dazu kommen kununu-Bewertungen und Angaben zum Gehalt. Naheliegend ist das Portal für deutschsprachige Stellen in Deutschland, Österreich und der Schweiz.',
          sourceIds: ['xing'],
        },
        {
          kind: 'paragraph',
          text: 'LinkedIn verbindet Jobsuche mit beruflichem Netzwerk: Sie bewerben sich mit Profil oder Lebenslauf und lassen sich benachrichtigen, wenn Firmen, denen Sie folgen, Stellen ausschreiben. Stark ist es bei internationalen Unternehmen und wenn Kontakte im Betrieb zählen. Die App ist kostenlos, Premium gibt es als Kauf in der App.',
          sourceIds: ['linkedin'],
        },
        {
          kind: 'links',
          items: [{ label: 'XING-Profil und Suchauftrag', href: '/de/blog/xing-jobsuche' }],
        },
      ],
    },
    {
      id: 'spezialisten',
      title: 'Spezialisten und Suchmaschinen',
      blocks: [
        {
          kind: 'table',
          caption: 'Weitere Portale',
          head: ['Portal', 'Passt zu', 'Besonderheit'],
          rows: [
            ['service.bund.de', 'Behörden', 'Stellen und Ausbildung'],
            ['get in IT', 'IT-Einsteiger', 'Arbeitgeber fragen an'],
            ['Absolventa', 'Absolventen', 'auch mit Erfahrung'],
            ['meinestadt.de', 'Job vor Ort', 'ohne Werbung in der App'],
            ['hokify', 'mobile Suche', 'ohne Anschreiben'],
            ['Kimeta', 'Überblick', 'Meta-Suche'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'service.bund.de ist der Zugang zu Stellenangeboten des Bundes; unter den aktuellen Anzeigen sind auch Stellen von Städten.',
          sourceIds: ['bund'],
        },
        {
          kind: 'paragraph',
          text: 'get in IT bezeichnet sich als Spezialsuche für Absolventen und Young Professionals der IT. Sie können ein anonymes Profil anlegen, Arbeitgeber melden sich, und die Plattform ist für Suchende kostenlos.',
          sourceIds: ['getinit'],
        },
        {
          kind: 'paragraph',
          text: 'Absolventa richtet sich an Absolventen, Berufseinsteiger und Berufserfahrene. meinestadt.de sucht in Ihrer Region nach Stellen für Fachkräfte vieler Branchen. hokify wirbt mit einem Profil statt Anschreiben und langer Formulare.',
          sourceIds: ['absolventa', 'meinestadt', 'hokify'],
        },
        {
          kind: 'paragraph',
          text: 'Kimeta durchsucht Jobbörsen und Unternehmensseiten gleichzeitig und nennt über 2 Millionen Anzeigen, ohne Registrierung. Sie können Stichworte auch ausschließen.',
          sourceIds: ['kimeta'],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Wo andere stärker sind und was OpenQareer hinzufügt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Über Stepstone, Indeed, XING und LinkedIn erreichen Sie Arbeitgeber und Recruiter direkt, die Arbeitsagentur punktet mit Ausbildungsplätzen und Praktika. Dort lohnt sich ein Konto, wenn Sie gefunden werden wollen.',
        },
        {
          kind: 'paragraph',
          text: 'OpenQareer hilft beim Sortieren und Bewerben. Der Katalog umfasst über 2 Millionen Stellen aus Unternehmenssystemen, offenen Feeds und weiteren Quellen; mehrfach veröffentlichte Anzeigen werden zu einer Karte mit Quelle und Datum. Für die Stellen, die OpenQareer zu Ihrer Zielposition auswählt, sehen Sie, was zum Lebenslauf passt, und bekommen Entwürfe für Lebenslauf, Anschreiben und Formularantworten aus Ihren eigenen Fakten. Sie prüfen und lösen das Senden per Klick in der Mac- oder Windows-App aus. Die kostenlose Stufe umfasst den Abgleich für eine Position und zwei angepasste Lebensläufe mit Anschreiben im Monat.',
          sourceIds: ['oq'],
        },
      ],
      action: {
        label: 'Passende Stellen ansehen',
        href: '/signup',
        note: 'Sie sehen bei jeder für Sie ausgewählten Stelle, was Ihr Lebenslauf schon belegt.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Wie viele Jobbörsen sollte ich nutzen?',
      answer:
        'Meist reichen zwei Portale mit Suchauftrag, die Arbeitsagentur und die Karriereseiten Ihrer Wunscharbeitgeber.',
    },
    {
      question: 'Kostet die Suche auf Jobportalen etwas?',
      answer:
        'Die Jobsuche der Arbeitsagentur und get in IT sind für Suchende kostenlos. Auch die App von LinkedIn ist kostenlos, Premium gibt es als Kauf in der App.',
    },
    {
      question: 'Warum sehe ich dieselbe Stelle mehrmals?',
      answer:
        'Arbeitgeber veröffentlichen auf mehreren Seiten, und manche Portale übernehmen Anzeigen voneinander. Bewerben Sie sich nur einmal, am besten über den Arbeitgeber.',
    },
    {
      question: 'Wo finde ich Stellen im öffentlichen Dienst?',
      answer: 'Auf service.bund.de, zusätzlich auf den Seiten Ihrer Kommune und Ihres Bundeslands.',
    },
  ],
  sources: [
    {
      id: 'stepstone',
      title: 'Stepstone Jobs: Deine Jobbörse',
      publisher: 'App Store, StepStone GmbH',
      url: 'https://apps.apple.com/de/app/id388123359',
      date: '2026-12-24',
    },
    {
      id: 'indeed',
      title: 'Indeed Jobs',
      publisher: 'App Store, Indeed Inc.',
      url: 'https://apps.apple.com/de/app/indeed-jobs/id309735670',
      date: '2026-12-24',
    },
    {
      id: 'ba',
      title: 'Jobsuche – Jobportal der BA',
      publisher: 'App Store, Bundesagentur für Arbeit',
      url: 'https://apps.apple.com/de/app/jobsuche-jobportal-der-ba/id612803206',
      date: '2026-12-24',
    },
    {
      id: 'xing',
      title: 'XING – Jobs, die zu Dir passen',
      publisher: 'App Store, New Work SE',
      url: 'https://apps.apple.com/de/app/xing-jobs-die-zu-dir-passen/id297625850',
      date: '2026-12-24',
    },
    {
      id: 'linkedin',
      title: 'LinkedIn: Jobsuche & Karriere',
      publisher: 'App Store, LinkedIn Corporation',
      url: 'https://apps.apple.com/de/app/linkedin-jobsuche-karriere/id288429040',
      date: '2026-12-24',
    },
    {
      id: 'bund',
      title: 'Stellenangebote',
      publisher: 'service.bund.de',
      url: 'https://www.service.bund.de/',
      date: '2026-12-24',
    },
    {
      id: 'getinit',
      title: 'get in IT',
      publisher: 'get in IT',
      url: 'https://www.get-in-it.de/',
      date: '2026-12-24',
    },
    {
      id: 'absolventa',
      title: 'Jobs für Absolventen, Berufseinsteiger & Berufserfahrene',
      publisher: 'Absolventa',
      url: 'https://www.absolventa.de/',
      date: '2026-12-24',
    },
    {
      id: 'meinestadt',
      title: 'meinestadt.de App',
      publisher: 'App Store, meinestadt.de GmbH',
      url: 'https://apps.apple.com/de/app/meinestadt-de-immo-jobs/id1603822055',
      date: '2026-12-24',
    },
    {
      id: 'hokify',
      title: 'hokify App',
      publisher: 'App Store, hokify GmbH',
      url: 'https://apps.apple.com/de/app/hokify-jobsuche-bewerbung/id1069568033',
      date: '2026-12-24',
    },
    {
      id: 'kimeta',
      title: 'kimeta Jobs App',
      publisher: 'App Store, kimeta GmbH',
      url: 'https://apps.apple.com/de/app/id584816936',
      date: '2026-12-24',
    },
    {
      id: 'oq',
      title: 'Tarife',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/de/tariffs',
      date: '2026-12-24',
    },
  ],
  related: ['ki-tools-jobsuche', 'arbeitsagentur-jobsuche', 'xing-jobsuche'],
  queries: [
    'jobbörsen deutschland',
    'welche jobbörse ist für mich geeignet',
    'jobportale im vergleich',
    'jobsuche portale',
  ],
};
