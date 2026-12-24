import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_JOBWECHSEL_MIT_50: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'jobwechsel-mit-50',
  title: 'Jobwechsel mit 50: Chancen, Risiken und die Suche',
  description:
    'Was Sie bei einem Jobwechsel mit 50 aufgeben, wie Sie den Lebenslauf kürzen, Sorgen im Gespräch beantworten und welche Fristen nach einer Absage gelten.',
  h1: 'Jobwechsel mit 50: was dafür spricht und wie Sie suchen',
  crumb: 'Jobwechsel mit 50',
  eyebrow: 'Berufswechsel',
  lead: 'Bis zur Rente sind es mit 50 noch rund 17 Jahre. Das ist lang genug für einen Neuanfang und zu lang, um in einer Stelle zu bleiben, die nicht mehr passt. Rechnen sollten Sie vorher trotzdem.',
  short: {
    text: 'Ein Jobwechsel mit 50 ist realistisch, wenn Sie gezielt suchen und erst kündigen, sobald der neue Vertrag unterschrieben ist. Prüfen Sie vorher, was Sie aufgeben: lange Kündigungsfristen, Kündigungsschutz und vielleicht eine Betriebsrente. In der Bewerbung zeigen Sie die letzten 10 bis 15 Jahre ausführlich und den Rest knapp. Im Gespräch sprechen Sie Gehalt, Einarbeitung und Ihre Pläne von sich aus an.',
    table: {
      caption: 'Was sich mit dem Wechsel ändert',
      head: ['Thema', 'Nach 20 Jahren im Betrieb', 'Am ersten Tag der neuen Stelle'],
      rows: [
        ['Kündigungsfrist des Arbeitgebers', '7 Monate', '2 Wochen in einer Probezeit'],
        ['Kündigungsschutzgesetz', 'Gilt, außer im Kleinbetrieb', 'Frühestens nach 6 Monaten'],
        ['Arbeitslosengeld mit 50', 'Bis zu 15 Monate', 'Bis zu 15 Monate'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Rollen finden, die zu Ihrer Erfahrung passen',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf und zeigt passende Rollen, auch in verwandten Berufen, dazu offene Stellen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'chancen',
      title: 'Wie stehen die Chancen?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ältere Beschäftigte sind in Deutschland längst keine Ausnahme mehr. 2025 waren 75,3 Prozent der 55- bis 64-Jährigen erwerbstätig, zehn Jahre zuvor 66,2 Prozent. Das sagt allerdings nur, dass viele arbeiten, und nichts darüber, wie leicht sie eine neue Stelle finden.',
          sourceIds: ['destatis'],
        },
        {
          kind: 'paragraph',
          text: 'Einen Hinweis gibt eine Befragung kleiner und mittlerer Chemiebetriebe. Von denen, die 2021 eingestellt haben, nahmen 58 Prozent auch jemanden über 50; in der Befragung von 2016 waren es 44 Prozent. Betriebe, die ältere Bewerber ablehnten, nannten vor allem die Qualifikation. Knapp die Hälfte sprach von unpassenden Gehaltsvorstellungen. Für andere Branchen gelten diese Zahlen nicht.',
          sourceIds: ['iab'],
        },
        {
          kind: 'paragraph',
          text: 'Mit beiden Gründen können Sie arbeiten. Bewerben Sie sich dort, wo Sie die Hauptaufgabe belegen können, und klären Sie das Gehalt früh.',
        },
      ],
    },
    {
      id: 'rechnen',
      title: 'Was Sie vor der Kündigung klären',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Kündigungsfrist: Für Sie gelten gesetzlich vier Wochen zum 15. oder zum Monatsende. Vertrag oder Tarifvertrag können mehr verlangen.',
            'Probezeit: Fragen Sie, ob der neue Arbeitgeber sie verkürzt oder darauf verzichtet. Der gesetzliche Kündigungsschutz beginnt trotzdem erst nach sechs Monaten, wenn nichts anderes vereinbart ist.',
            'Betriebsrente: Lassen Sie sich schriftlich geben, was bei einem Austritt bleibt.',
            'Sonderzahlungen: Prüfen Sie, ob Sie Weihnachtsgeld oder Bonus bei einer Kündigung zurückzahlen müssen.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Die lange Kündigungsfrist des Arbeitgebers wächst mit den Jahren im Betrieb: ein Monat nach zwei Jahren, sieben Monate nach zwanzig. Beim neuen Arbeitgeber beginnt diese Zählung von vorn. Verhandeln Sie deshalb eine längere Frist in den Vertrag, wenn Ihnen Sicherheit wichtig ist. Sie bindet dann meistens beide Seiten.',
          sourceIds: ['bgb', 'kschg'],
        },
        {
          kind: 'paragraph',
          text: 'Bei der Rente gilt: Wer 1964 oder später geboren ist, erreicht die Regelaltersgrenze mit 67. Mit 35 Versicherungsjahren ist eine Rente ab 63 möglich, dann mit Abschlägen.',
          sourceIds: ['sgb6'],
        },
        {
          kind: 'paragraph',
          text: 'Falls es schiefgeht: Mit 50 bekommen Sie bis zu 15 Monate Arbeitslosengeld, wenn Sie in den letzten fünf Jahren mindestens 30 Monate versichert waren. Mit 55 und 36 Monaten sind es 18, mit 58 und 48 Monaten 24.',
          sourceIds: ['sgb3'],
        },
      ],
    },
    {
      id: 'unterlagen',
      title: 'Lebenslauf: weniger Jahre, mehr Belege',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Beschreiben Sie die letzten 10 bis 15 Jahre mit Aufgaben und Ergebnissen. Ältere Stationen bekommen eine Zeile mit Zeitraum, Firma und Titel. Ihr Geburtsdatum müssen Sie nicht angeben. Es wegzulassen und zugleich ein Abschlussjahr 1997 zu nennen, bringt allerdings wenig.',
        },
        {
          kind: 'compare',
          weak: 'Über 25 Jahre Erfahrung im Vertrieb, belastbar und lernbereit.',
          strong:
            'Vertriebsleiterin für Verpackungsmaschinen. Betreut 60 Bestandskunden, hat 2025 das CRM auf HubSpot umgestellt und zwei Nachfolger eingearbeitet.',
        },
        {
          kind: 'paragraph',
          text: 'Die starke Fassung beantwortet die Frage nach der Lernbereitschaft, ohne das Wort zu benutzen. Ein Systemwechsel aus dem letzten Jahr zählt dafür mehr als eine Seminarliste.',
        },
      ],
      action: {
        label: 'Lebenslauf für eine Stelle zuschneiden',
        href: '/signup',
        note: 'Aus Ihren bestätigten Stationen entsteht eine Fassung, die mit dem beginnt, was die Stelle verlangt.',
        signedIn: true,
      },
    },
    {
      id: 'gespraech',
      title: 'Drei Sorgen, die im Gespräch mitschwingen',
      blocks: [
        {
          kind: 'table',
          caption: 'Was selten direkt gefragt wird',
          head: ['Sorge', 'Ihr Satz'],
          rows: [
            [
              'Zu teuer',
              'Ich kenne die Spanne für diese Aufgabe, und sie passt für mich. Wichtiger als der frühere Titel ist mir das Gebiet.',
            ],
            [
              'Überqualifiziert',
              'Ich habe acht Jahre lang geführt und möchte wieder selbst an Projekten arbeiten. Das ist eine bewusste Entscheidung.',
            ],
            [
              'Bald weg',
              'Ich plane, noch mindestens zehn Jahre zu arbeiten, und suche dafür eine Stelle, in der ich bleiben kann.',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Nehmen Sie nur Sätze, die auf Sie zutreffen. Wer die niedrigere Stelle eigentlich als Übergang sieht, sollte nichts anderes versprechen.',
        },
        {
          kind: 'paragraph',
          text: 'Suchen Sie außerdem dort, wo man Sie kennt. Schreiben Sie früheren Kollegen, Kunden und Lieferanten, welche Aufgabe Sie suchen. „Ich bin offen für alles“ kann niemand weitergeben, „Einkaufsleitung im Raum Ulm“ schon.',
        },
      ],
    },
    {
      id: 'absage',
      title: 'Absage wegen des Alters: Rechte und Fristen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Das Allgemeine Gleichbehandlungsgesetz schützt auch vor Benachteiligung wegen des Alters. Sucht eine Anzeige Verstärkung für „ein junges, dynamisches Team“, kann das ein Hinweis auf Diskriminierung sein. Können Sie Indizien beweisen, muss der Arbeitgeber zeigen, dass das Alter keine Rolle spielte. In manchen Fällen erlaubt das Gesetz Altersgrenzen.',
          sourceIds: ['agg22', 'ads'],
        },
        {
          kind: 'paragraph',
          text: 'Eine Entschädigung müssen Sie innerhalb von zwei Monaten nach Zugang der Absage schriftlich verlangen, sofern kein Tarifvertrag etwas anderes regelt. Wären Sie auch ohne Benachteiligung nicht eingestellt worden, sind höchstens drei Monatsgehälter möglich. Bewahren Sie Anzeige und Absage auf und holen Sie sich früh Rat, zum Beispiel bei der Antidiskriminierungsstelle des Bundes.',
          sourceIds: ['agg15'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Ist ein Jobwechsel mit 55 noch sinnvoll?',
      answer:
        'Das kann er sein, denn bis zur Regelaltersgrenze bleiben etwa zwölf Jahre. Rechnen Sie Betriebsrente und Kündigungsschutz besonders genau, weil hier oft mehr auf dem Spiel steht als mit 40.',
    },
    {
      question: 'Muss ich mein Alter in der Bewerbung nennen?',
      answer: 'Nein. Viele tun es trotzdem, vorgeschrieben ist es nicht.',
    },
    {
      question: 'Soll ich weniger Gehalt akzeptieren?',
      answer:
        'Nur wenn die Aufgabe kleiner ist oder Sie etwas anderes dafür bekommen, etwa weniger Stunden oder einen kürzeren Weg. Orientieren Sie sich an der Spanne für die Stelle und lassen Sie Ihr altes Gehalt beiseite.',
    },
    {
      question: 'Wer berät mich kostenlos?',
      answer:
        'Die Berufsberatung im Erwerbsleben der Agentur für Arbeit berät auch Menschen, die noch eine Stelle haben.',
    },
  ],
  sources: [
    {
      id: 'destatis',
      title: 'Immer mehr ältere Menschen erwerbstätig',
      publisher: 'Statistisches Bundesamt',
      url: 'https://www.destatis.de/Europa/DE/Thema/Bevoelkerung-Arbeit-Soziales/Arbeitsmarkt/Arbeiten_Rente.html',
      date: '2026-12-21',
    },
    {
      id: 'iab',
      title: 'IAB-Forschungsbericht 11/2024: Alternde Belegschaften in der Chemieindustrie',
      publisher: 'Institut für Arbeitsmarkt- und Berufsforschung',
      url: 'https://doku.iab.de/forschungsbericht/2024/fb1124.pdf',
      date: '2026-12-21',
    },
    {
      id: 'bgb',
      title: '§ 622 BGB: Kündigungsfristen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__622.html',
      date: '2026-12-21',
    },
    {
      id: 'kschg',
      title: '§ 1 Kündigungsschutzgesetz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/kschg/__1.html',
      date: '2026-12-21',
    },
    {
      id: 'sgb3',
      title: '§ 147 SGB III: Dauer des Arbeitslosengeldes',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__147.html',
      date: '2026-12-21',
    },
    {
      id: 'sgb6',
      title: '§ 36 SGB VI: Altersrente für langjährig Versicherte',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_6/__36.html',
      date: '2026-12-21',
    },
    {
      id: 'agg15',
      title: '§ 15 AGG: Entschädigung und Schadensersatz',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__15.html',
      date: '2026-12-21',
    },
    {
      id: 'agg22',
      title: '§ 22 AGG: Beweislast',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__22.html',
      date: '2026-12-21',
    },
    {
      id: 'ads',
      title: 'Diskriminierungsmerkmal Alter',
      publisher: 'Antidiskriminierungsstelle des Bundes',
      url: 'https://www.antidiskriminierungsstelle.gov.de/DE/ueber-diskriminierung/diskriminierungsmerkmale/alter/alter-node.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'quereinsteiger-bewerbung',
    'gehaltsvorstellung-in-der-bewerbung',
    'keine-antwort-auf-bewerbung',
  ],
  queries: ['jobwechsel mit 50', 'jobwechsel mit 55', 'jobsuche ab 50 plus', 'jobwechsel mit 40'],
};
