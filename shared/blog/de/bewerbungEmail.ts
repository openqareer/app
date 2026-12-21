import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_BEWERBUNG_EMAIL: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'bewerbung-per-email',
  title: 'Bewerbung per E-Mail: Betreff, Text und Anhang',
  description:
    'So verschicken Sie eine Bewerbung per E-Mail: Betreff mit Kennziffer, kurzer Text zum Kopieren, ein PDF unter 5 MB und die Kontrolle vor dem Absenden.',
  h1: 'Bewerbung per E-Mail: Betreff, Text und Anhang',
  crumb: 'Bewerbung per E-Mail',
  eyebrow: 'Bewerbung',
  lead: 'In kleineren Betrieben landet Ihre E-Mail oft direkt bei der Person, die entscheidet. Sie sieht zuerst Absender und Betreff, dann drei Zeilen Vorschau.',
  short: {
    text: 'Schreiben Sie in den Betreff „Bewerbung als“, die genaue Bezeichnung aus der Anzeige, die Kennziffer und Ihren Namen. In die E-Mail gehören vier bis sieben Zeilen, das ausführliche Anschreiben kommt in den Anhang. Fassen Sie alles in einem PDF zusammen und bleiben Sie unter 5 MB, wenn die Anzeige nichts anderes sagt. Die Adresse des Empfängers tragen Sie erst ein, wenn alles geprüft ist.',
    table: {
      caption: 'Die Teile der E-Mail',
      head: ['Teil', 'So', 'Lieber nicht'],
      rows: [
        ['Absender', 'vorname.nachname@…', 'Spitzname, Adresse des Arbeitgebers'],
        ['Betreff', 'Bewerbung als Mechatronikerin, Kennziffer 4471, Jana Wolf', 'Bewerbung'],
        ['Text', 'Vier bis sieben Zeilen mit Anrede', 'Leer oder das ganze Anschreiben doppelt'],
        ['Anhang', 'Bewerbung_Jana_Wolf.pdf', 'Scan_0012.jpg und sechs weitere Dateien'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Unterlagen für den Anhang erstellen',
    href: '/signup',
    note: 'Lebenslauf und Anschreiben entstehen passend zur Anzeige. Die E-Mail schicken Sie von Ihrer eigenen Adresse.',
    signedIn: true,
  },
  sections: [
    {
      id: 'text',
      title: 'Text zum Anpassen',
      blocks: [
        {
          kind: 'example',
          title: 'E-Mail mit Anschreiben im PDF',
          text: 'Betreff: Bewerbung als Mechatronikerin, Kennziffer 4471, Jana Wolf\n\nSehr geehrter Herr Aydin,\n\nim Anhang finden Sie meine Bewerbung für Ihre Werkstatt in Bielefeld. Ich warte seit fünf Jahren Verpackungsanlagen und kenne die Steuerung, die Sie in der Anzeige nennen.\n\nAnfangen könnte ich zum 1. April. Sie erreichen mich am besten nach 16 Uhr.\n\nFreundliche Grüße\nJana Wolf\n0170 5550123',
          why: 'Schon die Vorschau zeigt Stelle, Ort und Berufserfahrung.',
        },
        {
          kind: 'compare',
          weak: 'Anbei meine Unterlagen. MfG',
          strong: 'Im Anhang finden Sie meine Bewerbung für Ihre Werkstatt in Bielefeld.',
        },
        {
          kind: 'paragraph',
          text: 'Verlangt die Anzeige kein Anschreiben, darf die E-Mail etwas länger sein und diese Aufgabe übernehmen. Zehn bis zwölf Zeilen reichen.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Bewerbung ohne Anschreiben', href: '/de/blog/bewerbung-ohne-anschreiben' },
          ],
        },
      ],
    },
    {
      id: 'pdf',
      title: 'Ein PDF in der richtigen Reihenfolge',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Anschreiben',
            'Lebenslauf',
            'Letztes Arbeitszeugnis oder Zwischenzeugnis',
            'Abschluss, der für die Stelle verlangt wird',
            'Weitere Nachweise nur, wenn die Anzeige sie nennt',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Der Bewerbungskompass der Agentur für Arbeit nennt höchstens 5 MB als Grenze, Karrierebibel drei bis fünf. Zu groß wird die Datei meistens durch eingescannte Zeugnisse. Scannen Sie in Graustufen mit 150 bis 200 dpi, das bleibt lesbar.',
          sourceIds: ['ba', 'kb'],
        },
        {
          kind: 'paragraph',
          text: 'Den Lebenslauf selbst exportieren Sie direkt aus dem Textprogramm. Ein eingescannter Ausdruck ist für Software nur ein Bild.',
        },
      ],
      action: {
        label: 'Lebenslauf auf die Anzeige abstimmen',
        href: '/signup',
        note: 'Vor dem Export sehen Sie, welche Anforderungen der Anzeige im Lebenslauf noch nicht vorkommen.',
        signedIn: true,
      },
    },
    {
      id: 'kontrolle',
      title: 'Kontrolle vor dem Absenden',
      blocks: [
        {
          kind: 'checklist',
          title: 'In dieser Reihenfolge',
          items: [
            'E-Mail an sich selbst schicken und auf dem Handy öffnen.',
            'Anhang antippen: Ist es die richtige Fassung?',
            'Firmenname und Anrede mit der Anzeige vergleichen.',
            'Telefonnummer in der Signatur prüfen.',
            'Erst jetzt den Empfänger eintragen.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Haben Sie den Anhang vergessen, schicken Sie ihn sofort nach, mit einem Satz und ohne lange Entschuldigung: „Jetzt mit Anhang, bitte entschuldigen Sie das Versehen.“',
        },
      ],
    },
    {
      id: 'weg',
      title: 'E-Mail oder Formular?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es gilt, was in der Anzeige steht. Verlangt sie das Bewerbungsportal, nehmen Sie das Portal, auch wenn Sie eine Adresse gefunden haben. Dort landen die Unterlagen gleich im richtigen Vorgang. Steht nur eine E-Mail-Adresse dabei, fragen Sie nicht nach einem anderen Weg.',
        },
        {
          kind: 'paragraph',
          text: 'Eine E-Mail ist normalerweise nicht Ende-zu-Ende verschlüsselt. Personalausweis, Gesundheitsdaten und Kontonummer haben darin nichts verloren. Wer sie vor einem Gespräch verlangt, ist möglicherweise kein Arbeitgeber.',
        },
      ],
    },
    {
      id: 'danach',
      title: 'Nach dem Versand',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Notieren Sie Datum, Stelle und Ansprechperson und legen Sie die verschickte Fassung dazu. Schauen Sie in den nächsten Tagen auch in den Spam-Ordner. Bleibt eine Eingangsbestätigung nach einer Woche aus, rufen Sie an und fragen, ob alles lesbar angekommen ist.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Keine Antwort auf die Bewerbung',
              href: '/de/blog/keine-antwort-auf-bewerbung',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Welche Uhrzeit ist die beste?',
      answer:
        'Dafür haben wir keine verlässlichen Daten gefunden. Wichtiger ist, sich in den ersten Tagen nach Erscheinen der Anzeige zu melden.',
    },
    {
      question: 'Muss ich unterschreiben?',
      answer:
        'Eine eingescannte Unterschrift unter Anschreiben und Lebenslauf ist üblich, aber kein Muss. Unter der E-Mail genügt Ihr Name.',
    },
    {
      question: 'Darf ich Word-Dateien schicken?',
      answer:
        'Nur wenn ausdrücklich danach gefragt wird. In Word verschiebt sich das Layout, und andere können den Text ändern.',
    },
    {
      question: 'Soll ich eine Lesebestätigung anfordern?',
      answer:
        'Nein. Viele empfinden das als Kontrolle, und die Funktion ist oft ohnehin abgeschaltet.',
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
      id: 'kb',
      title: 'E-Mail-Bewerbung',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/email-bewerbung/',
      date: '2026-12-21',
    },
  ],
  related: [
    'bewerbung-ohne-anschreiben',
    'keine-antwort-auf-bewerbung',
    'eintrittstermin-formulieren',
  ],
  queries: [
    'bewerbung per email',
    'bewerbung per email text',
    'bewerbung email betreff',
    'bewerbung per mail muster',
  ],
};
