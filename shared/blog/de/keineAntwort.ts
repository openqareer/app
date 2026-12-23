import type { LocalizedGuide } from '../../guides/localized';

export const DE_KEINE_ANTWORT: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  translationOf: 'no-replies-to-applications',
  slug: 'keine-antwort-auf-bewerbung',
  title: 'Keine Antwort auf die Bewerbung: was jetzt zu tun ist',
  description:
    'Warum nach der Bewerbung Funkstille herrscht, wann und wie Sie nachfragen, eine Formulierung zum Anpassen und was Sie bei vielen Absagen prüfen.',
  h1: 'Keine Antwort auf die Bewerbung: nachfragen und Ursache finden',
  crumb: 'Keine Antwort',
  eyebrow: 'Jobsuche',
  lead: 'Funkstille nach einer Bewerbung sagt zunächst wenig. Ärgerlich wird sie, wenn sie sich wiederholt und Sie nicht wissen, an welcher Stelle es hakt.',
  short: {
    text: 'Steht in der Anzeige oder in der Eingangsbestätigung eine Frist, warten Sie diese ab. Sonst ist nach etwa zwei Wochen eine kurze, freundliche Nachfrage angemessen. Bleiben viele Bewerbungen unbeantwortet, prüfen Sie nacheinander Lebenslauf, Stellenauswahl, Anschreiben und Zeitpunkt.',
    table: {
      caption: 'Wo eine Bewerbung hängen bleiben kann',
      head: ['Stufe', 'Anzeichen', 'Was ändern'],
      rows: [
        ['Vorauswahl', 'Schnelle Absagen oder nichts', 'Stellenbezeichnung, Kenntnisse, Layout'],
        [
          'Stellenauswahl',
          'Stille bei Stellen außerhalb Ihrer Erfahrung',
          'Stellen wählen, deren Hauptanforderung Sie erfüllen',
        ],
        ['Anschreiben', 'Profil passt, kaum Reaktionen', 'Kurz und konkret werden'],
        ['Zeitpunkt', 'Stelle bereits besetzt', 'Früh bewerben'],
        ['Unternehmen', 'Gar keine Rückmeldung', 'Einmal nachfragen, dann weitermachen'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Prüfen, welche Rollen Ihre Erfahrung belegt',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf und vergleicht ihn mit Stellen. Er verspricht keine Einladung.',
    signedIn: true,
  },
  sections: [
    {
      id: 'nachfragen',
      title: 'Richtig nachfragen',
      symptom: 'Sie wollen nicht aufdringlich wirken.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Fragen Sie per E-Mail oder, wenn eine Nummer genannt ist, telefonisch. Nennen Sie Stelle, Kennziffer und Datum Ihrer Bewerbung. Ein Vorwurf hilft nicht.',
        },
        {
          kind: 'example',
          title: 'Formulierung zum Anpassen',
          text: 'Guten Tag Frau/Herr [Name], am [Datum] habe ich mich auf die Stelle [Titel, Kennziffer] beworben und wollte nach dem Stand fragen. Ich bin weiterhin sehr interessiert und reiche gern Unterlagen nach. Freundliche Grüße',
          why: 'Bezug, Frage und Angebot, kurz und ohne Vorwurf.',
        },
      ],
    },
    {
      id: 'vorauswahl',
      title: 'Die Unterlagen scheitern in der Vorauswahl',
      symptom: 'Absagen kommen sehr schnell.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Die Überschrift nennt eine andere Berufsbezeichnung als die Anzeige.',
            'Gefragte Kenntnisse stehen in anderen Worten da.',
            'Tabellen oder Grafiken verstecken den Text.',
            'Es stehen Aufgaben da, aber keine Ergebnisse.',
          ],
        },
      ],
      action: {
        label: 'Lebenslauf in belegte Fakten überführen',
        href: '/signup',
        note: 'Der Dienst erstellt angepasste Fassungen nur aus bestätigten Angaben.',
        signedIn: true,
      },
    },
    {
      id: 'auswahl',
      title: 'Sie bewerben sich auf die falschen Stellen',
      symptom: 'Die Anforderungen passen nur zum Teil.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Teilen Sie Anzeigen in drei Gruppen: Hauptanforderungen erfüllt, ein Nebenpunkt fehlt, Kernanforderung fehlt. Konzentrieren Sie sich auf die ersten beiden und erklären Sie, was die Lücke ausgleicht.',
        },
      ],
      action: {
        label: 'Stellen mit Übereinstimmung in Prozent ansehen',
        href: '/signup',
        note: 'Der Dienst sammelt Stellen, führt Dubletten zusammen und zeigt, welche Anforderungen fehlen.',
        signedIn: true,
      },
    },
    {
      id: 'protokoll',
      title: 'Bewerbungen protokollieren',
      symptom: 'Sie wissen nicht mehr, wo Sie sich beworben haben.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Zu jeder Bewerbung notieren',
          items: [
            'Datum der Bewerbung und der Anzeige;',
            'Stelle, Firma, Link;',
            'Fassung des Lebenslaufs;',
            'Antwort, Absage oder Stille.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Wann darf ich nachfragen?',
      answer:
        'Nach Ablauf der genannten Frist. Ohne Frist sind etwa zwei Wochen ein vernünftiger Anhaltspunkt.',
    },
    {
      question: 'Wie oft soll ich nachfragen?',
      answer:
        'Einmal, höchstens ein zweites Mal mit Abstand. Danach bewerben Sie sich besser weiter.',
    },
    {
      question: 'Ist keine Antwort eine Absage?',
      answer: 'Nicht zwingend. Verfahren können dauern. Planen Sie trotzdem nicht fest damit.',
    },
  ],
  sources: [],
  related: ['lebenslauf-ats-konform', 'luecke-im-lebenslauf-erklaeren'],
  queries: [
    'keine antwort auf bewerbung',
    'keine antwort auf bewerbung nachfragen',
    'keine antwort auf bewerbung was tun',
  ],
};
