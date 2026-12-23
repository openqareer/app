import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_WIEDEREINSTIEG: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'wiedereinstieg-nach-elternzeit',
  title: 'Wiedereinstieg nach der Elternzeit: Rechte und Ablauf',
  description:
    'Zurück in den Job nach der Elternzeit: Fristen, Teilzeit, alter Arbeitsplatz, Gespräch mit dem Arbeitgeber und Lebenslauf, falls Sie woanders anfangen.',
  h1: 'Wiedereinstieg nach der Elternzeit: Rechte und Ablauf',
  crumb: 'Wiedereinstieg nach Elternzeit',
  eyebrow: 'Wiedereinstieg',
  lead: 'Der Kitaplatz steht, die Rückkehr rückt näher, und das Team hat inzwischen eine neue Leitung. Jetzt zählen zwei Dinge: Ihre Fristen und ein frühes Gespräch.',
  short: {
    text: 'Nach der Elternzeit lebt Ihr Arbeitsvertrag unverändert wieder auf, mit derselben Stundenzahl wie vorher. Möchten Sie weniger arbeiten, beantragen Sie Teilzeit spätestens drei Monate vor dem gewünschten Beginn in Textform. Wollen Sie zum Ende der Elternzeit kündigen, beträgt die Frist ebenfalls drei Monate. Sprechen Sie etwa ein halbes Jahr vorher mit Ihrer Leitung über Aufgaben und Arbeitszeit.',
    table: {
      caption: 'Fristen rund um die Rückkehr',
      head: ['Vorhaben', 'Frist', 'Voraussetzung'],
      rows: [
        [
          'Unbefristete Teilzeit',
          'Drei Monate vorher',
          'Mehr als sechs Monate dabei, mehr als 15 Beschäftigte',
        ],
        [
          'Brückenteilzeit, ein bis fünf Jahre',
          'Drei Monate vorher',
          'Mehr als sechs Monate dabei, mehr als 45 Beschäftigte',
        ],
        ['Kündigung zum Ende der Elternzeit', 'Drei Monate', 'Schriftlich auf Papier'],
        ['Neue Elternzeit bis zum dritten Geburtstag', 'Sieben Wochen vorher', 'Textform'],
        ['Elternzeit zwischen drei und acht Jahren', '13 Wochen vorher', 'Bis zu 24 Monate'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Stellen mit passender Arbeitszeit suchen',
    href: '/signup',
    note: 'Falls die Rückkehr nicht klappt, wissen Sie so schon vorher, welche Rollen mit Ihrer Erfahrung infrage kommen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'platz',
      title: 'Bekomme ich meinen alten Platz zurück?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Das Arbeitsverhältnis ruht während der Elternzeit und gilt danach wieder in vollem Umfang. Was Ihnen zusteht, entscheidet der Arbeitsvertrag. Ist dort eine bestimmte Tätigkeit an einem bestimmten Ort vereinbart, bindet das den Arbeitgeber. Enthält er eine Versetzungsklausel, kann er Ihnen auch eine andere, gleichwertige Aufgabe geben. Weniger Gehalt oder eine deutlich einfachere Arbeit müssen Sie nicht hinnehmen.',
          sourceIds: ['bmb'],
        },
        {
          kind: 'paragraph',
          text: 'Während der Elternzeit darf der Arbeitgeber grundsätzlich nicht kündigen. Dieser Schutz endet mit dem letzten Tag. Danach gelten die normalen Regeln. Wollen Sie selbst zum Ende der Elternzeit gehen, halten Sie die drei Monate ein.',
          sourceIds: ['b18', 'b19'],
        },
      ],
    },
    {
      id: 'teilzeit',
      title: 'Teilzeit beantragen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nach der Elternzeit läuft der Anspruch über das Teilzeit- und Befristungsgesetz. Der Arbeitgeber kann aus betrieblichen Gründen ablehnen und muss das spätestens einen Monat vor dem gewünschten Beginn in Textform tun. Versäumt er es, gilt Ihr Wunsch als genehmigt.',
          sourceIds: ['t8', 'fp'],
        },
        {
          kind: 'paragraph',
          text: 'Überlegen Sie, ob Sie später wieder aufstocken möchten. Dann ist Brückenteilzeit die bessere Wahl, denn sie endet zu einem festen Datum. Bei 46 bis 200 Beschäftigten darf der Arbeitgeber ablehnen, wenn schon genügend andere sie nutzen.',
          sourceIds: ['t9a'],
        },
        {
          kind: 'example',
          title: 'Antrag in fünf Sätzen',
          text: 'Betreff: Antrag auf Brückenteilzeit ab 1. September 2027\n\nSehr geehrte Frau Hinrichs,\n\nmeine Elternzeit endet am 31. August 2027. Ab dem 1. September 2027 möchte ich meine Arbeitszeit für zwei Jahre auf 28 Stunden pro Woche verringern (§ 9a TzBfG). Ich möchte montags bis donnerstags von 8 bis 15:30 Uhr arbeiten, mit 30 Minuten Pause. Danach kehre ich zur vollen Stundenzahl zurück. Bitte bestätigen Sie mir den Eingang.\n\nMit freundlichen Grüßen\nMiriam Stein',
          why: 'Beginn, Dauer, Stunden und Verteilung stehen darin. Fehlt die Dauer, gilt der Antrag womöglich als Wunsch nach dauerhafter Teilzeit.',
        },
      ],
    },
    {
      id: 'gespraech',
      title: 'Das Gespräch vorbereiten',
      blocks: [
        {
          kind: 'checklist',
          title: 'Vorher klären',
          items: [
            'Ab wann ist die Kinderbetreuung nach der Eingewöhnung wirklich verlässlich?',
            'Welche Zeiten gehen auf keinen Fall?',
            'Wer holt das Kind, wenn die Kita anruft?',
            'Was hat sich im Team geändert: Leitung, Software, Kunden?',
            'Welche zwei Aufgaben möchten Sie auf jeden Fall behalten?',
          ],
        },
        {
          kind: 'compare',
          weak: 'Ich weiß noch nicht genau, wie das mit dem Kind wird, aber irgendwie geht das schon.',
          strong:
            'Von 8 bis 15 Uhr bin ich verlässlich da. Für dringende Fälle am Nachmittag ist mein Mann dienstags und donnerstags zuständig.',
        },
      ],
    },
    {
      id: 'woanders',
      title: 'Bei einem anderen Arbeitgeber anfangen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Elternzeit gehört in den Lebenslauf, wenn sie länger als ein paar Monate war. Eine Zeile reicht. Zahl und Alter der Kinder müssen Sie nicht angeben, und nach weiterem Kinderwunsch darf im Gespräch nicht gefragt werden.',
        },
        {
          kind: 'example',
          title: 'Zeilen im Lebenslauf',
          text: '09/2025 – 08/2027 Elternzeit; Fortbildung „Bauordnungsrecht aktuell“ (Architektenkammer, 16 Stunden)\n\nseit 04/2019 Bauzeichnerin, Büro Hinrichs + Partner, Oldenburg\n• Genehmigungspläne für 22 Mehrfamilienhäuser\n• Einführung der digitalen Planablage',
          why: 'Die Pause ist benannt, und direkt darunter steht, was Sie können.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Lücke im Lebenslauf erklären',
              href: '/de/blog/luecke-im-lebenslauf-erklaeren',
            },
          ],
        },
      ],
      action: {
        label: 'Erfahrung von vor der Pause zeigen',
        href: '/signup',
        note: 'Aus Ihren früheren Stationen entsteht ein Lebenslauf für die Stelle, die Sie jetzt suchen. Die Elternzeit bleibt eine Zeile.',
        signedIn: true,
      },
    },
    {
      id: 'wochen',
      title: 'Die ersten Wochen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reicht die Zeit nicht, können Sie weitere Elternzeit anmelden. Bis zum dritten Geburtstag gilt dafür eine Frist von sieben Wochen, danach von 13 Wochen.',
          sourceIds: ['b16'],
        },
        {
          kind: 'paragraph',
          text: 'Legen Sie den Start nicht auf den ersten Tag der Eingewöhnung. Viele planen vier Wochen Abstand ein und nutzen dafür Resturlaub aus der Zeit vor der Geburt. Bitten Sie um einen Einarbeitungsplan wie für neue Kollegen und vereinbaren Sie nach sechs Wochen ein Gespräch, ob Stunden und Aufgaben passen.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Kann ich früher zurückkommen?',
      answer:
        'In der Regel nur mit Zustimmung des Arbeitgebers. Fragen Sie trotzdem, wenn gerade Personal fehlt, stehen die Chancen gut.',
    },
    {
      question: 'Darf ich schon während der Elternzeit arbeiten?',
      answer:
        'Ja, im Durchschnitt des Monats bis zu 32 Stunden pro Woche. Beim eigenen Arbeitgeber ist das ein guter Weg, langsam wieder hineinzukommen.',
    },
    {
      question: 'Was passiert, wenn ich keinen Kitaplatz habe?',
      answer:
        'Prüfen Sie eine Verlängerung der Elternzeit und die Frist dafür. Ab dem ersten Geburtstag hat Ihr Kind einen Anspruch auf einen Betreuungsplatz, zuständig ist das Jugendamt.',
    },
    {
      question: 'Bekomme ich nach einer Kündigung zum Ende der Elternzeit Arbeitslosengeld?',
      answer:
        'Das hängt von Ihren Versicherungszeiten ab, bei denen Zeiten der Kindererziehung bis zum dritten Geburtstag mitzählen können, und davon, ob eine Sperrzeit eintritt. Lassen Sie es vor der Kündigung ausrechnen.',
    },
  ],
  sources: [
    {
      id: 'bmb',
      title: 'Elternzeit',
      publisher: 'Bundesfamilienministerium',
      url: 'https://www.bmbfsfj.bund.de/bmbfsfj/themen/familie/familienleistungen/elternzeit/elternzeit-73832',
      date: '2026-12-21',
    },
    {
      id: 'fp',
      title: 'Kann ich nach der Elternzeit Teilzeit arbeiten?',
      publisher: 'Familienportal des Bundes',
      url: 'https://familienportal.de/familienportal/familienleistungen/elternzeit/faq/kann-ich-nach-der-elternzeit-teilzeit-arbeiten--124804',
      date: '2026-12-21',
    },
    {
      id: 't8',
      title: '§ 8 TzBfG: Verringerung der Arbeitszeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/tzbfg/__8.html',
      date: '2026-12-21',
    },
    {
      id: 't9a',
      title: '§ 9a TzBfG: Brückenteilzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/tzbfg/__9a.html',
      date: '2026-12-21',
    },
    {
      id: 'b18',
      title: '§ 18 BEEG: Kündigungsschutz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/beeg/__18.html',
      date: '2026-12-21',
    },
    {
      id: 'b19',
      title: '§ 19 BEEG: Kündigung zum Ende der Elternzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/beeg/__19.html',
      date: '2026-12-21',
    },
    {
      id: 'b16',
      title: '§ 16 BEEG: Inanspruchnahme der Elternzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/beeg/__16.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'luecke-im-lebenslauf-erklaeren',
    'zwischenzeugnis-anfordern',
    'jobwechsel-gruende-im-gespraech',
  ],
  queries: [
    'wiedereinstieg nach elternzeit',
    'nach elternzeit teilzeit arbeiten',
    'rückkehr aus elternzeit arbeitsplatz',
  ],
};
