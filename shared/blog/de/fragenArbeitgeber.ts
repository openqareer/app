import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_FRAGEN_ARBEITGEBER: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'fragen-an-den-arbeitgeber',
  title: 'Fragen an den Arbeitgeber im Vorstellungsgespräch',
  description:
    '„Haben Sie noch Fragen?“ 24 Rückfragen für das Vorstellungsgespräch nach Themen, dazu Nachfragen bei ausweichenden Antworten und Tipps zur Arbeitszeit.',
  h1: 'Fragen an den Arbeitgeber im Vorstellungsgespräch',
  crumb: 'Fragen an den Arbeitgeber',
  eyebrow: 'Vorstellungsgespräch',
  lead: 'Am Ende eines Gesprächs entscheiden auch Sie. Dafür müssen Sie wissen, wie ein normaler Dienstag in dieser Firma aussieht.',
  short: {
    text: 'Bringen Sie sechs Fragen mit und stellen Sie davon drei bis vier. Eine zur Aufgabe, eine zum Team, eine zu den Erwartungen in den ersten Monaten und eine zum weiteren Ablauf. Fragen Sie nach Beispielen statt nach Werten, dann bekommen Sie Antworten, die Sie vergleichen können. Was auf der Webseite steht, fragen Sie nicht. Vertragsdetails klären Sie, sobald man Sie haben möchte.',
    table: {
      caption: 'Vier Fragen, die fast immer passen',
      head: ['Frage', 'Was Sie daraus erfahren'],
      rows: [
        ['„Warum ist die Stelle frei?“', 'Wachstum, Rente oder hohe Fluktuation'],
        ['„Was soll nach sechs Monaten anders sein?“', 'Ob es ein klares Ziel gibt'],
        ['„Wie lief die letzte stressige Woche im Team ab?“', 'Überstunden und Umgang miteinander'],
        ['„Wie geht es jetzt weiter, und bis wann?“', 'Wann Sie nachfragen dürfen'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Stelle vorab mit der eigenen Erfahrung vergleichen',
    href: '/signup',
    note: 'Wo der Abgleich eine Lücke zeigt, haben Sie Ihre erste Rückfrage: Wie wichtig ist dieser Punkt im Alltag?',
    signedIn: true,
  },
  sections: [
    {
      id: 'liste',
      title: 'Fragen nach Thema',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Aufgabe: Womit verbringe ich die meiste Zeit? Was bleibt gerade liegen? Welche Entscheidung treffe ich allein? Welche Software benutzen Sie wirklich täglich?',
            'Einarbeitung: Wer arbeitet mich ein? Ist die Vorgängerin noch da? Was muss ich in der ersten Woche können? Wann sprechen wir darüber, wie es läuft?',
            'Team: Wer sitzt mit mir im Raum? Wie lange sind die Leute schon dabei? Wie verteilen Sie Urlaub in den Ferien? Was macht das Team anders als andere im Haus?',
            'Führung: Wie oft reden wir unter vier Augen? Wie erfahre ich, dass etwas nicht gut war? Worüber hat sich das Team zuletzt beschwert? Was ist daraus geworden?',
            'Zukunft: Was ändert sich im Bereich im nächsten Jahr? Wer hat von dieser Stelle aus etwas Neues übernommen? Welche Weiterbildung wurde zuletzt bezahlt? Was könnte das Vorhaben stoppen?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Streichen Sie, was im Gespräch schon beantwortet wurde. Sagen Sie es ruhig: „Die Einarbeitung haben Sie erklärt, mich interessiert noch …“ Das zeigt, dass Sie zugehört haben.',
        },
      ],
    },
    {
      id: 'zeit',
      title: 'Arbeitszeit ansprechen, ohne sich zu schaden',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Frage nach Überstunden ist berechtigt. Nach dem Gesetz darf die Arbeitszeit acht Stunden am Werktag nicht überschreiten, zehn sind möglich, wenn der Durchschnitt innerhalb von sechs Monaten oder 24 Wochen wieder stimmt. Wie Überstunden vergütet werden, gehört in die schriftlichen Vertragsbedingungen.',
          sourceIds: ['arbzg', 'nachwg'],
        },
        {
          kind: 'compare',
          weak: 'Muss man bei Ihnen viele Überstunden machen?',
          strong:
            'Wie werden Überstunden bei Ihnen erfasst, und wie hat das Team sie im letzten Quartal ausgeglichen?',
        },
        {
          kind: 'paragraph',
          text: 'Auf die erste Frage hört man „Es hält sich in Grenzen“. Auf die zweite muss jemand den Ablauf beschreiben. Kann er es nicht, wissen Sie auch etwas.',
        },
      ],
    },
    {
      id: 'hoeren',
      title: 'Antworten einordnen',
      blocks: [
        {
          kind: 'table',
          caption: 'Was hinter einer Antwort stecken kann',
          head: ['Antwort', 'Nachfrage'],
          rows: [
            ['„Wir sind wie eine Familie.“', '„Wie lösen Sie Streit?“'],
            [
              '„Hier kann man viel bewegen.“',
              '„Was hat zuletzt jemand in dieser Position bewegt?“',
            ],
            ['„Die Stelle ist neu geschaffen.“', '„Wer macht die Arbeit im Moment?“'],
            ['„Das regeln wir unkompliziert.“', '„Können Sie mir das in den Vertrag schreiben?“'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Eine offene Antwort mit einem Problem darin ist ein gutes Zeichen. Misstrauisch werden sollten Sie, wenn zwei Gesprächspartner dieselbe Frage völlig verschieden beantworten.',
        },
      ],
      action: {
        label: 'Rückfragen im Interviewtraining einbauen',
        href: '/de/tariffs',
        note: 'Auch der Schluss des Gesprächs lässt sich üben. Umfang und Preise der Trainings stehen in der Übersicht.',
        signedIn: true,
      },
    },
    {
      id: 'spaeter',
      title: 'Was Sie besser später fragen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Urlaub, Homeoffice-Tage, Firmenwagen und Beförderung sind berechtigte Themen. In der ersten Runde stehen sie besser nicht am Anfang, es sei denn, eine Antwort würde Ihre Bewerbung beenden. Können Sie nur an drei Tagen ins Büro kommen, sagen Sie das früh.',
        },
        {
          kind: 'example',
          title: 'Bedingung freundlich ansprechen',
          text: 'Eine Sache möchte ich offen klären, damit niemand Zeit verliert: Ich pflege meinen Vater und kann mittwochs nur bis 13 Uhr. Die Stunden hole ich an anderen Tagen nach. Geht das in Ihrem Team?',
          why: 'Das Problem kommt zusammen mit einer Lösung auf den Tisch.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Das zweite Vorstellungsgespräch',
              href: '/de/blog/zweites-vorstellungsgespraech',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Darf ich meine Fragen ablesen?',
      answer:
        'Ja. Ein Notizbuch wirkt vorbereitet. Schauen Sie beim Zuhören trotzdem die Person an.',
    },
    {
      question: 'Was mache ich, wenn alle Fragen beantwortet sind?',
      answer:
        'Greifen Sie etwas aus dem Gespräch auf und fragen Sie tiefer. „Sie erwähnten den Umzug des Lagers, wie weit sind Sie damit?“ geht immer.',
    },
    {
      question: 'Kann ich nach dem Gehalt fragen?',
      answer:
        'Nach der Spanne für die Stelle ja, am besten gegen Ende. Nennt die Anzeige schon eine, beziehen Sie sich darauf.',
    },
    {
      question: 'Sind kritische Fragen riskant?',
      answer:
        'Sachlich gestellt selten. Fragen Sie nach Abläufen und Beispielen, nicht nach Schuld. Schlechte Bewertungen im Netz können Sie so ansprechen: „Ich habe gelesen, dass die Einarbeitung kurz war. Was haben Sie geändert?“',
    },
  ],
  sources: [
    {
      id: 'arbzg',
      title: '§ 3 ArbZG: Arbeitszeit der Arbeitnehmer',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/arbzg/__3.html',
      date: '2026-12-21',
    },
    {
      id: 'nachwg',
      title: '§ 2 NachwG: Nachweispflicht',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/nachwg/__2.html',
      date: '2026-12-21',
    },
  ],
  related: [
    'zweites-vorstellungsgespraech',
    'staerken-und-schwaechen',
    'gehaltsverhandlung-neuer-job',
  ],
  queries: [
    'fragen an arbeitgeber vorstellungsgespräch',
    'rückfragen vorstellungsgespräch',
    'haben sie noch fragen vorstellungsgespräch',
  ],
};
