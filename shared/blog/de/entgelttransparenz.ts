import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ENTGELTTRANSPARENZ: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'entgelttransparenz',
  title: 'Entgelttransparenz: Was Bewerber jetzt fragen dürfen',
  description:
    'Entgelttransparenz in Deutschland, Stand Dezember 2026: Was das Gesetz heute regelt, was die EU-Richtlinie verlangt und wie Sie nach der Gehaltsspanne fragen.',
  h1: 'Entgelttransparenz: Was Bewerber jetzt fragen dürfen',
  crumb: 'Entgelttransparenz',
  eyebrow: 'Gehalt',
  lead: 'Seit dem Sommer 2026 liest man überall, Arbeitgeber müssten das Gehalt offenlegen. Für Deutschland stimmt das so noch nicht. Fragen dürfen Sie trotzdem.',
  short: {
    text: 'Die EU-Richtlinie 2023/970 gibt Bewerbern das Recht, vor der Einstellung das Einstiegsgehalt oder die Spanne zu erfahren, und verbietet Fragen nach dem bisherigen Gehalt. Die Frist zur Umsetzung ist am 7. Juni 2026 abgelaufen. Ein deutsches Gesetz dazu gibt es noch nicht (Stand 21. Dezember 2026). Private Arbeitgeber müssen die Spanne deshalb bisher nicht von sich aus nennen. Heute gilt das Entgelttransparenzgesetz von 2017 mit einem Auskunftsrecht in größeren Betrieben.',
    table: {
      caption: 'Heute und nach der Richtlinie',
      head: ['Frage', 'Deutsches Gesetz heute', 'EU-Richtlinie'],
      rows: [
        ['Spanne vor der Einstellung', 'Keine Pflicht', 'Pflicht'],
        ['Frage nach dem früheren Gehalt', 'Nicht ausdrücklich verboten', 'Verboten'],
        [
          'Auskunft für Beschäftigte',
          'Ab mehr als 200 Beschäftigten im Betrieb',
          'Für alle Beschäftigten',
        ],
        [
          'Gespräche über das eigene Gehalt',
          'Verbotsklauseln kommen in Verträgen noch vor',
          'Verbotsklauseln sind unzulässig',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Stellen vergleichen, bevor Sie eine Zahl nennen',
    href: '/signup',
    note: 'Wer mehrere passende Anzeigen nebeneinander sieht, erkennt schneller, ob eine Spanne üblich ist.',
    signedIn: true,
  },
  sections: [
    {
      id: 'stand',
      title: 'Der Stand im Dezember 2026',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Im Juli teilte die Bundesregierung dem Bundestag mit, das Familienministerium habe die Vorbereitungen für einen Gesetzentwurf getroffen und kläre noch einzelne Fragen. Einen veröffentlichten Entwurf haben wir am 21. Dezember 2026 nicht gefunden. Vor einem wichtigen Gespräch sollten Sie prüfen, ob sich das geändert hat.',
          sourceIds: ['hib', 'ga'],
        },
        {
          kind: 'paragraph',
          text: 'Eine Richtlinie richtet sich an die Staaten. Gegenüber einem privaten Arbeitgeber können Sie sich in der Regel nicht direkt auf sie berufen. Bei öffentlichen Arbeitgebern kann das anders sein, dort hilft aber meist schon der Tarifvertrag mit seinen veröffentlichten Tabellen.',
          sourceIds: ['eu'],
        },
      ],
    },
    {
      id: 'fragen',
      title: 'Nach der Spanne fragen',
      blocks: [
        {
          kind: 'example',
          title: 'Am Telefon vor dem ersten Gespräch',
          text: 'Bevor wir einen Termin machen, habe ich eine kurze Frage: Welche Gehaltsspanne ist für die Stelle vorgesehen? Dann wissen wir beide, ob sich das Gespräch lohnt.',
          why: 'Ohne Paragrafen und ohne Entschuldigung. Viele Personaler antworten darauf einfach.',
        },
        {
          kind: 'table',
          caption: 'Antworten und Ihre Reaktion',
          head: ['Antwort', 'Reaktion'],
          rows: [
            [
              '„Das hängt von der Erfahrung ab.“',
              '„Verstehe. Wo liegt das untere Ende, wo das obere?“',
            ],
            [
              '„Was stellen Sie sich denn vor?“',
              '„Das sage ich gern, sobald ich den Rahmen kenne.“',
            ],
            [
              '„Darüber reden wir später.“',
              '„In Ordnung. Können Sie sagen, ob es über 55.000 Euro liegt?“',
            ],
            ['„Wir zahlen nach Tarif.“', '„Nach welchem, und welche Gruppe ist vorgesehen?“'],
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsvorstellung in der Bewerbung',
              href: '/de/blog/gehaltsvorstellung-in-der-bewerbung',
            },
          ],
        },
      ],
    },
    {
      id: 'bisher',
      title: 'Wenn nach Ihrem jetzigen Gehalt gefragt wird',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Richtlinie will diese Frage abschaffen, weil sie alte Ungleichheiten in den nächsten Vertrag trägt. In Deutschland wird sie weiter gestellt. Sie können ausweichen, sollten aber keine falsche Zahl nennen.',
          sourceIds: ['eu'],
        },
        {
          kind: 'compare',
          weak: '„Ich verdiene aktuell 70.000 Euro“, obwohl es 58.000 sind.',
          strong:
            'Mein jetziges Gehalt passt nicht zu dieser Aufgabe. Für die Stelle halte ich 64.000 bis 68.000 Euro für angemessen.',
        },
      ],
    },
    {
      id: 'auskunft',
      title: 'Das Auskunftsrecht im laufenden Job',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Arbeiten in Ihrem Betrieb in der Regel mehr als 200 Menschen, können Sie alle zwei Jahre in Textform fragen, was Kollegen des anderen Geschlechts für gleiche oder gleichwertige Arbeit im Mittel bekommen. Früher erneut fragen dürfen Sie nur, wenn sich die Voraussetzungen wesentlich geändert haben. Sie nennen die Vergleichstätigkeit und bis zu zwei Bestandteile, etwa Bonus und Zulage. Der Wert wird nicht genannt, wenn weniger als sechs Personen des anderen Geschlechts diese Arbeit machen.',
          sourceIds: ['p10', 'p12'],
        },
        {
          kind: 'paragraph',
          text: 'Für einen Anspruch auf gleiches Entgelt brauchen Sie keine ganze Vergleichsgruppe. Nach einem Urteil des Bundesarbeitsgerichts vom 23. Oktober 2025 (8 AZR 300/24) genügt der Vergleich mit einem einzigen Kollegen des anderen Geschlechts. Dann muss der Arbeitgeber erklären, warum er unterschiedlich zahlt.',
          sourceIds: ['ga'],
        },
        {
          kind: 'example',
          title: 'Anfrage an Betriebsrat oder Personalabteilung',
          text: 'Guten Tag,\n\nnach § 10 Entgelttransparenzgesetz bitte ich um Auskunft über das Vergleichsentgelt für die Tätigkeit „Projektingenieur Fertigung“ sowie über die Kriterien der Entgeltfindung. Als Bestandteile nenne ich den Jahresbonus und die Schichtzulage.\n\nFreundliche Grüße\nAnja Petrovic',
          why: 'Tätigkeit, Bestandteile und Rechtsgrundlage stehen darin. Mehr wird nicht verlangt.',
        },
      ],
      action: {
        label: 'Gehaltsgespräch mit Unterstützung vorbereiten',
        href: '/de/tariffs',
        note: 'Hilfe bei der Verhandlung eines Angebots ist in den Tarifen Pro und Max enthalten. Vergleichen Sie, was Sie wirklich brauchen.',
        signedIn: true,
      },
    },
    {
      id: 'warum',
      title: 'Warum das nicht nur Frauen betrifft',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Frauen verdienten 2026 in Deutschland pro Stunde im Schnitt 23,80 Euro brutto, Männer 27,92 Euro. Das ist ein Abstand von 15 Prozent. Rechnet man Unterschiede bei Beruf, Arbeitszeit und Erfahrung heraus, bleiben etwa 6 Prozent.',
          sourceIds: ['destatis'],
        },
        {
          kind: 'paragraph',
          text: 'Eine genannte Spanne hilft allen, die ungern verhandeln oder aus einem schlecht bezahlten Job kommen. Sie erfahren früh, ob ein Angebot am unteren Rand liegt, und können nach dem Grund fragen.',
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
    },
  ],
  faq: [
    {
      question: 'Muss das Gehalt in der Stellenanzeige stehen?',
      answer:
        'Nach heutigem deutschen Recht nicht. Die Richtlinie verlangt, dass Bewerber es rechtzeitig vor der Verhandlung erfahren, zum Beispiel in der Anzeige oder vor dem Gespräch.',
    },
    {
      question: 'Darf ich mit Kollegen über mein Gehalt sprechen?',
      answer:
        'Lesen Sie zuerst Ihren Arbeitsvertrag. Steht dort eine Klausel zur Verschwiegenheit, lassen Sie Betriebsrat, Gewerkschaft oder Anwalt prüfen, ob sie gilt. Die Richtlinie erklärt solche Verbote für unzulässig, ein deutsches Gesetz dazu fehlt noch.',
    },
    {
      question: 'Was mache ich, wenn ich weniger bekomme als vergleichbare Kollegen?',
      answer:
        'Sammeln Sie Belege und lassen Sie sich beraten, bevor Sie Forderungen stellen. Es gelten Fristen, oft auch Ausschlussfristen im Vertrag.',
    },
    {
      question: 'Gilt das alles auch in Österreich und der Schweiz?',
      answer:
        'Nein. Österreich hat eigene Regeln, unter anderem für Gehaltsangaben in Anzeigen. Die Schweiz ist nicht in der EU, die Richtlinie gilt dort nicht.',
    },
  ],
  sources: [
    {
      id: 'eu',
      title: 'Richtlinie (EU) 2023/970, Art. 5 und 34',
      publisher: 'EUR-Lex',
      url: 'https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:32023L0970',
      date: '2026-12-21',
    },
    {
      id: 'hib',
      title: 'Umsetzung der EU-Entgelttransparenzrichtlinie (hib 587/2026)',
      publisher: 'Deutscher Bundestag',
      url: 'https://www.bundestag.de/presse/hib/kurzmeldungen-1195086',
      date: '2026-12-21',
    },
    {
      id: 'ga',
      title: 'Entgelttransparenzgesetz: aktueller Stand',
      publisher: 'Gleichstellung Akademie',
      url: 'https://www.gleichstellungakademie.de/entgelttransparenzgesetz-aktueller-stand/',
      date: '2026-12-21',
    },
    {
      id: 'p10',
      title: '§ 10 EntgTranspG: Individueller Auskunftsanspruch',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/entgtranspg/__10.html',
      date: '2026-12-21',
    },
    {
      id: 'p12',
      title: '§ 12 EntgTranspG: Reichweite',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/entgtranspg/__12.html',
      date: '2026-12-21',
    },
    {
      id: 'destatis',
      title: 'Gender Pay Gap 2026',
      publisher: 'Statistisches Bundesamt',
      url: 'https://www.destatis.de/DE/Themen/Arbeit/Verdienste/Verdienste-GenderPayGap/_inhalt.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'gehaltsvorstellung-in-der-bewerbung',
    'gehaltsverhandlung-neuer-job',
    'fragen-an-den-arbeitgeber',
  ],
  queries: [
    'entgelttransparenz',
    'entgelttransparenzgesetz bewerber',
    'gehaltsspanne stellenanzeige pflicht',
  ],
};
