import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_LEBENSLAUF_ENGLISCH: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'lebenslauf-auf-englisch',
  title: 'Lebenslauf auf Englisch: Aufbau, Begriffe, Fehler',
  description:
    'Lebenslauf auf Englisch: Unterschied zwischen CV und Résumé, was Sie weglassen, wie Sie deutsche Abschlüsse übersetzen, dazu Verben und Beispielzeilen.',
  h1: 'Lebenslauf auf Englisch: Aufbau, Begriffe, Fehler',
  crumb: 'Lebenslauf auf Englisch',
  eyebrow: 'Lebenslauf',
  lead: 'Eine wörtliche Übersetzung ist schnell gemacht und führt oft in die Irre. Ein „Prokurist“ ist kein „procurator“, und ein „Gymnasium“ hat auf Englisch mit Sport zu tun.',
  short: {
    text: 'Schreiben Sie den englischen Lebenslauf neu, statt den deutschen zu übersetzen. Für Großbritannien heißt er CV und hat höchstens zwei Seiten, für die USA Résumé und hat meist eine. Foto, Geburtsdatum, Familienstand und Unterschrift lassen Sie weg. Beginnen Sie jede Zeile mit einem Verb und nennen Sie ein Ergebnis. Deutsche Abschlüsse behalten ihren Namen und bekommen eine kurze Erklärung. Für ein deutsches Unternehmen mit englischer Anzeige passt der CV.',
    table: {
      caption: 'Drei Fassungen im Vergleich',
      head: ['Punkt', 'Deutschland', 'Großbritannien (CV)', 'USA (Résumé)'],
      rows: [
        ['Länge', 'Ein bis zwei Seiten', 'Höchstens zwei Seiten', 'Meist eine Seite'],
        ['Foto', 'Freiwillig', 'Nein', 'Nein'],
        ['Geburtsdatum', 'Verbreitet', 'Nein', 'Nein'],
        ['Ort, Datum, Unterschrift', 'Verbreitet', 'Nein', 'Nein'],
        ['Papier', 'A4', 'A4', 'Letter'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Stationen für eine englische Anzeige auswählen',
    href: '/signup',
    note: 'Prüfen Sie zuerst, welche Teile Ihrer Laufbahn zur Stelle passen. Dann müssen Sie nur diese auf Englisch formulieren.',
    signedIn: true,
  },
  sections: [
    {
      id: 'weglassen',
      title: 'Was im englischen Lebenslauf fehlt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Der National Careers Service der britischen Regierung empfiehlt höchstens zwei Seiten, die neueste Station zuerst und eine einfache Gestaltung ohne Tabellen und Bilder. In den USA rät die Gleichstellungsbehörde EEOC Arbeitgebern, vor einem Angebot kein Foto zu verlangen. Harvard zählt Bild, Alter und Geschlecht zu den Angaben, die nicht in ein Résumé gehören.',
          sourceIds: ['ncs', 'eeoc', 'harvard'],
        },
        {
          kind: 'paragraph',
          text: 'Auch „I“ und „my“ fallen weg. Die Zeilen beginnen direkt mit dem Verb.',
        },
      ],
    },
    {
      id: 'zeilen',
      title: 'Zeilen mit Verb und Ergebnis',
      blocks: [
        {
          kind: 'compare',
          weak: 'Responsible for the customer service and various projects.',
          strong:
            'Led a team of six in customer service; cut average reply time from two days to one.',
        },
        {
          kind: 'example',
          title: 'Eine Station im CV',
          text: 'Logistics Coordinator, Falk Spedition GmbH, Bremen (freight forwarder, 120 employees)\nMar 2021 – present\n• Plan 35 shipments a week to Poland and the Baltics.\n• Introduced slot booking at the loading bay; waiting time fell from 90 to 40 minutes.\n• Train apprentices in customs documents.',
          why: 'Die Klammer erklärt den Arbeitgeber. Außerhalb der Region kennt ihn niemand.',
        },
        {
          kind: 'paragraph',
          text: 'Laufende Aufgaben stehen im Präsens, frühere in der Vergangenheit. Entscheiden Sie sich für britische oder amerikanische Schreibweise und bleiben Sie dabei.',
        },
      ],
      action: {
        label: 'Zahlen für die Stationen sammeln',
        href: '/signup',
        note: 'Beim Durchgehen Ihres Werdegangs fragt der KI-Karrierecoach nach Ergebnissen, die im deutschen Lebenslauf oft fehlen.',
        signedIn: true,
      },
    },
    {
      id: 'abschluesse',
      title: 'Deutsche Abschlüsse erklären',
      blocks: [
        {
          kind: 'table',
          caption: 'Vorschläge für die Übersetzung',
          head: ['Deutsch', 'Englisch'],
          rows: [
            ['Abitur', 'Abitur (German university entrance qualification)'],
            [
              'Ausbildung zum Industriekaufmann',
              'Industriekaufmann (three-year vocational training in business administration)',
            ],
            ['Diplom-Ingenieur (Universität)', 'Diplom-Ingenieur (five-year engineering degree)'],
            ['Werkstudent', 'Working student, part-time'],
            ['Geschäftsführer einer GmbH', 'Managing Director'],
            ['Prokurist', 'Authorised signatory (Prokurist)'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Erfinden Sie keinen Titel, den es im anderen Land gibt. Eine Ausbildung ist kein Bachelor. Für viele Ausbildungs- und Fortbildungsberufe gibt es beim Bundesinstitut für Berufsbildung Europass-Zeugniserläuterungen, die Inhalt, Dauer und Niveau beschreiben.',
          sourceIds: ['bibb'],
        },
        {
          kind: 'paragraph',
          text: 'Noten versteht außerhalb Deutschlands kaum jemand, denn 1,3 klingt schwach, wenn 4,0 das Beste ist. Schreiben Sie „grade 1.3 (1.0 is the highest)“ oder lassen Sie die Note weg.',
        },
      ],
    },
    {
      id: 'sprache',
      title: 'Sprachniveau ehrlich angeben',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Native: Muttersprache.',
            'Fluent (C1–C2): Sie führen Verhandlungen und schreiben Berichte.',
            'Good working knowledge (B2): Sie nehmen an Besprechungen teil und schreiben E-Mails.',
            'Intermediate (B1): Sie kommen im Alltag zurecht.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Rechnen Sie damit, dass das Gespräch ab der ersten Minute auf Englisch läuft. Der Lebenslauf sollte nicht besser klingen, als Sie sprechen. Sonst fällt der Unterschied sofort auf.',
        },
      ],
    },
    {
      id: 'kontrolle',
      title: 'Letzte Kontrolle',
      blocks: [
        {
          kind: 'checklist',
          title: 'Typische deutsche Spuren',
          items: [
            '„Handy“ heißt mobile oder cell phone.',
            '„Praktikum“ heißt internship, nicht practice.',
            'Datum ausschreiben: 5 Mar 2026, denn 05/03 liest man in den USA als 3. Mai.',
            '„Actual“ heißt tatsächlich, nicht aktuell. Aktuell ist „current“.',
            'Zahlen: 1,200.50 statt 1.200,50.',
            'Telefonnummer mit +49 beginnen.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Lebenslauf mit Foto', href: '/de/blog/lebenslauf-mit-foto' },
            { label: 'Bewerbung mit KI schreiben', href: '/de/blog/bewerbung-mit-ki-schreiben' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Englische Anzeige, deutsches Unternehmen: Welche Fassung?',
      answer:
        'Antworten Sie in der Sprache der Anzeige. Ein CV von zwei Seiten ohne Foto ist überall in Ordnung. Zeugnisse müssen Sie zunächst nicht übersetzen.',
    },
    {
      question: 'Brauche ich Referenzen?',
      answer:
        'In Großbritannien und den USA werden sie häufig gegen Ende des Verfahrens verlangt. Im Lebenslauf müssen keine Namen stehen. Fragen Sie zwei Menschen rechtzeitig, ob sie Auskunft geben würden.',
    },
    {
      question: 'Soll ich den Europass verwenden?',
      answer:
        'Er lässt sich kostenlos in 31 Sprachen erstellen und ist bei Bewerbungen in der EU bekannt. Für Unternehmen in den USA ist ein eigenes, kürzeres Dokument besser.',
    },
    {
      question: 'Kann ich den Lebenslauf mit einer KI übersetzen?',
      answer:
        'Als Entwurf ja. Prüfen Sie danach jeden Titel und jede Zahl und lesen Sie den Text laut vor. Ausdrücke, die Sie im Gespräch nicht benutzen würden, ersetzen Sie.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service, GOV.UK',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Prohibited Employment Policies/Practices',
      publisher: 'U.S. Equal Employment Opportunity Commission',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-21',
    },
    {
      id: 'harvard',
      title: 'Create a Strong Resume',
      publisher: 'Harvard FAS, Mignone Center for Career Success',
      url: 'https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/',
      date: '2026-12-21',
    },
    {
      id: 'bibb',
      title: 'Europass-Zeugniserläuterungen',
      publisher: 'Bundesinstitut für Berufsbildung',
      url: 'https://www.bibb.de/de/659.php',
      date: '2026-12-21',
    },
  ],
  related: ['lebenslauf-mit-foto', 'lebenslauf-ats-konform', 'bewerbung-mit-ki-schreiben'],
  queries: [
    'lebenslauf auf englisch',
    'cv englisch',
    'lebenslauf englisch vorlage',
    'resume englisch',
  ],
};
