import type {
  LinkedinPlace,
  LinkedinSectionView,
} from '../../../../../../shared/b640LinkedinProfile';
import { LINKEDIN_VARIANTS_MAX } from '../../../../../../shared/b640LinkedinProfile';
import { useNarrowScreen } from '../../../career/useNarrowScreen';
import { t } from '../../../../../../shared/i18n/t';
import { Icon, Link } from '../../../kit';
import { buildNodePath } from '../../../routes';
import { CopyButton } from '../CopyButton';
import { useProfile, type OfferHandlers } from '../useLinkedinProfile';
import {
  DoneControl,
  OfferVariantSwitch,
  useOfferActions,
  useShownVariant,
  type SectionOfferProps,
} from '../SectionOffer';
import { changeTitle, pendingKeys, sectionOffers, sectionTitles } from '../profileSectionModel';
import type { LinkedinApplyTarget } from '../linkedinApply';
import { ApplyControl, ApplyNote, useApply, useLinkedinApplyTarget } from './ApplyControl';
import { DeskError } from './DeskPage';
import { ImportChoice } from './ImportChoice';

/** Листание вариантов, «Скопировать» и «Переписать с ИИ» рядом с «Выполнено». */
function OfferTools({
  offer,
  label,
  locked,
  shown,
  left,
  busy,
  onRewrite,
}: SectionOfferProps & {
  readonly shown: ReturnType<typeof useShownVariant>;
  readonly left: number;
  readonly busy: 'done' | 'variant' | null;
  readonly onRewrite: () => void;
}) {
  return (
    <>
      <OfferVariantSwitch
        label={label}
        index={shown.index}
        total={offer.variants.length}
        onSelect={shown.select}
      />
      <CopyButton text={shown.text} label={label} className="ib" />
      <button
        className="ib"
        type="button"
        aria-label={t('Переписать с ИИ: {label} · осталось {left}', { label, left })}
        aria-busy={busy === 'variant' || undefined}
        disabled={busy !== null || locked === true || left === 0}
        onClick={onRewrite}
      >
        <Icon name="refresh" />
      </button>
    </>
  );
}

/** Приложение умеет внести раздел само: что и поверх какого текста. */
interface ApplyInput {
  readonly target: LinkedinApplyTarget;
  readonly was: string;
}

/** «Выполнено» или, где приложение умеет, «Применить». Отметить вручную можно и после отказа. */
function OfferFinish({
  offer,
  label,
  textId,
  apply,
  text,
  writer,
  busy,
  onDone,
}: {
  readonly offer: SectionOfferProps['offer'];
  readonly label: string;
  readonly textId: string;
  readonly apply: ApplyInput | undefined;
  readonly text: string;
  readonly writer: ReturnType<typeof useApply>;
  readonly busy: boolean;
  readonly onDone: () => void;
}) {
  const canApply = apply !== undefined && (writer.state.kind === 'applied' || !offer.doneAt);
  return (
    <>
      {canApply ? (
        <ApplyControl
          state={writer.state}
          label={label}
          textId={textId}
          onApply={() => void writer.apply({ profile: apply.target.profile, was: apply.was, text })}
        />
      ) : null}
      {!canApply || writer.state.kind === 'failed' ? (
        <DoneControl offer={offer} label={label} textId={textId} busy={busy} onDone={onDone} />
      ) : null}
    </>
  );
}

/** Предложение раздела: текст, «Скопировать», «Переписать с ИИ», «Выполнено» или «Применить». */
function Offer(props: SectionOfferProps & { readonly apply?: ApplyInput }) {
  const { offer, label, apply } = props;
  const { busy, failed, run } = useOfferActions(props);
  const shown = useShownVariant(offer);
  const left = Math.max(0, LINKEDIN_VARIANTS_MAX - offer.variants.length);
  const textId = `li-new-${offer.key.replace(/[^A-Za-z0-9_-]/gu, '-')}`;
  const writer = useApply(() => void run('done'));
  return (
    <>
      <div className="b6-offer">
        <p id={textId} aria-live="polite">
          {shown.text}
        </p>
        <div className="b6-oa">
          {offer.doneAt || writer.state.kind === 'applied' ? null : (
            <OfferTools
              {...props}
              shown={shown}
              left={left}
              busy={busy}
              onRewrite={() => void run('variant')}
            />
          )}
          <OfferFinish
            offer={offer}
            label={label}
            textId={textId}
            apply={apply}
            text={shown.text}
            writer={writer}
            busy={busy === 'done'}
            onDone={() => void run('done')}
          />
        </div>
      </div>
      {apply ? <ApplyNote state={writer.state} /> : null}
      {failed ? (
        <DeskError
          text={failed.text}
          onRetry={failed.final ? undefined : () => void run(failed.kind)}
        />
      ) : null}
    </>
  );
}

function Place({
  place,
  handlers,
}: {
  readonly place: LinkedinPlace;
  readonly handlers: OfferHandlers;
}) {
  return (
    <>
      <p className="b6-now">{[place.label, place.current].filter(Boolean).join('. ')}</p>
      {place.offer ? <Offer offer={place.offer} label={place.label} {...handlers} /> : null}
    </>
  );
}

/** На телефоне два места работы на виду, остальные раскрываются, как в «Профиле». */
const PLACES_VISIBLE = 2;

function Places({
  places,
  handlers,
}: {
  readonly places: readonly LinkedinPlace[];
  readonly handlers: OfferHandlers;
}) {
  const narrow = useNarrowScreen();
  const shown = narrow ? places.slice(0, PLACES_VISIBLE) : places;
  const rest = places.slice(shown.length);
  const names = rest.map((place) => place.label.split(' · ')[0]).join(', ');
  return (
    <>
      {shown.map((place) => (
        <Place key={place.id} place={place} handlers={handlers} />
      ))}
      {rest.length > 0 ? (
        <details className="li2-more">
          <summary>
            <Icon name="down" />
            <span>
              {`${t(
                'Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}',
                { count: rest.length },
              )} · ${names}`}
            </span>
          </summary>
          {rest.map((place) => (
            <Place key={place.id} place={place} handlers={handlers} />
          ))}
        </details>
      ) : null}
    </>
  );
}

function Section({
  section,
  handlers,
  target,
}: {
  readonly section: LinkedinSectionView;
  readonly handlers: OfferHandlers;
  readonly target: LinkedinApplyTarget | null;
}) {
  const apply =
    section.id === 'about' && target ? { target, was: section.current ?? '' } : undefined;
  const title = sectionTitles()[section.id];
  const empty = !section.current && !section.offer && !section.places?.length;
  return (
    <section className="b6-sec" aria-label={title}>
      <h3>{title}</h3>
      {section.places ? (
        <Places places={section.places} handlers={handlers} />
      ) : (
        <>
          {section.current ? <p className="b6-now">{section.current}</p> : null}
          {empty ? <p className="b6-now">{t('В импорте LinkedIn этого раздела нет')}</p> : null}
          {section.offer ? (
            <Offer offer={section.offer} label={title} apply={apply} {...handlers} />
          ) : null}
        </>
      )}
    </section>
  );
}

/** Главная строка: что изменить, а когда всё выполнено — «Новый пост». */
function Lead({ sections }: { readonly sections: readonly LinkedinSectionView[] }) {
  const offered = sections.filter((section) => sectionOffers(section).length > 0).length;
  const applied = offered > 0 && pendingKeys(sections).length === 0;
  return (
    <h2 className="b6-lead">{applied ? t('Все предложения выполнены') : changeTitle(sections)}</h2>
  );
}

/** Одна главная кнопка экрана: отметить всё, а когда всё выполнено — новый пост. */
function Primary({
  pending,
  busy,
  onAll,
}: {
  readonly pending: boolean;
  readonly busy: boolean;
  readonly onAll: () => void;
}) {
  if (!pending)
    return (
      <Link className="btn is-primary" to={`${buildNodePath('a03b')}?view=new`}>
        {t('Новый пост')}
      </Link>
    );
  return (
    <button
      className="btn is-primary"
      type="button"
      aria-busy={busy || undefined}
      disabled={busy}
      onClick={onAll}
    >
      <Icon name="check" />
      {t('Отметить все выполненными')}
    </button>
  );
}

/** linkedin.html «Профиль» и «Применено»: одна колонка разделов. */
export function ProfileDesk({ initial }: { readonly initial: readonly LinkedinSectionView[] }) {
  const { sections, handlers, allBusy, allFailed, doneAll } = useProfile(initial);
  const target = useLinkedinApplyTarget();
  const pending = pendingKeys(sections).length > 0;
  const offered = sections.some((section) => sectionOffers(section).length > 0);
  return (
    <div className="b6-prof">
      <div className="b6-main">
        <Lead sections={sections} />
        {pending || offered ? (
          <div className="li2-pin">
            <Primary pending={pending} busy={allBusy} onAll={() => void doneAll()} />
          </div>
        ) : null}
        {allFailed ? (
          <DeskError text={t('Не удалось сохранить отметки')} onRetry={() => void doneAll()} />
        ) : null}
        {sections.map((section) => (
          <Section key={section.id} section={section} handlers={handlers} target={target} />
        ))}
      </div>
    </div>
  );
}

/** linkedin.html «Не подключён»: подключение живёт в «Аккаунте». */
export function NotConnectedDesk() {
  return (
    <section className="li2-card b6-nc" aria-labelledby="li-off-t">
      <h2 className="q-title" id="li-off-t">
        {t('LinkedIn не подключён')}
      </h2>
      <p className="b6-now">
        {t('Подключите профиль, и мы предложим, что изменить в каждом разделе.')}
      </p>
      <ImportChoice />
      <div className="li2-pin">
        <Link
          className="btn is-primary"
          to={buildNodePath('n03')}
          aria-label={t('Подключить LinkedIn')}
        >
          {t('Подключить')}
        </Link>
      </div>
    </section>
  );
}
