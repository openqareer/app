import { t } from '../../../../shared/i18n/t';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useMockupLayout } from '../companies/useMockupLayout';
import { Button, Dialog, Icon, useToast } from '../kit';
import type { CompanyFacts } from './model/companyFacts';
import { memoText, type Memo } from './model/memoModel';

/** «Что известно о компании»: только данные платформы; новостей до B391 нет. */
export function CompanyAbout({ facts }: { readonly facts: CompanyFacts }) {
  return (
    <section className="mod" aria-labelledby="co-title">
      <div className="lead-head">
        <h2 className="mod-title" id="co-title">
          {t('Что известно о компании')}
        </h2>
      </div>
      {facts.rows.length > 0 ? (
        <dl className="kv">
          {facts.rows.map((row) => (
            <Fragment key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </Fragment>
          ))}
        </dl>
      ) : (
        <p className="row-sub">{t('Данных о компании нет.')}</p>
      )}
    </section>
  );
}

function MemoBody({ memo }: { readonly memo: Memo }) {
  return (
    <div className="memo">
      {memo.meta.length > 0 ? <p className="row-sub">{memo.meta.join(' · ')}</p> : null}
      {memo.sections.map((section) => (
        <section key={section.title} aria-label={section.title}>
          <h4 className="mod-title">{section.title}</h4>
          <ul className="rows">
            {section.items.map((item) => (
              <li className="row" key={item.title}>
                <div>
                  <div className="row-title">{item.title}</div>
                  {item.text ? <div className="row-sub">{item.text}</div> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function copyMemo(memo: Memo): Promise<string> {
  const copied = await copyText(memoText(memo));
  return copied ? t('Памятка скопирована') : t('Не удалось скопировать');
}

/** 390 (макет g24, «Памятка»): лист открывается карточкой в потоке, а не окном. */
export function MemoCard({ memo }: { readonly memo: Memo }) {
  // Итог копирования — тихой строкой на месте, без общего тоста.
  const [result, setResult] = useState('');
  const card = useRef<HTMLElement>(null);
  // Карточка ниже списка вопросов: без прокрутки нажатие выглядит пустым.
  useEffect(() => card.current?.scrollIntoView?.({ block: 'start' }), []);
  return (
    <section ref={card} className="mod iv-memo" aria-labelledby="memo-title">
      <h3 className="mod-title iv-memo-title" id="memo-title">
        {t('Памятка к интервью')}
      </h3>
      <MemoBody memo={{ ...memo, meta: [memo.title, ...memo.meta] }} />
      <div className="actions">
        <Button onClick={() => void copyMemo(memo).then(setResult)}>
          <Icon name="copy" />
          {t('Скопировать')}
        </Button>
      </div>
      {result ? (
        <p className="iv-memo-result" role="status">
          {result}
        </p>
      ) : null}
    </section>
  );
}

/** «Памятка к интервью»: всё подготовленное одним листом, копируется текстом. */
export function MemoLink(props: {
  readonly memo: Memo;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
}) {
  const { memo, open } = props;
  const narrow = useMockupLayout();
  const toast = useToast();
  const copy = async () => toast.show({ text: await copyMemo(memo) });
  return (
    <>
      <button
        className="row-act ib-link"
        type="button"
        aria-expanded={narrow ? open : undefined}
        onClick={() => props.onOpen(narrow ? !open : true)}
      >
        {t('Памятка к интервью')}
      </button>
      {narrow ? null : (
        <Dialog
          open={open}
          onClose={() => props.onOpen(false)}
          title={memo.title}
          footer={
            <Button variant="primary" onClick={() => void copy()}>
              <Icon name="copy" />
              {t('Скопировать')}
            </Button>
          }
        >
          <MemoBody memo={memo} />
        </Dialog>
      )}
    </>
  );
}
