import { t } from '../../../../shared/i18n/t';
import { useAsync } from '../responses/data/useAsync';
import { LoadFailed, LoadingApply } from './ApplyLoading';
import { loadAtsFacts } from './ats/atsFacts';
import type { IdentityFacts } from './ats/atsIdentity';

const rowsOf = (facts: IdentityFacts): readonly (readonly [string, string])[] =>
  (
    [
      [t('Имя'), facts.fullName],
      [t('Электронная почта'), facts.email],
      [t('Телефон'), facts.phone],
      [t('Город'), facts.location ?? facts.city],
      ['LinkedIn', facts.linkedin],
      [t('Сайт'), facts.website],
    ] as const
  ).flatMap(([label, value]) => (value ? [[label, value] as const] : []));

/** B922: автоотклик на сайте работодателя. Что приложение поставит в форму, берётся там же, где при отправке. */
export function AutoContacts() {
  const { state, reload } = useAsync(loadAtsFacts, '');
  if (state.status === 'error') return <LoadFailed text={t('Контакты не загрузились')} onRetry={reload} />;
  if (!state.data) return <LoadingApply />;
  return (
    <section className="lead" aria-labelledby="ap-contacts">
      <div className="ap-sec-h">
        <h2 id="ap-contacts">{t('Контакты')}</h2>
      </div>
      <ul className="ap-qs">
        {rowsOf(state.data).map(([label, value]) => (
          <li className="ap-q" key={label}>
            <b>{label}</b>
            <span>{value}</span>
          </li>
        ))}
        <li className="ap-q">
          <b>{t('Согласие на обработку данных')}</b>
        </li>
      </ul>
      <p>{t('Если работодатель спросит что-то ещё, отклик подождёт вас')}</p>
    </section>
  );
}
