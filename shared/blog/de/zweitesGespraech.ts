import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ZWEITES_GESPRAECH: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'zweites-vorstellungsgespraech',
  title: 'Zweites Vorstellungsgespräch: was jetzt geprüft wird',
  description:
    'Was im zweiten Vorstellungsgespräch anders ist: neue Gesprächspartner, Fallaufgabe, Probearbeiten, Gehalt. Mit Vorbereitung an einem Abend und Beispielantwort.',
  h1: 'Zweites Vorstellungsgespräch: was jetzt geprüft wird',
  crumb: 'Zweites Vorstellungsgespräch',
  eyebrow: 'Vorstellungsgespräch',
  lead: 'Die Einladung zur zweiten Runde heißt: Fachlich trauen wir Ihnen die Stelle zu. Offen ist noch, ob es im Alltag funktioniert.',
  short: {
    text: 'Im zweiten Vorstellungsgespräch sitzen meist andere Leute: die künftige Leitung, Kollegen aus dem Team, manchmal die Geschäftsführung. Statt nach dem Werdegang fragen sie nach konkreten Situationen, geben eine kleine Aufgabe oder bieten einen Probetag an. Bereiten Sie zwei neue Beispiele aus Ihrer Arbeit vor, eine Idee für die ersten Wochen und eine Gehaltszahl. Und fragen Sie vorher, wer dabei ist.',
    table: {
      caption: 'Erste und zweite Runde',
      head: ['Thema', 'Erste Runde', 'Zweite Runde'],
      rows: [
        ['Hauptfrage', 'Passt die Person zur Anzeige?', 'Wollen wir jeden Tag zusammenarbeiten?'],
        ['Gegenüber', 'Personalabteilung, Fachleitung', 'Team, Bereichsleitung, Geschäftsführung'],
        ['Inhalt', 'Lebenslauf, Motivation', 'Fälle, Aufgabe, Rahmenbedingungen'],
        ['Ihre Fragen', 'Aufgaben und Ablauf', 'Erwartungen, Konflikte, Vertrag'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Interviewtraining in den Tarifen ansehen',
    href: '/de/tariffs',
    note: 'Vor der zweiten Runde lohnt sich eine Probe mit Fragen zur konkreten Stelle. Das Training ist Teil der kostenpflichtigen Tarife.',
    signedIn: true,
  },
  sections: [
    {
      id: 'notizen',
      title: 'Bei der ersten Runde anfangen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Holen Sie Ihre Notizen heraus. Wo hat jemand zweimal nachgefragt? Welches Problem wurde erwähnt? Beides kommt wieder. Wer keine Notizen hat, schreibt jetzt auf, woran er sich erinnert.',
        },
        {
          kind: 'example',
          title: 'Antwort auf die Einladung',
          text: 'Guten Tag Frau Sander,\n\nvielen Dank, der 11. Februar um 14 Uhr passt. Damit ich mich vorbereiten kann: Wer nimmt teil, wie lange haben wir, und ist eine Aufgabe geplant?\n\nViele Grüße\nMurat Demir',
          why: 'Drei Fragen, die jeder gern beantwortet. Mit den Namen können Sie nachsehen, wer welche Aufgabe hat.',
        },
      ],
    },
    {
      id: 'faelle',
      title: 'Fragen nach echten Situationen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Typisch sind Sätze wie „Erzählen Sie von einem Fall, in dem …“. Verwenden Sie nicht dieselben Beispiele wie beim ersten Mal, die Runde tauscht sich aus. Nennen Sie Lage, eigenen Anteil und Ergebnis, dazu etwas, das Sie heute anders machen würden.',
        },
        {
          kind: 'example',
          title: '„Wann mussten Sie jemanden enttäuschen?“',
          text: 'Unser größter Kunde wollte die Lieferung eine Woche früher. Dafür hätte ich zwei kleinere Aufträge verschieben müssen, die seit Monaten zugesagt waren. Ich habe ihn angerufen, eine Teillieferung angeboten und erklärt, warum mehr nicht geht. Er war verärgert, hat die Teillieferung aber genommen. Heute würde ich früher am Tag anrufen, nicht erst nach Rücksprache mit allen.',
          why: 'Man hört eine Entscheidung, eine Reaktion und eine Lehre. Das Beispiel klingt nicht zu glatt.',
        },
      ],
    },
    {
      id: 'aufgabe',
      title: 'Fallaufgabe oder Präsentation',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Häufig gibt es eine kurze Präsentation, eine Fallstudie oder eine typische Arbeitsprobe. Klären Sie Umfang und Zeit. Setzen Sie sich eine Grenze für die Vorbereitung, etwa einen Abend. Wird ein komplettes Konzept für ein laufendes Projekt verlangt, dürfen Sie fragen, wofür es verwendet wird.',
          sourceIds: ['kb'],
        },
        {
          kind: 'compare',
          weak: '20 Folien mit allem, was Sie über das Unternehmen gefunden haben.',
          strong: 'Vier Folien: Annahmen, Vorschlag, Risiko, nächster Schritt.',
        },
      ],
      action: {
        label: 'Aufgabe mit der eigenen Erfahrung verbinden',
        href: '/signup',
        note: 'Der Abgleich mit der Anzeige zeigt, welche Anforderungen Sie belegen können. Daraus wählen Sie Ihre Beispiele.',
        signedIn: true,
      },
    },
    {
      id: 'probetag',
      title: 'Probearbeiten',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ein Probetag ist zum Kennenlernen da, nicht um eine Schicht zu füllen. Vereinbaren Sie Dauer, Ansprechperson und ob er bezahlt wird, am besten per E-Mail.',
        },
        {
          kind: 'paragraph',
          text: 'Zum Unfallschutz gibt es ein Urteil: Das Bundessozialgericht sah 2019 einen Mann als gesetzlich versichert an, der bei einem unbezahlten Probetag von einer Laderampe gestürzt war. Seine Mitarbeit hatte für den Betrieb einen wirtschaftlichen Wert. Wer nur zuschaut, kann sich darauf nicht ohne Weiteres berufen.',
          sourceIds: ['bsg'],
        },
        {
          kind: 'paragraph',
          text: 'Beziehen Sie Arbeitslosengeld, sprechen Sie den Probetag vorher mit der Agentur ab. Sind Sie noch angestellt, nehmen Sie Urlaub.',
        },
      ],
    },
    {
      id: 'geld',
      title: 'Jetzt geht es auch um Geld',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Spätestens hier kommt das Gehalt zur Sprache. Bringen Sie eine Zahl mit und Ihre untere Grenze, die Sie für sich behalten. Dazu gehören Fragen nach Arbeitszeit, Homeoffice, Probezeit und Starttermin.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Gehaltsverhandlung vorbereiten',
              href: '/de/blog/gehaltsverhandlung-neuer-job',
            },
            { label: 'Fragen an den Arbeitgeber', href: '/de/blog/fragen-an-den-arbeitgeber' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Wie hoch sind die Chancen nach dem zweiten Gespräch?',
      answer:
        'Eine belastbare Zahl dafür haben wir nicht gefunden. Meist sind in dieser Runde nur noch wenige Kandidaten dabei. Fragen Sie ruhig, wie viele es sind.',
    },
    {
      question: 'Was ziehe ich an?',
      answer:
        'Dasselbe Niveau wie beim ersten Mal. Inzwischen haben Sie gesehen, wie man sich dort kleidet.',
    },
    {
      question: 'Wie lange dauert es bis zur Entscheidung?',
      answer:
        'Lassen Sie sich am Ende ein Datum nennen. Ist es verstrichen, fragen Sie zwei Arbeitstage später nach.',
    },
    {
      question: 'Und wenn noch eine dritte Runde kommt?',
      answer:
        'Fragen Sie, was noch offen ist. Oft fehlt nur eine Unterschrift oder ein Kennenlernen mit der Geschäftsführung. Nennen Sie andere laufende Angebote, wenn es sie wirklich gibt.',
    },
  ],
  sources: [
    {
      id: 'kb',
      title: 'Zweites Vorstellungsgespräch',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/zweites-vorstellungsgespraech/',
      date: '2026-12-21',
    },
    {
      id: 'bsg',
      title: 'BSG zum Versicherungsschutz beim Probearbeiten (B 2 U 1/18 R)',
      publisher: 'Legal Tribune Online',
      url: 'https://www.lto.de/recht/nachrichten/n/bsg-urteil-2u118r-versicherungsschutz-gesetzliche-kasse-auch-am-probearbeitstag',
      date: '2026-12-21',
    },
  ],
  related: ['fragen-an-den-arbeitgeber', 'gehaltsverhandlung-neuer-job', 'staerken-und-schwaechen'],
  queries: [
    'zweites vorstellungsgespräch',
    'zweites vorstellungsgespräch fragen',
    'probearbeiten vorstellungsgespräch',
  ],
};
