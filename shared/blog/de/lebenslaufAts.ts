import type { LocalizedGuide } from '../../guides/localized';

export const DE_LEBENSLAUF_ATS: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  translationOf: 'resume-for-ats',
  slug: 'lebenslauf-ats-konform',
  title: 'Lebenslauf ATS-konform erstellen und selbst prüfen',
  description:
    'So wird Ihr Lebenslauf für Bewerbermanagementsysteme lesbar: Test als reiner Text, einfaches Layout, Begriffe aus der Anzeige und häufige Mythen.',
  h1: 'ATS-konformer Lebenslauf: erstellen und vor dem Versand prüfen',
  crumb: 'Lebenslauf und ATS',
  eyebrow: 'Lebenslauf',
  lead: 'Ein Bewerbermanagementsystem speichert und sortiert Bewerbungen. Es muss Ihren Lebenslauf lesen können, und die Personen, die darin suchen, müssen das Richtige finden. Beides können Sie selbst testen.',
  short: {
    text: 'Kopieren Sie den gesamten Text aus Ihrer Datei in einen einfachen Editor. Stehen Name, Daten, Überschriften und Aufzählungen in der richtigen Reihenfolge, liest ein System ihn wahrscheinlich auch. Vergleichen Sie dann Ihre Begriffe mit der Anzeige. Eine Spalte, übliche Überschriften und echter Text statt Grafiken helfen.',
    table: {
      caption: 'Fünf Prüfungen vor dem Versand',
      head: ['Prüfung', 'In Ordnung', 'Sonst'],
      rows: [
        ['Kopie als Text', 'Reihenfolge bleibt', 'Spalten und Textfelder entfernen'],
        ['Kontaktdaten', 'Im Seitentext', 'Aus der Kopfzeile holen'],
        ['Überschriften', 'Berufserfahrung, Ausbildung, Kenntnisse', 'Kreative Titel ersetzen'],
        ['Begriffe', 'Aus der Anzeige und zutreffend', 'Dort nennen, wo Sie sie genutzt haben'],
        ['Dateiformat', 'Wie verlangt', 'Neu exportieren'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Lebenslauf auf ATS prüfen',
    href: '/de/tools/resume',
    note: 'Ohne Registrierung: Der Editor prüft Aufbau, Datumsangaben und Format für ATS und vergleicht den Lebenslauf mit einer Anzeige.',
    signedIn: false,
  },
  sections: [
    {
      id: 'lesbarkeit',
      title: 'Testen, ob der Text lesbar ist',
      symptom: 'Die Vorlage sieht gut aus, doch Sie wissen nicht, was das System sieht.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Exportierte Datei öffnen, alles markieren und kopieren.',
            'In einen reinen Texteditor einfügen.',
            'Name, Kontakt, Positionen und Zeiträume prüfen.',
            'Auf zusammengeklebte Wörter und fehlende Abschnitte achten.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Systeme arbeiten unterschiedlich, deshalb garantiert der Test nichts. Er findet aber typische Fehler: Text als Bild, vermischte Spalten, verschwundene Kontaktdaten.',
        },
      ],
    },
    {
      id: 'layout',
      title: 'Ein Layout ohne Stolperfallen',
      symptom: 'Ihre Vorlage hat Seitenleiste, Symbole und Balken.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Eine Spalte von oben nach unten.',
            'Übliche Abschnittsnamen.',
            'Sprachen und Kenntnisse in Worten, mit Niveau, ohne Balken.',
            'Einheitliche Datumsangaben.',
          ],
        },
      ],
    },
    {
      id: 'begriffe',
      title: 'Begriffe der Anzeige, ohne zu erfinden',
      symptom: 'Sie beschreiben die richtige Arbeit mit eigenen Wörtern.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Markieren Sie Werkzeuge, Kenntnisse und Abschlüsse, die die Anzeige nennt. Wo sie zutreffen, verwenden Sie dieselben Begriffe in einem Ergebnis.',
        },
        {
          kind: 'compare',
          weak: 'Zuständig für Kundendaten und Berichte.',
          strong:
            'Wöchentliche Power-BI-Berichte aus SQL-Abfragen für das Vertriebsteam aufgebaut.',
        },
      ],
      action: {
        label: 'Erfahrung mit einer Stelle vergleichen',
        href: '/signup',
        note: 'Der Dienst zeigt die Übereinstimmung und die fehlenden Anforderungen.',
        signedIn: true,
      },
    },
    {
      id: 'mythen',
      title: 'Mythen, die Sie ignorieren können',
      symptom: 'Sie haben gelesen, ein Roboter sortiere fast alles aus.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Anbieter von Vorlagen nennen gern genaue Prozentzahlen, aber selten eine Studie dazu. Jedes Unternehmen stellt sein System anders ein. Versteckter weißer Text mit Schlagwörtern kann nach dem Einlesen sichtbar werden und dann schaden.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'PDF oder Word?',
      answer:
        'Wie die Anzeige es verlangt. Ohne Vorgabe ist ein PDF mit markierbarem Text eine sinnvolle Wahl.',
    },
    {
      question: 'Gehört ein Foto in den Lebenslauf?',
      answer:
        'Es ist freiwillig. Wenn Sie eines verwenden, sollte der Text auch ohne Foto vollständig und lesbar sein.',
    },
    {
      question: 'Was bedeutet ein ATS-Score von einer Website?',
      answer: 'Es ist die Schätzung dieser Website. Arbeitgeber sehen sie nicht.',
    },
  ],
  sources: [],
  related: ['keine-antwort-auf-bewerbung', 'luecke-im-lebenslauf-erklaeren'],
  queries: ['lebenslauf ats', 'lebenslauf ats konform', 'lebenslauf ats check'],
};
