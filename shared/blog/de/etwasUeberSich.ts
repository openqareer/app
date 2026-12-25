import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ETWAS_UEBER_SICH: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'erzaehlen-sie-etwas-ueber-sich',
  title: '„Erzählen Sie etwas über sich“: Aufbau und Beispiele',
  description:
    'So antworten Sie im Vorstellungsgespräch auf „Erzählen Sie etwas über sich“: Aufbau in drei Teilen, drei Beispielantworten, richtige Länge und Rückfragen.',
  h1: '„Erzählen Sie etwas über sich“: Aufbau und Beispiele',
  crumb: 'Etwas über sich erzählen',
  eyebrow: 'Vorstellungsgespräch',
  lead: 'Die Frage klingt nach Plauderei und ist meistens die erste ernste. Was Sie jetzt erwähnen, danach wird gleich gefragt. Sie bestimmen also mit, worüber die nächste halbe Stunde gesprochen wird.',
  short: {
    text: 'Antworten Sie in zwei bis drei Minuten und in drei Teilen: was Sie heute tun, welche zwei Erfahrungen zu dieser Stelle passen und warum Sie hier sitzen. Beginnen Sie mit der Gegenwart, nicht mit der Schulzeit. Den Lebenslauf kennt Ihr Gegenüber schon. Privates lassen Sie weg, außer es hat mit der Arbeit zu tun. Hören Sie nach dem letzten Teil auf und überlassen Sie dem Gegenüber die nächste Frage.',
    table: {
      caption: 'Aufbau mit Zeitplan',
      head: ['Teil', 'Inhalt', 'Dauer'],
      rows: [
        ['Heute', 'Beruf, Aufgabe, Größe des Bereichs', '30 Sekunden'],
        ['Bisher', 'Zwei Erfahrungen mit Ergebnis, passend zur Stelle', '60 bis 90 Sekunden'],
        ['Hier', 'Warum diese Aufgabe, warum jetzt', '30 Sekunden'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Tarife mit Interviewtraining ansehen',
    href: '/de/tariffs',
    note: 'Im Training üben Sie Antworten für eine bestimmte Stelle. Es gehört zu den kostenpflichtigen Tarifen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'vorbereiten',
      title: 'Aus der Anzeige zur Antwort',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die bekannteste Gliederung im deutschsprachigen Raum heißt „Ich bin, ich kann, ich will“. Sie funktioniert, solange der mittlere Teil zur Stelle passt. Schreiben Sie ihn deshalb für jedes Gespräch neu, Anfang und Schluss können bleiben.',
          sourceIds: ['rh', 'step'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Markieren Sie in der Anzeige die zwei wichtigsten Aufgaben.',
            'Suchen Sie zu jeder ein Erlebnis aus Ihrem Berufsleben, das höchstens fünf Jahre her ist.',
            'Notieren Sie dazu je drei Stichwörter: Lage, Ihr Beitrag, Ergebnis.',
            'Sprechen Sie frei anhand der Stichwörter und nehmen Sie sich mit dem Handy auf.',
            'Kürzen Sie, bis Sie unter drei Minuten bleiben.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Bei der Länge sind sich die Ratgeber nicht einig: Robert Half nennt höchstens zwei bis drei Minuten, Stepstone und Karrierebibel drei bis fünf. Mit der kürzeren Fassung fahren Sie sicherer. Wer mehr wissen will, fragt nach.',
          sourceIds: ['rh', 'step', 'kb'],
        },
      ],
    },
    {
      id: 'beispiele',
      title: 'Drei Beispielantworten',
      blocks: [
        {
          kind: 'example',
          title: 'Mit Berufserfahrung: Projektleiterin im Anlagenbau',
          text: 'Ich leite seit sechs Jahren Projekte im Anlagenbau, zurzeit drei gleichzeitig mit zusammen vier Millionen Euro Budget.\n\nZwei Dinge passen zu Ihrer Stelle. Ich arbeite viel mit Kunden im Ausland: Das letzte Projekt stand in Polen, und wir haben es trotz Lieferproblemen zum vereinbarten Termin übergeben. Und ich habe bei uns die gemeinsame Terminplanung mit dem Einkauf eingeführt, seitdem erfahren wir von Verzögerungen Wochen früher.\n\nIn Ihrer Anzeige steht, dass Sie das Servicegeschäft in Osteuropa aufbauen. Das ist der Teil meiner Arbeit, den ich gern zu meiner Hauptaufgabe machen würde.',
          why: 'Jeder Satz lädt zu einer Rückfrage ein, auf die sie vorbereitet ist.',
        },
        {
          kind: 'example',
          title: 'Berufseinstieg: Kaufmann für Büromanagement',
          text: 'Ich habe im Sommer meine Ausbildung bei einem Sanitärgroßhandel abgeschlossen. Am längsten war ich im Kundenservice, dort habe ich am Ende selbstständig Reklamationen bearbeitet, etwa 15 am Tag.\n\nIm letzten Jahr habe ich zusätzlich die Ablage auf digitale Belege umgestellt. Dabei habe ich gemerkt, dass mir Abläufe mehr liegen als Verkauf.\n\nSie suchen jemanden für die Auftragsabwicklung. Darin steckt beides: Kontakt mit Kunden und ein Ablauf, der stimmen muss.',
          why: 'Wenig Erfahrung, aber eine nachvollziehbare Richtung.',
        },
        {
          kind: 'example',
          title: 'Nach einer Pause: Buchhalterin',
          text: 'Ich bin Bilanzbuchhalterin und habe elf Jahre in einer Steuerkanzlei gearbeitet, zuletzt mit 40 eigenen Mandanten. Danach habe ich zwei Jahre meinen Vater gepflegt. Diese Aufgabe ist abgeschlossen.\n\nSeit September habe ich mein Wissen in einem Kurs zur E-Rechnung aufgefrischt. Jetzt möchte ich in ein Unternehmen wechseln, weil ich den Abschluss gern von Anfang bis Ende begleite.',
          why: 'Die Pause bekommt zwei Sätze. Danach geht es wieder um die Arbeit.',
        },
      ],
    },
    {
      id: 'fehler',
      title: 'Was die Antwort schwach macht',
      blocks: [
        {
          kind: 'compare',
          weak: 'Also, geboren bin ich in Fulda, dort habe ich auch Abitur gemacht, dann war ich beim Zivildienst und danach …',
          strong:
            'Ich bin Bauingenieur und plane seit neun Jahren Brückensanierungen, im Moment zwei für die Stadt Kassel.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Eigenschaften ohne Beleg. Statt „belastbar“ erzählen Sie von der Woche, in der es darauf ankam.',
            'Auswendig gelernte Sätze. Sie klingen vorgelesen, und bei einer Zwischenfrage verlieren Sie den Faden.',
            'Kritik am letzten Arbeitgeber gleich zu Beginn.',
            'Familienstand, Kinderwunsch, Religion. Danach darf in aller Regel nicht gefragt werden, also müssen Sie es auch nicht anbieten.',
          ],
        },
      ],
    },
    {
      id: 'rueckfragen',
      title: 'Die drei wahrscheinlichsten Rückfragen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Rechnen Sie mit „Wie genau haben Sie das gemacht?“, „Warum wollen Sie dort weg?“ und „Was reizt Sie an uns?“. Bereiten Sie auf jede eine Antwort von etwa einer Minute vor. Bei einem Ergebnis im Team sagen Sie, was davon Ihr Teil war.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gründe für den Jobwechsel nennen',
              href: '/de/blog/jobwechsel-gruende-im-gespraech',
            },
            {
              label: 'Lücke im Lebenslauf erklären',
              href: '/de/blog/luecke-im-lebenslauf-erklaeren',
            },
          ],
        },
      ],
      action: {
        label: 'Stelle und Lebenslauf vergleichen',
        href: '/signup',
        note: 'Der Vergleich zeigt, welche Anforderungen Sie belegen können. Daraus wird der mittlere Teil Ihrer Antwort.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Darf ich Notizen benutzen?',
      answer:
        'Ein Blatt mit Stichwörtern stört niemanden, auch nicht im Videogespräch. Ablesen sollten Sie nicht.',
    },
    {
      question: 'Soll ich Hobbys erwähnen?',
      answer:
        'Nur wenn sie etwas über die Arbeit aussagen, zum Beispiel ein Ehrenamt mit Verantwortung für Geld oder Menschen.',
    },
    {
      question: 'Was sage ich, wenn mehrere Leute im Raum sitzen?',
      answer:
        'Dieselbe Antwort. Schauen Sie zuerst die Person an, die gefragt hat, und beziehen Sie dann die anderen ein.',
    },
    {
      question: 'Und wenn ich auf Englisch antworten soll?',
      answer:
        'Der Aufbau bleibt gleich. Üben Sie vor allem den ersten Satz und die Namen Ihrer Aufgaben, daran bleibt man am ehesten hängen.',
    },
  ],
  sources: [
    {
      id: 'rh',
      title: 'Selbstpräsentation im Vorstellungsgespräch',
      publisher: 'Robert Half',
      url: 'https://www.roberthalf.com/de/de/insights/bewerbungs-tipps/selbstpraesentation-vorstellungsgespraech',
      date: '2026-12-21',
    },
    {
      id: 'step',
      title: 'Selbstpräsentation im Vorstellungsgespräch',
      publisher: 'Stepstone',
      url: 'https://www.stepstone.de/magazin/artikel/selbstpraesentation-im-vorstellungsgespraech',
      date: '2026-12-21',
    },
    {
      id: 'kb',
      title: 'Erzählen Sie etwas über sich: Beispiele und Tipps',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/erzaehlen-sie-etwas-ueber-sich/',
      date: '2026-12-21',
    },
  ],
  related: [
    'jobwechsel-gruende-im-gespraech',
    'gehaltsverhandlung-neuer-job',
    'luecke-im-lebenslauf-erklaeren',
  ],
  queries: [
    'erzählen sie etwas über sich',
    'erzählen sie etwas über sich vorstellungsgespräch antwort',
    'selbstpräsentation vorstellungsgespräch',
  ],
};
