import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_ARBEITSAGENTUR_JOBSUCHE: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'arbeitsagentur-jobsuche',
  title: 'Jobsuche der Arbeitsagentur: Filter, App und Grenzen',
  description:
    'So nutzen Sie die Jobsuche der Bundesagentur für Arbeit: Filter gegen Zeitarbeit, gespeicherte Suchen, App, Konto und wofür Sie andere Portale brauchen.',
  h1: 'Jobsuche der Arbeitsagentur: Filter, App und Grenzen',
  crumb: 'Jobsuche der Arbeitsagentur',
  eyebrow: 'Jobsuche',
  lead: 'Die Stellenbörse der Bundesagentur für Arbeit dürfen alle benutzen, auch wer noch angestellt ist. Mit den Voreinstellungen zeigt sie allerdings sehr viel auf einmal.',
  short: {
    text: 'Suchen Sie auf arbeitsagentur.de/jobsuche ohne Anmeldung nach Beruf, Ort und Umkreis. Mit drei Einstellungen wird die Liste brauchbar: Zeitarbeit ausblenden, Arbeitszeit wählen, nach neuester Veröffentlichung sortieren. Am 21. Dezember 2026 standen dort rund 707.000 Jobs. Stark ist die Börse bei Handwerk, Pflege, Produktion, Verwaltung und regionalen Betrieben. Für Fach- und Führungspositionen in Konzernen suchen Sie zusätzlich auf Karriereseiten und anderen Portalen.',
    table: {
      caption: 'Mit und ohne Konto',
      head: ['Funktion', 'Ohne Konto', 'Mit Konto'],
      rows: [
        ['Suchen, filtern, sortieren', 'Ja', 'Ja'],
        ['Homeoffice und Zeitarbeit filtern', 'Ja', 'Ja'],
        ['Suchen speichern, Benachrichtigung', 'Auf der Webseite nicht', 'Ja'],
        ['Notiz und Bewerbungsstatus', 'Auf der Webseite nicht', 'Ja'],
        ['Stellengesuch und Bewerberprofil', 'Nein', 'Ja'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Zusätzlich auf Karriereseiten suchen',
    href: '/signup',
    note: 'OpenQareer sammelt Stellen von den Karriereseiten der Unternehmen und zeigt, wie gut sie zu Ihnen passen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'suche',
      title: 'Eine Suche, die passt',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Beginnen Sie mit der üblichen Berufsbezeichnung, etwa „Fachkraft für Lagerlogistik“.',
            'Setzen Sie den Umkreis nach Ihrem Arbeitsweg. 25 Kilometer sind voreingestellt.',
            'Blenden Sie Zeitarbeit aus, wenn Sie direkt beim Betrieb arbeiten möchten.',
            'Wählen Sie Arbeitszeit und, falls wichtig, Homeoffice.',
            'Sortieren Sie nach der neuesten Veröffentlichung und lesen Sie die ersten zwei Seiten.',
            'Wiederholen Sie die Suche mit einem zweiten Namen für dieselbe Arbeit, zum Beispiel „Lagerist“.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Schritt 6 bringt oft am meisten. Arbeitgeber benennen gleiche Stellen verschieden, und wer nur einen Begriff eingibt, übersieht einen Teil der Angebote. Andere Bezeichnungen finden Sie im BERUFENET.',
          sourceIds: ['js'],
        },
      ],
    },
    {
      id: 'speichern',
      title: 'Suchen speichern und Bewerbungen verfolgen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mit einem Konto speichern Sie Suchen, bekommen Nachrichten bei neuen Angeboten und hinterlegen Unterlagen für die Online-Bewerbung. Für die Anmeldung brauchen Sie neben dem Passwort einen zweiten Schritt, zum Beispiel einen Passkey oder einen Code aus einer App. Richten Sie das in Ruhe ein, nicht kurz vor einer Frist.',
          sourceIds: ['ba', 'folien'],
        },
        {
          kind: 'paragraph',
          text: 'Die App „Jobsuche“ zeigt Stellen auf einer Karte und merkt sich Suchen und Favoriten. Zu jeder Stelle können Sie einen Status wie „Beworben“ oder „Eingeladen“ und eine Notiz eintragen. Das ersetzt für viele die eigene Tabelle.',
          sourceIds: ['app'],
        },
        {
          kind: 'example',
          title: 'Notiz zu einer Stelle',
          text: 'Beworben am 8.1. per E-Mail an Frau Kolb. Schichtzulage steht nicht in der Anzeige, im Gespräch fragen. Nachfragen am 22.1.',
          why: 'Wenn zwei Wochen später das Telefon klingelt, wissen Sie sofort, worum es geht.',
        },
      ],
    },
    {
      id: 'apps',
      title: 'Jobsuche-App oder BA-mobil?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es gibt zwei Apps. „Jobsuche“ ist für alle, die Stellen suchen. „BA-mobil“ richtet sich an Menschen, die bei der Agentur gemeldet sind: Dort liegen Vermittlungsvorschläge, Termine, Bescheide und Nachrichten.',
          sourceIds: ['ba', 'folien'],
        },
        {
          kind: 'paragraph',
          text: 'Schauen Sie regelmäßig hinein, wenn Sie Arbeitslosengeld bekommen. Ein Vermittlungsvorschlag ist etwas anderes als ein Tipp: Wer ein zumutbares Angebot nach Belehrung ohne wichtigen Grund ablehnt, riskiert eine Sperrzeit.',
          sourceIds: ['p159'],
        },
      ],
    },
    {
      id: 'pruefen',
      title: 'Anzeigen prüfen',
      blocks: [
        {
          kind: 'checklist',
          title: 'Bevor Sie sich bewerben',
          items: [
            'Wer ist der Arbeitgeber: der Betrieb selbst, eine Zeitarbeitsfirma oder eine private Vermittlung?',
            'Ist die Stelle befristet, und wie lange?',
            'Steht sie auch auf der Webseite des Unternehmens?',
            'Stimmen Adresse und E-Mail-Domain mit der Firma überein?',
            'Wird vor einem Gespräch eine Ausweiskopie oder eine Zahlung verlangt? Dann brechen Sie ab und melden die Anzeige.',
          ],
        },
        {
          kind: 'compare',
          weak: '„Wir suchen für unseren namhaften Kunden zuverlässige Mitarbeiter (m/w/d), Top-Verdienst!“',
          strong:
            '„Tischlerei Overbeck, Lingen: Tischler (m/w/d) für Innenausbau, unbefristet, 38 Stunden, Montage höchstens zwei Tage im Monat.“',
        },
      ],
    },
    {
      id: 'grenzen',
      title: 'Was Sie dort nicht finden',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Kein Portal kennt alle Stellen. Manche Unternehmen veröffentlichen nur auf ihrer eigenen Seite, manche besetzen über Empfehlungen. Die Bundesagentur selbst rät, auf möglichst vielen Kanälen zu suchen.',
          sourceIds: ['ba'],
        },
        {
          kind: 'table',
          caption: 'Wo Sie zusätzlich suchen',
          head: ['Sie suchen', 'Ergänzen Sie'],
          rows: [
            ['Verwaltung und Behörden', 'bund.de und die Seiten der Kommunen'],
            ['Hotel und Gastronomie', 'Hotelcareer'],
            ['IT, Vertrieb, Management', 'Stepstone, LinkedIn, Karriereseiten'],
            ['Betriebe in der Nähe', 'Webseiten der Betriebe, Initiativbewerbung'],
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Initiativbewerbung schreiben', href: '/de/blog/initiativbewerbung' },
            { label: 'Jobsuche auf XING', href: '/de/blog/xing-jobsuche' },
          ],
        },
      ],
      action: {
        label: 'Übereinstimmung mit einer Stelle prüfen',
        href: '/signup',
        note: 'Sie sehen, welche Anforderungen Sie erfüllen und was fehlt, bevor Sie Zeit in eine Bewerbung stecken.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Kostet die Jobsuche der Arbeitsagentur etwas?',
      answer: 'Nein, weder für Suchende noch in der App.',
    },
    {
      question: 'Muss ich arbeitslos sein, um sie zu nutzen?',
      answer:
        'Nein. Sie können ohne Anmeldung suchen, und auch ein Konto ist unabhängig davon, ob Sie Leistungen beziehen.',
    },
    {
      question: 'Sieht mein Arbeitgeber mein Stellengesuch?',
      answer:
        'Ein Stellengesuch ist dafür gedacht, dass Arbeitgeber es finden. Prüfen Sie beim Anlegen, ob es ohne Namen veröffentlicht wird, und verzichten Sie im Zweifel darauf.',
    },
    {
      question: 'Ist das dasselbe wie die frühere Jobbörse?',
      answer:
        'Viele nennen sie noch so. Die Bundesagentur führt das Angebot heute unter dem Namen „Jobsuche“.',
    },
  ],
  sources: [
    {
      id: 'js',
      title: 'Jobsuche der BA, Zahl der Stellen am 21.12.2026',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/jobsuche/',
      date: '2026-12-21',
    },
    {
      id: 'ba',
      title: 'Job finden',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/bewerbungstraining/job-finden',
      date: '2026-12-21',
    },
    {
      id: 'folien',
      title: 'Die Jobsuche im Web und in der App (2025)',
      publisher: 'Bundesagentur für Arbeit',
      url: 'https://www.arbeitsagentur.de/vor-ort/datei/jobsuche_ba250722.pdf',
      date: '2026-12-21',
    },
    {
      id: 'app',
      title: 'Jobsuche – Jobportal der BA',
      publisher: 'App Store',
      url: 'https://apps.apple.com/de/app/jobsuche-jobportal-der-ba/id612803206',
      date: '2026-12-21',
    },
    {
      id: 'p159',
      title: '§ 159 SGB III: Ruhen bei Sperrzeit',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_3/__159.html',
      date: '2026-12-21',
    },
  ],
  related: ['arbeitsuchend-melden', 'xing-jobsuche', 'initiativbewerbung'],
  queries: [
    'arbeitsagentur jobsuche',
    'jobsuche bundesagentur für arbeit',
    'arbeitsagentur jobsuche app',
    'jobsuche agentur für arbeit',
  ],
};
