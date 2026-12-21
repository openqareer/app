import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_QUEREINSTEIGER: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'quereinsteiger-bewerbung',
  title: 'Bewerbung als Quereinsteiger: Erfahrung richtig übersetzen',
  description:
    'So bewerben Sie sich als Quereinsteiger: Aufgaben in die Sprache des neuen Berufs übersetzen, Muster für Anschreiben und Kurzprofil, Wege zum Abschluss.',
  h1: 'Bewerbung als Quereinsteiger: Erfahrung richtig übersetzen',
  crumb: 'Quereinsteiger',
  eyebrow: 'Berufswechsel',
  lead: 'Wer Ihren Lebenslauf liest, sucht nach bekannten Wörtern aus dem eigenen Beruf. Beim Quereinstieg fehlen sie, obwohl Sie viele der Aufgaben längst gemacht haben. Diese Übersetzung ist Ihre Arbeit.',
  short: {
    text: 'Vergleichen Sie die Aufgaben der neuen Stelle mit dem, was Sie schon getan haben, und beschreiben Sie Ihre Erfahrung in den Begriffen der Anzeige. Im Anschreiben beantworten Sie zwei Fragen: Warum wechseln Sie, und was können Sie ab der ersten Woche? Prüfen Sie vorher, ob der Beruf einen Abschluss oder eine staatliche Erlaubnis verlangt. Dann hilft auch die beste Bewerbung nicht weiter.',
    table: {
      caption: 'Aus alter Erfahrung wird ein Argument',
      head: ['Bisher', 'Neue Stelle', 'So steht es im Lebenslauf'],
      rows: [
        [
          'Restaurantleitung',
          'Disposition',
          'Schichten für 18 Personen geplant, Ausfälle am selben Tag ersetzt',
        ],
        [
          'Einzelhandel',
          'Innendienst',
          'Täglich rund 40 Kundenanfragen geklärt, Reklamationen selbst entschieden',
        ],
        [
          'Pflege',
          'Medizinprodukteberatung',
          'Neue Geräte auf der Station eingeführt, 12 Kolleginnen eingewiesen',
        ],
        ['Handwerk', 'Bauleitung', 'Termine mit vier Gewerken abgestimmt, Aufmaß erstellt'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Sehen, welche Rollen Ihre Erfahrung schon trägt',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf, schlägt verwandte Rollen vor und zeigt, welche Kenntnisse noch fehlen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'pruefen',
      title: 'Zuerst: Steht der Beruf Quereinsteigern offen?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Einige Berufe sind gesetzlich geschützt. Wer sich zum Beispiel Pflegefachfrau oder Pflegefachmann nennen will, braucht eine Erlaubnis, und die gibt es nur nach der passenden Ausbildung. Andere Berufe verlangen in der Anzeige einen Abschluss, nehmen aber auch Leute mit Erfahrung.',
          sourceIds: ['pflbg'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Lesen Sie im BERUFENET, dem Berufslexikon der Bundesagentur für Arbeit, welcher Zugang für den Beruf üblich ist.',
            'Öffnen Sie zehn Anzeigen und zählen Sie: Wie oft steht dort „oder vergleichbare Qualifikation“ oder „Quereinsteiger willkommen“?',
            'Markieren Sie die drei Aufgaben, die in fast jeder Anzeige vorkommen. Können Sie zwei davon belegen, bewerben Sie sich.',
          ],
        },
      ],
    },
    {
      id: 'lebenslauf',
      title: 'Den Lebenslauf umbauen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Reihenfolge der Stationen bleibt, wie sie war. Was Sie ändern, sind die Stichpunkte: Aufgaben, die zur neuen Stelle passen, rücken nach oben und werden ausführlicher. Der Rest schrumpft auf eine Zeile.',
        },
        {
          kind: 'compare',
          weak: 'Filialleiter, Schuhhaus Brandt: Verkauf, Warenannahme, Kasse, Dekoration.',
          strong:
            'Filialleiter, Schuhhaus Brandt: Personalplanung für 9 Beschäftigte, Vorstellungsgespräche geführt und 6 Aushilfen eingearbeitet, Monatsabrechnung vorbereitet.',
        },
        {
          kind: 'paragraph',
          text: 'Die starke Fassung zielt auf eine Stelle im Personalbüro. Erfunden ist daran nichts, der Filialleiter hat nur weggelassen, was dort niemanden interessiert.',
        },
        {
          kind: 'example',
          title: 'Kurzprofil für den Quereinstieg',
          text: 'Filialleiter mit acht Jahren Personalverantwortung, wechselt ins Recruiting. 2026 Zertifikatslehrgang Personalwesen abgeschlossen. Sucht eine Stelle als Personalreferent im Raum Leipzig.',
          why: 'Der Wechsel steht in der ersten Zeile. Niemand muss raten, ob die Bewerbung ein Versehen ist.',
        },
      ],
      action: {
        label: 'Fassung für eine Stelle erstellen',
        href: '/signup',
        note: 'Der Dienst ordnet Ihre bestätigten Angaben nach den Anforderungen der Anzeige. Erfahrung, die Sie nicht haben, ergänzt er nicht.',
        signedIn: true,
      },
    },
    {
      id: 'anschreiben',
      title: 'Muster für das Anschreiben',
      blocks: [
        {
          kind: 'example',
          title: 'Vom Verkauf ins Recruiting',
          text: 'Sehr geehrte Frau Albers,\n\nin acht Jahren als Filialleiter habe ich 30 Menschen eingestellt und keine Aufgabe lieber gemacht. Deshalb möchte ich daraus meinen Beruf machen und bewerbe mich als Personalreferent.\n\nSie suchen jemanden, der viele Stellen gleichzeitig besetzt. In der Saison 2025 habe ich innerhalb von vier Wochen sechs Aushilfen gefunden, eingestellt und eingearbeitet; fünf davon blieben bis zum Schluss. Arbeitsrecht und Personalverwaltung habe ich 2026 in einem Zertifikatslehrgang gelernt.\n\nWas mir fehlt, ist Erfahrung mit Ihrem Bewerbermanagementsystem. Neue Software habe ich in der Filiale zweimal eingeführt und das Team geschult.\n\nIch kann zum 1. April beginnen und freue mich auf ein Gespräch.\n\nFreundliche Grüße\nTobias Wendt',
          why: 'Der Grund für den Wechsel kommt aus der Arbeit selbst. Die Lücke nennt der Bewerber von sich aus und sagt, wie er sie schließt.',
        },
        {
          kind: 'paragraph',
          text: 'Schreiben Sie nicht, dass Sie „etwas Neues ausprobieren“ möchten. Das klingt nach einem Versuch auf Kosten des Arbeitgebers. Kritik am alten Beruf lassen Sie ebenfalls weg.',
        },
      ],
    },
    {
      id: 'abschluss',
      title: 'Wenn ein Nachweis fehlt',
      blocks: [
        {
          kind: 'table',
          caption: 'Drei Wege zu einem anerkannten Nachweis',
          head: ['Weg', 'Für wen'],
          rows: [
            [
              'Feststellungsverfahren bei der Kammer',
              'Ab 25 Jahren, ohne Abschluss in diesem Beruf, aber mit langer Praxis darin',
            ],
            [
              'Teilqualifizierung oder Umschulung',
              'Wer den Beruf erst lernt und einen Abschluss braucht',
            ],
            ['Anerkennung', 'Wer einen Abschluss aus dem Ausland hat'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Für das Feststellungsverfahren müssen Sie mindestens das Eineinhalbfache der Ausbildungszeit in dem Beruf gearbeitet haben. Bei drei Jahren Ausbildung sind das viereinhalb Jahre. Am Ende bescheinigt die Kammer, dass Ihr Können ganz oder überwiegend dem Beruf entspricht.',
          sourceIds: ['bbig', 'ihk'],
        },
        {
          kind: 'paragraph',
          text: 'Eine Weiterbildung kann die Agentur für Arbeit über einen Bildungsgutschein bezahlen, auch Beschäftigte können gefördert werden. Die Voraussetzungen klärt ein Beratungsgespräch. Führen Sie es, bevor Sie einen Kurs unterschreiben. Die Berufsberatung im Erwerbsleben berät auch Leute mit Job zum Quereinstieg.',
          sourceIds: ['gutschein', 'bbie'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Soll ich das Wort „Quereinsteiger“ verwenden?',
      answer:
        'Wenn die Anzeige es benutzt, ja. Sonst beschreiben Sie lieber, was Sie können. Der Wechsel ist auch ohne das Wort zu erkennen.',
    },
    {
      question: 'Muss ich mit weniger Gehalt rechnen?',
      answer:
        'Oft am Anfang, ja. Fragen Sie im Gespräch, wann und woran das Gehalt nach der Einarbeitung angepasst wird, und lassen Sie sich die Zusage schriftlich geben.',
    },
    {
      question: 'Lohnt sich ein Praktikum oder Probearbeiten?',
      answer:
        'Ein paar Tage zum Kennenlernen können beiden Seiten helfen. Klären Sie vorher Dauer, Aufgaben und Versicherung. Wochenlange unbezahlte Arbeit ist kein Kennenlernen mehr.',
    },
    {
      question: 'Wie viele Anforderungen muss ich erfüllen?',
      answer:
        'Eine feste Zahl gibt es nicht. Die Hauptaufgabe sollten Sie belegen können. Fehlt ein gesetzlich vorgeschriebener Abschluss, sparen Sie sich die Bewerbung.',
    },
  ],
  sources: [
    {
      id: 'pflbg',
      title: '§ 1 Pflegeberufegesetz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/pflbg/__1.html',
      date: '2026-12-21',
    },
    {
      id: 'bbig',
      title: '§ 50b Berufsbildungsgesetz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bbig_2005/__50b.html',
      date: '2026-12-21',
    },
    {
      id: 'ihk',
      title: 'Validierungsverfahren: FAQs und Kontakt',
      publisher: 'IHK für München und Oberbayern',
      url: 'https://www.ihk-muenchen.de/berufszugang/validierungsverfahren/faqs/',
      date: '2026-12-21',
    },
    {
      id: 'gutschein',
      title: 'Bildungsgutschein',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/karriere-und-weiterbildung/bildungsgutschein',
      date: '2026-12-21',
    },
    {
      id: 'bbie',
      title: 'Berufsberatung für Beschäftigte und beruflich Wiedereinsteigende',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/karriere-und-weiterbildung/berufsberatung-im-erwerbsleben',
      date: '2026-12-21',
    },
  ],
  related: ['jobwechsel-mit-50', 'bewerbung-ohne-anschreiben', 'luecke-im-lebenslauf-erklaeren'],
  queries: [
    'quereinsteiger bewerbung',
    'quereinsteiger bewerbung anschreiben muster',
    'quereinsteiger bewerbung vorlage',
    'quereinstieg jobs',
  ],
};
