import { t } from '../../../../../shared/i18n/t';
import type { HhResumeFitStatus } from '../../../../../shared/hhCandidateSession';
import { Icon, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import { Fold } from './Fold';

export interface LetterBlockProps {
  readonly vacancyId: string;
  /** Вакансия с hh.ru: тогда есть строка «hh.ru» с выбранным резюме. */
  readonly hasHh: boolean;
  /** Название выбранного резюме hh.ru; `null` — не выбрано или не читали. */
  readonly hhTitle: string | null | undefined;
  /** Сверка выбранного резюме с вакансией; без неё приписки нет. */
  readonly hhFit?: HhResumeFitStatus | undefined;
  /** Резюме платформы под вакансию или общее; `undefined` — не знаем. */
  readonly resume:
    { readonly available: boolean; readonly kind: 'targeted' | 'master' } | undefined;
  /** B726: без компании нет и её сайта — строки «Сайт компании» нет. */
  readonly hasCompany?: boolean;
}

const FIT_NOTES: Readonly<Record<HhResumeFitStatus, string>> = {
  fits: t(' · подходит'),
  gaps: t(' · есть пропуски'),
  unread: '',
};

interface ResumeRow {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly action: string;
}

export function resumeRows(props: Omit<LetterBlockProps, 'vacancyId'>): readonly ResumeRow[] {
  const hh: ResumeRow | undefined = props.hasHh
    ? {
        key: 'hh',
        title: 'hh.ru',
        sub: props.hhTitle
          ? t('Резюме hh.ru «{hhTitle}»{value}', {
              hhTitle: props.hhTitle,
              value: FIT_NOTES[props.hhFit ?? 'unread'],
            })
          : t('Резюме hh.ru не выбрано'),
        action: t('Выбрать'),
      }
    : undefined;
  const own: ResumeRow | undefined =
    props.resume?.available && props.hasCompany !== false
      ? {
          key: 'site',
          title: t('Сайт компании'),
          sub:
            props.resume.kind === 'targeted'
              ? t('Резюме под вакансию, PDF')
              : t('Общее резюме, PDF'),
          action: t('Открыть'),
        }
      : undefined;
  return [hh, own].filter((row): row is ResumeRow => row !== undefined);
}

/** «Письмо и резюме»: какое резюме уйдёт каналом и кнопка в письмо отклика. */
export function LetterBlock({ vacancyId, ...rest }: LetterBlockProps) {
  const rows = resumeRows(rest);
  const to = buildNodePath('o02', { responseId: vacancyId });
  return (
    <Fold title={t('Письмо и резюме')}>
      {rows.length > 0 ? (
        <ul className="rows">
          {rows.map((row) => (
            <li className="row" key={row.key}>
              <div>
                <div className="row-title">{row.title}</div>
                <div className="row-sub">{row.sub}</div>
              </div>
              <Link
                className="row-act"
                to={`${to}?step=resume`}
                aria-label={`${row.action}: ${row.sub}`}
              >
                {row.action}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="actions">
        <Link className="btn" to={to}>
          <Icon name="mail" />
          {t('Подготовить письмо')}
        </Link>
      </div>
    </Fold>
  );
}
