import type { LocalizedGuide } from '../../guides/localized';

/** DE, Markt Deutschland. Quellen geprüft am 21.12.2026. */
export const DE_PROBEZEIT: LocalizedGuide = {
  language: 'de',
  kind: 'blog',
  slug: 'kuendigung-in-der-probezeit',
  title: 'Kündigung in der Probezeit: Frist, Rechte, nächste Schritte',
  description:
    'In der Probezeit gekündigt oder selbst kündigen? Zwei Wochen Frist, Ausnahmen beim Kündigungsschutz, Arbeitslosengeld und der Satz für die nächste Bewerbung.',
  h1: 'Kündigung in der Probezeit: Frist, Rechte, nächste Schritte',
  crumb: 'Kündigung in der Probezeit',
  eyebrow: 'Jobverlust',
  lead: 'Nach drei Monaten wieder auf der Suche: Das fühlt sich wie ein Scheitern an. Die Probezeit ist aber genau dafür da, dass beide Seiten schnell merken, wenn es nicht passt.',
  short: {
    text: 'In einer vereinbarten Probezeit von höchstens sechs Monaten können beide Seiten mit zwei Wochen Frist kündigen, zu jedem beliebigen Tag und ohne Begründung. Die Kündigung muss trotzdem auf Papier und unterschrieben sein. Wurde Ihnen gekündigt, melden Sie sich innerhalb von drei Tagen arbeitsuchend und lassen Sie prüfen, ob ein besonderer Schutz greift, etwa in der Schwangerschaft. Für eine Klage haben Sie drei Wochen.',
    table: {
      caption: 'Was in der Probezeit gilt',
      head: ['Frage', 'Antwort'],
      rows: [
        ['Frist', 'Zwei Wochen, Tarif- oder Arbeitsvertrag kann abweichen'],
        ['Endtermin', 'Beliebiger Tag'],
        ['Begründung', 'Nicht nötig, der Betriebsrat erfährt den Grund'],
        ['Letzter möglicher Tag', 'Zugang am letzten Tag der Probezeit genügt'],
        ['Zeugnis', 'Anspruch besteht auch nach kurzer Zeit'],
        ['Urlaub', 'Ein Zwölftel des Jahresurlaubs pro vollem Monat'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Die Stellensuche wieder aufnehmen',
    href: '/signup',
    note: 'Laden Sie den Lebenslauf von vor drei Monaten hoch, ergänzen Sie die letzte Station und sehen Sie neue Stellen durch.',
    signedIn: true,
  },
  sections: [
    {
      id: 'frist',
      title: 'Die zwei Wochen richtig zählen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Der Tag, an dem die Kündigung ankommt, zählt nicht mit. Wird sie am Mittwoch, dem 10. März 2027 übergeben, ist der letzte Tag Mittwoch, der 24. März. Ein Monatsende muss nicht abgewartet werden.',
          sourceIds: ['p622', 'p187'],
        },
        {
          kind: 'paragraph',
          text: 'Steht im Vertrag gar keine Probezeit, gilt die kurze Frist nicht. Dann sind es vier Wochen zum 15. oder zum Monatsende, obwohl der allgemeine Kündigungsschutz noch fehlt. Beides wird oft verwechselt.',
        },
      ],
    },
    {
      id: 'schutz',
      title: 'Diese Regeln gelten trotzdem',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Das Kündigungsschutzgesetz greift erst, wenn das Arbeitsverhältnis länger als sechs Monate besteht. Bis dahin muss der Arbeitgeber keinen sozialen Grund nachweisen. Willkürlich oder diskriminierend darf eine Kündigung aber auch in dieser Zeit nicht sein.',
          sourceIds: ['p1', 'agg'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Schwangere dürfen in der Regel nicht gekündigt werden. Wusste der Arbeitgeber nichts davon, können Sie es innerhalb von zwei Wochen nach Zugang mitteilen.',
            'Gibt es einen Betriebsrat, muss er vor jeder Kündigung angehört werden. Fehlt das, ist sie unwirksam.',
            'Schwerbehinderte Menschen haben in den ersten sechs Monaten noch nicht den besonderen Schutz durch das Integrationsamt.',
            'Eine Kündigung per E-Mail oder Chat ist unwirksam.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Wer sich wehren will, muss innerhalb von drei Wochen beim Arbeitsgericht klagen. Eine Beratung vorab lohnt sich vor allem in den ersten beiden Fällen.',
          sourceIds: ['muschg', 'betrvg', 'sgb9', 'p4'],
        },
      ],
    },
    {
      id: 'selbst',
      title: 'Selbst in der Probezeit kündigen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sprechen Sie zuerst an, was nicht passt, wenn es sich ändern lässt. Bleibt es dabei, kündigen Sie, bevor die Probezeit endet, danach werden die Fristen länger. Haben Sie keine Anschlussstelle, bedenken Sie die Sperrzeit beim Arbeitslosengeld. Sie gilt auch hier.',
          sourceIds: ['p159'],
        },
        {
          kind: 'example',
          title: 'Kurzer Text für die eigene Kündigung',
          text: 'Sehr geehrter Herr Lindner,\n\nich kündige mein Arbeitsverhältnis innerhalb der Probezeit fristgerecht zum 24. März 2027.\n\nBitte bestätigen Sie mir den Erhalt und stellen Sie mir ein qualifiziertes Zeugnis aus.\n\nMit freundlichen Grüßen\n\n(Unterschrift)\nJonas Beck',
          why: 'Mehr verlangt das Gesetz nicht. Ein Grund würde nur Diskussionen auslösen.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Kündigung schreiben und übergeben', href: '/de/blog/kuendigung-schreiben' },
          ],
        },
      ],
    },
    {
      id: 'woche',
      title: 'Die erste Woche nach der Kündigung',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Datum der Übergabe notieren, Umschlag aufheben.',
            'Innerhalb von drei Tagen arbeitsuchend melden, online oder telefonisch.',
            'Um ein kurzes Gespräch bitten: Was hat gefehlt?',
            'Zeugnis verlangen und offene Urlaubstage klären.',
            'Unternehmen anschreiben, die Ihnen vor wenigen Monaten zugesagt oder knapp abgesagt haben.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Punkt 5 wird oft vergessen. Diese Firmen kennen Sie schon, und manche Stelle ist noch oder wieder frei.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Arbeitsuchend melden: Fristen und Ablauf',
              href: '/de/blog/arbeitsuchend-melden',
            },
          ],
        },
      ],
    },
    {
      id: 'lebenslauf',
      title: 'Gehört die kurze Station in den Lebenslauf?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ein Beschäftigungsverhältnis von wenigen Wochen dürfen Sie weglassen, sollten die Lücke dann aber auf Nachfrage richtig erklären. Ab zwei bis drei Monaten ist es einfacher, die Station zu nennen.',
        },
        {
          kind: 'example',
          title: 'Zeile im Lebenslauf und Satz im Gespräch',
          text: '12/2026 – 03/2027 Teamassistent, Kanzlei Lindner, Trier (Probezeit)\n\nIm Gespräch: „Gesucht wurde am Ende jemand mit Notariatserfahrung, die habe ich nicht. Die Terminplanung für sechs Anwälte lief, darauf kann ich aufbauen.“',
          why: 'Offen, kurz und mit etwas, das funktioniert hat.',
        },
        {
          kind: 'compare',
          weak: '„Die Chemie hat einfach nicht gestimmt.“',
          strong: '„Die Stelle war als Assistenz ausgeschrieben, gebraucht wurde Buchhaltung.“',
        },
      ],
      action: {
        label: 'Lebenslauf um die kurze Station ergänzen',
        href: '/signup',
        note: 'Entscheiden Sie selbst, ob und wie sie erscheint. Vor dem Export sehen Sie die fertige Fassung.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Kann die Probezeit verlängert werden?',
      answer:
        'Über sechs Monate hinaus gilt die Zwei-Wochen-Frist nicht. Auch der allgemeine Kündigungsschutz beginnt nach sechs Monaten, wenn der Betrieb groß genug ist.',
    },
    {
      question: 'Darf mir während einer Krankschreibung gekündigt werden?',
      answer:
        'Ja, eine Krankschreibung schützt nicht vor einer Kündigung. Liegt der Grund in einer Behinderung, kann das anders aussehen, dann hilft eine Beratung.',
    },
    {
      question: 'Bekomme ich Arbeitslosengeld?',
      answer:
        'Wenn Sie in den letzten 30 Monaten mindestens zwölf Monate versichert waren, in der Regel ja. Zeiten aus früheren Stellen zählen mit.',
    },
    {
      question: 'Muss ich bis zum letzten Tag arbeiten?',
      answer:
        'Ja, außer Sie werden freigestellt oder nehmen Resturlaub. Lassen Sie sich eine Freistellung schriftlich bestätigen.',
    },
  ],
  sources: [
    {
      id: 'p622',
      title: '§ 622 BGB: Kündigungsfristen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__622.html',
      date: '2026-12-21',
    },
    {
      id: 'p187',
      title: '§ 187 BGB: Fristbeginn',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/bgb/__187.html',
      date: '2026-12-21',
    },
    {
      id: 'p1',
      title: '§ 1 KSchG: Sozial ungerechtfertigte Kündigungen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/kschg/__1.html',
      date: '2026-12-21',
    },
    {
      id: 'p4',
      title: '§ 4 KSchG: Anrufung des Arbeitsgerichts',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/kschg/__4.html',
      date: '2026-12-21',
    },
    {
      id: 'agg',
      title: '§ 7 AGG: Benachteiligungsverbot',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/agg/__7.html',
      date: '2026-12-21',
    },
    {
      id: 'muschg',
      title: '§ 17 MuSchG: Kündigungsverbot',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/muschg_2018/__17.html',
      date: '2026-12-21',
    },
    {
      id: 'betrvg',
      title: '§ 102 BetrVG: Mitbestimmung bei Kündigungen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/betrvg/__102.html',
      date: '2026-12-21',
    },
    {
      id: 'sgb9',
      title: '§ 173 SGB IX: Ausnahmen',
      publisher: 'Gesetze im Internet',
      url: 'https://www.gesetze-im-internet.de/sgb_9_2018/__173.html',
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
  related: ['arbeitsuchend-melden', 'kuendigung-schreiben', 'luecke-im-lebenslauf-erklaeren'],
  queries: [
    'kündigung in der probezeit',
    'kündigung probezeit frist',
    'in der probezeit gekündigt was tun',
  ],
};
