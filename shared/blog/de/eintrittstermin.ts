import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_EINTRITTSTERMIN: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'eintrittstermin-formulieren',
  title: 'Eintrittstermin in der Bewerbung richtig formulieren',
  description:
    'Frühestmöglicher Eintrittstermin: So rechnen Sie ihn aus der Kündigungsfrist aus, formulieren ihn im Anschreiben und bleiben bei der Zusage beweglich.',
  h1: 'Eintrittstermin in der Bewerbung richtig formulieren',
  crumb: 'Eintrittstermin',
  eyebrow: 'Anschreiben',
  lead: '„Bitte nennen Sie Ihren frühestmöglichen Eintrittstermin.“ Ein Satz genügt als Antwort. Das Datum darin sollte allerdings stimmen.',
  short: {
    text: 'Nennen Sie den Eintrittstermin nur, wenn die Anzeige danach fragt, und setzen Sie ihn ans Ende des Anschreibens. In einer laufenden Anstellung ergibt er sich aus Ihrer Kündigungsfrist plus der Zeit bis zur Zusage, für die Sie vier bis sechs Wochen einplanen sollten. Ohne Anstellung schreiben Sie „ab sofort“ oder nennen ein Datum. Versprechen Sie keinen Termin, der von der Zustimmung Ihres jetzigen Arbeitgebers abhängt.',
    table: {
      caption: 'Formulierungen je nach Lage',
      head: ['Ihre Lage', 'Satz im Anschreiben'],
      rows: [
        [
          'Gesetzliche Frist, vier Wochen',
          '„Meine Kündigungsfrist beträgt vier Wochen zum 15. oder zum Monatsende.“',
        ],
        [
          'Drei Monate zum Quartalsende',
          '„Ich kann zum 1. Juli beginnen, wenn wir uns bis Ende März einig sind.“',
        ],
        ['Derzeit ohne Anstellung', '„Ich kann ab sofort anfangen.“'],
        [
          'Vertrag endet von selbst',
          '„Mein Vertrag ist bis 30. April befristet, danach bin ich frei.“',
        ],
        [
          'Termin verhandelbar',
          '„Beginn ab 1. Juni, eine frühere Lösung kläre ich gern, sobald wir uns einig sind.“',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Anschreiben mit allen Angaben vorbereiten',
    href: '/signup',
    note: 'Fragt die Anzeige nach Termin oder Gehalt, gehört beides in den Schluss. Den Text prüfen und versenden Sie selbst.',
    signedIn: true,
  },
  sections: [
    {
      id: 'rechnen',
      title: 'Den Termin ausrechnen',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Schauen Sie in den Arbeitsvertrag und, falls einer gilt, in den Tarifvertrag. Steht dort nichts, gilt das Gesetz.',
            'Schätzen Sie, wann Sie einen unterschriebenen Vertrag in der Hand haben.',
            'Rechnen Sie ab diesem Tag die Frist bis zum nächsten zulässigen Ende.',
            'Der Tag danach ist Ihr Eintrittstermin.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Nach dem Gesetz kündigen Sie als Arbeitnehmer mit vier Wochen zum 15. oder zum Monatsende. Vier Wochen sind 28 Tage, kein Monat. In einer vereinbarten Probezeit von höchstens sechs Monaten sind es zwei Wochen, ohne festen Endtermin. Die längeren gesetzlichen Fristen nach zwei, fünf oder mehr Jahren gelten zunächst nur für den Arbeitgeber. Viele Verträge übertragen sie auf beide Seiten.',
          sourceIds: ['bgb'],
        },
        {
          kind: 'table',
          caption: 'Beispiele mit gesetzlicher Frist',
          head: ['Kündigung geht zu am', 'Letzter Tag', 'Erster Tag im neuen Job'],
          rows: [
            ['14. Januar 2027', '15. Februar 2027', '16. Februar 2027'],
            ['19. Januar 2027', '28. Februar 2027', '1. März 2027'],
            ['2. März 2027', '31. März 2027', '1. April 2027'],
          ],
        },
      ],
    },
    {
      id: 'satz',
      title: 'Der Satz im Anschreiben',
      blocks: [
        {
          kind: 'example',
          title: 'Schluss mit Termin und Gehalt',
          text: 'Ich arbeite in ungekündigter Stellung und kann mit einer Frist von sechs Wochen zum Monatsende wechseln. Meine Gehaltsvorstellung liegt bei 47.000 Euro im Jahr. Über ein Gespräch freue ich mich.',
          why: 'Eine Frist altert nicht. Der Leser kann den Termin selbst ausrechnen, auch wenn die Bewerbung drei Wochen liegen bleibt.',
        },
        {
          kind: 'compare',
          weak: 'Da mein Chef leider sehr schwierig ist und ich noch Projekte habe, könnte ich vielleicht im Frühjahr anfangen.',
          strong: 'Ich kann zum 1. April beginnen.',
        },
        {
          kind: 'paragraph',
          text: 'Auch die Agentur für Arbeit empfiehlt, solche Angaben sachlich zu halten und nicht zu begründen.',
          sourceIds: ['ba'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsvorstellung formulieren',
              href: '/de/blog/gehaltsvorstellung-in-der-bewerbung',
            },
          ],
        },
      ],
    },
    {
      id: 'frueher',
      title: 'Wenn der neue Arbeitgeber früher will',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Fragen Sie nach dem Grund, bevor Sie etwas zusagen. Geht es um eine Messe oder eine Übergabe, reichen vielleicht zwei Tage Einarbeitung im Urlaub, sofern Ihr jetziger Arbeitgeber zustimmt und die Tätigkeit dem Urlaubszweck nicht widerspricht (§ 8 BUrlG). Früher aus dem Vertrag kommen Sie nur einvernehmlich, mit einem Aufhebungsvertrag.',
          sourceIds: ['burlg'],
        },
        {
          kind: 'paragraph',
          text: 'Resturlaub und Überstunden können den letzten Arbeitstag vorziehen. Das Arbeitsverhältnis selbst endet dadurch nicht früher. Klären Sie das schriftlich, bevor Sie ein Datum nennen.',
        },
      ],
    },
    {
      id: 'reihenfolge',
      title: 'Erst unterschreiben, dann kündigen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Eine mündliche Zusage reicht als Grundlage für eine Kündigung nicht aus. Warten Sie auf den Vertrag mit Unterschrift des neuen Arbeitgebers und vergleichen Sie darin Beginn, Gehalt und Probezeit.',
        },
        {
          kind: 'checklist',
          title: 'Vor der Kündigung',
          items: [
            'Vertrag liegt unterschrieben vor.',
            'Der Beginn passt zu Ihrer Frist.',
            'Zwischen beiden Stellen bleibt keine ungeplante Lücke bei der Krankenversicherung.',
            'Sie wissen, wie viele Urlaubstage noch offen sind.',
          ],
        },
      ],
      action: {
        label: 'Bewerbungen und Termine im Blick behalten',
        href: '/signup',
        note: 'Bei mehreren laufenden Bewerbungen sehen Sie an einer Stelle, wie weit jede ist.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Was heißt „frühestmöglicher Eintrittstermin“?',
      answer:
        'Der erste Tag, an dem Sie anfangen können, ohne Ihren jetzigen Vertrag zu verletzen. Ein Wunschtermin darf später liegen, dann schreiben Sie das dazu.',
    },
    {
      question: 'Kann ich den Termin nach der Zusage noch ändern?',
      answer:
        'Vor der Unterschrift ja, mit Begründung. Danach brauchen Sie die Zustimmung des neuen Arbeitgebers.',
    },
    {
      question: 'Macht eine lange Kündigungsfrist die Bewerbung aussichtslos?',
      answer:
        'Selten. Bei Fachkräften und Führungspositionen sind drei Monate üblich, und Arbeitgeber rechnen damit.',
    },
    {
      question: 'Soll ich „ab sofort“ schreiben, wenn ich arbeitslos bin?',
      answer:
        'Ja, das ist ein Vorteil. Planen Sie nur ein, dass ein Umzug oder die Kinderbetreuung Zeit braucht, und nennen Sie sonst ein Datum.',
    },
  ],
  sources: [
    {
      id: 'bgb',
      title: '§ 622 BGB: Kündigungsfristen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__622.html',
      date: '2026-12-21',
    },
    {
      id: 'burlg',
      title: '§ 8 BUrlG: Erwerbstätigkeit während des Urlaubs',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/burlg/__8.html',
      date: '2026-12-24',
    },
    {
      id: 'ba',
      title: 'Bewerbungskompass, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['gehaltsvorstellung-in-der-bewerbung', 'bewerbung-per-email', 'arbeitsuchend-melden'],
  queries: [
    'eintrittstermin formulieren',
    'frühestmöglicher eintrittstermin',
    'eintrittstermin bewerbung',
  ],
};
