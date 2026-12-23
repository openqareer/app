import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_XING_JOBSUCHE: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'xing-jobsuche',
  title: 'Jobsuche auf XING: was die Plattform heute leistet',
  description:
    'XING ist heute eine Jobplattform. So richten Sie Profil, Job-Wünsche und Suchauftrag ein, prüfen Gehaltsangaben und entscheiden, ob LinkedIn besser passt.',
  h1: 'Jobsuche auf XING: was die Plattform heute leistet',
  crumb: 'Jobsuche auf XING',
  eyebrow: 'Jobsuche',
  lead: 'Viele haben ein XING-Profil von früher und wissen nicht, ob es sich noch lohnt. Gruppen und Veranstaltungen gibt es dort nicht mehr. Geblieben ist die Jobsuche, und auf sie hat sich XING ausgerichtet.',
  short: {
    text: 'XING eignet sich für die Jobsuche in Deutschland, Österreich und der Schweiz, vor allem wenn Sie auf Deutsch suchen. Die App nennt über eine Million Jobs und mehr als 20.000 Recruiter. Bringen Sie zuerst Ihr Profil auf den heutigen Stand, tragen Sie dann Ihre Job-Wünsche ein und starten Sie einen Suchauftrag. Für internationale Unternehmen und englischsprachige Stellen nehmen Sie LinkedIn dazu.',
    table: {
      caption: 'XING oder LinkedIn?',
      head: ['Sie suchen', 'Beginnen Sie mit'],
      rows: [
        ['Stelle im deutschen Mittelstand', 'XING'],
        ['Stelle auf Englisch oder im Ausland', 'LinkedIn'],
        ['Konzern in Deutschland', 'Beiden, dazu die Karriereseite'],
        ['Fachlicher Austausch und Kontakte', 'LinkedIn'],
        ['Bewertungen zum Arbeitgeber', 'XING, dort sind sie von kununu eingebunden'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Stellen nach eigener Erfahrung finden',
    href: '/signup',
    note: 'Der Dienst liest Ihren Lebenslauf, zeigt passende Stellen und erklärt, warum sie passen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'heute',
      title: 'Was aus XING geworden ist',
      blocks: [
        {
          kind: 'paragraph',
          text: 'XING war lange das deutschsprachige Netzwerk für Geschäftskontakte. 2023 stellte es Gruppen und Veranstaltungen ein. Seitdem versteht es sich als Jobplattform. Es gehört seit Juni 2025 vollständig zu Burda.',
          sourceIds: ['wiki', 'pw'],
        },
        {
          kind: 'paragraph',
          text: 'Laut App Store hat XING rund 22 Millionen Mitglieder. Wie viele davon noch regelmäßig hineinschauen, steht dort nicht. Für Ihre Suche zählt etwas anderes: Finden Sie in Ihrem Beruf und Ihrer Region genug frische Anzeigen? Das sehen Sie nach fünf Minuten.',
          sourceIds: ['app'],
        },
      ],
    },
    {
      id: 'einrichten',
      title: 'In 30 Minuten eingerichtet',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Aktualisieren Sie die letzten zwei Stationen. Schreiben Sie den Titel so, wie er in Anzeigen steht, auch wenn er bei Ihnen intern anders heißt.',
            'Ergänzen Sie zu jeder Station zwei Aufgaben und ein Ergebnis.',
            'Tragen Sie Ihre Job-Wünsche ein: Karrierestufe, Arbeitsort oder Homeoffice und Wunschgehalt.',
            'Legen Sie einen Suchauftrag mit Beruf und Ort an. Zwei enge Aufträge bringen mehr als ein weiter.',
            'Prüfen Sie in den Einstellungen, wer Ihre Job-Wünsche und Ihre Wechselabsicht sehen kann.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Der letzte Schritt ist wichtig, wenn Ihr Arbeitgeber nichts wissen soll. Die Hilfeseiten von XING konnten wir ohne Anmeldung nicht öffnen. Verlassen Sie sich deshalb auf das, was in Ihrem Konto steht, und schauen Sie nach, ob Ihr heutiger Arbeitgeber richtig eingetragen ist.',
        },
        {
          kind: 'compare',
          weak: 'Specialist Operations II, verantwortlich für diverse Prozesse.',
          strong:
            'Sachbearbeiterin Auftragsabwicklung: rund 50 Aufträge am Tag in SAP erfasst, Liefertermine mit Lager und Spedition abgestimmt.',
        },
      ],
    },
    {
      id: 'anzeigen',
      title: 'Anzeigen richtig lesen',
      blocks: [
        {
          kind: 'checklist',
          title: 'Vor der Bewerbung kurz prüfen',
          items: [
            'Steht die Stelle auch auf der Karriereseite des Arbeitgebers?',
            'Stammt die Gehaltsspanne vom Arbeitgeber, oder ist sie geschätzt?',
            'Wer hat die Anzeige veröffentlicht, das Unternehmen selbst oder eine Personalvermittlung?',
            'Führt der Knopf zur Seite des Arbeitgebers, oder geht Ihr Profil direkt raus?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Eine geschätzte Spanne taugt als erster Anhaltspunkt, zusagen wird sie Ihnen niemand. Bei Bewertungen lesen Sie die Texte aus dem letzten Jahr und achten auf Ihre Abteilung. Die Durchschnittsnote sagt wenig.',
        },
        {
          kind: 'paragraph',
          text: 'Beim schnellen Bewerben geht oft nur das Profil an den Arbeitgeber. Bei Stellen, die Sie wirklich wollen, nehmen Sie sich die Zeit für einen Lebenslauf, der auf die Anzeige zugeschnitten ist.',
        },
      ],
      action: {
        label: 'Lebenslauf für die Stelle vorbereiten',
        href: '/signup',
        note: 'Der Dienst passt Lebenslauf und Anschreiben an die Anzeige an. Sie prüfen beides und bewerben sich selbst.',
        signedIn: true,
      },
    },
    {
      id: 'recruiter',
      title: 'Wenn sich Recruiter melden',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Viele Nachrichten gehen an Dutzende Leute gleichzeitig. Antworten Sie kurz und fragen Sie nach dem, was für Ihre Entscheidung fehlt.',
        },
        {
          kind: 'example',
          title: 'Antwort auf eine Anfrage',
          text: 'Guten Tag Herr Lorenz,\n\ndanke für Ihre Nachricht. Die Aufgabe klingt interessant. Bevor wir telefonieren, drei Fragen: Für welches Unternehmen suchen Sie, welche Gehaltsspanne ist vorgesehen, und wie viele Tage im Büro werden erwartet?\n\nBitte leiten Sie meinen Lebenslauf erst weiter, wenn ich zugestimmt habe.\n\nFreundliche Grüße\nNadine Voss',
          why: 'Der letzte Satz verhindert, dass derselbe Arbeitgeber Ihre Unterlagen zweimal von verschiedenen Vermittlern bekommt.',
        },
        {
          kind: 'paragraph',
          text: 'Vorsicht bei Anfragen, in denen Sie früh Geld zahlen, einen Ausweis schicken oder in einen Messenger wechseln sollen. Seriöse Vermittler verlangen das vor einem Gespräch nicht.',
        },
      ],
    },
    {
      id: 'beenden',
      title: 'Jobsuche beenden oder deaktivieren',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Haben Sie eine Stelle gefunden, räumen Sie in dieser Reihenfolge auf: Suchaufträge löschen, Wechselabsicht in den Job-Wünschen zurücksetzen, offene Anfragen kurz absagen. Das Profil können Sie behalten. Tragen Sie die neue Stelle erst nach der Probezeit ein, wenn Ihnen das lieber ist.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Kostet die Jobsuche auf XING etwas?',
      answer:
        'Die App ist kostenlos und bietet zusätzlich bezahlte Funktionen an. Suchen und bewerben Sie sich zuerst ohne Abo und prüfen Sie nach ein paar Wochen, ob Ihnen etwas fehlt.',
    },
    {
      question: 'Reicht ein Profil auf XING statt eines Lebenslaufs?',
      answer:
        'Für eine erste Anfrage oft schon. Für eine Bewerbung schicken Sie besser einen Lebenslauf mit, der zur Anzeige passt.',
    },
    {
      question: 'Sieht mein Chef, dass ich suche?',
      answer:
        'Das hängt von Ihren Einstellungen ab. Prüfen Sie die Sichtbarkeit in Ihrem Konto, bevor Sie eine Wechselabsicht eintragen. Ein plötzlich komplett überarbeitetes Profil kann Kollegen trotzdem auffallen.',
    },
    {
      question: 'Sollten XING und LinkedIn übereinstimmen?',
      answer:
        'Ja, bei Arbeitgebern, Titeln und Zeiträumen. Abweichungen führen zu Rückfragen, auch wenn sie nur ein Versehen sind.',
    },
  ],
  sources: [
    {
      id: 'app',
      title: 'XING – Jobs, die zu Dir passen',
      publisher: 'App Store, New Work SE',
      url: 'https://apps.apple.com/de/app/xing-jobs-die-zu-dir-passen/id297625850',
      date: '2026-12-21',
    },
    {
      id: 'wiki',
      title: 'Xing (Job-Plattform)',
      publisher: 'Wikipedia',
      url: 'https://de.wikipedia.org/wiki/Xing_(Job-Plattform)',
      date: '2026-12-21',
    },
    {
      id: 'pw',
      title: 'Xing will Job-Plattform für alle werden',
      publisher: 'Personalwirtschaft',
      url: 'https://www.personalwirtschaft.de/news/recruiting/xing-will-job-plattform-fuer-alle-werden-153102/',
      date: '2023-03-27',
    },
  ],
  related: ['keine-antwort-auf-bewerbung', 'bewerbung-ohne-anschreiben', 'jobwechsel-mit-50'],
  queries: [
    'xing jobsuche',
    'xing jobs',
    'xing oder linkedin jobsuche',
    'xing jobsuche deaktivieren',
  ],
};
