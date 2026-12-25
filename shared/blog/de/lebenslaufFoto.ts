import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_LEBENSLAUF_FOTO: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'lebenslauf-mit-foto',
  title: 'Lebenslauf mit Foto: Pflicht, Nutzen, Alternativen',
  description:
    'Muss ein Foto in den Lebenslauf? Was in Deutschland gilt, wann das Bild hilft, wann es schadet, welche Größe passt und was von KI-Porträts zu halten ist.',
  h1: 'Lebenslauf mit Foto: Pflicht, Nutzen, Alternativen',
  crumb: 'Lebenslauf mit Foto',
  eyebrow: 'Lebenslauf',
  lead: 'Kaum ein Teil der Bewerbung macht so viel Aufwand und sagt so wenig über die Arbeit aus. Trotzdem fragen sich viele, ob ein Lebenslauf ohne Bild unvollständig wirkt.',
  short: {
    text: 'Ein Foto im Lebenslauf ist in Deutschland freiwillig. Üblich ist es trotzdem noch. Nehmen Sie eins, wenn es aktuell und gut gemacht ist und Sie sich in einem Umfeld bewerben, das darauf Wert legt. Lassen Sie es weg bei internationalen Unternehmen, bei anonymisierten Verfahren und immer dann, wenn Sie nur ein Urlaubsbild oder ein Selfie haben. Kein Foto ist besser als ein schlechtes.',
    table: {
      caption: 'Mit oder ohne Bild',
      head: ['Bewerbung bei', 'Empfehlung'],
      rows: [
        ['Familienbetrieb, Hotel, Bank, Verkauf', 'Gutes Foto schadet selten'],
        ['IT, Start-up, Forschung', 'Meist egal, Platz für Inhalt nutzen'],
        ['Unternehmen in Großbritannien oder den USA', 'Ohne Foto'],
        ['Anzeige bittet um Bewerbung ohne Bild', 'Ohne Foto, ohne Ausnahme'],
        ['Online-Formular ohne Feld für ein Bild', 'Ohne Foto'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Lebenslauf mit Inhalt füllen',
    href: '/signup',
    note: 'Ob mit Bild oder ohne: Entscheidend sind Aufgaben und Ergebnisse. Die arbeiten wir mit Ihnen für die jeweilige Stelle heraus.',
    signedIn: true,
  },
  sections: [
    {
      id: 'recht',
      title: 'Was das Gesetz dazu sagt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ein Gesetz, das Bewerbungsfotos verbietet, gibt es nicht. Das Allgemeine Gleichbehandlungsgesetz verbietet aber, Menschen zum Beispiel wegen ihres Alters, Geschlechts oder ihrer ethnischen Herkunft zu benachteiligen. Ein Bild verrät genau solche Merkmale. Deshalb verlangen viele Arbeitgeber keines mehr.',
          sourceIds: ['agg', 'ba'],
        },
        {
          kind: 'paragraph',
          text: 'Der Bewerbungskompass der Agentur für Arbeit Ahlen-Münster von Mai 2026 fasst die Lage so zusammen: freiwillig, aber weiterhin üblich, und Qualität zählt mehr als das Vorhandensein.',
          sourceIds: ['ba'],
        },
      ],
    },
    {
      id: 'gut',
      title: 'Woran man ein brauchbares Foto erkennt',
      blocks: [
        {
          kind: 'checklist',
          title: 'Vor dem Einfügen',
          items: [
            'Es ist höchstens ein Jahr alt, und Sie sehen heute noch so aus.',
            'Der Hintergrund ist ruhig, das Gesicht scharf und gut beleuchtet.',
            'Die Kleidung passt zu einem normalen Arbeitstag in diesem Beruf.',
            'Sie schauen in die Kamera, freundlich, ohne Pose.',
            'Niemand wurde aus dem Bild herausgeschnitten.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Im Lebenslauf sind etwa 4 mal 6 Zentimeter üblich, meistens oben rechts. Fügen Sie das Bild in den Textfluss ein und nicht in die Kopfzeile, sonst kann es das Auslesen durch Software stören.',
          sourceIds: ['ba', 'kb'],
        },
      ],
    },
    {
      id: 'ki',
      title: 'Bewerbungsfoto aus der KI',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Apps machen aus einem Handybild ein Studioporträt. Der Bewerbungskompass rät davon ab: Die Ergebnisse wirken oft künstlich, und Personalverantwortliche werden misstrauisch. Dazu kommt das Gespräch. Dort sitzt jemand, der anders aussieht als auf dem Bild.',
          sourceIds: ['ba'],
        },
        {
          kind: 'paragraph',
          text: 'Helligkeit und Ausschnitt anzupassen ist unproblematisch. Wer kein Studio bezahlen will, stellt sich vormittags ans Fenster, lehnt das Handy an ein Regal und lässt jemand anderen auslösen.',
        },
      ],
    },
    {
      id: 'ohne',
      title: 'Den Platz ohne Foto nutzen',
      blocks: [
        {
          kind: 'example',
          title: 'Kopf eines Lebenslaufs ohne Bild',
          text: 'Tobias Neumann\nElektroniker für Betriebstechnik, Schwerpunkt Störungssuche\nHagen · 0151 23456789 · tobias.neumann@beispiel.de\n\nSeit 2016 in der Instandhaltung, zuletzt verantwortlich für 14 Pressen im Dreischichtbetrieb. Schaltberechtigung bis 20 kV.',
          why: 'Wo sonst das Bild säße, steht jetzt, wen man vor sich hat. Das beantwortet die erste Frage jedes Lesers.',
        },
        {
          kind: 'compare',
          weak: 'Ein leerer Rahmen mit dem Hinweis „Foto auf Anfrage“.',
          strong: 'Ein Kopfbereich über die volle Breite. Niemand vermisst etwas.',
        },
      ],
      action: {
        label: 'Kurzprofil für den Lebenslauf formulieren',
        href: '/signup',
        note: 'Aus Ihrem bisherigen Lebenslauf entsteht ein kurzer Einstieg, den Sie vor dem Versand ändern können.',
        signedIn: true,
      },
    },
    {
      id: 'versionen',
      title: 'Zwei Fassungen bereithalten',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Speichern Sie den Lebenslauf einmal mit und einmal ohne Bild. So müssen Sie vor einer Bewerbung nichts umbauen. Prüfen Sie bei der Fassung mit Foto die Dateigröße, unkomprimierte Bilder machen aus einem kleinen PDF schnell ein großes.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Lebenslauf, den Software lesen kann',
              href: '/de/blog/lebenslauf-ats-konform',
            },
            { label: 'Lebenslauf auf Englisch', href: '/de/blog/lebenslauf-auf-englisch' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Darf ein Arbeitgeber ein Foto verlangen?',
      answer:
        'Er kann darum bitten, sollte es aber nicht zur Bedingung machen. Wird das Fehlen zum Grund für eine Absage, kann das ein Hinweis auf Benachteiligung sein. Im Streitfall hilft eine Beratungsstelle oder ein Anwalt.',
    },
    { question: 'Schwarzweiß oder Farbe?', answer: 'Beides ist in Ordnung. Farbe ist üblicher.' },
    {
      question: 'Gehört das Foto aufs Deckblatt?',
      answer:
        'Nur wenn Sie eines verwenden, und dann nicht noch einmal im Lebenslauf. Nötig ist ein Deckblatt nicht.',
    },
    {
      question: 'Soll ich mein Profilbild bei LinkedIn oder XING auch weglassen?',
      answer:
        'Das ist eine eigene Entscheidung. In Netzwerken hilft ein Bild, Sie nach einer Begegnung wiederzuerkennen.',
    },
  ],
  sources: [
    {
      id: 'ba',
      title: 'Bewerbungskompass, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
    {
      id: 'agg',
      title: '§ 1 AGG: Ziel des Gesetzes',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__1.html',
      date: '2026-12-21',
    },
    {
      id: 'kb',
      title: 'Bewerbungsfoto',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/bewerbungsfoto/',
      date: '2026-12-21',
    },
  ],
  related: ['lebenslauf-ats-konform', 'lebenslauf-auf-englisch', 'bewerbung-per-email'],
  queries: ['lebenslauf mit foto', 'lebenslauf mit oder ohne foto', 'bewerbungsfoto pflicht'],
};
