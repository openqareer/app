import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ARBEITSZEUGNIS: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'arbeitszeugnis-formulierungen',
  title: 'Arbeitszeugnis verstehen: Formulierungen und Noten',
  description:
    'Welche Note hinter „stets zur vollen Zufriedenheit“ steckt, woran Sie ein schwaches Arbeitszeugnis erkennen und wie Sie eine Korrektur verlangen.',
  h1: 'Arbeitszeugnis verstehen: Formulierungen und Noten',
  crumb: 'Arbeitszeugnis',
  eyebrow: 'Bewerbung',
  lead: 'Ein Arbeitszeugnis klingt fast immer freundlich. Ob es auch gut ist, entscheidet sich an kleinen Wörtern wie „stets“ und an dem, was fehlt.',
  short: {
    text: 'Die Note steckt im Satz zur Zufriedenheit. „Stets zur vollsten Zufriedenheit“ bedeutet sehr gut, „stets zur vollen Zufriedenheit“ gut, „zur vollen Zufriedenheit“ befriedigend. Lesen Sie danach, ob der Satz zum Verhalten vollständig ist und ob das Zeugnis Ihre wichtigsten Aufgaben nennt. Stimmt etwas nicht, bitten Sie den Arbeitgeber schriftlich um eine Änderung und liefern Sie die Formulierung gleich mit.',
    table: {
      caption: 'Die Leistungsformel und ihre Note',
      head: ['Im Zeugnis steht', 'Gemeint ist'],
      rows: [
        ['stets zu unserer vollsten Zufriedenheit', 'Sehr gut'],
        ['stets zu unserer vollen Zufriedenheit', 'Gut'],
        ['zu unserer vollen Zufriedenheit', 'Befriedigend'],
        ['stets zu unserer Zufriedenheit', 'Befriedigend'],
        ['Kein Satz zur Zufriedenheit', 'Nachfragen, das Zeugnis ist unvollständig'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Aufgaben aus dem Zeugnis im Lebenslauf nutzen',
    href: '/signup',
    note: 'Sie bestätigen, welche Angaben stimmen, und daraus entsteht ein Lebenslauf für die Stelle, auf die Sie sich bewerben.',
    signedIn: true,
  },
  sections: [
    {
      id: 'anspruch',
      title: 'Worauf Sie Anspruch haben',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Am Ende eines Arbeitsverhältnisses steht Ihnen ein schriftliches Zeugnis zu. Das einfache nennt nur Art und Dauer der Tätigkeit. Verlangen Sie ausdrücklich ein qualifiziertes, dann muss es auch Leistung und Verhalten beurteilen. Digital darf der Arbeitgeber es nur ausstellen, wenn Sie einverstanden sind.',
          sourceIds: ['gewo'],
        },
        {
          kind: 'paragraph',
          text: 'Es muss klar und verständlich sein. Geheime Zeichen sind verboten, also Formulierungen, die etwas anderes sagen sollen, als dort steht. Die Notenformel gehört nicht dazu, sie ist allgemein bekannt.',
          sourceIds: ['gewo'],
        },
        {
          kind: 'example',
          title: 'Zeugnis anfordern',
          text: 'Guten Tag Frau Petersen,\n\nmein Arbeitsverhältnis endet am 31. März. Ich bitte Sie um ein qualifiziertes Arbeitszeugnis, das Leistung und Verhalten beurteilt. Eine Liste meiner Aufgaben und Projekte habe ich angehängt.\n\nIch freue mich, wenn ich es bis zum 10. April erhalte.\n\nViele Grüße\nJonas Reuter',
          why: 'Mit der Aufgabenliste fehlt später nichts Wichtiges, und die Personalabteilung hat weniger Arbeit.',
        },
      ],
    },
    {
      id: 'lesen',
      title: 'In fünf Schritten prüfen',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Aufgaben: Stehen Ihre wichtigsten vorn? Eine Nebensache an erster Stelle wertet ab.',
            'Leistung: Welche Formel steht dort, und fehlt ein „stets“?',
            'Verhalten: Werden Vorgesetzte, Kollegen und Kunden genannt? Fehlt eine Gruppe, kann das auf Konflikte hindeuten.',
            'Schluss: Gibt es Dank, Bedauern und gute Wünsche?',
            'Form: Briefkopf, Datum, Unterschrift, keine Tippfehler, richtiger Zeitraum.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Frau Yilmaz war stets bemüht, die ihr übertragenen Aufgaben zu erledigen.',
          strong:
            'Frau Yilmaz erledigte ihre Aufgaben stets selbstständig, sorgfältig und zu unserer vollen Zufriedenheit.',
        },
        {
          kind: 'paragraph',
          text: 'Der erste Satz sagt, dass es beim Versuch blieb. Der zweite entspricht der Note gut.',
        },
      ],
    },
    {
      id: 'gericht',
      title: 'Was die Gerichte sagen',
      blocks: [
        {
          kind: 'paragraph',
          text: '„Zur vollen Zufriedenheit“ ist nach der Rechtsprechung eine durchschnittliche Bewertung. Wer ein besseres Zeugnis will, muss die bessere Leistung selbst belegen. Bewertet der Arbeitgeber schlechter als befriedigend, ist er dafür beweispflichtig. Dass viele Betriebe fast nur gute Noten vergeben, ändert daran nichts, so das Bundesarbeitsgericht 2014.',
          sourceIds: ['bag14'],
        },
        {
          kind: 'paragraph',
          text: 'Auf den Schlusssatz mit Dank und guten Wünschen haben Sie keinen Anspruch, das hat das Gericht 2022 bestätigt. Er lässt sich aber gut in einem Vergleich oder Aufhebungsvertrag vereinbaren.',
          sourceIds: ['bag22'],
        },
      ],
    },
    {
      id: 'aendern',
      title: 'Eine Änderung verlangen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Warten Sie nicht monatelang. Arbeits- und Tarifverträge enthalten oft kurze Fristen, nach denen Ansprüche verfallen. Schreiben Sie sachlich und schlagen Sie für jede Stelle einen neuen Wortlaut vor.',
        },
        {
          kind: 'example',
          title: 'Bitte um Korrektur',
          text: 'Vielen Dank für das Zeugnis. Drei Punkte bitte ich zu ändern:\n\n1. Die Leitung des Projekts „Lager Süd“ (Januar bis Oktober 2025) fehlt.\n2. Statt „zu unserer vollen Zufriedenheit“ bitte „stets zu unserer vollen Zufriedenheit“. In den Jahresgesprächen 2024 und 2025 wurden alle Ziele als erreicht bewertet, die Protokolle habe ich angehängt.\n3. Beim Verhalten bitte auch die Kunden erwähnen, ich hatte täglich mit ihnen zu tun.',
          why: 'Für die bessere Note gibt es einen Beleg. Ohne ihn wäre Punkt 2 nur ein Wunsch.',
        },
        {
          kind: 'paragraph',
          text: 'Kommt keine Einigung zustande, helfen Gewerkschaft, Betriebsrat oder eine Fachanwältin für Arbeitsrecht. Dieser Text ersetzt keine Rechtsberatung.',
        },
      ],
    },
    {
      id: 'bewerbung',
      title: 'Welches Zeugnis in die Bewerbung gehört',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Schicken Sie das aktuelle und höchstens ein weiteres, das gut zur Stelle passt. Sehr alte Zeugnisse sind meistens überflüssig. Läuft Ihr Arbeitsverhältnis noch, erwartet niemand ein Endzeugnis; ein Zwischenzeugnis hilft, wenn Sie eines haben.',
          sourceIds: ['kompass'],
        },
        {
          kind: 'paragraph',
          text: 'Vergleichen Sie zum Schluss Zeugnis und Lebenslauf. Zeiträume und Stellenbezeichnungen müssen übereinstimmen, sonst wirft das im Gespräch Fragen auf.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Bewerbung ohne Anschreiben', href: '/de/blog/bewerbung-ohne-anschreiben' },
          ],
        },
      ],
      action: {
        label: 'Lebenslauf anhand der Anzeige überarbeiten',
        href: '/signup',
        note: 'Sie sehen Zeile für Zeile, was für die Stelle wichtig ist, und entscheiden, was hineinkommt.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Ist „vollste Zufriedenheit“ nicht falsches Deutsch?',
      answer:
        'Sprachlich ist es umstritten, im Zeugnis trotzdem üblich. Manche Arbeitgeber umschreiben die Bestnote deshalb, etwa mit „in jeder Hinsicht außerordentlich zufrieden“.',
    },
    {
      question: 'Darf ich mein Zeugnis selbst schreiben?',
      answer:
        'Wenn der Arbeitgeber es anbietet, ja. Bleiben Sie bei dem, was stimmt, denn unterschreiben und verantworten muss es der Arbeitgeber.',
    },
    {
      question: 'Wie lange sollte die Ausstellung dauern?',
      answer:
        'Eine feste gesetzliche Frist nennt die Gewerbeordnung nicht. Setzen Sie selbst einen Termin von etwa zwei Wochen und erinnern Sie danach schriftlich.',
    },
    {
      question: 'Lohnt es sich, das Zeugnis prüfen zu lassen?',
      answer:
        'Wenn Sie die Formulierungen nicht einschätzen können oder ein Streit droht, ja. Für Gewerkschaftsmitglieder ist die Beratung häufig im Beitrag enthalten.',
    },
  ],
  sources: [
    {
      id: 'gewo',
      title: '§ 109 Gewerbeordnung: Zeugnis',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/gewo/__109.html',
      date: '2026-12-21',
    },
    {
      id: 'bag14',
      title: 'Urteil vom 18.11.2014, 9 AZR 584/13',
      publisher: 'Bundesarbeitsgericht',
      url: 'https://www.bundesarbeitsgericht.de/entscheidung/9-azr-584-13/',
      date: '2026-12-21',
    },
    {
      id: 'bag22',
      title: 'Urteil vom 25.01.2022, 9 AZR 146/21',
      publisher: 'Bundesarbeitsgericht',
      url: 'https://www.bundesarbeitsgericht.de/entscheidung/9-azr-146-21/',
      date: '2026-12-21',
    },
    {
      id: 'kompass',
      title: 'Bewerbungskompass für Arbeitsstellen, Auflage Mai 2026',
      publisher: 'Agentur für Arbeit Ahlen-Münster',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/bewerbungskompass2026_ba286720.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['arbeitsuchend-melden', 'jobwechsel-gruende-im-gespraech', 'lebenslauf-ats-konform'],
  queries: [
    'arbeitszeugnis formulierungen',
    'arbeitszeugnis formulierungen noten',
    'arbeitszeugnis prüfen lassen',
    'arbeitszeugnis anfordern',
  ],
};
