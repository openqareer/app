import type { ProfilePackageWrittenLine } from '../../../../shared/profilePackage';
import { t } from '../../../../shared/i18n/t';
import { keepUnits } from '../kit/keepUnits';
import { teamLabel } from './profileModel';

export interface PackageHistoryLine {
  readonly title: string;
  readonly text: string;
}

const of = (lines: readonly ProfilePackageWrittenLine[], kind: ProfilePackageWrittenLine['kind']) =>
  lines.filter((line) => line.kind === kind);

/** Что внесено в одно место работы: «новое место, 3 результата, команда 18 человек». */
function placeText(lines: readonly ProfilePackageWrittenLine[]): string {
  const results = of(lines, 'result').length;
  const removed = of(lines, 'remove').length;
  const team = teamLabel(Number(/\d+/u.exec(of(lines, 'teamSize')[0]?.text ?? '')?.[0]));
  return [
    of(lines, 'place').length > 0 ? t('новое место') : '',
    results > 0
      ? t('{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}', { count: results })
      : '',
    team ? t('команда {team}', { team }) : '',
    ...of(lines, 'tools').map(({ text }) => t('инструменты {text}', { text })),
    removed > 0
      ? t('{count, plural, one {убрана # запись} few {убраны # записи} many {убрано # записей} other {убрано # записи}}', { count: removed })
      : '',
  ]
    .filter(Boolean)
    .join(', ');
}

/** Пакет в «Истории»: по строке на раздел профиля и на место работы (макет k11i). */
export function packageHistoryLines(
  lines: readonly ProfilePackageWrittenLine[],
): PackageHistoryLine[] {
  const listed = (kind: ProfilePackageWrittenLine['kind'], name: 'group' | 'text') =>
    of(lines, kind)
      .map((line) => line[name])
      .join(', ');
  const placed = lines.filter(({ kind }) =>
    ['place', 'result', 'teamSize', 'tools', 'remove'].includes(kind),
  );
  const places = [...new Set(placed.map(({ group }) => group))].map((group) => ({
    title: group,
    text: placeText(placed.filter((line) => line.group === group)),
  }));
  return [
    { title: t('О себе'), text: of(lines, 'about').length > 0 ? t('новый текст') : '' },
    ...places,
    { title: t('Проекты'), text: listed('project', 'group') },
    { title: t('Навыки'), text: listed('skill', 'text') },
    { title: t('Пожелания'), text: listed('wish', 'text') },
  ]
    .filter(({ text }) => text !== '')
    .map(({ title, text }) => ({ title, text: keepUnits(text) }));
}
