import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_AUFHEBUNGSVERTRAG: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'aufhebungsvertrag-oder-kuendigung',
  title: 'Aufhebungsvertrag oder Kündigung: was ist besser?',
  description:
    'Aufhebungsvertrag oder Kündigung? Vergleich für Arbeitnehmer: Sperrzeit, Abfindung, Fristen, Zeugnis und was Sie vor der Unterschrift klären sollten.',
  h1: 'Aufhebungsvertrag oder Kündigung: was ist besser?',
  crumb: 'Aufhebungsvertrag oder Kündigung',
  eyebrow: 'Jobverlust',
  lead: 'Die Personalabteilung schiebt Ihnen ein Papier über den Tisch und hätte gern noch heute eine Unterschrift. Die wichtigste Antwort lautet: „Ich nehme es mit.“',
  short: {
    text: 'Haben Sie schon einen neuen Job, ist ein Aufhebungsvertrag oft praktisch: Sie kommen früher heraus und regeln Zeugnis und Resturlaub gleich mit. Haben Sie noch keinen, ist er riskant. Sie verzichten auf den Kündigungsschutz, und beim Arbeitslosengeld droht eine Sperrzeit von in der Regel zwölf Wochen. Unterschreiben Sie nichts am selben Tag und lassen Sie den Entwurf prüfen. Dieser Text ersetzt keine Rechtsberatung.',
    table: {
      caption: 'Aufhebungsvertrag und Kündigung im Vergleich',
      head: ['Punkt', 'Aufhebungsvertrag', 'Kündigung durch den Arbeitgeber'],
      rows: [
        ['Zustimmung', 'Beide müssen unterschreiben', 'Einseitig'],
        ['Frist', 'Frei vereinbar', 'Gesetz, Tarif- oder Arbeitsvertrag'],
        ['Klage', 'In der Regel nicht mehr möglich', 'Drei Wochen nach Zugang'],
        ['Betriebsrat', 'Wird nicht angehört', 'Muss vorher angehört werden'],
        [
          'Arbeitslosengeld',
          'Sperrzeit möglich',
          'Meist keine, wenn der Grund nicht Ihr Verhalten ist',
        ],
        ['Abfindung', 'Verhandlungssache', 'Selten ein Anspruch'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Vor der Unterschrift den Markt prüfen',
    href: '/signup',
    note: 'Wie dringend Sie das Angebot brauchen, hängt davon ab, was Sie sonst finden. Passende Stellen können Sie kostenlos ansehen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'sperrzeit',
      title: 'Wann das Arbeitslosengeld gesperrt wird',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Wer sein Arbeitsverhältnis selbst löst und dadurch arbeitslos wird, bekommt ohne wichtigen Grund eine Sperrzeit. Eine Unterschrift unter dem Aufhebungsvertrag zählt dazu. Die Regel sind zwölf Wochen. Auf sechs oder drei Wochen verkürzt sich die Sperrzeit, wenn das Arbeitsverhältnis ohnehin bald geendet hätte; sechs Wochen gelten auch in Fällen besonderer Härte.',
          sourceIds: ['p159'],
        },
        {
          kind: 'paragraph',
          text: 'In ihren Weisungen vom Juli 2026 beschreibt die Bundesagentur für Arbeit, wann sie einen wichtigen Grund anerkennt. Der häufigste Fall hat mehrere Bedingungen, die zusammen erfüllt sein müssen:',
          sourceIds: ['fw'],
        },
        {
          kind: 'checklist',
          title: 'Keine Sperrzeit bei drohender Kündigung',
          items: [
            'Der Arbeitgeber hat die Kündigung bestimmt angekündigt, am besten schriftlich.',
            'Der Grund ist betrieblich oder liegt in Ihrer Person, nicht in Ihrem Verhalten.',
            'Das Arbeitsverhältnis endet nicht früher als mit ordentlicher Kündigungsfrist.',
            'Sie waren nicht unkündbar.',
            'Die Abfindung beträgt höchstens 0,5 Monatsgehälter pro Beschäftigungsjahr.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Ist die Abfindung höher oder gibt es keine, müssen Sie zusätzlich darlegen, dass der Vertrag Sie vor Nachteilen einer Kündigung bewahrt, und die drohende Kündigung muss rechtmäßig gewesen sein. Lassen Sie sich vor der Unterschrift von Ihrer Agentur beraten und notieren Sie Datum und Namen.',
          sourceIds: ['fw'],
        },
      ],
    },
    {
      id: 'abfindung',
      title: 'Abfindung: Was realistisch ist',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Einen allgemeinen Anspruch gibt es nicht. Das Kündigungsschutzgesetz nennt aber einen Betrag für einen bestimmten Fall der betriebsbedingten Kündigung: ein halbes Monatsgehalt pro Jahr. Viele Verhandlungen beginnen dort.',
          sourceIds: ['p1a'],
        },
        {
          kind: 'example',
          title: 'Rechnung für acht Jahre',
          text: 'Monatsgehalt brutto 3.800 Euro, Betriebszugehörigkeit acht Jahre.\n0,5 × 3.800 × 8 = 15.200 Euro brutto.\n\nZwölf Wochen ohne Arbeitslosengeld können davon einen erheblichen Teil aufzehren.',
          why: 'Rechnen Sie die Sperrzeit gegen, bevor Sie sich über eine Summe freuen.',
        },
        {
          kind: 'paragraph',
          text: 'Endet der Vertrag mit Abfindung vor Ablauf der ordentlichen Frist, ruht das Arbeitslosengeld außerdem eine Zeit lang. Das ist keine Sperrzeit, fühlt sich im Monat danach aber genauso an.',
          sourceIds: ['p158'],
        },
      ],
    },
    {
      id: 'verhandeln',
      title: 'Was in den Vertrag gehört',
      blocks: [
        {
          kind: 'table',
          caption: 'Punkte für die Verhandlung',
          head: ['Punkt', 'Worauf achten'],
          rows: [
            ['Beendigungsdatum', 'Nicht vor dem Ende der ordentlichen Frist'],
            ['Anlass', 'Betriebliche Gründe und die sonst drohende Kündigung nennen'],
            ['Freistellung', 'Bezahlt und unwiderruflich, Urlaub angerechnet oder ausgezahlt'],
            ['Zeugnis', 'Note und Wortlaut als Anlage'],
            ['Bonus, Überstunden', 'Einzeln aufführen, bevor „alle Ansprüche erledigt“ sind'],
            ['Früherer Ausstieg', 'Recht, mit kurzer Ankündigung eher zu gehen'],
          ],
        },
        {
          kind: 'compare',
          weak: '„Das Arbeitsverhältnis endet auf Wunsch des Arbeitnehmers.“',
          strong:
            '„Das Arbeitsverhältnis endet zur Vermeidung einer betriebsbedingten Kündigung zum 30. Juni 2027.“',
        },
        {
          kind: 'paragraph',
          text: 'Die zweite Fassung darf nur im Vertrag stehen, wenn sie stimmt.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Arbeitszeugnis lesen und ändern lassen',
              href: '/de/blog/arbeitszeugnis-formulierungen',
            },
          ],
        },
      ],
    },
    {
      id: 'gespraech',
      title: 'Wenn das Angebot auf dem Tisch liegt',
      blocks: [
        {
          kind: 'example',
          title: 'Drei Sätze für das Personalgespräch',
          text: 'Ich habe das Angebot verstanden und nehme es mit. Bis nächsten Freitag melde ich mich. Bitte schicken Sie mir den Entwurf auch per E-Mail.',
          why: 'Sie haben nichts zugesagt, nichts abgelehnt und sich Zeit verschafft.',
        },
        {
          kind: 'paragraph',
          text: 'Ein Widerrufsrecht gibt es normalerweise nicht. Wirksam ist der Vertrag nur auf Papier mit beiden Unterschriften, eine E-Mail reicht nicht aus. Drohungen und Zeitdruck notieren Sie sofort nach dem Gespräch.',
          sourceIds: ['p623'],
        },
        {
          kind: 'paragraph',
          text: 'Beratung bekommen Sie bei der Gewerkschaft, beim Betriebsrat und bei Fachanwälten für Arbeitsrecht. Ob Ihre Rechtsschutzversicherung schon bei einem Angebot zahlt, erfragen Sie dort.',
        },
      ],
      action: {
        label: 'Neue Stelle parallel suchen',
        href: '/signup',
        note: 'Ein zweites Angebot stärkt Ihre Position mehr als jedes Argument. Beginnen Sie, bevor die Frist läuft.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Muss ich einen Aufhebungsvertrag annehmen?',
      answer:
        'Nein. Lehnen Sie ab, läuft das Arbeitsverhältnis weiter. Der Arbeitgeber kann danach kündigen, muss sich dann aber an Fristen und Kündigungsschutz halten.',
    },
    {
      question: 'Muss ich mich arbeitsuchend melden?',
      answer:
        'Ja, spätestens drei Monate vor dem Ende. Erfahren Sie es später, haben Sie drei Tage Zeit. Das gilt auch beim Aufhebungsvertrag.',
    },
    {
      question: 'Wird eine Abfindung versteuert?',
      answer:
        'Ja, sie ist einkommensteuerpflichtig. Ob eine Ermäßigung für Sie infrage kommt, klärt eine Steuerberatung oder ein Lohnsteuerhilfeverein.',
    },
    {
      question: 'Sieht der nächste Arbeitgeber, dass es ein Aufhebungsvertrag war?',
      answer:
        'Aus dem Zeugnis manchmal, etwa durch „im gegenseitigen Einvernehmen“. Einigen Sie sich auf eine Schlussformel, mit der Sie leben können.',
    },
  ],
  sources: [
    {
      id: 'p159',
      title: '§ 159 SGB III: Ruhen bei Sperrzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__159.html',
      date: '2026-12-21',
    },
    {
      id: 'fw',
      title: 'Fachliche Weisungen zu § 159 SGB III, gültig ab 01.07.2026',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/datei/fw-sgb-iii-159_ba015166.pdf',
      date: '2026-12-21',
    },
    {
      id: 'p1a',
      title: '§ 1a KSchG: Abfindungsanspruch',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/kschg/__1a.html',
      date: '2026-12-21',
    },
    {
      id: 'p158',
      title: '§ 158 SGB III: Ruhen bei Entlassungsentschädigung',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__158.html',
      date: '2026-12-21',
    },
    {
      id: 'p623',
      title: '§ 623 BGB: Schriftform',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__623.html',
      date: '2026-12-21',
    },
  ],
  related: ['arbeitsuchend-melden', 'kuendigung-schreiben', 'arbeitszeugnis-formulierungen'],
  queries: [
    'aufhebungsvertrag oder kündigung',
    'aufhebungsvertrag sperrzeit',
    'aufhebungsvertrag abfindung',
  ],
};
