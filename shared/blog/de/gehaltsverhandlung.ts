import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_GEHALTSVERHANDLUNG: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'gehaltsverhandlung-neuer-job',
  title: 'Gehaltsverhandlung im neuen Job: Argumente, die tragen',
  description:
    'Gehaltsverhandlung vor dem neuen Job: welche Argumente zählen, was bei Tarifvertrag geht, ein Gespräch als Beispiel und was am Ende im Vertrag stehen muss.',
  h1: 'Gehaltsverhandlung im neuen Job: Argumente, die tragen',
  crumb: 'Gehaltsverhandlung',
  eyebrow: 'Gehalt',
  lead: 'Zwischen der mündlichen Zusage und Ihrer Unterschrift liegen meist nur ein paar Tage. In dieser Zeit will der Arbeitgeber Sie schon haben, und der Vertrag ist noch offen.',
  short: {
    text: 'Verhandeln Sie, sobald der Arbeitgeber Sie will und bevor Sie unterschreiben. Tragfähig sind drei Argumente: was die Aufgabe am Markt kostet, was Sie ohne lange Einarbeitung übernehmen und was Sie anderswo aufgeben. Miete, Inflation und das Gehalt von Kollegen überzeugen selten. Nennen Sie einen Betrag, begründen Sie ihn in zwei Sätzen und warten Sie die Antwort ab. Geht beim Grundgehalt nichts, verhandeln Sie den Rest des Pakets.',
    table: {
      caption: 'Welches Argument wie ankommt',
      head: ['Sie sagen', 'Der Arbeitgeber hört'],
      rows: [
        [
          '„Vergleichbare Stellen in München liegen bei 65.000 bis 72.000 Euro.“',
          'Die Zahl ist geprüft',
        ],
        ['„Die Umstellung auf S/4HANA habe ich zweimal geleitet.“', 'Ein Berater weniger'],
        [
          '„Bei einem Wechsel im März verliere ich 4.000 Euro Bonus.“',
          'Lässt sich einmalig ausgleichen',
        ],
        ['„Meine Miete ist gestiegen.“', 'Das ist nicht unser Problem'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Tarife mit Gehaltscoaching ansehen',
    href: '/de/tariffs',
    note: 'Hilfe bei der Gehaltsverhandlung gehört zu den Tarifen Pro und Max.',
    signedIn: true,
  },
  sections: [
    {
      id: 'zeitpunkt',
      title: 'Der richtige Moment',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Im ersten Gespräch geht es meistens nur um eine Spanne. Ernsthaft verhandelt wird oft erst im zweiten, wenn beide Seiten sich etwas vorstellen können. Kommt die Frage früher, nennen Sie Ihre Zahl ruhig, aber lassen Sie sich nicht auf Rabatte ein, bevor Sie die Aufgabe kennen.',
          sourceIds: ['kb'],
        },
        {
          kind: 'paragraph',
          text: 'Der stärkste Moment ist der Anruf mit der Zusage. Freuen Sie sich hörbar, bitten Sie um das Angebot per E-Mail und sagen Sie, wann Sie antworten. Niemand erwartet, dass Sie am Telefon zustimmen.',
        },
        {
          kind: 'example',
          title: 'Am Telefon',
          text: 'Das freut mich sehr, die Aufgabe reizt mich. Schicken Sie mir bitte den Vertragsentwurf? Ich lese ihn heute Abend und melde mich bis Donnerstagmittag.',
          why: 'Sie zeigen Interesse, ohne schon zugesagt zu haben, und setzen selbst eine kurze Frist.',
        },
      ],
    },
    {
      id: 'argumente',
      title: 'Drei Argumente vorbereiten',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Markt: Notieren Sie den Median aus dem Entgeltatlas und drei Anzeigen mit Gehaltsangabe. Nehmen Sie Stellen aus derselben Region.',
            'Leistung: Wählen Sie ein Ergebnis, das der neue Arbeitgeber gerade braucht. Was genau war danach anders, und woran sah man es?',
            'Verlust: Rechnen Sie zusammen, was beim Wechsel wegfällt, etwa Bonus, Betriebsrente oder ein kürzerer Weg.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Im Entgeltatlas sehen Sie Bruttomonatswerte für Vollzeit. Rechnen Sie mit der Zahl der Gehälter um, die der neue Arbeitgeber zahlt, sonst vergleichen Sie Monat mit Jahr.',
          sourceIds: ['atlas'],
        },
        {
          kind: 'compare',
          weak: 'Ich denke, mit meiner Erfahrung wären 70.000 Euro schon angemessen, oder?',
          strong:
            'Für diese Aufgabe stelle ich mir 70.000 Euro vor. Sie wollen das Lager bis Herbst umstellen, und genau das habe ich 2024 in Augsburg ohne Lieferstopp gemacht.',
        },
      ],
    },
    {
      id: 'gespraech',
      title: 'So kann das Gespräch laufen',
      blocks: [
        {
          kind: 'example',
          title: 'Angebot 62.000, Ziel 68.000 Euro',
          text: '„Wir hatten an 62.000 Euro gedacht.“\n„Danke, das ist eine gute Grundlage. Mit der Teamleitung liegt die Stelle nach meinen Vergleichen eher bei 68.000 Euro. Können wir uns dort treffen?“\n„So viel gibt das Budget nicht her.“\n„Was wäre möglich?“\n„65.000.“\n„Wenn wir festhalten, dass nach der Probezeit auf 68.000 erhöht wird, sage ich zu.“',
          why: 'Nach der eigenen Zahl kommt eine Frage und dann eine Pause. Die Erhöhung hat ein Datum und einen Betrag, „wir schauen später noch mal“ hätte beides nicht.',
        },
        {
          kind: 'paragraph',
          text: 'Führen Sie ein zweites Angebot nur an, wenn es wirklich vorliegt und Sie es annehmen würden. Und wenn der Arbeitgeber alles erfüllt hat, was Sie verlangt haben, legen Sie nicht noch einmal nach.',
        },
      ],
      action: {
        label: 'Andere Stellen zum Vergleichen finden',
        href: '/signup',
        note: 'Wer mehrere Gespräche führt, verhandelt ruhiger. Passende Stellen sehen Sie mit einem Match-Wert und einer Begründung.',
        signedIn: true,
      },
    },
    {
      id: 'tarif',
      title: 'Tarifvertrag und AT-Vertrag',
      blocks: [
        {
          kind: 'paragraph',
          text: '2025 arbeitete knapp die Hälfte der Beschäftigten in Deutschland, 49 Prozent, in einem tarifgebundenen Betrieb. Dort steht der Betrag in einer Tabelle. Verhandeln können Sie trotzdem etwas: in welche Entgeltgruppe die Stelle gehört und wie viel Berufserfahrung für die Stufe zählt.',
          sourceIds: ['tarif'],
        },
        {
          kind: 'paragraph',
          text: 'Mehr als der Tarif ist erlaubt, denn vom Tarifvertrag darf zugunsten der Beschäftigten abgewichen werden. Üblich ist eine Zulage. Fragen Sie, ob sie bei der nächsten Tariferhöhung angerechnet wird, sonst schrumpft sie mit den Jahren.',
          sourceIds: ['tvg'],
        },
        {
          kind: 'paragraph',
          text: '„AT“ heißt außertariflich. Das Gehalt ist frei verhandelbar, dafür gelten tarifliche Regeln zu Arbeitszeit und Zuschlägen oft nicht. Rechnen Sie nach, wie viele Stunden im höheren Betrag stecken.',
        },
      ],
    },
    {
      id: 'vertrag',
      title: 'Was im Vertrag stehen muss',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Höhe und Zusammensetzung des Entgelts gehören zu den Bedingungen, die der Arbeitgeber schriftlich oder in Textform nachweisen muss. Mündliche Zusagen sind schwer zu beweisen, vor allem wenn die Person, die sie gemacht hat, inzwischen woanders arbeitet.',
          sourceIds: ['nachweis'],
        },
        {
          kind: 'checklist',
          title: 'Vor der Unterschrift nachlesen',
          items: [
            'Jahresbetrag und Zahl der Gehälter;',
            'Bonus: garantiert oder vom Ergebnis abhängig, und wer legt die Ziele fest?',
            'Erhöhung nach der Probezeit mit Datum und Betrag;',
            'Überstunden: bezahlt, ausgeglichen oder abgegolten?',
            'Homeoffice-Tage und Arbeitsort;',
            'Rückzahlung von Bonus oder Weiterbildungskosten bei einem Austritt.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsvorstellung in der Bewerbung',
              href: '/de/blog/gehaltsvorstellung-in-der-bewerbung',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Kann ein Angebot zurückgezogen werden, weil ich verhandle?',
      answer:
        'Eine höfliche Rückfrage mit einer begründeten Zahl führt selten dazu. Riskant sind Ultimaten und neue Forderungen, nachdem Sie bereits zugesagt haben.',
    },
    {
      question: 'Wie viel darf ich über dem Angebot fordern?',
      answer:
        'So viel, wie Sie begründen können. Liegt Ihre Zahl weit darüber, fragen Sie zuerst, ob Sie über dieselbe Aufgabe sprechen.',
    },
    {
      question: 'Soll ich telefonieren oder schreiben?',
      answer:
        'Verhandeln Sie am Telefon oder im Gespräch und fassen Sie das Ergebnis danach per E-Mail zusammen.',
    },
    {
      question: 'Was mache ich bei einem festen Budget?',
      answer:
        'Fragen Sie nach einer Einmalzahlung, mehr Urlaub, weniger Wochenstunden bei gleichem Gehalt oder einer bezahlten Weiterbildung.',
    },
  ],
  sources: [
    {
      id: 'kb',
      title: 'Gehaltsverhandlung: Zeitpunkt, Strategien & Argumente',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/gehaltsverhandlung/',
      date: '2026-12-21',
    },
    {
      id: 'atlas',
      title: 'Hilfe zum Entgeltatlas',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/hilfe-entgeltatlas',
      date: '2026-12-21',
    },
    {
      id: 'tarif',
      title: 'Tarifbindung 2025 unverändert bei 49 %',
      publisher: 'Statistisches Bundesamt',
      url: 'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/03/PD26_097_623.html',
      date: '2026-03-20',
    },
    {
      id: 'tvg',
      title: '§ 4 Tarifvertragsgesetz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/tvg/__4.html',
      date: '2026-12-21',
    },
    {
      id: 'nachweis',
      title: '§ 2 Nachweisgesetz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/nachwg/__2.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'gehaltsvorstellung-in-der-bewerbung',
    'jobwechsel-gruende-im-gespraech',
    'jobwechsel-mit-50',
  ],
  queries: [
    'gehaltsverhandlung neuer job',
    'gehaltsverhandlung argumente',
    'gehaltsverhandlung tipps',
    'gehaltsverhandlung bewerbungsgespräch',
  ],
};
