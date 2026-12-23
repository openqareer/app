/**
 * B874: deutsche Texte. Für Leser im deutschsprachigen Raum: ohne hh.ru, russische
 * Steuern und russische Bereiche der Website. Versprochen wird nur, was `CAPABILITIES`
 * und `BOUNDARIES` (`shared/aeoSurface.ts`) erlauben; die Limits der Tarife folgen dem
 * Raster `COMPARE_ROWS`, die Preise setzt das Layout aus `tariffPrices` ein.
 */
import { DE_FAQ_TOPICS } from './deFaq';
import type { SiteContent } from './types';

export const DE_CONTENT: SiteContent = {
  chrome: {
    skip: 'Zum Inhalt springen',
    brandLabel: 'OpenQareer Startseite',
    sections: 'Bereiche',
    menu: 'Menü',
    pricing: 'Preise',
    faq: 'Fragen',
    blog: 'Blog',
    support: 'Support',
    about: 'Über uns',
    signIn: 'Anmelden',
    openWorkspace: 'Mein Bereich',
    admin: 'Verwaltung',
    footerAbout:
      'Stellen von den Karriereseiten der Unternehmen in einer Liste, ein Lebenslauf für jede Stelle aus Ihren Fakten, Bewerbungen und Interviewtraining.',
    product: 'Produkt',
    legal: 'Rechtliches',
    // Die Rechtstexte gibt es auf Englisch (und Russisch); die Links führen dorthin.
    legalLinks: [
      'Nutzungsbedingungen (auf Englisch)',
      'Datenschutzerklärung (auf Englisch)',
      'Einwilligung (auf Englisch)',
      'Haftungsausschluss (auf Englisch)',
    ],
    cookieSettings: 'Cookie-Einstellungen',
    home: 'Startseite',
    breadcrumbs: 'Brotkrumennavigation',
  },
  home: {
    title: 'Welche Jobs passen zu Ihrer Erfahrung? Das zeigt Ihr Lebenslauf · OpenQareer',
    description:
      'Laden Sie Ihren Lebenslauf hoch und sehen Sie, welche Rollen Ihre Erfahrung trägt, passende Stellen mit Match-Wert und für jede einen angepassten Lebenslauf samt Anschreiben.',
    kicker: 'Nicht suchen, sondern wählen',
    heading: 'Wählen Sie die Rolle. Den Rest bereiten wir vor',
    lead: 'Sie wissen nicht, worauf Sie sich bewerben sollen? Laden Sie Ihren Lebenslauf hoch oder erzählen Sie von Ihrer Arbeit. Sie sehen die Rollen, die Ihre Erfahrung trägt, offene Stellen mit Match-Wert und für die, die Sie wählen, einen angepassten Lebenslauf und ein Anschreiben, die Sie vor dem Senden prüfen.',
    primary: 'Passende Rollen finden',
    howKicker: 'So funktioniert es',
    howHeading: 'Fünf Schritte vom Lebenslauf zum Jobangebot',
    howLead:
      'Sie laden einen Lebenslauf hoch und wählen Stellen, wir bereiten die Unterlagen vor. Die Bewerbungen schicken Sie ab und mit den Arbeitgebern sprechen Sie selbst.',
    steps: [
      {
        title: 'Lebenslauf hochladen oder von sich erzählen',
        text: 'Ein PDF-Lebenslauf oder Ihr LinkedIn-Profil, in der Desktop-App verbunden, wird zu einem Satz von Fakten, mit Prüfung für Bewerbermanagementsysteme.',
      },
      {
        title: 'Passende Rollen sehen',
        text: 'Rollen, die Ihre Erfahrung schon trägt, auch wenn Sie noch nicht wissen, wohin, und die Fähigkeiten, die für verwandte Rollen fehlen.',
      },
      {
        title: 'Stellen auswählen',
        text: 'Jobs von den Karriereseiten der Unternehmen und von LinkedIn in einer Liste ohne Dubletten, jeweils mit Match-Wert.',
      },
      {
        title: 'Bewerben',
        text: 'Ein Lebenslauf für diese Stelle und ein Anschreiben aus Ihren eigenen Fakten. Sie prüfen, bearbeiten und senden beides selbst.',
      },
      {
        title: 'Vorstellungsgespräch und Jobangebot',
        text: 'Interviewtraining gibt es in den kostenpflichtigen Tarifen. Max bietet zusätzlich Nachbesprechungen und Hilfe bei der Gehaltsverhandlung.',
      },
    ],
    tools: {
      kicker: 'Werkzeuge',
      heading: 'Ohne Anmeldung ausprobieren',
      calculator: {
        title: 'Brutto-Netto-Rechner',
        text: 'Was nach den Steuern 2026 bleibt, je Land.',
      },
      resume: {
        title: 'Lebenslauf-Editor',
        text: 'Schritt für Schritt, mit Beispielen. Download als PDF oder DOCX.',
      },
      interviews: {
        title: 'Fragen im Vorstellungsgespräch',
        text: 'Nach Beruf, mit Erklärung einer starken Antwort.',
      },
      relocation: {
        title: 'In welches Land umziehen',
        text: 'Welche Wege Ihr Pass und Beruf öffnen.',
      },
    },
    tariffsHeading: 'Wie viel Arbeit Sie abgeben',
    tariffsLink: 'Tarife vergleichen',
    faqHeading: 'Häufige Fragen',
    faqLink: 'Alle Fragen und Antworten',
    faq: [
      {
        question: 'Was bekomme ich kostenlos?',
        answer:
          'Free hat keine Zeitbegrenzung und braucht keine Karte. Enthalten sind Rollenempfehlungen, der Abgleich für eine Rolle und 2 Bewerbungen im Monat mit angepasstem Lebenslauf und Anschreiben.',
      },
      {
        question: 'Wer verschickt die Bewerbungen?',
        answer:
          'Sie. OpenQareer bereitet Lebenslauf und Anschreiben aus Ihren Fakten vor, Sie prüfen und senden sie. Automatisches Bewerben ist für Max geplant und noch nicht verfügbar.',
      },
      {
        question: 'Erfindet es Berufserfahrung?',
        answer:
          'Nein. Lebensläufe und Anschreiben entstehen nur aus Fakten in Ihrem Profil, und Sie können den Text vor dem Senden ändern.',
      },
      {
        question: 'Sieht mein aktueller Arbeitgeber, dass ich suche?',
        answer:
          'Ihr Profil sehen nur Sie. Arbeitgeber erhalten nur die Bewerbungen, die Sie selbst senden.',
      },
    ],
    endHeading: 'Beginnen Sie mit Ihrem Lebenslauf',
    endText: 'Laden Sie ihn hoch und sehen Sie, welche Rollen Ihre Erfahrung jetzt trägt.',
    endAction: 'Kostenlos starten',
  },
  tariffs: {
    title: 'OpenQareer Preise: Free und Monatstarife',
    description:
      'Free ohne Zeitbegrenzung sowie Standard, Pro und Max: Abgleich mit Stellen, angepasster Lebenslauf und Anschreiben, KI-Karrierecoach und Interviewtraining.',
    kicker: 'Preise',
    heading: 'Von der Rollenwahl bis zum Jobangebot',
    lead: 'Starten Sie kostenlos: Sehen Sie, welche Rollen Ihre Erfahrung trägt, und öffnen Sie passende Stellen. Einen kostenpflichtigen Tarif wählen Sie, wenn Sie mehr Bewerbungen, Rollen und Interviewtraining brauchen.',
    recommended: 'Empfohlen',
    stepsHeading: 'So läuft eine Bewerbung in jedem Tarif ab',
    steps: [
      {
        title: 'Stelle wählen',
        text: 'Wählen Sie einen Job mit Match-Wert und sehen Sie, was fehlt.',
      },
      {
        title: 'Lebenslauf und Anschreiben',
        text: 'OpenQareer bereitet beides für diese Stelle aus Ihren Fakten vor.',
      },
      {
        title: 'Prüfen und senden',
        text: 'Sie lesen, bearbeiten und senden die Bewerbung selbst.',
      },
    ],
    paymentHeading: 'Zahlung',
    payment: [
      {
        question: 'Wie kündige ich?',
        answer:
          'Schalten Sie die automatische Verlängerung in Ihrem Konto unter „Abonnement und Zahlung“ aus. Der Tarif läuft bis zum Ende des bezahlten Monats. Ohne automatische Verlängerung wird der nächste Monat nicht abgebucht.',
      },
      {
        question: 'Was passiert nach der Kündigung?',
        answer: 'Ihr Profil, Ihre Rollen und der Bewerbungsverlauf bleiben in Free erhalten.',
      },
      {
        question: 'Kann ich mein Geld zurückbekommen?',
        answer: 'Ja. Schreiben Sie an support@openqareer.com.',
      },
      {
        question: 'In welcher Währung sind die Preise angegeben?',
        answer:
          'Die Preise werden in der Währung Ihrer Region angezeigt. Den genauen Betrag sehen Sie vor der Zahlung.',
      },
    ],
  },
  tiers: {
    free: {
      who: 'Standort bestimmen',
      term: 'ohne Zeitbegrenzung',
      points: [
        'Rollenempfehlungen',
        'Match-Wert für Stellen: 1 Rolle',
        'Lebenslauf-Editor, LinkedIn-Import und ATS-Prüfung',
        'Angepasster Lebenslauf und Anschreiben: 2 im Monat',
        'KI-Karrierecoach: 3 Gespräche im Monat',
      ],
      action: 'Kostenlos starten',
    },
    go: {
      who: 'Mehr Rollen und Bewerbungen',
      term: 'im Monat',
      lead: 'Alles aus Free, dazu:',
      points: [
        'Match-Wert für Stellen: 3 Rollen',
        'Angepasster Lebenslauf und Anschreiben: 30 im Monat',
        'Interviewtraining: 3 im Monat',
        'Ein Weg zu Menschen im Zielunternehmen und ein Plan für die ersten Wochen',
        'KI-Karrierecoach: 10 Gespräche im Monat',
      ],
      action: 'Standard wählen',
    },
    pro: {
      who: 'Interviewvorbereitung und alle Rollen',
      term: 'im Monat',
      lead: 'Alles aus Standard, dazu:',
      points: [
        'Match-Wert für Stellen: alle Rollen',
        'Angepasster Lebenslauf und Anschreiben: 150 im Monat',
        'Interviewtraining: 15 im Monat',
        'Interviewfragen und Fähigkeitenchecks',
        'KI-Karrierecoach: 40 Gespräche im Monat',
      ],
      action: 'Pro wählen',
    },
    max: {
      who: 'Eine intensive Suche',
      term: 'im Monat',
      lead: 'Alles aus Pro, dazu:',
      points: [
        'Angepasster Lebenslauf und Anschreiben: unbegrenzt',
        'Interviewtraining: unbegrenzt',
        'Nachbesprechung von Vorstellungsgesprächen',
        'Hilfe bei der Verhandlung des Jobangebots',
        'Unterstützung beim LinkedIn-Konto und Profiloptimierung',
        'KI-Karrierecoach: unbegrenzt',
        'Automatisches Bewerben (kommt später)',
      ],
      action: 'Max wählen',
    },
  },
  faq: {
    title: 'Fragen und Antworten zur Jobsuche · OpenQareer',
    description:
      'Wie Sie eine Rolle wählen, einen Lebenslauf für Bewerbermanagementsysteme schreiben, sich bewerben, ins Gespräch gehen und ein Jobangebot besprechen, und wie OpenQareer funktioniert.',
    heading: 'Fragen und Antworten',
    lead: 'Kurze Antworten zur Jobsuche und zum Dienst.',
    topics: DE_FAQ_TOPICS,
  },
  support: {
    title: 'OpenQareer Support',
    description:
      'Schreiben Sie dem OpenQareer-Support per E-Mail zu Ihrem Lebenslauf, zu Stellen, Tarifen oder Ihren Daten.',
    heading: 'Support',
    lead: 'Schreiben Sie an support@openqareer.com. Wir antworten innerhalb eines Werktags.',
    cards: [
      {
        title: 'Was Sie angeben sollten',
        text: 'Die E-Mail-Adresse Ihres Kontos, was Sie getan haben, was Sie erwartet haben und was passiert ist. Ein Screenshot hilft. Senden Sie niemals Ihr Passwort.',
      },
      {
        title: 'Rückerstattung',
        text: 'Schreiben Sie von der E-Mail-Adresse Ihres Kontos und nennen Sie die betreffende Zahlung.',
      },
      {
        title: 'Ihre Daten',
        text: 'Sie können Ihre Daten exportieren und zusammen mit dem Konto löschen, in den Einstellungen des Arbeitsbereichs.',
      },
    ],
  },
  about: {
    title: 'Über OpenQareer',
    description:
      'Was OpenQareer macht, wer dahintersteht, woher die Stellen kommen und wie der Match-Wert verwendet wird.',
    heading: 'Über OpenQareer',
    lead: 'OpenQareer hilft Ihnen, aus Ihrer eigenen Erfahrung eine Rolle zu wählen und jede Bewerbung dafür vorzubereiten.',
    sections: [
      {
        title: 'Was es macht',
        paragraphs: [
          'Es macht aus einem Lebenslauf oder einem LinkedIn-Profil einen Satz von Fakten, zeigt, welche Rollen diese Fakten tragen, gleicht Stellen damit ab und bereitet für die gewählte Stelle Lebenslauf und Anschreiben vor.',
          'Es ist keine Personalvermittlung und verspricht keinen Job. Ohne Sie geht nichts an einen Arbeitgeber.',
        ],
      },
      {
        title: 'Woher die Stellen kommen',
        paragraphs: [
          'Von den Karriereseiten der Unternehmen (Greenhouse, Lever, Ashby, Workable, Recruitee), aus offenen Jobfeeds und von LinkedIn. Dubletten werden zu einer Karte zusammengeführt, die Arbeitgeber, Ort, Quelle und Beobachtungsdatum nennt.',
        ],
      },
      {
        title: 'Wer dahintersteht',
        paragraphs: ['OpenQareer wurde von Alexey Denisov gegründet.'],
      },
    ],
  },
};
