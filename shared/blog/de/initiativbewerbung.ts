import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_INITIATIVBEWERBUNG: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'initiativbewerbung',
  title: 'Initiativbewerbung: an wen, womit und wann nachfassen',
  description:
    'So schreiben Sie eine Initiativbewerbung: Unternehmen auswählen, die richtige Person finden, ein Muster für den Mittelstand und der Moment zum Nachfassen.',
  h1: 'Initiativbewerbung: an wen, womit und wann nachfassen',
  crumb: 'Initiativbewerbung',
  eyebrow: 'Bewerbung',
  lead: 'Bei einer Initiativbewerbung gibt es keine Anzeige, die Ihnen sagt, was gebraucht wird. Diese Arbeit übernehmen Sie. Dafür konkurrieren Sie zunächst mit niemandem.',
  short: {
    text: 'Eine Initiativbewerbung lohnt sich, wenn Sie einen konkreten Anlass haben: ein neuer Standort, ein gewonnener Auftrag, eine Abteilung, die wächst. Schreiben Sie der Leitung der Fachabteilung, bei größeren Unternehmen zusätzlich der Personalabteilung. Nennen Sie eine bestimmte Aufgabe, nicht „eine Stelle in Ihrem Haus“. Eine halbe Seite und ein Lebenslauf reichen. Fassen Sie nach zwei bis drei Wochen einmal nach.',
    table: {
      caption: 'Wen Sie anschreiben',
      head: ['Unternehmen', 'Ansprechperson', 'Weg'],
      rows: [
        ['Betrieb bis etwa 50 Leute', 'Inhaberin oder Geschäftsführer', 'Anruf, danach E-Mail'],
        ['Mittelstand', 'Leitung der Abteilung', 'E-Mail, Personalabteilung in Kopie'],
        ['Konzern', 'Personalabteilung oder Talentpool', 'Karriereseite, dazu ein Kontakt im Team'],
        [
          'Öffentlicher Dienst',
          'Stellen werden in der Regel ausgeschrieben',
          'Auf ausgeschriebene Stellen bewerben',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Herausfinden, welche Aufgabe Sie anbieten können',
    href: '/signup',
    note: 'Aus Ihrer Erfahrung leiten wir Rollen ab, die Sie schon heute ausfüllen können. Das ist der Kern einer Initiativbewerbung.',
    signedIn: true,
  },
  sections: [
    {
      id: 'auswahl',
      title: 'Zehn Unternehmen statt hundert',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nicht jede freie Stelle wird ausgeschrieben. Die Bundeszentrale für politische Bildung zählt persönliche Kontakte, Stelleninserate und Initiativbewerbungen zu den wichtigsten Wegen, auf denen Betriebe Leute finden. Auch die Bundesagentur für Arbeit empfiehlt, Personalverantwortliche direkt anzusprechen, wenn gerade nichts offen ist.',
          sourceIds: ['bpb', 'ba'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Regionalzeitung und Webseite: Wer baut, erweitert oder hat einen Preis gewonnen?',
            'Anzeigen für andere Stellen: Sucht ein Betrieb drei Monteure, braucht er bald auch jemanden, der sie einteilt.',
            'Lieferanten und Kunden Ihres jetzigen Arbeitgebers, sofern Ihr Vertrag kein Wettbewerbsverbot enthält.',
            'Unternehmen, bei denen frühere Kollegen arbeiten.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Notieren Sie zu jedem Unternehmen in einem Satz, warum es Sie gerade jetzt brauchen könnte. Fällt Ihnen nichts ein, streichen Sie es von der Liste.',
        },
      ],
    },
    {
      id: 'anruf',
      title: 'Vorher anrufen',
      blocks: [
        {
          kind: 'example',
          title: 'Zwei Minuten am Telefon',
          text: 'Guten Tag, Lena Hartwig. Ich bin Technische Zeichnerin und habe gelesen, dass Sie in Paderborn eine zweite Halle bauen. Wer entscheidet bei Ihnen über die Konstruktion? … Ist es sinnvoll, dass ich ihm meinen Lebenslauf schicke? … Danke, ich beziehe mich dann auf unser Gespräch.',
          why: 'Danach kennen Sie den richtigen Namen, und der erste Satz Ihrer E-Mail steht schon fest.',
        },
        {
          kind: 'paragraph',
          text: 'Hören Sie „Wir stellen dieses Jahr niemanden ein“, haben Sie sich eine Stunde Arbeit gespart. Fragen Sie, wann sich ein neuer Versuch lohnt.',
        },
      ],
    },
    {
      id: 'muster',
      title: 'Muster für die Initiativbewerbung',
      blocks: [
        {
          kind: 'example',
          title: 'An einen Mittelständler',
          text: 'Betreff: Initiativbewerbung Arbeitsvorbereitung, Bezug: Ihre neue Halle\n\nSehr geehrter Herr Tewes,\n\nmit der zweiten Halle verdoppeln Sie Ihre Fläche, so stand es in der Lokalzeitung. Dann müssen Zeichnungen, Material und Maschinenzeiten für zwei Standorte zusammenpassen. Das ist seit sieben Jahren meine Arbeit.\n\nBei einem Metallbauer mit 90 Beschäftigten bereite ich etwa 30 Aufträge im Monat vor. 2025 habe ich dort die Stücklisten vereinheitlicht. Rückfragen aus der Werkstatt sind seitdem selten.\n\nHaben Sie in den nächsten Monaten Bedarf in der Arbeitsvorbereitung? Ich komme gern für eine halbe Stunde vorbei. Mein Lebenslauf ist angehängt.\n\nFreundliche Grüße\nLena Hartwig',
          why: 'Anlass, Aufgabe, Beleg, Frage. Der Empfänger kann mit Ja, Nein oder einem Termin antworten.',
        },
        {
          kind: 'compare',
          weak: 'Hiermit bewerbe ich mich initiativ in Ihrem renommierten Unternehmen und bin für alle Bereiche offen.',
          strong:
            'Ich bewerbe mich für Ihre Arbeitsvorbereitung, weil Sie ab Mai an zwei Standorten fertigen.',
        },
      ],
      action: {
        label: 'Lebenslauf für die Zielrolle aufbauen',
        href: '/signup',
        note: 'Auch ohne Anzeige: Sie wählen eine Rolle, und Ihre passenden Stationen rücken nach vorn.',
        signedIn: true,
      },
    },
    {
      id: 'quereinstieg',
      title: 'Initiativ in einen neuen Beruf',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Für den Quereinstieg ist dieser Weg oft besser als die Bewerbung auf eine Anzeige, weil niemand Sie mit einer Wunschliste vergleicht. Bieten Sie einen kleinen ersten Schritt an, etwa einen Tag zum Kennenlernen, und nennen Sie die Aufgabe, die Sie sofort übernehmen können.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Bewerbung als Quereinsteiger', href: '/de/blog/quereinsteiger-bewerbung' },
          ],
        },
      ],
    },
    {
      id: 'nachfassen',
      title: 'Einmal nachfassen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ohne Bewerbungsschluss bleibt eine Initiativbewerbung leicht liegen. Zwei bis drei Wochen sind ein guter Abstand für eine kurze Rückfrage. Kommt auch darauf nichts, setzen Sie das Unternehmen auf Wiedervorlage in sechs Monaten.',
          sourceIds: ['kb'],
        },
        {
          kind: 'example',
          title: 'Nachricht nach drei Wochen',
          text: 'Guten Tag Herr Tewes, am 12. Januar habe ich Ihnen meinen Lebenslauf für die Arbeitsvorbereitung geschickt. Ist das Thema bei Ihnen für dieses Jahr geplant? Falls nicht, melde ich mich im Herbst noch einmal. Viele Grüße, Lena Hartwig',
          why: 'Eine Frage, die sich in einer Zeile beantworten lässt.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Braucht eine Initiativbewerbung ein Anschreiben?',
      answer:
        'Ja, hier ist es wichtiger als sonst. Ohne Anzeige weiß niemand, wofür Sie sich bewerben, wenn Sie es nicht sagen.',
    },
    {
      question: 'Soll ich eine Gehaltsvorstellung nennen?',
      answer: 'Nein, noch nicht. Sie wissen beide nicht, wie die Stelle aussehen würde.',
    },
    {
      question: 'Kann ich dieselbe Bewerbung an mehrere Unternehmen schicken?',
      answer:
        'Den Teil über Ihre Arbeit ja. Anlass und Aufgabe schreiben Sie jedes Mal neu, das sind zwei bis drei Sätze.',
    },
    {
      question: 'Was passiert mit meinen Unterlagen im Talentpool?',
      answer:
        'Dafür brauchen Unternehmen in der Regel Ihre Einwilligung. Lesen Sie, wie lange gespeichert wird, und widerrufen Sie, wenn Sie nicht mehr suchen.',
    },
  ],
  sources: [
    {
      id: 'bpb',
      title: 'Vermittlungswege und Marktanteile',
      publisher: 'Bundeszentrale für politische Bildung',
      url: 'https://www.bpb.de/themen/arbeit/arbeitsmarktpolitik/317053/vermittlungswege-und-marktanteile/',
      date: '2026-12-21',
    },
    {
      id: 'ba',
      title: 'Job finden',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/bewerbungstraining/job-finden',
      date: '2026-12-21',
    },
    {
      id: 'kb',
      title: 'Initiativbewerbung',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/initiativbewerbung/',
      date: '2026-12-21',
    },
  ],
  related: ['quereinsteiger-bewerbung', 'keine-antwort-auf-bewerbung', 'arbeitsagentur-jobsuche'],
  queries: [
    'initiativbewerbung',
    'initiativbewerbung muster',
    'initiativbewerbung anschreiben',
    'initiativbewerbung quereinsteiger',
  ],
};
