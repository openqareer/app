import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ZWISCHENZEUGNIS: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'zwischenzeugnis-anfordern',
  title: 'Zwischenzeugnis anfordern: Gründe, Text, Zeitpunkt',
  description:
    'Zwischenzeugnis anfordern, ohne Misstrauen zu wecken: anerkannte Gründe, Musterschreiben, eigener Entwurf und warum es für das Endzeugnis so viel wert ist.',
  h1: 'Zwischenzeugnis anfordern: Gründe, Text, Zeitpunkt',
  crumb: 'Zwischenzeugnis',
  eyebrow: 'Arbeitszeugnis',
  lead: 'Ihre Chefin geht im März, und sie ist die Einzige, die weiß, was Sie in den letzten vier Jahren geleistet haben. Das ist der beste Zeitpunkt für ein Zwischenzeugnis.',
  short: {
    text: 'Ein Zwischenzeugnis können Sie verlangen, wenn Sie einen triftigen Grund haben. Anerkannt sind zum Beispiel ein Wechsel der Führungskraft, eine Versetzung, eine längere Elternzeit, eine angekündigte Kündigung oder eine Bewerbung. Bitten Sie schriftlich darum, nennen Sie den Grund in einem Satz und legen Sie eine Liste Ihrer Aufgaben bei. Fragen Sie, solange die Person noch da ist, die Sie beurteilen kann.',
    table: {
      caption: 'Gründe und wie sie wirken',
      head: ['Grund', 'Wirkung beim Arbeitgeber'],
      rows: [
        ['Führungskraft wechselt', 'Unauffällig, wird erwartet'],
        ['Neue Aufgabe oder Abteilung', 'Unauffällig'],
        ['Elternzeit oder langes Sabbatical', 'Unauffällig'],
        ['Betrieb wird verkauft', 'Unauffällig, viele fragen gleichzeitig'],
        ['Bewerbung bei anderen', 'Verrät, dass Sie suchen'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Aufgabenliste aus dem Lebenslauf übernehmen',
    href: '/signup',
    note: 'Ihre Stationen und Ergebnisse liegen nach dem Hochladen geordnet vor. Die aktuelle Station ist die Grundlage für den Entwurf.',
    signedIn: true,
  },
  sections: [
    {
      id: 'anspruch',
      title: 'Habe ich einen Anspruch?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Die Gewerbeordnung regelt nur das Zeugnis am Ende eines Arbeitsverhältnisses. Den Anspruch auf ein Zwischenzeugnis haben Gerichte aus den Pflichten des Arbeitgebers abgeleitet. Voraussetzung ist ein berechtigtes Interesse. Nennen Sie gar keinen Grund, darf der Arbeitgeber ablehnen. Manche Tarifverträge gehen weiter, ein Blick lohnt sich.',
          sourceIds: ['gewo', 'haufe'],
        },
      ],
    },
    {
      id: 'schreiben',
      title: 'Musterschreiben',
      blocks: [
        {
          kind: 'example',
          title: 'Bitte bei Wechsel der Leitung',
          text: 'Betreff: Zwischenzeugnis\n\nLiebe Frau Wieland,\n\nSie haben meine Arbeit seit 2022 begleitet und wechseln Ende März nach Stuttgart. Deshalb bitte ich um ein qualifiziertes Zwischenzeugnis, das Leistung und Verhalten umfasst.\n\nIm Anhang finden Sie eine Liste meiner Aufgaben und Projekte. Passt es Ihnen bis zum 12. März? Dann bleibt Zeit für Rückfragen.\n\nViele Grüße\nPhilipp Roth',
          why: 'Ein neutraler Grund, ein Termin vor dem Abschied und die Vorarbeit gleich dabei.',
        },
        {
          kind: 'compare',
          weak: 'Ich bräuchte mal ein Zeugnis, man weiß ja nie.',
          strong:
            'Zum 1. Mai wechsle ich in die Qualitätssicherung. Für die Zeit in der Fertigung bitte ich um ein Zwischenzeugnis.',
        },
      ],
    },
    {
      id: 'entwurf',
      title: 'Wenn Sie den Entwurf selbst schreiben sollen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Das kommt oft vor und ist eine gute Gelegenheit. Bleiben Sie bei dem, was Ihre Leitung unterschreiben kann. Übertreibungen fallen auf, sobald jemand nachfragt.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Einleitung: Name, Eintrittsdatum, Position, ein Satz zum Unternehmen.',
            'Aufgaben: fünf bis acht Punkte, der wichtigste zuerst.',
            'Leistung: Fachwissen, Arbeitsweise, ein konkretes Ergebnis, zusammenfassende Note.',
            'Verhalten: gegenüber Vorgesetzten, Kollegen, Kunden.',
            'Schluss: Anlass, Dank, Wunsch nach weiterer Zusammenarbeit.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Geschrieben wird im Präsens, abgeschlossene Projekte stehen in der Vergangenheit. Ein Satz des Bedauerns fehlt, denn Sie bleiben ja. Auf Dank und gute Wünsche besteht kein Anspruch.',
          sourceIds: ['haufe'],
        },
        {
          kind: 'table',
          caption: 'Bausteine im Präsens',
          head: ['Teil', 'Beispiel'],
          rows: [
            ['Fachwissen', '„Herr Roth verfügt über sehr gute Kenntnisse in der Messtechnik.“'],
            ['Ergebnis', '„2025 hat er die Prüfzeit pro Bauteil um ein Drittel gesenkt.“'],
            ['Note', '„Er erledigt seine Aufgaben stets zu unserer vollen Zufriedenheit.“'],
            [
              'Schluss',
              '„Dieses Zwischenzeugnis wird wegen des Wechsels der Abteilungsleitung ausgestellt.“',
            ],
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Formulierungen und Noten im Arbeitszeugnis',
              href: '/de/blog/arbeitszeugnis-formulierungen',
            },
          ],
        },
      ],
    },
    {
      id: 'bindung',
      title: 'Warum es sich später auszahlt',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Von einem Zwischenzeugnis darf der Arbeitgeber im Endzeugnis nicht ohne Anlass nach unten abweichen. Er bräuchte dafür Gründe aus der Zeit danach. Ein gutes Zwischenzeugnis schützt also auch, falls es am Ende Streit gibt.',
          sourceIds: ['haufe'],
        },
        {
          kind: 'paragraph',
          text: 'Prüfen Sie es deshalb so genau wie ein Endzeugnis. Fehler lassen sich jetzt leichter korrigieren, denn Sie sehen sich noch jeden Tag.',
        },
      ],
    },
    {
      id: 'bewerbung',
      title: 'In der Bewerbung verwenden',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ein Zwischenzeugnis aus den letzten zwei Jahren ersetzt in der Bewerbung das Endzeugnis, das Sie noch nicht haben können. Haben Sie keines, ist das kein Mangel. Schreiben Sie auf Nachfrage: „Ich bin in ungekündigter Stellung und habe deshalb noch kein aktuelles Zeugnis.“',
        },
        {
          kind: 'links',
          items: [
            { label: 'Bewerbung per E-Mail verschicken', href: '/de/blog/bewerbung-per-email' },
          ],
        },
      ],
      action: {
        label: 'Bewerbung aus der laufenden Stelle vorbereiten',
        href: '/signup',
        note: 'Suchen können Sie, ohne dass Ihr Arbeitgeber davon erfährt. Verschickt wird erst etwas, wenn Sie es selbst tun.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Wie lange darf der Arbeitgeber brauchen?',
      answer:
        'Eine feste Frist steht nicht im Gesetz. Zwei bis drei Wochen sind ein fairer Zeitraum. Setzen Sie selbst ein Datum und erinnern Sie freundlich.',
    },
    {
      question: 'Wie oft kann ich eines verlangen?',
      answer:
        'So oft ein neuer triftiger Grund entsteht. Zwei Zeugnisse in einem halben Jahr ohne Veränderung wird niemand schreiben wollen.',
    },
    {
      question: 'Was mache ich bei einer Ablehnung?',
      answer:
        'Fragen Sie nach dem Grund und wenden Sie sich an den Betriebsrat, falls es einen gibt. Notfalls entscheidet das Arbeitsgericht. Überlegen Sie vorher, ob es Ihnen das wert ist.',
    },
    {
      question: 'Verrät die Bitte, dass ich gehen will?',
      answer:
        'Bei einem Wechsel der Leitung oder der Aufgabe nicht. Fragen Sie ohne solchen Anlass, wird man es vermuten.',
    },
  ],
  sources: [
    {
      id: 'gewo',
      title: '§ 109 GewO: Zeugnis',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/gewo/__109.html',
      date: '2026-12-21',
    },
    {
      id: 'haufe',
      title: 'Zwischenzeugnis: Anspruch, Inhalt und Schlussformel',
      publisher: 'Haufe',
      url: 'https://www.haufe.de/hr/magazin/zwischenzeugnis-anspruch-inhalt-schlussformel',
      date: '2026-12-21',
    },
  ],
  related: [
    'arbeitszeugnis-formulierungen',
    'wiedereinstieg-nach-elternzeit',
    'jobwechsel-gruende-im-gespraech',
  ],
  queries: [
    'zwischenzeugnis anfordern',
    'zwischenzeugnis grund',
    'zwischenzeugnis muster',
    'zwischenzeugnis anfordern text',
  ],
};
