import type { SiteContent } from './types';

/** B874: Fragen für Leser im deutschsprachigen Raum: ohne russische Realien und russische Bereiche. */
export const DE_FAQ_TOPICS: SiteContent['faq']['topics'] = [
  {
    title: 'Die passende Stelle finden',
    items: [
      {
        question: 'Welchen Job soll ich wählen, wenn ich nicht weiß, wie es weitergeht?',
        answer:
          'Gehen Sie von dem aus, was Sie schon getan haben. Laden Sie Ihren Lebenslauf hoch oder beschreiben Sie Ihre Arbeit und vergleichen Sie die Rollen, die dazu passen, statt den ganzen Markt zu durchsuchen.',
      },
      {
        question: 'Welche Stellen passen zu meiner Erfahrung?',
        answer:
          'Listen Sie auf, welche Aufgaben Sie gelöst und was Sie in den letzten drei bis fünf Jahren erreicht haben, nicht nur Ihre Jobtitel. Dieselbe Arbeit hat je nach Firma andere Namen, suchen Sie deshalb auch nach Aufgaben.',
      },
      {
        question: 'Woran erkenne ich, auf welcher Ebene ich mich bewerben sollte?',
        answer:
          'Vergleichen Sie Ihre Ergebnisse mit den Anforderungen auf mehreren Ebenen. Wenn Sie die meisten erfüllen, ist das Ihre Ebene. Wenn Sie alle erfüllen, zielen Sie oft zu niedrig.',
      },
      {
        question: 'Warum bekomme ich keine Jobangebote?',
        answer:
          'Prüfen Sie der Reihe nach drei Dinge: ob Ihr Lebenslauf die Begriffe der Stellenanzeige enthält, ob die Ebene passt und ob Ihre Gehaltsvorstellung über dem üblichen Rahmen liegt.',
      },
    ],
  },
  {
    title: 'Lebenslauf',
    items: [
      {
        question: 'Wie schreibe ich einen Lebenslauf?',
        answer:
          'Nennen Sie die Stelle, die Sie anstreben, und dann Ihre drei bis fünf stärksten Ergebnisse mit Zahlen, die Berufserfahrung in umgekehrter Reihenfolge und Fähigkeiten in den Worten der Anzeigen. Eine bis zwei Seiten.',
      },
      {
        question: 'Was ist ein ATS und wie komme ich durch?',
        answer:
          'Ein Bewerbermanagementsystem (englisch Applicant Tracking System, ATS) sammelt Bewerbungen und liest Lebensläufe in Felder ein. Am wichtigsten sind ein einfaches einspaltiges Layout und die Begriffe aus den Anforderungen.',
      },
      {
        question: 'Gehört ein Foto in den Lebenslauf?',
        answer:
          'In Deutschland, Österreich und der Schweiz ist es üblich, aber freiwillig. Ein gutes, schlichtes Foto schadet nicht, ein fehlendes Foto ist kein Ausschlussgrund. In anderen Ländern, etwa den USA und Großbritannien, lassen Sie es weg.',
      },
      {
        question: 'Kann ich überall denselben Lebenslauf schicken?',
        answer:
          'Das geht, aber Sie bekommen weniger Antworten. Rücken Sie für jede Stelle die Ergebnisse nach oben, die deren Anforderungen beantworten.',
      },
    ],
  },
  {
    title: 'Bewerben',
    items: [
      {
        question: 'Brauche ich ein Anschreiben?',
        answer:
          'Wenn der Arbeitgeber eines verlangt, ja. Sonst hilft ein kurzes trotzdem: warum diese Stelle, ein bis zwei passende Ergebnisse und dass Sie gern sprechen möchten.',
      },
      {
        question: 'Warum antwortet niemand auf meine Bewerbungen?',
        answer:
          'Recruiter überfliegen Unterlagen schnell. Wenn die erste Seite weder die Begriffe der Anzeige noch Zahlen enthält, ist eine Antwort unwahrscheinlich. Manche Anzeigen sind außerdem schon vergeben.',
      },
      {
        question: 'Wann sollte ich nachfragen?',
        answer: 'Fünf bis sieben Werktage nach der Bewerbung, kurz und sachlich.',
      },
    ],
  },
  {
    title: 'Vorstellungsgespräch und Jobangebot',
    items: [
      {
        question: 'Was ist die STAR-Methode?',
        answer:
          'Eine Struktur für Fragen nach früherem Verhalten: Situation, Aufgabe, Ihr Vorgehen und das Ergebnis, am besten mit einer Zahl.',
      },
      {
        question: 'Wie antworte ich auf „Erzählen Sie etwas über sich“?',
        answer:
          'In etwa einer Minute: was Sie jetzt tun, zwei oder drei Ergebnisse, die für diese Stelle zählen, und warum Sie hier sind.',
      },
      {
        question: 'Kann ich über ein Jobangebot verhandeln?',
        answer:
          'In der Regel ja. Stützen Sie sich auf marktübliche Gehaltsspannen und, falls vorhanden, auf ein zweites Jobangebot. Auch Bonus, Starttermin und Homeoffice-Tage lassen sich besprechen.',
      },
    ],
  },
  {
    title: 'Über OpenQareer',
    items: [
      {
        question: 'Was bekomme ich kostenlos?',
        answer:
          'Free hat keine Zeitbegrenzung und braucht keine Karte: Rollenempfehlungen, Abgleich für eine Rolle und 2 Bewerbungen im Monat mit angepasstem Lebenslauf und Anschreiben.',
      },
      {
        question: 'Wer verschickt die Bewerbungen?',
        answer:
          'Sie. OpenQareer bereitet Lebenslauf und Anschreiben vor, Sie prüfen und senden sie ab. Automatisches Bewerben ist für Max geplant und noch nicht verfügbar.',
      },
      {
        question: 'Erfährt mein Arbeitgeber, dass ich suche?',
        answer:
          'Ihr Profil sehen nur Sie. Arbeitgeber erhalten nur die Bewerbungen, die Sie selbst senden.',
      },
      {
        question: 'Erfindet die KI Berufserfahrung?',
        answer:
          'Nein. Lebensläufe und Anschreiben entstehen nur aus Fakten Ihres Profils, und Sie bearbeiten den Text vor dem Senden.',
      },
      {
        question: 'Kann ich mein Geld zurückbekommen?',
        answer: 'Ja. Schreiben Sie an support@openqareer.com.',
      },
    ],
  },
];
