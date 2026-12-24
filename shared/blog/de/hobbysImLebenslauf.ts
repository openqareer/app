import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 22.12.2026. */
export const DE_HOBBYS_IM_LEBENSLAUF: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'hobbys-im-lebenslauf',
  title: 'Hobbys im Lebenslauf: ja oder nein? Mit Beispielen',
  description:
    'Gehören Hobbys in den Lebenslauf? Wann sie helfen, wann Sie sie weglassen, wie Sie sie formulieren und wohin das Ehrenamt gehört. Mit Beispielen nach Beruf.',
  h1: 'Hobbys im Lebenslauf: ja oder nein?',
  crumb: 'Hobbys im Lebenslauf',
  eyebrow: 'Lebenslauf',
  lead: 'Niemand wird wegen seines Hobbys eingestellt. Trotzdem kann eine Zeile am Ende der Seite ein Gespräch eröffnen, oder sie nimmt nur Platz weg.',
  short: {
    text: 'Hobbys sind im Lebenslauf freiwillig. Nennen Sie zwei bis vier, wenn sie zur Stelle passen, etwas Konkretes über Sie aussagen oder eine Fähigkeit zeigen, die Ihr Berufsweg noch nicht belegt. Haben Sie viel Erfahrung und wenig Platz, lassen Sie die Rubrik weg. Ein Ehrenamt mit Verantwortung ist mehr als ein Hobby und verdient eine eigene Zeile mit Zeitraum.',
    table: {
      caption: 'Rubrik aufnehmen oder nicht',
      head: ['Ihre Lage', 'Rubrik „Interessen“', 'Warum'],
      rows: [
        ['Ausbildung oder erste Stelle', 'Ja', 'Es gibt noch wenig Berufserfahrung'],
        ['Hobby hat direkten Bezug zur Stelle', 'Ja, mit Details', 'Es zeigt Praxis'],
        ['Quereinstieg', 'Ja, wenn es zum neuen Beruf passt', 'Es belegt echtes Interesse'],
        [
          'Zehn Jahre Erfahrung, zwei volle Seiten',
          'Eher nein',
          'Der Platz gehört den Ergebnissen',
        ],
        ['Ihnen fällt nur „Lesen, Reisen“ ein', 'Nein', 'Die Zeile sagt nichts aus'],
      ],
    },
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Lebenslauf für eine konkrete Stelle erstellen',
    href: '/de',
    note: 'Bevor Sie über die letzte Zeile nachdenken, prüfen Sie die ersten zehn. Ihr Lebenslauf entsteht aus Ihren eigenen Angaben und wird auf eine Anzeige zugeschnitten.',
    signedIn: true,
  },
  sections: [
    {
      id: 'ja-nein',
      title: 'Entscheiden Sie mit einer Frage',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Was erfährt die Person am anderen Ende durch diese Zeile, das sonst nirgends steht? Fällt Ihnen eine Antwort ein, bleibt das Hobby. Fällt Ihnen keine ein, streichen Sie es.',
        },
        {
          kind: 'paragraph',
          text: 'Die Bundesagentur für Arbeit führt die Rubrik in ihrem Bewerbungskompass 2026 als optional. Hobbys, die nicht zur Stelle passen, müssen nach ihrer Empfehlung nicht hinein. „Lesen“ und „Fernsehen“ stehen dort sogar auf der Streichliste.',
          sourceIds: ['kompass'],
        },
        {
          kind: 'paragraph',
          text: 'Erwarten Sie nicht zu viel. Der österreichische Arbeitsmarktservice schreibt, dass Hobbys die Auswahl selten beeinflussen. Über die Einladung entscheiden sie also kaum. Im Gespräch erleichtern sie aber den Einstieg.',
          sourceIds: ['ams'],
        },
      ],
    },
    {
      id: 'beispiele',
      title: 'Beispiele nach Beruf',
      blocks: [
        {
          kind: 'table',
          caption: 'Hobby und möglicher Bezug',
          head: ['Stelle', 'Eintrag', 'Was er zeigt'],
          rows: [
            [
              'Mechatronik',
              'Restaurierung eines Mopeds, Baujahr 1978',
              'Handwerk, Geduld, Fehlersuche',
            ],
            [
              'Pflege, Pädagogik',
              'Leitung einer Kindergruppe im Alpenverein, seit 2022',
              'Verantwortung für andere',
            ],
            [
              'Softwareentwicklung',
              'Eigene Wetterstation mit Sensoren und Website',
              'Neugier, fertiges Projekt',
            ],
            ['Vertrieb', 'Moderation des Vereinsabends, rund 80 Gäste', 'Sicheres Auftreten'],
            ['Buchhaltung', 'Kassenwart im Kleingartenverein', 'Sorgfalt, Vertrauen'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Schreiben Sie die Eigenschaft nicht dazu. „Imkerei (zeigt Geduld)“ wirkt bemüht, der Eintrag allein genügt.',
        },
      ],
    },
    {
      id: 'formulieren',
      title: 'Aus einem Wort eine Aussage machen',
      blocks: [
        {
          kind: 'compare',
          weak: 'Hobbys: Sport, Musik, Kochen',
          strong: 'Interessen: Handball (Kreisliga, Kapitän seit 2024), Posaune im Stadtorchester',
        },
        {
          kind: 'compare',
          weak: 'Reisen, Lesen, Freunde treffen',
          strong: 'Radreisen, zuletzt von Passau nach Budapest',
        },
        {
          kind: 'paragraph',
          text: 'Verein, Zeitraum, Funktion oder letztes Projekt: Eine dieser Angaben genügt. Schreiben Sie nur, was Sie zurzeit wirklich tun. Die erste Nachfrage im Gespräch lautet nämlich oft: „Und wie sind Sie dazu gekommen?“',
        },
        {
          kind: 'example',
          title: 'Rubrik am Ende des Lebenslaufs',
          text: 'Interessen\n\nImkerei, vier Völker, Honigverkauf auf dem Wochenmarkt\nNorwegisch, Volkshochschule, derzeit Niveau A2',
          why: 'Zwei Zeilen, beide überprüfbar. Der Honigverkauf ist nebenbei ein Hinweis auf Kundenkontakt.',
        },
        {
          kind: 'paragraph',
          text: 'Die Mehrzahl heißt im Deutschen „Hobbys“, nicht „Hobbies“. Als Überschrift passt auch „Interessen“ oder „Interessen und Engagement“. Die Rubrik steht am Ende, nach Kenntnissen und Sprachen.',
          sourceIds: ['kb'],
        },
      ],
    },
    {
      id: 'ehrenamt',
      title: 'Ehrenamt ist kein Hobby',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Wer Dienstpläne schreibt, Spenden verwaltet oder Jugendliche trainiert, sammelt Erfahrung. Dass kein Gehalt fließt, ändert daran nichts. Geben Sie dem Ehrenamt eine eigene Rubrik mit Organisation, Funktion und Zeitraum.',
        },
        {
          kind: 'example',
          title: 'Ehrenamt mit Verantwortung',
          text: 'Ehrenamt\n\nseit 03/2021 Einsatzleitung, Tafel Göttingen\nEinsatzplanung für 25 Helferinnen und Helfer in drei Schichten, Absprache mit acht Supermärkten',
          why: 'Das liest sich wie eine Station im Beruf, und so ist es auch gemeint.',
        },
        {
          kind: 'paragraph',
          text: 'Besonders hilfreich ist das nach einer Pause. Lief das Engagement in dieser Zeit weiter, gehört es mit Datum in den Werdegang.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Lücke im Lebenslauf erklären',
              href: '/de/blog/luecke-im-lebenslauf-erklaeren',
            },
            { label: 'Bewerbung als Quereinsteiger', href: '/de/blog/quereinsteiger-bewerbung' },
          ],
        },
      ],
    },
    {
      id: 'weglassen',
      title: 'Was Sie besser weglassen',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Extremsport: Manche Arbeitgeber denken zuerst an Verletzungen und Ausfälle.',
            'Zeitfresser: Wer sechs Abende pro Woche trainiert, sollte die Zahl nicht dazuschreiben.',
            'Parteipolitik und Religion: Beides ist Ihre Privatsache.',
            'Erfundenes: Eine Nachfrage genügt, und der ganze Lebenslauf steht infrage.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Extremsport sowie politische und religiöse Angaben nennt auch die Karrierebibel unter den Punkten, die besser fehlen. Benachteiligungen wegen Religion oder Weltanschauung will das Allgemeine Gleichbehandlungsgesetz in Deutschland verhindern. Sie müssen dazu nichts angeben.',
          sourceIds: ['kb', 'agg'],
        },
        {
          kind: 'paragraph',
          text: 'Es gibt Ausnahmen: Bei einer Stiftung mit politischem oder kirchlichem Träger kann genau dieses Engagement zur Stelle gehören.',
        },
      ],
    },
    {
      id: 'platz',
      title: 'Wenn der Platz knapp wird',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Streichen Sie von unten nach oben. Zuerst fallen die Interessen weg, dann alte Kurse, dann Details zu Stationen, die mehr als zehn Jahre zurückliegen. Ergebnisse aus den letzten beiden Stellen bleiben stehen.',
        },
      ],
      action: {
        label: 'Mehr über OpenQareer erfahren',
        href: '/de',
        note: 'Auf der Startseite steht, wie aus Ihren Angaben ein Lebenslauf für eine bestimmte Stelle wird.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Wie viele Hobbys gehören in den Lebenslauf?',
      answer:
        'Zwei bis vier. Die Karrierebibel empfiehlt drei bis vier, der österreichische Arbeitsmarktservice hält auch zwei für ausreichend. Eine Zeile pro Hobby genügt.',
    },
    {
      question: 'Wirkt ein Lebenslauf ohne Hobbys unvollständig?',
      answer:
        'Nein. Die Angabe ist freiwillig. Nach Ihren Interessen kann man Sie im Gespräch immer noch fragen.',
    },
    {
      question: 'Darf ich Gaming angeben?',
      answer:
        'Ja, wenn Sie etwas Greifbares nennen können: Sie organisieren Turniere, betreuen einen Server oder entwickeln Spiele. „Computerspiele“ allein hinterlässt oft einen passiven Eindruck.',
    },
    {
      question: 'Gehören Hobbys ins Anschreiben?',
      answer:
        'Nur wenn sie der Grund für Ihre Bewerbung sind. Wer seit Jahren Fahrräder repariert und sich in einer Fahrradwerkstatt bewirbt, darf damit anfangen.',
    },
    {
      question: 'Was gilt für die Schweiz und Österreich?',
      answer:
        'Freiwillig ist die Rubrik auch in Österreich. Für die Schweiz nennt das EU-Portal EURES persönliche Interessen ausdrücklich unter den Angaben im Lebenslauf.',
    },
  ],
  sources: [
    {
      id: 'kompass',
      title: 'Bewerbungskompass 2026',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-22',
    },
    {
      id: 'kb',
      title: 'Hobbys im Lebenslauf',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/hobbys-im-lebenslauf/',
      date: '2026-12-22',
    },
    {
      id: 'ams',
      title: 'Hobbys im Lebenslauf',
      publisher: 'Arbeitsmarktservice Österreich',
      url: 'https://www.ams.at/arbeitsuchende/topicliste/hobbys-lebenslauf',
      date: '2026-12-22',
    },
    {
      id: 'agg',
      title: '§ 1 AGG: Ziel des Gesetzes',
      publisher: 'Bundesministerium der Justiz',
      url: 'https://www.gesetze-im-internet.de/agg/__1.html',
      date: '2026-12-22',
    },
    {
      id: 'eures',
      title: 'Leben und Arbeiten in der Schweiz',
      publisher: 'EURES, Europäische Union',
      url: 'https://eures.europa.eu/living-and-working/living-and-working-conditions/living-and-working-conditions-switzerland_de',
      date: '2026-12-22',
    },
  ],
  related: ['lebenslauf-ats-konform', 'lebenslauf-mit-foto', 'luecke-im-lebenslauf-erklaeren'],
  queries: [
    'lebenslauf hobbys',
    'hobbys im lebenslauf',
    'hobbys und interessen lebenslauf beispiele',
    'hobbys im lebenslauf ja oder nein',
  ],
};
