import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_WECHSELGRUENDE: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'jobwechsel-gruende-im-gespraech',
  title: 'Gründe für den Jobwechsel im Gespräch nennen',
  description:
    'Warum wollen Sie wechseln? Formulierungen für Gehalt, Konflikt, Kündigung und Langeweile, dazu die Fehler, die im Vorstellungsgespräch Misstrauen wecken.',
  h1: 'Gründe für den Jobwechsel im Gespräch nennen',
  crumb: 'Wechselgründe',
  eyebrow: 'Vorstellungsgespräch',
  lead: '„Warum möchten Sie Ihren Arbeitgeber verlassen?“ Dahinter steckt eine einfache Sorge: Geht diese Person bei uns in einem Jahr aus demselben Grund?',
  short: {
    text: 'Nennen Sie einen wahren Grund, der sich mit der neuen Stelle löst, und bleiben Sie bei zwei oder drei Sätzen. Gute Gründe sind eine größere Aufgabe, ein anderes Fachgebiet, fehlende Perspektive oder ein Umzug. Über Vorgesetzte und Kollegen sprechen Sie sachlich oder gar nicht. Wurde Ihnen gekündigt, sagen Sie es kurz und ohne Rechtfertigung. Danach reden Sie über das, was Sie hier vorhaben.',
    table: {
      caption: 'Vom wahren Grund zur Antwort',
      head: ['Eigentlicher Grund', 'So lässt er sich sagen'],
      rows: [
        [
          'Zu wenig Geld',
          '„Meine Aufgaben sind gewachsen, das Gehalt nicht. Ich suche eine Stelle, in der beides zusammenpasst.“',
        ],
        [
          'Kein Aufstieg',
          '„Über mir ist auf Jahre keine Stelle frei. Ich möchte jetzt ein Team führen.“',
        ],
        [
          'Langeweile',
          '„Nach fünf Jahren kenne ich jeden Ablauf. Mich reizt wieder etwas, das ich erst lernen muss.“',
        ],
        [
          'Zu viel Stress',
          '„Wir sind dauerhaft zu zweit für vier Stellen. Ich möchte meine Arbeit wieder gründlich machen.“',
        ],
        [
          'Streit mit der Leitung',
          '„Wir haben verschiedene Vorstellungen davon, wohin sich der Bereich entwickelt.“',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Tarife mit Interviewtraining ansehen',
    href: '/de/tariffs',
    note: 'Die Frage nach dem Wechsel können Sie vorher üben. Interviewtraining gibt es in den kostenpflichtigen Tarifen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'pruefen',
      title: 'Den eigenen Grund prüfen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sie sind mit Ihrem Wunsch nicht allein. In einer Forsa-Umfrage für XING waren Anfang 2026 34 Prozent der Beschäftigten offen für einen neuen Arbeitgeber. Jüngere nannten vor allem das Gehalt und fehlenden Aufstieg, die ältesten Befragten am häufigsten den Stress. Personaler haben jede dieser Antworten schon gehört.',
          sourceIds: ['cio'],
        },
        {
          kind: 'paragraph',
          text: 'Schreiben Sie Ihren Grund zuerst so auf, wie Sie ihn einer Freundin erzählen würden. Dann stellen Sie zwei Fragen: Wird das in der neuen Firma anders sein? Und woran erkennen Sie das? Haben Sie darauf keine Antwort, ist es eine gute Frage für das Gespräch.',
        },
      ],
    },
    {
      id: 'aufbau',
      title: 'Rückblick kurz, Ausblick länger',
      blocks: [
        {
          kind: 'example',
          title: 'Vom Großhandel zum Hersteller',
          text: 'Ich habe bei Brandt & Söhne den Einkauf für Verpackungen aufgebaut und viel gelernt. Inzwischen läuft er, und neue Warengruppen sind nicht geplant.\n\nSie bauen gerade den Einkauf für Elektronik neu auf. Das ist die Phase, die mir am meisten liegt. Deshalb bin ich hier.',
          why: 'Zwei Sätze zurück, drei nach vorn. Der alte Arbeitgeber kommt gut weg, ohne dass es geschönt klingt.',
        },
        {
          kind: 'compare',
          weak: 'Ehrlich gesagt ist die Stimmung bei uns unterirdisch, und mein Chef hat keine Ahnung vom Fach.',
          strong:
            'Bei uns wechselt die Bereichsleitung zum dritten Mal in zwei Jahren. Ich möchte an etwas arbeiten, das länger als ein halbes Jahr gilt.',
        },
        {
          kind: 'paragraph',
          text: 'Beide beschreiben dieselbe Firma. In der zweiten Fassung erfährt man etwas Nachprüfbares, in der ersten nur, dass jemand wütend ist.',
        },
      ],
    },
    {
      id: 'heikel',
      title: 'Heikle Fälle',
      blocks: [
        {
          kind: 'table',
          caption: 'Wenn die Lage komplizierter ist',
          head: ['Fall', 'Antwort'],
          rows: [
            [
              'Betriebsbedingte Kündigung',
              '„Der Standort Celle wird geschlossen, davon sind 80 Stellen betroffen, auch meine.“',
            ],
            [
              'Kündigung in der Probezeit',
              '„Vereinbart war Kundenberatung, gebraucht wurde Kaltakquise. Das haben wir nach drei Monaten beide gesehen.“',
            ],
            [
              'Drei Wechsel in vier Jahren',
              '„Zwei Verträge waren befristet. Jetzt suche ich etwas, das auf Dauer angelegt ist.“',
            ],
            [
              'Noch kein Jahr dabei',
              '„Die Stelle wurde kurz nach meinem Start anders zugeschnitten. Lieber korrigiere ich das jetzt als in zwei Jahren.“',
            ],
            ['Umzug', '„Wir ziehen im Mai nach Rostock, der Mietvertrag ist unterschrieben.“'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Behaupten Sie nichts, was Zeugnis oder Referenz widerlegen. Steht im Arbeitszeugnis ein ungewöhnliches Austrittsdatum, wird jemand danach fragen. Legen Sie sich den Satz dafür vorher zurecht.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Arbeitszeugnis verstehen', href: '/de/blog/arbeitszeugnis-formulierungen' },
          ],
        },
      ],
    },
    {
      id: 'gehalt',
      title: 'Darf man Geld als Grund nennen?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ja, aber nicht als einzigen. Wer nur wegen 300 Euro kommt, geht vermutlich auch für 300 Euro wieder. Verbinden Sie das Gehalt mit der Aufgabe und sprechen Sie zuerst über die Aufgabe.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsverhandlung im neuen Job',
              href: '/de/blog/gehaltsverhandlung-neuer-job',
            },
          ],
        },
      ],
      action: {
        label: 'Stellen suchen, die den Grund lösen',
        href: '/signup',
        note: 'Mehr Verantwortung, anderes Fachgebiet, anderer Ort: Sie vergleichen Stellen mit Ihrer Erfahrung, bevor Sie sich bewerben.',
        signedIn: true,
      },
    },
    {
      id: 'anschreiben',
      title: 'Gehört der Grund ins Anschreiben?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nur wenn er für die Stelle spricht oder eine Frage beantwortet, die der Lebenslauf aufwirft, zum Beispiel einen Umzug. Den Konflikt mit der Leitung lassen Sie weg. In einer laufenden Anstellung schreiben Sie dazu: „Bitte behandeln Sie meine Bewerbung vertraulich.“',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Muss ich sagen, dass mir gekündigt wurde?',
      answer:
        'Auf eine direkte Frage sollten Sie nicht lügen. Von sich aus müssen Sie es nicht im ersten Satz erzählen. Ein Satz zum Anlass und einer dazu, was Sie seitdem tun, genügen.',
    },
    {
      question: 'Was sage ich, wenn mehrere Gründe zusammenkommen?',
      answer:
        'Nehmen Sie den, der am besten zur neuen Stelle passt. Eine lange Liste klingt nach allgemeiner Unzufriedenheit.',
    },
    {
      question: 'Wird mein jetziger Arbeitgeber angerufen?',
      answer:
        'Das sollte niemand ohne Ihr Einverständnis tun. Sagen Sie deutlich, ab wann und bei wem eine Referenz in Ordnung ist.',
    },
    {
      question: 'Ist es verdächtig, wenn ich nur wegen des Homeoffice wechsle?',
      answer:
        'Nein, viele Stellen werben damit. Erklären Sie, wie Sie zu Hause arbeiten und wann Sie ins Büro kommen würden.',
    },
  ],
  sources: [
    {
      id: 'cio',
      title: 'Lust auf Jobwechsel lässt nach (Forsa-Umfrage im Auftrag von XING, Januar 2026)',
      publisher: 'CIO, dpa',
      url: 'https://www.cio.de/article/4127099/lust-auf-jobwechsel-laesst-nach.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'erzaehlen-sie-etwas-ueber-sich',
    'gehaltsverhandlung-neuer-job',
    'arbeitszeugnis-formulierungen',
  ],
  queries: [
    'gründe jobwechsel bewerbungsgespräch',
    'jobwechsel gute gründe',
    'gründe jobwechsel formulierung',
  ],
};
