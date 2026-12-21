import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_BEWERBUNG_MIT_KI: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'bewerbung-mit-ki-schreiben',
  title: 'Bewerbung mit KI schreiben: erlaubt, sinnvoll, riskant?',
  description:
    'Was KI bei der Bewerbung gut kann und was Sie selbst schreiben sollten: Umfragen aus 2026, eine Anweisung zum Kopieren, Datenschutz und Prüfung vor dem Senden.',
  h1: 'Bewerbung mit KI schreiben: erlaubt, sinnvoll, riskant?',
  crumb: 'Bewerbung mit KI',
  eyebrow: 'Bewerbung',
  lead: 'Ein Anschreiben aus dem Chatbot ist in einer Minute fertig. Genau deshalb liegen davon inzwischen viele im Postfach der Personalabteilung, und sie ähneln sich.',
  short: {
    text: 'Sie dürfen Ihre Bewerbung mit KI schreiben, solange alle Angaben stimmen und die Anzeige es nicht ausschließt. Gut ist KI beim Ordnen, Kürzen und Korrigieren. Beispiele, Zahlen und Ihr Grund für die Bewerbung müssen von Ihnen kommen. Riskant wird ein Text, den Sie ungeprüft senden: In einer Indeed-Umfrage von 2026 gaben 41 Prozent der Personalverantwortlichen an, offensichtlich mit KI erstellte Bewerbungen auszusortieren.',
    table: {
      caption: 'Was Sie der KI überlassen können',
      head: ['Aufgabe', 'KI?', 'Warum'],
      rows: [
        ['Anforderungen aus der Anzeige herausziehen', 'Ja', 'Spart Zeit und ist leicht zu prüfen'],
        ['Text kürzen, Fehler korrigieren', 'Ja', 'Der Inhalt bleibt Ihrer'],
        [
          'Erste Fassung aus Ihren Stichpunkten',
          'Ja, danach umschreiben',
          'Der Ton ist noch austauschbar',
        ],
        ['Beispiele und Zahlen', 'Nein', 'Die KI kennt sie nicht und erfindet womöglich welche'],
        ['Warum Sie dort arbeiten möchten', 'Nein', 'Danach fragt man Sie im Gespräch'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Anschreiben aus eigenen Fakten erstellen',
    href: '/signup',
    note: 'Der Dienst nutzt bestätigte Angaben aus Ihrem Lebenslauf und erfindet keine Erfahrung. Sie prüfen den Text und senden selbst.',
    signedIn: true,
  },
  sections: [
    {
      id: 'reaktion',
      title: 'Wie Arbeitgeber darauf reagieren',
      blocks: [
        {
          kind: 'paragraph',
          text: 'KI in der Bewerbung ist normal geworden. In einer Statista-Umfrage hatten 58 Prozent der Menschen, die sich in den letzten zwei Jahren beworben haben, KI benutzt, am häufigsten für das Anschreiben. Nur 32 Prozent glauben, dass Arbeitgeber das gutheißen.',
          sourceIds: ['statista'],
        },
        {
          kind: 'paragraph',
          text: 'Indeed ließ 2026 die Gegenseite befragen, 300 Personalverantwortliche. Sie schätzen, dass ein Drittel der Bewerbungen mit KI entstanden ist. Mehr als ein Drittel nimmt sich für eine Bewerbung weniger als eine Minute Zeit. Ob ein Text wirklich von einer KI stammt, lässt sich so schnell kaum feststellen. Aussortiert wird, was danach klingt.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'Umgekehrt setzen auch Unternehmen KI ein, bisher aber wenige: 12 Prozent im Recruiting insgesamt und 6 Prozent bei der ersten Vorauswahl, so eine repräsentative Bitkom-Befragung unter 602 Unternehmen. Am anderen Ende sitzt also meistens ein Mensch.',
          sourceIds: ['bitkom'],
        },
      ],
    },
    {
      id: 'anleitung',
      title: 'So arbeiten Sie mit der KI',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Schreiben Sie zuerst fünf Stichpunkte ohne KI: drei passende Aufgaben, ein Ergebnis mit Zahl, ein Grund für diesen Arbeitgeber.',
            'Ersetzen Sie Name, Adresse, Telefonnummer und die Namen Ihrer Arbeitgeber durch Platzhalter.',
            'Geben Sie Anzeige und Stichpunkte ein und verbieten Sie Ergänzungen.',
            'Lassen Sie sich sagen, welche Anforderungen Ihre Stichpunkte nicht abdecken.',
            'Schreiben Sie den ersten Absatz selbst neu und streichen Sie, was auch in jeder anderen Bewerbung stehen könnte.',
          ],
        },
        {
          kind: 'example',
          title: 'Anweisung zum Kopieren',
          text: 'Schreibe ein Anschreiben mit höchstens 200 Wörtern für die Stelle unten. Verwende nur meine Stichpunkte. Ergänze keine Erfahrung, keine Zahlen und keine Eigenschaften. Wenn für eine Anforderung etwas fehlt, schreibe [FEHLT: …]. Kurze Sätze, keine Superlative, kein Lob für das Unternehmen.\n\nMeine Stichpunkte: …\nStellenanzeige: …',
          why: 'Das Wort [FEHLT] zeigt Ihnen die Lücken. Ohne diese Vorgabe füllt die KI sie mit einer passenden Behauptung.',
        },
      ],
      action: {
        label: 'Eigene Fakten mit der Stelle abgleichen',
        href: '/signup',
        note: 'Sie sehen, welche Anforderungen Ihr Lebenslauf belegt und welche nicht.',
        signedIn: true,
      },
    },
    {
      id: 'erkennbar',
      title: 'Woran man einen KI-Text erkennt',
      blocks: [
        {
          kind: 'compare',
          weak: 'Mit großer Begeisterung habe ich Ihre Stellenausschreibung gelesen. Ihre innovative Unternehmenskultur und mein ausgeprägtes Organisationstalent bilden die ideale Grundlage für eine erfolgreiche Zusammenarbeit.',
          strong:
            'Sie suchen jemanden, der den Einkauf für drei Standorte zusammenführt. Das habe ich 2024 bei einem Maschinenbauer gemacht: aus 210 Lieferanten wurden 140, die Bestellungen laufen seither über ein System.',
        },
        {
          kind: 'checklist',
          title: 'Vor dem Senden prüfen',
          items: [
            'Jede Zahl können Sie im Gespräch erklären;',
            'jede genannte Software haben Sie wirklich benutzt;',
            'Firmenname, Ansprechperson und Stellentitel stimmen;',
            'kein Platzhalter ist stehen geblieben;',
            'im ersten Absatz steht etwas, das nur auf diese Stelle passt;',
            'Sie würden den Text laut vorlesen, ohne zu stolpern.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Verlassen Sie sich nicht auf Programme, die KI-Texte „erkennen“ oder „vermenschlichen“ sollen. Eine Stelle, an der nur Sie gewesen sein können, hilft mehr.',
        },
      ],
    },
    {
      id: 'datenschutz',
      title: 'Welche Daten nicht in den Chat gehören',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Der Bewerbungskompass der Agentur für Arbeit Ahlen-Münster empfiehlt Platzhalter für Kontaktdaten und rät davon ab, Ausweise oder andere sensible Nachweise hochzuladen. Setzen Sie die echten Daten erst in Ihrem eigenen Dokument ein.',
          sourceIds: ['kompass'],
        },
        {
          kind: 'paragraph',
          text: 'Bei ChatGPT ist in den Tarifen Free, Plus und Pro voreingestellt, dass Ihre Eingaben zum Training verwendet werden können. Abschalten lässt es sich in den Einstellungen unter „Data controls“. Betriebsgeheimnisse Ihres Arbeitgebers, etwa Umsätze oder Kundennamen, geben Sie auch dann nicht ein.',
          sourceIds: ['openai'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Muss ich angeben, dass ich KI benutzt habe?',
      answer:
        'Eine allgemeine Pflicht dazu haben wir nicht gefunden. Steht in der Anzeige oder im Formular eine Vorgabe, halten Sie sich daran. Werden Sie gefragt, antworten Sie ehrlich.',
    },
    {
      question: 'Kann die KI auch den Lebenslauf schreiben?',
      answer:
        'Formulieren und kürzen ja. Daten, Titel und Abschlüsse prüfen Sie Zeile für Zeile, denn falsche Angaben können Sie später die Stelle kosten.',
    },
    {
      question: 'Welche KI eignet sich für Bewerbungen?',
      answer:
        'Die Anweisung und Ihre Stichpunkte machen mehr aus als das Programm. Achten Sie darauf, ob sich das Training mit Ihren Daten abschalten lässt.',
    },
    {
      question: 'Darf ich ein Bewerbungsfoto mit KI bearbeiten?',
      answer:
        'Der Bewerbungskompass rät davon ab, weil solche Bilder oft unnatürlich wirken. Ein schlichtes echtes Foto oder gar keines ist besser.',
    },
  ],
  sources: [
    {
      id: 'statista',
      title: 'Grauzone KI-Bewerbung',
      publisher: 'Statista',
      url: 'https://de.statista.com/presse/p/grauzone_ki_bewerbung/',
      date: '2026-02-10',
    },
    {
      id: 'indeed',
      title: 'KI im Recruiting: Wie HR-Abteilungen auf steigende Bewerbungszahlen reagieren',
      publisher: 'Indeed',
      url: 'https://de.indeed.com/news/releases/ki-im-recruiting-wie-hr-abteilungen-auf-steigende-bewerbungszahlen-reagieren',
      date: '2026-10-14',
    },
    {
      id: 'bitkom',
      title: 'Führt künftig KI Bewerbungsgespräche?',
      publisher: 'Bitkom',
      url: 'https://www.bitkom.org/Presse/Presseinformation/Fuehrt-kuenftig-KI-Bewerbungsgespraech',
      date: '2026-09-28',
    },
    {
      id: 'kompass',
      title: 'Bewerbungskompass für Arbeitsstellen, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
    {
      id: 'openai',
      title: 'Data Controls in ChatGPT',
      publisher: 'OpenAI Help Center',
      url: 'https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt',
      date: '2026-12-21',
    },
  ],
  related: ['bewerbung-ohne-anschreiben', 'lebenslauf-ats-konform', 'quereinsteiger-bewerbung'],
  queries: [
    'bewerbung mit ki schreiben',
    'ki bewerbungsschreiben',
    'bewerbung mit ki erstellen',
    'bewerbung schreiben lassen ki',
  ],
};
