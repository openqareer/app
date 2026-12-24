import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ABSAGE: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'absage-auf-bewerbung-beantworten',
  title: 'Absage auf eine Bewerbung beantworten: mit Mustern',
  description:
    'Absage auf die Bewerbung bekommen: Wann sich eine Antwort lohnt, wie Sie nach Gründen fragen, zwei Muster und was mit Ihren Unterlagen passiert.',
  h1: 'Absage auf eine Bewerbung beantworten: mit Mustern',
  crumb: 'Absage beantworten',
  eyebrow: 'Bewerbung',
  lead: 'Auf eine Absage antworten die wenigsten. Dabei sucht das Unternehmen vielleicht in vier Monaten wieder, oder die erste Wahl springt ab.',
  short: {
    text: 'Antworten Sie, wenn Sie mindestens ein Gespräch hatten oder das Unternehmen Sie weiter interessiert. Drei bis fünf Sätze innerhalb von zwei Tagen genügen: Dank, ein konkreter Bezug, eine Frage und der Hinweis, dass Sie für ähnliche Stellen offen sind. Eine Begründung schuldet Ihnen der Arbeitgeber in der Regel nicht. Am Telefon erfahren Sie meist mehr als schriftlich. Auf eine automatische Absage ohne Gespräch müssen Sie nicht reagieren.',
    table: {
      caption: 'Antworten oder nicht?',
      head: ['Situation', 'Was sinnvoll ist'],
      rows: [
        ['Automatische Absage nach wenigen Tagen', 'Keine Antwort, Unterlagen prüfen'],
        ['Absage nach dem ersten Gespräch', 'Kurze E-Mail mit einer Frage'],
        ['Absage nach der letzten Runde', 'Anruf, danach E-Mail'],
        [
          '„Wir nehmen Sie in unseren Talentpool auf“',
          'Zusagen, wenn Sie möchten, Speicherdauer erfragen',
        ],
        ['Hinweis auf Diskriminierung', 'Unterlagen sichern, beraten lassen, Frist beachten'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Nächste passende Stelle ansehen',
    href: '/signup',
    note: 'Nach einer Absage hilft am meisten eine Stelle, die besser passt. Der Abgleich zeigt, wo Ihre Erfahrung trägt.',
    signedIn: true,
  },
  sections: [
    {
      id: 'muster',
      title: 'Zwei Muster',
      blocks: [
        {
          kind: 'example',
          title: 'Nach dem ersten Gespräch',
          text: 'Guten Tag Herr Kessler,\n\ndanke für die Nachricht, auch wenn ich mir etwas anderes erhofft hatte. Das Gespräch über Ihre neue Rösterei hat mir gefallen.\n\nEine Frage hilft mir weiter: Fehlte Ihnen eine bestimmte Erfahrung, oder war jemand anderes einfach näher an der Stelle?\n\nSollte im Vertrieb wieder etwas frei werden, melden Sie sich gern.\n\nViele Grüße\nSelma Arslan',
          why: 'Die Frage lässt zwei Antworten zu, die beide niemandem wehtun. Deshalb wird sie eher beantwortet.',
        },
        {
          kind: 'example',
          title: 'Als Zweite nach der letzten Runde',
          text: 'Liebe Frau Brandl,\n\nvielen Dank für Ihren Anruf gestern. Ich verstehe die Entscheidung und wünsche Ihnen einen guten Start mit der Kollegin.\n\nFalls sich in den nächsten Wochen etwas ändert: Ich wäre weiterhin interessiert.\n\nHerzliche Grüße\nSelma Arslan',
          why: 'Manche Zusage platzt noch vor dem ersten Arbeitstag. Mit dieser E-Mail wissen alle, dass sie wieder anrufen können.',
        },
      ],
    },
    {
      id: 'gruende',
      title: 'Warum Begründungen so vage sind',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Unternehmen fürchten Klagen. Weist jemand Indizien für eine Benachteiligung nach, etwa wegen Alter, Geschlecht oder Herkunft, muss der Arbeitgeber beweisen, dass es keine war. Also schreiben viele nur, man habe sich „für andere Bewerber entschieden“.',
          sourceIds: ['p22'],
        },
        {
          kind: 'compare',
          weak: 'Warum haben Sie mich nicht genommen?',
          strong:
            'Was würden Sie mir raten, wenn ich mich in einem Jahr noch einmal auf so eine Stelle bewerbe?',
        },
        {
          kind: 'paragraph',
          text: 'Die zweite Frage bittet um einen Rat. Den geben viele am Telefon gern, auch wenn sie einen Grund nie aufschreiben würden.',
        },
      ],
    },
    {
      id: 'agg',
      title: 'Wenn die Absage unfair wirkt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Steht in der Absage „Wir suchen ein junges Team“ oder fiel im Gespräch eine Frage nach der Familienplanung, sichern Sie Anzeige, E-Mails und Notizen. Ansprüche nach dem Gleichbehandlungsgesetz müssen Sie innerhalb von zwei Monaten nach Zugang der Ablehnung schriftlich geltend machen, sofern kein Tarifvertrag etwas anderes regelt. Die Entschädigung ist auf drei Monatsgehälter begrenzt, wenn Sie die Stelle auch ohne Benachteiligung nicht bekommen hätten.',
          sourceIds: ['p15'],
        },
        {
          kind: 'paragraph',
          text: 'Eine kostenlose erste Einschätzung geben die Antidiskriminierungsstelle des Bundes und örtliche Beratungsstellen.',
        },
      ],
    },
    {
      id: 'daten',
      title: 'Was mit Ihren Unterlagen geschieht',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Eine feste gesetzliche Frist gibt es nicht. Nach einer Absage gelten bis zu sechs Monate als vertretbar, weil der Arbeitgeber sich so lange gegen mögliche Klagen absichert. Für den Talentpool braucht er Ihre Einwilligung. Welche Daten er gespeichert hat, muss er Ihnen auf Anfrage sagen.',
          sourceIds: ['haufe', 'dsgvo'],
        },
      ],
    },
    {
      id: 'auswerten',
      title: 'Aus mehreren Absagen etwas ablesen',
      blocks: [
        {
          kind: 'table',
          caption: 'An welcher Stelle hakt es?',
          head: ['Wo die Absagen kommen', 'Wahrscheinlicher Grund', 'Nächster Schritt'],
          rows: [
            [
              'Ohne Gespräch',
              'Unterlagen oder Auswahl der Stellen',
              'Die drei wichtigsten Anforderungen jeder Anzeige abgleichen',
            ],
            [
              'Nach dem ersten Gespräch',
              'Beispiele zu allgemein, Gehalt',
              'Antworten laut üben, Zahl prüfen',
            ],
            ['Nach der letzten Runde', 'Andere waren etwas näher dran', 'So weitermachen'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Drei Absagen sind noch kein Muster. Ab etwa zehn lohnt es sich, die Liste durchzugehen.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Keine Antwort auf die Bewerbung',
              href: '/de/blog/keine-antwort-auf-bewerbung',
            },
            {
              label: 'Stärken und Schwächen vorbereiten',
              href: '/de/blog/staerken-und-schwaechen',
            },
          ],
        },
      ],
      action: {
        label: 'Unterlagen vor der nächsten Bewerbung prüfen',
        href: '/signup',
        note: 'Kommen die Absagen ohne Gespräch, vergleichen Sie Lebenslauf und Anzeige Punkt für Punkt, bevor Sie wieder etwas verschicken.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Wie schnell sollte ich antworten?',
      answer: 'Am selben oder nächsten Tag. Sind Sie verärgert, schlafen Sie eine Nacht darüber.',
    },
    {
      question: 'Darf ich mich beim selben Unternehmen wieder bewerben?',
      answer:
        'Ja, auf eine andere Stelle sofort, auf dieselbe nach etwa sechs Monaten oder wenn sich bei Ihnen etwas geändert hat. Erwähnen Sie die erste Bewerbung in einem Satz.',
    },
    {
      question: 'Kann ich die Absage anfechten?',
      answer:
        'Einen Anspruch auf die Stelle haben Sie in der Privatwirtschaft praktisch nie. Bei Diskriminierung geht es um Entschädigung. Im öffentlichen Dienst gelten strengere Regeln für die Auswahl.',
    },
    {
      question: 'Sollte ich den Kontakt bei LinkedIn oder XING halten?',
      answer:
        'Nach einem guten Gespräch ja. Schicken Sie eine Anfrage mit einem Satz zum Anlass und lassen Sie es dabei.',
    },
  ],
  sources: [
    {
      id: 'p15',
      title: '§ 15 AGG: Entschädigung und Schadensersatz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__15.html',
      date: '2026-12-21',
    },
    {
      id: 'p22',
      title: '§ 22 AGG: Beweislast',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__22.html',
      date: '2026-12-21',
    },
    {
      id: 'haufe',
      title: 'Aufbewahrungsfristen von Bewerbungsunterlagen',
      publisher: 'Haufe',
      url: 'https://www.haufe.de/personal/arbeitsrecht/aufbewahrungsfristen-von-bewerbungsunterlagen_76_625830.html',
      date: '2026-12-21',
    },
    {
      id: 'dsgvo',
      title: 'Art. 15 DSGVO: Auskunftsrecht',
      publisher: 'dejure.org',
      url: 'https://dejure.org/gesetze/DSGVO/15.html',
      date: '2026-12-21',
    },
  ],
  related: ['keine-antwort-auf-bewerbung', 'staerken-und-schwaechen', 'initiativbewerbung'],
  queries: [
    'absage auf bewerbung beantworten',
    'antwort auf absage bewerbung',
    'absage bewerbung gründe erfragen',
  ],
};
