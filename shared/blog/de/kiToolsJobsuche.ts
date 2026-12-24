import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 24.12.2026. */
export const DE_AI_JOB_SEARCH_TOOLS: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'ki-tools-jobsuche',
  title: 'KI-Tools für Jobsuche und Bewerbung im Vergleich',
  description:
    'ChatGPT, Claude, Gemini, Kickresume, Lebenslauf.de, Simplify und OpenQareer: was jedes Werkzeug bei Jobsuche und Bewerbung übernimmt, mit Anbieterpreisen.',
  h1: 'KI-Tools für Jobsuche und Bewerbung im Vergleich',
  crumb: 'KI-Tools für die Jobsuche',
  eyebrow: 'Jobsuche',
  lead: 'Chatbot, Lebenslauf-Editor, Ausfüllhilfe und Jobportal mit Vorschlägen erledigen verschiedene Teile der Bewerbung. Entscheidend ist, an welcher Stelle bei Ihnen die meiste Zeit verloren geht.',
  short: {
    text: 'Zum Formulieren und Üben reicht oft ein allgemeiner Assistent wie ChatGPT, Claude oder Gemini, jeweils auch in einer kostenlosen Stufe. Für ein fertiges Layout nehmen Sie einen Lebenslauf-Editor, für lange Online-Formulare eine Ausfüllhilfe. Stellen finden, mit dem Lebenslauf abgleichen und Unterlagen anpassen verbindet OpenQareer in einem Ablauf.',
    table: {
      caption: 'Welches Werkzeug wofür',
      head: ['Aufgabe', 'Werkzeug'],
      rows: [
        ['Texte entwerfen, Fragen üben', 'ChatGPT, Claude, Gemini'],
        ['Lebenslauf gestalten', 'Lebenslauf.de, Kickresume'],
        ['Rechtschreibung prüfen', 'LanguageTool'],
        ['Formulare ausfüllen', 'Simplify Copilot'],
        ['Stellen abgleichen', 'OpenQareer'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Stellen mit dem Lebenslauf abgleichen',
    href: '/signup',
    note: 'OpenQareer wählt Stellen zu Ihrer Zielposition aus und zeigt, was zum Lebenslauf passt und was fehlt.',
    signedIn: true,
  },
  sections: [
    {
      id: 'assistenten',
      title: 'Allgemeine Assistenten: ChatGPT, Claude, Gemini',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ihre Stärke ist die freie Arbeit am Text: Anzeige zusammenfassen, Stichpunkte zu Sätzen machen, ein Gespräch durchspielen, auf Englisch umformulieren. Am meisten holen Sie heraus, wenn Sie Lebenslauf und Anzeige mitgeben und das Ergebnis Zeile für Zeile prüfen.',
        },
        {
          kind: 'table',
          caption: 'Preise laut Anbieter, 24.12.2026',
          head: ['Dienst', 'Kostenlos', 'Bezahlt ab'],
          rows: [
            ['ChatGPT', '0 €', 'Go 8 €, Plus 23 € im Monat'],
            ['Claude', '0 $', 'Pro 20 $ im Monat'],
            ['Gemini', '0 €', 'AI Plus 4,99 € im Monat'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'ChatGPT nennt für die kostenlose Stufe unbegrenzte Textchats, vorbehaltlich des Schutzes vor Missbrauch, aber begrenzte Uploads. Beim Go-Tarif kann Werbung erscheinen.',
          sourceIds: ['chatgpt'],
        },
        {
          kind: 'paragraph',
          text: 'Claude Pro kostet bei Jahreszahlung von 200 Dollar umgerechnet 17 Dollar im Monat, bei monatlicher Zahlung 20 Dollar. In der kostenlosen Stufe gilt ein Nutzungslimit je Fünf-Stunden-Fenster und je Woche.',
          sourceIds: ['claude'],
        },
        {
          kind: 'paragraph',
          text: 'Google bietet Gemini kostenlos mit einem Google-Konto an, darüber hinaus AI Plus für 4,99 Euro und AI Pro für 21,99 Euro im Monat. In den bezahlten Stufen ist der Assistent auch in Gmail und weiteren Google-Apps verfügbar.',
          sourceIds: ['gemini'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Anweisung für ein Anschreiben mit KI',
              href: '/de/blog/bewerbung-mit-ki-schreiben',
            },
          ],
        },
      ],
    },
    {
      id: 'unterlagen',
      title: 'Lebenslauf und Sprache: Editor und Korrektur',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Lebenslauf.de ist ein deutschsprachiger Online-Editor mit mehr als 30 Vorlagen, Korrektur- und Formulierungshilfen und passenden Jobangeboten. Mit Premium legen Sie bis zu fünf Bewerbungen an und passen jede an die Stelle an. Wer schnell ein Dokument im gewohnten deutschen Aufbau braucht, ist hier gut bedient.',
          sourceIds: ['lebenslauf'],
        },
        {
          kind: 'paragraph',
          text: 'Kickresume hat eine deutsche Oberfläche. Die kostenlose Stufe umfasst vier Lebenslauf- und vier Anschreibenvorlagen mit unbegrenzten Downloads, die KI-Prüfung des Lebenslaufs gehört zu den bezahlten Tarifen. Diese kosten 24 Dollar monatlich oder 96 Dollar pro Jahr, also 8 Dollar je Monat.',
          sourceIds: ['kickresume'],
        },
        {
          kind: 'paragraph',
          text: 'LanguageTool bietet eine kostenlose KI-Rechtschreibprüfung und eine Premium-Stufe. Sinnvoll als letzter Durchgang, egal womit Sie geschrieben haben.',
          sourceIds: ['languagetool'],
        },
      ],
      action: {
        label: 'Lebenslauf mit ATS-Prüfung bearbeiten',
        href: '/de/tools/resume',
        note: 'Der Editor prüft, ob Bewerbungssysteme den Lebenslauf gut lesen können.',
        signedIn: false,
      },
    },
    {
      id: 'ausfuellen',
      title: 'Formulare und Portale',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Simplify Copilot ist eine kostenlose Browser-Erweiterung, die Bewerbungsformulare auf mehr als 100 Portalen und Systemen aus Ihrem Profil ausfüllt, darunter Workday und Greenhouse. Sie prüfen die Antworten und senden selbst ab. Stark ist das, wenn Sie viele Bewerbungen über solche Systeme schicken.',
          sourceIds: ['simplify'],
        },
        {
          kind: 'paragraph',
          text: 'Auch Portale helfen mit. Indeed gibt Jobvorschläge nach Ihren Vorlieben und Ihrer Berufserfahrung, Stepstone schickt Job-Alerts und bietet Vorlagen für das Anschreiben. Ihr Vorteil gegenüber einzelnen Werkzeugen: Arbeitgeber schalten dort direkt Anzeigen.',
          sourceIds: ['indeed', 'stepstone'],
        },
        {
          kind: 'links',
          items: [{ label: 'Jobbörsen im Vergleich', href: '/de/blog/jobboersen-deutschland' }],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Was OpenQareer hinzufügt',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Ein Katalog mit über 2 Millionen Stellen aus Bewerbungssystemen von Unternehmen, offenen Feeds und weiteren Quellen.',
            'Mehrfach veröffentlichte Anzeigen erscheinen als eine Karte, mit Quelle und Datum.',
            'Für die Stellen, die OpenQareer zu Ihrer Zielposition auswählt: Abgleich mit dem Lebenslauf und was fehlt.',
            'Lebenslauf, Anschreiben und Formularantworten als Entwurf, nur aus den Fakten Ihrer Erfahrung.',
            'Sie prüfen, klicken einmal, und die Mac- oder Windows-App sendet die Bewerbung. Ohne diesen Klick wird nichts gesendet.',
            'Dazu ein Lebenslauf-Editor mit ATS-Prüfung, ein Weg zu Ansprechpersonen im Unternehmen und Übungen im STAR-Format für Gespräche.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Kostenlos sind der Abgleich für eine Zielposition, zwei angepasste Lebensläufe mit Anschreiben und drei Gespräche mit dem KI-Coach im Monat. Standard kostet 19 Dollar im Monat (3 Positionen, 30 Unterlagen), Pro 39 Dollar (alle Positionen, 150), Max 79 Dollar ohne Mengengrenze für Lebensläufe, Anschreiben und Gesprächstraining.',
          sourceIds: ['oq'],
        },
      ],
      action: {
        label: 'Tarife ansehen',
        href: '/de/tariffs',
        note: 'Alle Stufen im Überblick.',
        signedIn: false,
      },
    },
  ],
  faq: [
    {
      question: 'Reicht ChatGPT für die Bewerbung?',
      answer:
        'Für Entwürfe und Übungen oft ja. Stellen suchen, Fristen verfolgen und Angaben prüfen bleiben bei Ihnen.',
    },
    {
      question: 'Welches Werkzeug passt, wenn ich nur einen Lebenslauf brauche?',
      answer:
        'Ein Editor wie Lebenslauf.de oder Kickresume. Vergleichen Sie vorher, was die kostenlose Stufe enthält.',
    },
    {
      question: 'Sendet OpenQareer Bewerbungen von allein?',
      answer:
        'Nein. Sie prüfen die Unterlagen und lösen das Senden mit einem Klick aus, den die Mac- oder Windows-App ausführt.',
    },
    {
      question: 'Lohnt sich ein bezahlter Tarif sofort?',
      answer:
        'Testen Sie zuerst die kostenlose Stufe mit zwei echten Stellen. Bezahlen Sie erst, wenn Ihnen die kostenlosen Kontingente wirklich nicht reichen.',
    },
  ],
  sources: [
    {
      id: 'chatgpt',
      title: 'ChatGPT Preise',
      publisher: 'OpenAI',
      url: 'https://chatgpt.com/de-DE/pricing/',
      date: '2026-12-24',
    },
    {
      id: 'claude',
      title: 'Claude Preise',
      publisher: 'Anthropic',
      url: 'https://claude.com/de/pricing',
      date: '2026-12-24',
    },
    {
      id: 'gemini',
      title: 'Gemini Abos',
      publisher: 'Google',
      url: 'https://gemini.google/de/subscriptions/',
      date: '2026-12-24',
    },
    {
      id: 'lebenslauf',
      title: 'Lebenslauf Online Editor',
      publisher: 'Lebenslauf.de',
      url: 'https://www.lebenslauf.de/',
      date: '2026-12-24',
    },
    {
      id: 'kickresume',
      title: 'Preisgestaltung',
      publisher: 'Kickresume',
      url: 'https://www.kickresume.com/de/preisgestaltung/',
      date: '2026-12-24',
    },
    {
      id: 'languagetool',
      title: 'KI-Rechtschreibprüfung',
      publisher: 'LanguageTool',
      url: 'https://languagetool.org/de',
      date: '2026-12-24',
    },
    {
      id: 'simplify',
      title: 'Simplify Copilot',
      publisher: 'Simplify',
      url: 'https://simplify.jobs/copilot',
      date: '2026-12-24',
    },
    {
      id: 'indeed',
      title: 'Indeed Jobs',
      publisher: 'App Store, Indeed Inc.',
      url: 'https://apps.apple.com/de/app/indeed-jobs/id309735670',
      date: '2026-12-24',
    },
    {
      id: 'stepstone',
      title: 'Stepstone Jobs: Deine Jobbörse',
      publisher: 'App Store, StepStone GmbH',
      url: 'https://apps.apple.com/de/app/id388123359',
      date: '2026-12-24',
    },
    {
      id: 'oq',
      title: 'Tarife',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/de/tariffs',
      date: '2026-12-24',
    },
  ],
  related: ['jobboersen-deutschland', 'bewerbung-mit-ki-schreiben', 'lebenslauf-ats-konform'],
  queries: [
    'ki tools jobsuche',
    'ki tools bewerbung',
    'ki lebenslauf erstellen',
    'ki jobsuche vergleich',
  ],
};
