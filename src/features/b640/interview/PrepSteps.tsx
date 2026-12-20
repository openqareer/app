import { t } from '../../../../shared/i18n/t';
import { useEffect, useRef } from 'react';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { CtxHead } from '../shell/CtxHead';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { useMockupLayout } from '../companies/useMockupLayout';
import { MobileInterviewHead } from './MobileInterviewHead';
import { MobileSectionTabs } from './MobileSectionTabs';
import type { ApplicationView } from '../../../../server/domain/applicationDerivedFields';
import { formatInterviewWhen } from './model/prepModel';

export type InterviewStep = 'prep' | 'debrief';

/** Место под затухание у края строки, как у `SecTabs`: текущий шаг под него не уходит. */
const FADE_ROOM = 40;

/** На 390 строка шагов прокручена так, что текущий шаг виден целиком (как в макете i04). */
function useCurrentStepInView(current: InterviewStep) {
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = rowRef.current;
    const step = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !step) return;
    const right = step.offsetLeft - row.offsetLeft + step.offsetWidth;
    if (right > row.clientWidth - FADE_ROOM) row.scrollLeft = right - row.clientWidth + FADE_ROOM;
  }, [current]);
  return rowRef;
}

/**
 * Шаги отклика с интервью: «Отклик · Подготовка · Интервью · Разбор» (I1–I4). Пройденные — с
 * галочкой: на подготовке только «Отклик», на разборе — три шага до него (макет i04).
 */
export function PrepSteps(props: { readonly responseId: string; readonly current: InterviewStep }) {
  const narrow = useMockupLayout();
  const { match } = useShell();
  // 390: над I1 вкладки раздела рисует оболочка, на остальных экранах — мы; строки шагов нет.
  if (narrow) return match?.node.code === 'i01' ? null : <MobileSectionTabs current="i01" />;
  return <DesktopSteps {...props} />;
}

function DesktopSteps(props: { readonly responseId: string; readonly current: InterviewStep }) {
  const { responseId, current } = props;
  const rowRef = useCurrentStepInView(current);
  const debrief = current === 'debrief';
  return (
    <nav className="tabs sec-tabs r6-steps" aria-label={t('Шаги')}>
      <div className="sec-tabs-in" ref={rowRef}>
        <Link to={buildNodePath('o01c', { responseId })}>
          <Icon name="check" />
          {t('Отклик')}
        </Link>
        <Link
          to={buildNodePath('i01', { responseId })}
          aria-current={current === 'prep' ? 'page' : undefined}
        >
          {debrief ? <Icon name="check" /> : null}
          {t('Подготовка')}
        </Link>
        <Link to={buildNodePath('o01c', { responseId })}>
          {debrief ? <Icon name="check" /> : null}
          {t('Интервью')}
        </Link>
        <Link to={buildNodePath('i04', { responseId })} aria-current={debrief ? 'page' : undefined}>
          {t('Разбор')}
        </Link>
      </div>
    </nav>
  );
}

/** «Руководитель платформы · Арка Холдинг». */
export function interviewTitle(response: ApplicationView): string {
  return [response.vacancy?.title, response.vacancy?.company].filter(Boolean).join(' · ');
}

/** Когда и как пройдёт встреча: «12 ноября, 15:00», «видеозвонок с техническим директором». */
export function interviewMeta(response: ApplicationView): readonly string[] {
  const when = formatInterviewWhen(response.nearestInterview?.scheduledAt ?? null);
  const format = response.nearestInterview?.format?.trim();
  const lines = [when, format].filter((item): item is string => Boolean(item));
  // Макет g24k: без даты под ролью стоит «Дата не указана».
  return lines.length > 0 ? lines : [t('Дата не указана')];
}

/** Шапка контекста: над каким интервью идёт работа. */
export function InterviewHead({ response }: { readonly response: ApplicationView }) {
  const meta = interviewMeta(response);
  const narrow = useMockupLayout();
  if (narrow) return <MobileHead response={response} meta={meta} />;
  return (
    <CtxHead
      kind={t('Интервью')}
      title={interviewTitle(response)}
      meta={meta.length > 0 ? meta : undefined}
      open={{
        path: buildNodePath('o01c', { responseId: response.id }),
        label: t('Открыть: интервью'),
      }}
    />
  );
}

function MobileHead(props: Parameters<typeof MobileInterviewHead>[0]) {
  useScreenChrome({ hasContextHead: true });
  return <MobileInterviewHead {...props} />;
}
