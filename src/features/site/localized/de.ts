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
