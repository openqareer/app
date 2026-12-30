import type { LocalizedGuide } from '../localized';

/** DE, Markt Deutschland. Quellen geprüft am 30.12.2026. */
export const DE_GUIDE_COVER_LETTER: LocalizedGuide = {
  language: 'de',
  kind: 'guides',
  slug: 'anschreiben-bewerbung-schreiben',
  title: 'Anschreiben schreiben: Aufbau, Einstieg und Beispiel',
  description:
    'So schreiben Sie ein Anschreiben, das zur Stelle passt: Aufbau mit Betreff und Anrede, ein Einstieg ohne Floskel, Belege statt Eigenlob und ein Beispiel.',
  h1: 'Anschreiben für die Bewerbung schreiben',
  crumb: 'Anschreiben',
  eyebrow: 'Ratgeber',
  lead: 'Das Anschreiben wiederholt den Lebenslauf nicht. Es wählt aus, was für diese Stelle zählt, und erklärt den Zusammenhang.',
  short: {
    text: 'Halten Sie sich an eine Seite: Kontaktdaten, Datum, Betreff mit Stellentitel, persönliche Anrede, ein Einstieg ohne „Hiermit bewerbe ich mich“, zwei Belege, ein Grund für dieses Unternehmen und die Bitte um ein Gespräch.',
    table: {
      caption: 'Die Teile des Anschreibens',
      head: ['Teil', 'Umfang'],
      rows: [
        ['Einstieg', 'Drei bis fünf Zeilen'],
        ['Vorstellung mit Belegen', 'Rund acht Zeilen'],
        ['Bezug zum Unternehmen', 'Etwa zwei Zeilen'],
        ['Schluss', 'Ein kurzer Satz und Gruß'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Anschreiben zur Stelle entwerfen',
    href: '/signup',
    note: 'Der Dienst passt Lebenslauf und Anschreiben an die Anzeige an. Sie prüfen beides und bewerben sich selbst.',
    signedIn: true,
  },
  sections: [
    {
      id: 'aufbau',
      title: 'Aufbau von oben nach unten',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Bundesagentur für Arbeit nennt diese Reihenfolge: eigene Kontaktdaten, Ort und Datum, Betreff mit Stellentitel und gegebenenfalls Kennziffer, Anrede, Einstieg, Vorstellung, Bezug zum Unternehmen, Bitte um Antwort und Gruß.',
          sourceIds: ['ba'],
        },
        {
          kind: 'paragraph',
          text: 'Schreiben Sie nach Möglichkeit eine Person an, etwa „Sehr geehrte Frau Meyer“. Lässt sich kein Name ermitteln, ist „Sehr geehrte Damen und Herren“ in Ordnung.',
          sourceIds: ['ba'],
        },
      ],
    },
    {
      id: 'einstieg',
      title: 'Ein Einstieg, der zur Stelle führt',
      blocks: [
        {
          kind: 'compare',
          weak: 'Hiermit bewerbe ich mich auf die von Ihnen ausgeschriebene Stelle.',
          strong:
            'Sie suchen jemanden, der Ihren Monatsabschluss beschleunigt. Bei meinem jetzigen Arbeitgeber habe ich ihn von neun auf vier Arbeitstage gebracht.',
        },
        {
          kind: 'paragraph',
          text: 'Lesen Sie in der Anzeige nach, welches Problem die Stelle lösen soll. Damit beginnt Ihr Brief.',
        },
      ],
    },
    {
      id: 'beispiel',
      title: 'Ein vollständiges Beispiel',
      blocks: [
        {
          kind: 'example',
          title: 'Teamleitung im Kundenservice',
          text: 'Betreff: Bewerbung als Teamleiter Kundenservice, Kennziffer 418\n\nSehr geehrte Frau Albrecht,\n\nSie bauen den Kundenservice für Geschäftskunden auf. Genau das habe ich in den letzten vier Jahren getan.\n\nHeute leite ich elf Mitarbeitende. Wir haben ein Ticketsystem eingeführt und die erste Antwortzeit von zwei Tagen auf vier Stunden gesenkt. Neue Kolleginnen und Kollegen arbeite ich nach einem Plan ein, den ich selbst geschrieben habe.\n\nMich reizt, dass Ihr Service direkt an die Produktentwicklung berichtet.\n\nIch kann zum 1. April beginnen und freue mich auf ein Gespräch.\n\nMit freundlichen Grüßen\nJonas Berger',
          why: 'Jeder Absatz beantwortet eine Frage des Arbeitgebers. Die Kompetenz zeigt sich in Beispielen, nicht in Adjektiven.',
        },
      ],
      action: {
        label: 'Lebenslauf und Anzeige vergleichen',
        href: '/signup',
        note: 'Sie sehen, wie gut die Stelle passt und welche Anforderungen im Lebenslauf fehlen.',
        signedIn: true,
      },
    },
    {
      id: 'versand',
      title: 'Gehalt, Termin und Versand',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Verlangt die Anzeige Gehaltsvorstellung oder Eintrittstermin, nennen Sie beides im vorletzten Absatz. Speichern Sie das Anschreiben als PDF und prüfen Sie Namen, Stellentitel und Datum.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsvorstellung formulieren',
              href: '/de/blog/gehaltsvorstellung-in-der-bewerbung',
            },
            { label: 'Eintrittstermin formulieren', href: '/de/blog/eintrittstermin-formulieren' },
            { label: 'Bewerbung per E-Mail', href: '/de/blog/bewerbung-per-email' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Wie lang soll das Anschreiben sein?',
      answer: 'Eine Seite. Meist reichen vier kurze Absätze.',
    },
    {
      question: 'Brauche ich immer ein Anschreiben?',
      answer:
        'Nein. Stellt die Anzeige es frei, genügt oft ein Kurzprofil im Lebenslauf. Wird es verlangt, gehört es dazu.',
    },
    {
      question: 'Darf KI den Entwurf schreiben?',
      answer:
        'Als erste Fassung ja. Prüfen Sie jede Angabe, streichen Sie Allgemeinplätze und ergänzen Sie, was nur Sie wissen.',
    },
    {
      question: 'Muss ich unterschreiben?',
      answer:
        'Bei Bewerbungen per Post ja. Online genügt in der Regel Ihr Name unter der Grußformel.',
    },
  ],
  sources: [
    {
      id: 'ba',
      title: 'Das perfekte Anschreiben erstellen',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/bildung/bewerbung/anschreiben',
      date: '2026-12-30',
    },
  ],
  related: ['bewerbung-ohne-anschreiben', 'bewerbung-per-email', 'bewerbung-mit-ki-schreiben'],
  queries: ['anschreiben bewerbung', 'anschreiben schreiben', 'bewerbungsschreiben aufbau'],
};
