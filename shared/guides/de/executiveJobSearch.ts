import type { LocalizedGuide } from '../localized';

/** DE, Markt Deutschland. Quellen geprüft am 30.12.2026. */
export const DE_GUIDE_EXECUTIVE: LocalizedGuide = {
  language: 'de',
  kind: 'guides',
  slug: 'jobsuche-fuehrungskraefte',
  title: 'Jobsuche für Führungskräfte: Plan bis zum Vertrag',
  description:
    'Jobsuche als Führungskraft: Zielposition festlegen, Erfolge belegen, Netzwerk und Personalberatungen nutzen und den Vertrag vor der Unterschrift prüfen.',
  h1: 'Jobsuche für Führungskräfte und Geschäftsleitung',
  crumb: 'Führungskräfte',
  eyebrow: 'Für Führungskräfte',
  lead: 'Auf Leitungsebene ist die ausgeschriebene Stelle nur ein Weg. Kontakte, Personalberatungen und Beiräte müssen wissen, wofür Sie stehen, bevor eine Position frei wird.',
  short: {
    text: 'Legen Sie Position, Unternehmensgröße und Aufgabe fest. Schreiben Sie den Lebenslauf um Ergebnisse herum. Nutzen Sie dann Netzwerk, Personalberatungen, Zielunternehmen und Ausschreibungen parallel. Vor der Unterschrift prüfen Sie Befugnisse, Kündigungsschutz und Wettbewerbsverbot.',
    table: {
      caption: 'Vier Wege zur Führungsposition',
      head: ['Weg', 'Ihr Schritt'],
      rows: [
        ['Netzwerk', 'Um Einschätzung und Vorstellung bitten'],
        ['Personalberatung', 'Kurzprofil und Zielposition schicken'],
        ['Zielunternehmen', 'Die verantwortliche Person anschreiben'],
        ['Ausschreibungen', 'Mit angepasstem Lebenslauf bewerben'],
      ],
    },
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Passende Positionen ansehen',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf, zeigt passende Stellen und erklärt, warum sie passen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'ziel',
      title: 'Die Zielposition benennen',
      blocks: [
        {
          kind: 'paragraph',
          text: '„Offen für neue Führungsaufgaben“ kann niemand weitergeben. Nennen Sie Funktion, Unternehmensgröße, Branche und Aufgabe: Vertrieb aufbauen, Werk sanieren, Nachfolge im Familienunternehmen, Plattformteam führen.',
        },
        {
          kind: 'compare',
          weak: 'Erfahrene Führungskraft sucht neue Herausforderung.',
          strong:
            'Kaufmännische Leitung in einem Industrieunternehmen mit 200 bis 1.000 Beschäftigten, das Controlling und Finanzierung neu aufstellt.',
        },
      ],
    },
    {
      id: 'erfolge',
      title: 'Verantwortung und Ergebnisse belegen',
      blocks: [
        {
          kind: 'checklist',
          title: 'Zu jeder jüngeren Station',
          items: [
            'Umsatz-, Budget- oder Ergebnisverantwortung.',
            'Zahl der direkt und indirekt geführten Mitarbeitenden.',
            'An wen Sie berichtet haben.',
            'Ausgangslage, Ihre Entscheidung, Ergebnis.',
            'Nur Zahlen, die Sie weitergeben dürfen.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Lebenslauf ATS-konform gestalten', href: '/de/blog/lebenslauf-ats-konform' },
            { label: 'Zwischenzeugnis anfordern', href: '/de/blog/zwischenzeugnis-anfordern' },
          ],
        },
      ],
      action: {
        label: 'Erfolge mit dem KI-Coach herausarbeiten',
        href: '/signup',
        note: 'Beim Durchgehen Ihres Werdegangs fragt der KI-Coach nach Ergebnissen, die im deutschen Lebenslauf oft fehlen.',
        signedIn: true,
      },
    },
    {
      id: 'wege',
      title: 'Die Menschen erreichen, die besetzen',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Notieren Sie 20 bis 30 frühere Kollegen, Kunden, Berater und Beiräte. Bitten Sie um eine Einschätzung und eine Vorstellung.',
            'Wählen Sie wenige Personalberatungen, die in Ihrer Branche und auf Ihrer Ebene besetzen.',
            'Beobachten Sie Zielunternehmen: neue Geschäftsführung, Übernahme, neuer Standort, Nachfolge.',
            'Prüfen Sie auch Ausschreibungen. Sie zeigen, was Arbeitgeber gerade verlangen.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Initiativbewerbung', href: '/de/blog/initiativbewerbung' },
            { label: 'Jobsuche auf XING', href: '/de/blog/xing-jobsuche' },
          ],
        },
      ],
    },
    {
      id: 'vertrag',
      title: 'Den Vertrag vor der Unterschrift prüfen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Wer als Geschäftsführer, Betriebsleiter oder ähnlicher leitender Angestellter selbstständig einstellen oder entlassen darf, ist beim Kündigungsschutz schlechter gestellt: Der Arbeitgeber kann die Auflösung des Arbeitsverhältnisses beantragen, ohne sie zu begründen.',
          sourceIds: ['kschg'],
        },
        {
          kind: 'paragraph',
          text: 'Ein nachvertragliches Wettbewerbsverbot ist nach dem Handelsgesetzbuch nur verbindlich, wenn für seine Dauer eine Entschädigung zugesagt ist, je Jahr mindestens die Hälfte der zuletzt bezogenen vertragsmäßigen Leistungen. Lassen Sie Vertrag, Bonusregelung und Freistellung anwaltlich prüfen.',
          sourceIds: ['hgb'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Gehalt verhandeln', href: '/de/blog/gehaltsverhandlung-neuer-job' },
            {
              label: 'Aufhebungsvertrag oder Kündigung',
              href: '/de/blog/aufhebungsvertrag-oder-kuendigung',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Wie suche ich diskret aus ungekündigter Stellung?',
      answer:
        'Nutzen Sie private E-Mail und Geräte, bitten Sie Kontakte um Vertraulichkeit und verlangen Sie von Beratungen Ihre Zustimmung, bevor Ihr Name genannt wird.',
    },
    {
      question: 'Wie lang darf der Lebenslauf einer Führungskraft sein?',
      answer:
        'Planen Sie zwei Seiten. Mandate und Veröffentlichungen passen in einen kurzen Abschnitt am Ende.',
    },
    {
      question: 'Brauche ich ein Anschreiben?',
      answer:
        'Ein kurzes Schreiben hilft: die Aufgabe, die Sie sehen, Ihr passendstes Beispiel und die Bitte um ein Gespräch.',
    },
    {
      question: 'Wer bezahlt die Personalberatung?',
      answer: 'In der Regel das suchende Unternehmen. Karriereberatung buchen und bezahlen Sie selbst.',
    },
  ],
  sources: [
    {
      id: 'kschg',
      title: '§ 14 KSchG: Angestellte in leitender Stellung',
      publisher: 'Bundesministerium der Justiz',
      url: 'https://www.gesetze-im-internet.de/kschg/__14.html',
      date: '2026-12-30',
    },
    {
      id: 'hgb',
      title: '§ 74 HGB: Wettbewerbsverbot',
      publisher: 'Bundesministerium der Justiz',
      url: 'https://www.gesetze-im-internet.de/hgb/__74.html',
      date: '2026-12-30',
    },
  ],
  related: ['initiativbewerbung', 'gehaltsverhandlung-neuer-job', 'aufhebungsvertrag-oder-kuendigung'],
  queries: ['jobsuche führungskräfte', 'jobsuche für manager', 'stellensuche geschäftsführer'],
};
