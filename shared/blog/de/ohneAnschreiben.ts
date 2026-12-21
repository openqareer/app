import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_OHNE_ANSCHREIBEN: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'bewerbung-ohne-anschreiben',
  title: 'Bewerbung ohne Anschreiben: wann der Lebenslauf reicht',
  description:
    'Wann Sie das Anschreiben weglassen können und wann es fehlt: Umfragen unter Personalern, ein Kurzprofil als Ersatz und ein Text für die E-Mail zum Kopieren.',
  h1: 'Bewerbung ohne Anschreiben: wann das reicht',
  crumb: 'Ohne Anschreiben',
  eyebrow: 'Bewerbung',
  lead: 'Das Anschreiben kostet oft mehr Zeit als alles andere an der Bewerbung. Manchmal liest es niemand, und manchmal entscheidet es. Woran Sie den Unterschied erkennen, steht fast immer in der Anzeige.',
  short: {
    text: 'Lassen Sie das Anschreiben weg, wenn die Anzeige es ausdrücklich für unnötig erklärt oder das Formular kein Feld dafür hat. Verlangt die Anzeige ein Anschreiben oder „vollständige Unterlagen“, gehört es dazu. Ist es freiwillig, lohnt es sich vor allem, wenn Ihr Lebenslauf Fragen offenlässt, etwa beim Quereinstieg, nach einer Pause oder bei einem Umzug. Sonst genügt ein Kurzprofil oben im Lebenslauf.',
    table: {
      caption: 'Mit oder ohne Anschreiben?',
      head: ['Situation', 'Empfehlung'],
      rows: [
        ['„Kein Anschreiben nötig“', 'Weglassen, Kurzprofil ergänzen'],
        ['„Vollständige“ oder „aussagekräftige“ Unterlagen', 'Mitschicken'],
        ['Feld ist freiwillig, Profil passt genau', 'Weglassen ist in Ordnung'],
        ['Feld ist freiwillig, Sie wechseln den Beruf', 'Halbe Seite schreiben'],
        ['Anzeige sagt nichts', 'Kurz anrufen oder mitschicken'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Lebenslauf für eine Stelle anpassen',
    href: '/signup',
    note: 'Der Dienst rückt nach vorn, was die Anzeige verlangt, und nutzt nur bestätigte Angaben aus Ihrem Lebenslauf.',
    signedIn: true,
  },
  sections: [
    {
      id: 'umfragen',
      title: 'Was Personalabteilungen sagen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'In einer Umfrage der Jobbörse Stepstone unter 700 Recruitern gaben 55 Prozent an, dass ihr Unternehmen ein Anschreiben verlangt. 34 Prozent halten es für entscheidend. Es ist also weiterhin verbreitet, den Ausschlag gibt es bei etwa einem Drittel.',
          sourceIds: ['step'],
        },
        {
          kind: 'paragraph',
          text: 'Dazu kommt die KI. Von 300 Personalverantwortlichen, die Indeed 2026 befragen ließ, sagten 54 Prozent, das Anschreiben habe für sie an Aussagekraft verloren. Die Umfrage ist klein und lässt sich laut Indeed nicht ohne Weiteres auf alle Unternehmen übertragen.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'Die Bundesagentur für Arbeit sieht es strenger: Ein Anschreiben gehöre in fast jede Bewerbung und könne den Ausschlag geben. Beide Sichtweisen passen zusammen, wenn man auf den Arbeitgeber schaut. Ein Konzern mit Bewerbungsformular geht anders vor als ein Handwerksbetrieb, bei dem die Chefin jede Mappe selbst liest.',
          sourceIds: ['ba'],
        },
      ],
    },
    {
      id: 'noetig',
      title: 'Wann Sie besser eines schreiben',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Sie wechseln den Beruf oder die Branche, und der Zusammenhang ist nicht sofort zu sehen.',
            'Sie wohnen 400 Kilometer entfernt und ziehen um.',
            'Ihr Lebenslauf hat eine längere Lücke oder viele kurze Stationen.',
            'Sie bewerben sich initiativ, es gibt also keine Anzeige, die erklärt, worum es geht.',
            'Schreiben ist Teil der Arbeit, zum Beispiel in Redaktion, PR oder Assistenz.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'In diesen Fällen reicht eine halbe Seite: die Frage, die beim Lesen des Lebenslaufs aufkommt, Ihre Antwort darauf und ein Ergebnis, das zur Stelle passt.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Bewerbung als Quereinsteiger', href: '/de/blog/quereinsteiger-bewerbung' },
            {
              label: 'Lücke im Lebenslauf erklären',
              href: '/de/blog/luecke-im-lebenslauf-erklaeren',
            },
          ],
        },
      ],
    },
    {
      id: 'kurzprofil',
      title: 'Das Kurzprofil übernimmt die Arbeit',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ohne Anschreiben muss der Lebenslauf allein erklären, warum Sie passen. Dafür setzen Sie ein Kurzprofil direkt unter die Kontaktdaten: drei oder vier Zeilen mit Beruf, Erfahrung, stärkstem Beleg und dem, was Sie suchen.',
          sourceIds: ['kompass'],
        },
        {
          kind: 'compare',
          weak: 'Engagierte und teamfähige Mitarbeiterin mit Hands-on-Mentalität sucht neue Herausforderung.',
          strong:
            'Lohnbuchhalterin mit neun Jahren Erfahrung, zuletzt 420 Abrechnungen im Monat mit DATEV. Sucht eine Stelle in Teilzeit (30 Stunden) im Raum Kassel, verfügbar ab 1. März 2027.',
        },
        {
          kind: 'paragraph',
          text: 'Was sonst im Anschreiben stünde, bringen Sie ebenfalls dort unter: Eintrittstermin, Umzugsbereitschaft und, falls verlangt, die Gehaltsvorstellung.',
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
      id: 'mail',
      title: 'Was in die E-Mail oder ins Nachrichtenfeld kommt',
      blocks: [
        {
          kind: 'example',
          title: 'E-Mail ohne Anschreiben im Anhang',
          text: 'Betreff: Bewerbung als Lohnbuchhalterin, Kennziffer 2214\n\nGuten Tag Frau Seidel,\n\nim Anhang finden Sie meinen Lebenslauf und mein letztes Arbeitszeugnis. Ich rechne seit neun Jahren Löhne ab, seit 2021 mit DATEV für einen Betrieb mit 420 Beschäftigten.\n\nIch kann ab dem 1. März 2027 anfangen und bin nachmittags unter 0151 23456789 erreichbar.\n\nFreundliche Grüße\nMiriam Kühn',
          why: 'Drei Angaben, die sonst jemand erfragen müsste: Erfahrung, Termin, Erreichbarkeit. Das Schreiben ersetzt kein verlangtes Anschreiben.',
        },
        {
          kind: 'paragraph',
          text: 'Schicken Sie keine leere E-Mail mit „siehe Anhang“. Und laden Sie im Pflichtfeld „Anschreiben“ keine leere Seite hoch: Wenn das Formular es verlangt, liest es vermutlich auch jemand.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Ist eine Bewerbung ohne Anschreiben unhöflich?',
      answer:
        'Wenn die Anzeige es freistellt, nein. Unhöflich wirkt es, eine klare Vorgabe zu übergehen.',
    },
    {
      question: 'Soll ich erwähnen, dass das Anschreiben fehlt?',
      answer:
        'Nur wenn die Anzeige unklar ist. Ein Satz genügt: „Ein Anschreiben reiche ich gern nach.“',
    },
    {
      question: 'Gilt das auch für den öffentlichen Dienst?',
      answer:
        'Dort zählt genau, was in der Ausschreibung steht. Fehlt eine verlangte Unterlage, kann die Bewerbung schon aus formalen Gründen ausscheiden. Halten Sie sich an die Liste.',
    },
    {
      question: 'Was schicke ich statt des Anschreibens mit?',
      answer:
        'Lebenslauf mit Kurzprofil, das aktuelle Arbeitszeugnis und Nachweise, die die Anzeige nennt. Ein Deckblatt ist nicht nötig.',
    },
  ],
  sources: [
    {
      id: 'step',
      title: '5 Bewerbungsmythen im Faktencheck',
      publisher: 'Stepstone',
      url: 'https://www.stepstone.de/magazin/artikel/bewerbungsmythen',
      date: '2026-12-21',
    },
    {
      id: 'indeed',
      title: 'KI im Recruiting: Wie HR-Abteilungen auf steigende Bewerbungszahlen reagieren',
      publisher: 'Indeed',
      url: 'https://de.indeed.com/news/releases/ki-im-recruiting-wie-hr-abteilungen-auf-steigende-bewerbungszahlen-reagieren',
      date: '2026-10-14',
    },
    {
      id: 'ba',
      title: 'Das perfekte Anschreiben erstellen',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/bildung/bewerbung/anschreiben',
      date: '2026-12-21',
    },
    {
      id: 'kompass',
      title: 'Bewerbungskompass für Arbeitsstellen, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
  ],
  related: [
    'bewerbung-mit-ki-schreiben',
    'gehaltsvorstellung-in-der-bewerbung',
    'lebenslauf-ats-konform',
  ],
  queries: [
    'bewerbung ohne anschreiben',
    'bewerbung ohne anschreiben muster',
    'bewerbung ohne anschreiben lebenslauf',
    'bewerbung ohne anschreiben schicken',
  ],
};
