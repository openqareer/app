import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 22.12.2026. */
export const DE_ASSESSMENT_CENTER: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'assessment-center',
  title: 'Assessment-Center: Vorbereitung, Ablauf und Übungen',
  description:
    'So bereiten Sie sich auf ein Assessment-Center vor: Ablauf, typische Übungen, eine Postkorbaufgabe mit Lösung und ein Plan für die Tage davor.',
  h1: 'Assessment-Center: Vorbereitung, Ablauf und typische Übungen',
  crumb: 'Assessment-Center',
  eyebrow: 'Vorstellungsgespräch',
  lead: 'Im Interview erzählen Sie, wie Sie arbeiten. Im Assessment-Center schaut man Ihnen dabei zu.',
  short: {
    text: 'Ein Assessment-Center dauert zwischen einem halben Tag und zwei Tagen. Sie lösen Aufgaben allein und in der Gruppe, während mehrere Personen Ihr Verhalten beobachten. Fast alles davon lässt sich üben: die Selbstpräsentation mit der Stoppuhr, die Gruppendiskussion mit Freunden, der Postkorb mit einer Beispielaufgabe. Fragen Sie vorher nach Zeitplan, Vorgaben und Technik.',
    table: {
      caption: 'Typische Übungen',
      head: ['Übung', 'Was Sie tun', 'Worauf geachtet wird'],
      rows: [
        [
          'Selbstpräsentation',
          'Sich in wenigen Minuten vorstellen',
          'Aufbau, Motivation, Zeitgefühl',
        ],
        ['Gruppendiskussion', 'Mit anderen ein Ergebnis finden', 'Zuhören, Argumente, Fairness'],
        [
          'Postkorb',
          'Nachrichten und Aufgaben ordnen',
          'Prioritäten, Entscheidungen unter Zeitdruck',
        ],
        [
          'Rollenspiel',
          'Ein Kunden- oder Mitarbeitergespräch führen',
          'Gesprächsführung, Lösungsweg',
        ],
        ['Fallstudie', 'Ein Problem analysieren und vorstellen', 'Annahmen, Logik, Darstellung'],
        ['Leistungstest', 'Aufgaben zu Logik, Zahlen, Sprache', 'Tempo und Genauigkeit'],
      ],
    },
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
  primaryAction: {
    label: 'Interviewtraining in den Tarifen vergleichen',
    href: '/de/tariffs',
    note: 'Zum Assessment-Center gehört meist auch ein Einzelgespräch. Dieses Gespräch können Sie bei OpenQareer in einem kostenpflichtigen Tarif üben, Gruppenübungen nicht.',
    signedIn: true,
  },
  sections: [
    {
      id: 'einladung',
      title: 'Was Sie nach der Einladung klären',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Verbreitet ist das Verfahren laut Bundesagentur für Arbeit bei dualen Studiengängen, Banken, Versicherungen, internationalen Konzernen und im öffentlichen Dienst. Welche Übungen auf Sie zukommen, legt jeder Arbeitgeber selbst fest.',
          sourceIds: ['ba'],
        },
        {
          kind: 'example',
          title: 'Rückfrage per E-Mail',
          text: 'Guten Tag Herr Lindner,\n\nvielen Dank für die Einladung zum Assessment-Center am 9. März. Ich nehme gern teil.\n\nDrei kurze Fragen: Von wann bis wann ist der Tag geplant? Soll ich eine Selbstpräsentation mitbringen, und wenn ja, wie lang? Werden die Fahrtkosten übernommen?\n\nFreundliche Grüße\nJule Hartung',
          why: 'Die Mail sagt zu und fragt nur nach dem Rahmen. Nach den Bewertungskriterien müssen Sie nicht fragen, oft werden sie zu Beginn erklärt.',
        },
        {
          kind: 'paragraph',
          text: 'Findet der Termin online statt, kommt eine Frage dazu: Mit welchem Programm wird gearbeitet? Testen Sie Kamera, Ton und Bildschirmfreigabe am Vortag, nicht zehn Minuten vorher.',
        },
      ],
    },
    {
      id: 'ablauf',
      title: 'So läuft der Tag ab',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Begrüßung, Vorstellung der Beobachter, Zeitplan.',
            'Übungen allein und in der Gruppe, dazwischen Pausen.',
            'Tests, Präsentation oder Fallstudie.',
            'Einzelgespräch zu Lebenslauf und Motivation.',
            'Rückmeldung und Hinweis, wie es weitergeht.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Die Reihenfolge wechselt. Die Beobachter kommen meist aus der Personalabteilung oder sind Führungskräfte. Rechnen Sie damit, dass auch das gemeinsame Mittagessen einen Eindruck hinterlässt.',
          sourceIds: ['ba', 'kb'],
        },
        {
          kind: 'paragraph',
          text: 'Wer eine Übung verpatzt, hat noch mehrere vor sich. Haken Sie sie ab, bevor die nächste beginnt.',
        },
      ],
    },
    {
      id: 'selbstpraesentation',
      title: 'Die Selbstpräsentation',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Zwei bis drei Minuten nennt die Bundesagentur, bis zu fünf die Karrierebibel. Es gilt die Vorgabe in Ihrer Einladung. Drei Teile reichen: woher Sie kommen, was Sie können, warum Sie hier sitzen.',
          sourceIds: ['ba', 'kb'],
        },
        {
          kind: 'example',
          title: 'Zwei Minuten für ein Traineeprogramm in der Logistik',
          text: 'Ich habe in Bremen Wirtschaftsingenieurwesen studiert und nebenbei zwei Jahre in einem Lager gearbeitet, erst am Band, dann in der Disposition. Dort habe ich gemerkt, dass mich Abläufe mehr interessieren als Maschinen.\n\nIn meiner Abschlussarbeit habe ich untersucht, warum Lkw an einem Tor warten. Die Ursache war die Reihenfolge der Papiere. Nach der Umstellung standen die Fahrer im Schnitt elf Minuten kürzer.\n\nIn Ihrem Programm wechselt man nach sechs Monaten vom Lager in die Planung. Genau diese beiden Seiten möchte ich verbinden.',
          why: 'Ein roter Faden, ein Ergebnis mit Zahl und ein Grund, der nur zu diesem Arbeitgeber passt.',
        },
        {
          kind: 'paragraph',
          text: 'Nehmen Sie sich mit dem Handy auf. Beim zweiten Anhören fallen die Sätze auf, die Sie streichen können.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Selbstvorstellung aufbauen',
              href: '/de/blog/erzaehlen-sie-etwas-ueber-sich',
            },
          ],
        },
      ],
    },
    {
      id: 'postkorb',
      title: 'Postkorbübung: eine Aufgabe mit Lösung',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sie bekommen einen Stapel Nachrichten und zu wenig Zeit. Lesen Sie erst alles, dann entscheiden Sie. Versuchen Sie es hier selbst, bevor Sie auf die Entscheidungen schauen. Lage: Montag, 8:30 Uhr. Um 9:00 Uhr beginnt eine Sitzung, die bis 11:00 Uhr dauert.',
        },
        {
          kind: 'table',
          caption: 'Fünf Nachrichten, 30 Minuten',
          head: ['Nachricht', 'Mögliche Entscheidung'],
          rows: [
            [
              'Ein Kunde hat für seine Lieferung um 10 Uhr noch keine Bestätigung',
              'Sofort: Kollegin in der Disposition anrufen, Kunden kurz informieren',
            ],
            [
              'Der Chef braucht bis 12 Uhr eine Zahl für seinen Bericht',
              'Nach der Sitzung selbst erledigen, Eingang kurz bestätigen',
            ],
            [
              'Eine Mitarbeiterin ist krank, ihre Schicht beginnt um 14 Uhr',
              'Vor der Sitzung an die Schichtleitung geben, Rückmeldung bis 11 Uhr erbitten',
            ],
            ['Einladung zum Sommerfest, Antwort bis Freitag', 'Später'],
            [
              'Beschwerde vom letzten Monat, ohne Frist',
              'Am Nachmittag beantworten, heute den Eingang bestätigen',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Es gibt selten nur eine richtige Reihenfolge. Wichtig ist, dass Sie sie begründen können: Was passiert, wenn ich warte? Wer kann es außer mir erledigen?',
        },
      ],
    },
    {
      id: 'gruppe',
      title: 'Gruppendiskussion und Rollenspiel',
      blocks: [
        {
          kind: 'paragraph',
          text: 'In der Gruppendiskussion sitzen laut Karrierebibel meist vier bis acht Personen und reden 15 bis 45 Minuten. Sie müssen sich nicht durchsetzen. Die Bundesagentur rät, fair zu bleiben, klar zu argumentieren und den anderen zuzuhören.',
          sourceIds: ['gruppe', 'ba'],
        },
        {
          kind: 'compare',
          weak: 'Dreimal hintereinander die eigene Position wiederholen.',
          strong:
            '„Wir haben zwei Vorschläge und noch zehn Minuten. Wollen wir sie an den Kosten messen? Herr Yıldız, Sie wollten dazu etwas sagen.“',
        },
        {
          kind: 'paragraph',
          text: 'Wenn Sie eher still sind: Übernehmen Sie die Uhr oder das Mitschreiben. Auf diesem Weg kommen Sie zu Wort, ohne jemanden zu unterbrechen.',
        },
        {
          kind: 'paragraph',
          text: 'Im Rollenspiel steht oft ein verärgerter Kunde vor Ihnen. Lassen Sie ihn ausreden, wiederholen Sie sein Anliegen in einem Satz und bieten Sie dann eine Lösung an, die Sie auch einhalten könnten.',
        },
      ],
    },
    {
      id: 'oeffentlicher-dienst',
      title: 'Assessment-Center im öffentlichen Dienst',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Hier sind die Bausteine manchmal öffentlich nachzulesen. Für den höheren Auswärtigen Dienst nennt die Verordnung fünf: strukturiertes Interview, Gespräch mit einer Psychologin oder einem Psychologen, Kurzvortrag, Simulationsaufgabe und Gruppenaufgabe. Sie können einzeln oder kombiniert eingesetzt und ergänzt werden.',
          sourceIds: ['hadvdv'],
        },
        {
          kind: 'paragraph',
          text: 'Bewerben Sie sich für eine Beamtenlaufbahn, suchen Sie deshalb nach der Verordnung über den Vorbereitungsdienst. Bei anderen Stellen hilft eine Frage an die Kontaktperson in der Ausschreibung.',
        },
      ],
    },
    {
      id: 'plan',
      title: 'Vorbereitung in einer Woche',
      blocks: [
        {
          kind: 'checklist',
          title: 'Sieben Tage bis zum Termin',
          items: [
            'Tag 1: Anzeige lesen, fünf Anforderungen notieren, zu jeder ein eigenes Beispiel',
            'Tag 2: Selbstpräsentation schreiben und auf die Vorgabe kürzen',
            'Tag 3: Übungs-Assessment-Center der Bundesagentur durchgehen',
            'Tag 4: mit zwei Freunden diskutieren, 20 Minuten mit Uhr',
            'Tag 5: Logik- und Rechenaufgaben unter Zeitdruck',
            'Tag 6: Neues über das Unternehmen lesen, eigene Fragen aufschreiben',
            'Tag 7: Anreise prüfen, Kleidung bereitlegen, früh schlafen',
          ],
        },
      ],
      action: {
        label: 'Tarife mit Übungsgesprächen ansehen',
        href: '/de/tariffs',
        note: 'Wie viele Trainings im Monat enthalten sind, steht beim jeweiligen Tarif.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Was bedeutet Assessment-Center?',
      answer:
        'Es ist ein Auswahlverfahren, bei dem Bewerberinnen und Bewerber mehrere Aufgaben bearbeiten und dabei beobachtet werden. Ein eigenes Gebäude ist damit nicht gemeint.',
    },
    {
      question: 'Kann man durchfallen?',
      answer:
        'Eine Absage ist möglich. Bitten Sie dann um Rückmeldung zu einzelnen Übungen, damit können Sie sich auf das nächste Verfahren gezielter vorbereiten.',
    },
    {
      question: 'Was ziehe ich an?',
      answer:
        'Etwas, das zur Branche passt und in dem Sie einen ganzen Tag sitzen, stehen und präsentieren können. Neue Schuhe sind keine gute Idee.',
    },
    {
      question: 'Worin unterscheidet sich ein Einzelassessment?',
      answer:
        'Sie sind allein mit den Beobachtern, Gruppenübungen fallen weg. Laut Karrierebibel wird es vor allem für Führungspositionen genutzt und dauert meist höchstens einen Tag.',
    },
    {
      question: 'Wie gehe ich mit Lampenfieber um?',
      answer:
        'Lernen Sie nur die ersten zwei Sätze Ihrer Vorstellung auswendig. Danach trägt der Aufbau. Und fragen Sie nach, wenn eine Aufgabe unklar ist, das ist erlaubt.',
    },
  ],
  sources: [
    {
      id: 'ba',
      title: 'Assessment-Center: Alles, was du wissen musst',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/bildung/bewerbung/assessmentcenter',
      date: '2026-12-22',
    },
    {
      id: 'kb',
      title: 'Assessment-Center: Ablauf und Übungen',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/assessment-center/',
      date: '2026-12-22',
    },
    {
      id: 'gruppe',
      title: 'Gruppendiskussion im Assessment-Center',
      publisher: 'Karrierebibel',
      url: 'https://karrierebibel.de/gruppendiskussion-assessment/',
      date: '2026-12-22',
    },
    {
      id: 'hadvdv',
      title: '§ 10 HADVDV: Mündlicher Teil des Auswahlverfahrens',
      publisher: 'Bundesministerium der Justiz',
      url: 'https://www.gesetze-im-internet.de/hadvdv/__10.html',
      date: '2026-12-22',
    },
  ],
  related: [
    'erzaehlen-sie-etwas-ueber-sich',
    'staerken-und-schwaechen',
    'zweites-vorstellungsgespraech',
  ],
  queries: [
    'assessment center vorbereitung',
    'assessment center übungen',
    'assessment center ablauf',
    'assessment center bedeutung',
  ],
};
