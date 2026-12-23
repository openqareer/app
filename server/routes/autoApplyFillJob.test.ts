import { describe, expect, it, vi } from 'vitest';
import type { VacancyFitView } from '../../shared/vacancyFit';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { poolItem } from '../testHelpers/b640VacancyHarness';
import { autoApplyVacancyOf, createAutoApplyFillPorts } from './autoApplyFillJob';

const ROLES = ['Инженер данных'];
const HH_URL = 'https://hh.ru/vacancy/101';
const fitView = (percent: number, blocks: readonly unknown[] = []): VacancyFitView =>
  ({
    state: 'ready',
    requirements: [],
    result: {
      status: 'assessed', dataState: 'known', coveragePercent: percent, coverage: { total: 4 }, conditionBlocks: blocks,
    },
  }) as unknown as VacancyFitView;

function row(change: { url?: string; title?: string; roleMatch?: string; view?: VacancyFitView } = {}): MatchedVacancyItem {
  const item = poolItem({ id: 'c1', title: change.title ?? 'Инженер данных', company: 'Ромашка' });
  const url = change.url ?? HH_URL;
  return {
    cluster: { ...item.cluster, primaryUrl: url, sources: [{ sourceId: url.includes('hh.ru') ? 'hh' : 'site', sourceUrl: url }] },
    explanation: { ...item.explanation, roleMatch: change.roleMatch ?? 'target', fitView: change.view ?? fitView(72) },
  } as unknown as MatchedVacancyItem;
}

describe('вакансия для автоотклика', () => {
  it('берёт вакансию hh.ru с процентом, который видит кандидат', () => {
    expect(autoApplyVacancyOf(row(), ROLES)).toEqual({
      clusterId: 'c1', title: 'Инженер данных', company: 'Ромашка', targetUrl: HH_URL, fit: 72,
      requirements: { matched: 1, total: 2 },
    });
  });

  it.each([
    ['отклик не через hh.ru', row({ url: 'https://example.test/jobs/1' })],
    ['смежная роль', row({ roleMatch: 'partial' })],
    ['роль не из правила', row({ title: 'Главный бухгалтер' })],
    ['условия кандидата не сходятся', row({ view: fitView(90, [{ kind: 'location' }]) })],
  ])('не берёт: %s', (_name, item) => {
    expect(autoApplyVacancyOf(item, ROLES)).toBeNull();
  });
});

describe('письмо автоотклика', () => {
  const log = { warn: vi.fn(), info: vi.fn(), error: vi.fn() };
  const ports = (write: () => Promise<{ text: string; pitch: unknown } | null>) =>
    createAutoApplyFillPorts(
      { log } as never,
      {
        candidateStore: {
          listApplications: () => [],
          findSentApplication: () => null,
          getSnapshot: () => ({ memory: [{ statement: 'Запустил https://moy-produkt.com' }], resume: null }),
        },
        multiSourceEngine: { getActiveCluster: () => ({ canonicalCompany: 'Booking.com' }) },
      } as never,
      { repository: {}, hh: { attemptsFor: () => [] } } as never,
      write,
    );
  const vacancy = autoApplyVacancyOf(row(), ROLES)!;

  it('шаблон без фактов профиля не берётся, и вакансия сутки не пробуется снова', async () => {
    const template = ports(async () => ({ text: 'Шаблон', pitch: { bodySource: 'template' } }));
    expect(template.isTaken('alice', vacancy)).toBe(false);
    expect(await template.writeLetter('alice', 'c1')).toBeNull();
    expect(template.isTaken('alice', vacancy)).toBe(true);
    expect(template.isTaken('bob', vacancy)).toBe(false);
  });

  it('сбой модели проход не роняет', async () => {
    const failing = ports(async () => {
      throw new Error('model down');
    });
    expect(await failing.writeLetter('alice', 'c1')).toBeNull();
    expect(log.warn).toHaveBeenCalled();
  });

  it.each([
    'Подробности: https://example.com/cv',
    'Пишите на ivan@example.com',
    'Мой телефон +7 999 123-45-67',
    'Телеграм t.me/ivan_ivanov',
    'Подробности на chuzhoy-sayt.com',
  ])('письмо со ссылкой или контактом само не уходит: %s', async (text) => {
    const written = ports(async () => ({ text, pitch: { bodySource: 'model' } }));
    expect(await written.writeLetter('alice', 'c1')).toBeNull();
  });

  it('адрес, который назвал сам кандидат, и название компании письму не мешают', async () => {
    const text = 'Запустил moy-produkt.com на Node.js, хочу так же в Booking.com';
    const written = ports(async () => ({ text, pitch: { bodySource: 'model' } }));
    expect(await written.writeLetter('alice', 'c1')).toBe(text);
  });

  it('в журнал сервера идёт имя ошибки, а не её текст', async () => {
    log.warn.mockClear();
    const failing = ports(async () => {
      throw new TypeError('текст письма');
    });
    await failing.writeLetter('alice', 'c1');
    expect(log.warn).toHaveBeenCalledWith({ errorName: 'TypeError', clusterId: 'c1' }, 'auto-apply-letter-failed');
  });

  it('письмо модели берётся как есть', async () => {
    const written = ports(async () => ({ text: 'Письмо', pitch: { bodySource: 'model' } }));
    expect(await written.writeLetter('alice', 'c1')).toBe('Письмо');
    expect(written.isTaken('alice', vacancy)).toBe(false);
  });
});
