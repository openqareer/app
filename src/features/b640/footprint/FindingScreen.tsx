import type { FootprintRiskItem } from '../../../../shared/footprintRisk';
import { FOOTPRINT_CATEGORY_TITLES } from '../../../../shared/footprintRisk';
import { Icon, Link, StatusLine, useIsMobile, useToast } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { FindingDock, RemovalDoneLine } from './FindingDock';
import { FindingCards } from './FindingCards';
import { removalDock } from './removalModel';
import { reviewTarget, useReview } from './FindingRow';
import { FootprintLoad, StartPage, hasSummary } from './FootprintScreen';
import {
  GOOGLE_REMOVAL_URL,
  YANDEX_REMOVAL_URL,
  confirmsOwner,
  letterText,
  mailtoHref,
  openRisks,
  pageAttrs,
  riskLine,
  shortDate,
} from './footprintModel';
import type { FootprintData } from './useFootprint';
import { reportFailure } from './reportFailure';

interface ViewProps {
  readonly data: FootprintData;
  readonly item: FootprintRiskItem;
  readonly reload: () => void;
}

function Facts({ item }: { readonly item: FootprintRiskItem }) {
  return (
    <dl className="kv fp-kv">
      {item.detail ? (
        <>
          <dt>Где</dt>
          <dd>{item.detail}</dd>
        </>
      ) : null}
      {item.mismatch ? (
        <>
          <dt>Что видно</dt>
          <dd>
            {item.mismatch.field}: «{item.mismatch.foundValue}», в профиле — «
            {item.mismatch.profileValue}»
          </dd>
        </>
      ) : item.seen ? (
        <>
          <dt>Что видно</dt>
          <dd>{item.seen}</dd>
        </>
      ) : null}
      {item.levelLabel ? (
        <>
          <dt>Риск</dt>
          <dd>{riskLine(item)}</dd>
        </>
      ) : null}
    </dl>
  );
}

function QuietRow({
  item,
  onDone,
}: {
  readonly item: FootprintRiskItem;
  readonly onDone: () => void;
}) {
  const review = useReview(onDone);
  const target = reviewTarget(item);
  if (!target) return null;
  return (
    <>
      <div className="fp-quiet-row">
        {/* Расхождение — данные о самом кандидате: «Это не моё» к нему не относится. */}
        {target.kind === 'finding' ? (
          <button
            className="row-act"
            type="button"
            onClick={() => void review.mark(target, 'not_self', 'Отмечено: это не ваша страница')}
          >
            Это не моё
          </button>
        ) : null}
        <button
          className="row-act"
          type="button"
          onClick={() => void review.mark(target, 'hidden', 'Отмечено: не проблема')}
        >
          Это не проблема
        </button>
      </div>
      {review.error ? <StatusLine state="err" text={review.error} /> : null}
    </>
  );
}

function useCopyLetter(text: string): () => Promise<void> {
  const toast = useToast();
  return async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.show({ text: 'Письмо скопировано' });
    } catch (reason) {
      reportFailure('письмо не скопировалось', reason);
      toast.show({ text: 'Не удалось скопировать. Выделите текст вручную.' });
    }
  };
}

function ExternalRow({ item }: { readonly item: FootprintRiskItem }) {
  return (
    <div className="fp-ext-row">
      <a className="btn fp-ext" href={mailtoHref(item)} aria-label="Письмо сайту">
        <Icon name="mail" />
        Письмо сайту
      </a>
      <a
        className="btn fp-ext"
        href={GOOGLE_REMOVAL_URL}
        rel="noopener noreferrer"
        target="_blank"
        aria-label="Google: «Результаты с вашими данными», откроется в новой вкладке"
      >
        Форма Google
        <Icon name="out" />
      </a>
      <a
        className="btn fp-ext"
        href={YANDEX_REMOVAL_URL}
        rel="noopener noreferrer"
        target="_blank"
        aria-label="Яндекс: удаление по запросам с именем, откроется в новой вкладке"
      >
        Форма Яндекса
        <Icon name="out" />
      </a>
    </div>
  );
}

/**
 * B382: страница найдена по нику, чья она — неизвестно. Сама страница открывается отсюда (из списка
 * внешних ссылок нет); «Это моё» подтверждает её, «Это не моё» убирает из сводки.
 */
function OwnerRow({
  item,
  onDone,
}: {
  readonly item: FootprintRiskItem;
  readonly onDone: () => void;
}) {
  const review = useReview(onDone);
  const target = reviewTarget(item);
  if (!item.url || !target) return null;
  return (
    <>
      <div className="actions fp-owner-row">
        <a
          className="btn is-primary"
          href={item.url}
          rel="noopener noreferrer"
          target="_blank"
          aria-label={`Открыть страницу ${item.title}, откроется в новой вкладке`}
        >
          Открыть страницу
          <Icon name="out" />
        </a>
        <button
          className="btn"
          type="button"
          disabled={review.busy}
          onClick={() => void review.confirm(target, 'Отмечено: это ваша страница')}
        >
          <Icon name="check" />
          Это моё
        </button>
        <button
          className="row-act"
          type="button"
          disabled={review.busy}
          onClick={() => void review.mark(target, 'not_self', 'Отмечено: это не ваша страница')}
        >
          Это не моё
        </button>
      </div>
      {review.error ? <StatusLine state="err" text={review.error} /> : null}
    </>
  );
}

/** F3д: сайт отказал — его ответ, письмо и формы поисковиков, повторная проверка. */
function Refused({ data, item, reload }: ViewProps) {
  const date = shortDate(item.removal?.refusedAt ?? null);
  return (
    <section className="lead" aria-labelledby="pf-t">
      <h2 className="lead-title is-long" id="pf-t">
        Сайт отказал
      </h2>
      <p className="lead-sub">{item.title} · отказ</p>
      <dl className="kv fp-kv">
        <dt>Ответ сайта {date ? <span className="num">{date}</span> : null}</dt>
        <dd>«{item.removal?.refusalText}»</dd>
      </dl>
      <ExternalRow item={item} />
      <FindingDock data={data} item={item} reload={reload} />
    </section>
  );
}

function CardsView({ data, item, reload, onDone }: ViewProps & { readonly onDone: () => void }) {
  const mobile = useIsMobile();
  const { session } = useShell();
  const letter = letterText(item, session.displayName?.trim());
  const copy = useCopyLetter(letter);
  const { items } = data.summary;
  const index = items.findIndex((entry) => entry.id === item.id);
  const next = openRisks(data.summary).find((entry) => items.indexOf(entry) > index);
  return (
    <FindingCards
      item={item}
      mobile={mobile}
      position={index >= 0 ? `Находка ${index + 1} из ${items.length}` : ''}
      facts={<Facts item={item} />}
      quiet={<QuietRow item={item} onDone={onDone} />}
      letter={letter}
      external={<ExternalRow item={item} />}
      dock={<FindingDock data={data} item={item} reload={reload} secondary />}
      next={next}
      nextPosition={next ? `${items.indexOf(next) + 1} из ${items.length}` : ''}
      onCopy={() => void copy()}
    />
  );
}

function Finding({ data, item, reload }: ViewProps) {
  const { navigate } = useShell();
  useScreenChrome({ crumb: item.title });
  if (removalDock(item) === 'refused') return <Refused data={data} item={item} reload={reload} />;
  const toSummary = () => {
    reload();
    navigate(buildNodePath('f03'));
  };
  if (!confirmsOwner(item)) {
    return <CardsView data={data} item={item} reload={reload} onDone={toSummary} />;
  }
  const risks = openRisks(data.summary);
  const index = risks.findIndex((entry) => entry.id === item.id);
  const position = index >= 0 ? `Находка ${index + 1} из ${risks.length} · ` : '';
  return (
    <section className="lead" aria-labelledby="pf-t">
      <h2 className="lead-title is-long" id="pf-t">
        {item.title}
      </h2>
      <p className="lead-sub">
        {position}
        {FOOTPRINT_CATEGORY_TITLES[item.category].toLowerCase()}
      </p>
      <Facts item={item} />
      <OwnerRow item={item} onDone={toSummary} />
    </section>
  );
}

function Missing() {
  return (
    <section className="lead" aria-labelledby="pf-t">
      <h2 className="lead-title is-long" id="pf-t">
        Находки больше нет
      </h2>
      <div className="actions">
        <Link className="btn is-primary" to={buildNodePath('f03')}>
          <Icon name="list" />К сводке
        </Link>
      </div>
    </section>
  );
}

/** F3б: одна находка и путь удаления — письмо сайту, формы поисковиков, повторная проверка. */
export function FindingScreen({
  node,
  findingId,
}: {
  readonly node: B640Node;
  readonly findingId: string;
}) {
  return (
    <FootprintLoad node={node}>
      {(data, reload) => {
        if (!hasSummary(data)) return <StartPage node={node} data={data} reload={reload} />;
        const item = data.summary.items.find((entry) => entry.id === findingId);
        return (
          <div className="page pf" {...pageAttrs(node)}>
            {item ? <RemovalDoneLine item={item} /> : null}
            <div className="col">
              {item ? <Finding data={data} item={item} reload={reload} /> : <Missing />}
            </div>
          </div>
        );
      }}
    </FootprintLoad>
  );
}
