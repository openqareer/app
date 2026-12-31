import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancyFitView } from '../../shared/vacancyFit';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { poolItem } from '../testHelpers/b640VacancyHarness';
import { readSiteForm, resetSiteFormRefusals, type SiteFormProblem, type SiteFormReading } from '../vacancies/siteFormReader';
import { autoApplyVacancyOf, createAutoApplyFillPorts } from './autoApplyFillJob';

const resume = vi.hoisted(() => ({ has: true }));
vi.mock('./autoApplyResume', () => ({ hasAutoApplyResume: () => resume.has, prepareAutoApplyResume: vi.fn() }));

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

beforeEach(() => {
  resume.has = true;
});

describe('вакансия для автоотклика', () => {
  it('берёт вакансию hh.ru с процентом, который видит кандидат', () => {
    expect(autoApplyVacancyOf(row(), ROLES)).toEqual({
      platform: 'hh', clusterId: 'c1', title: 'Инженер данных', company: 'Ромашка', targetUrl: HH_URL, fit: 72,
      requirements: { matched: 1, total: 2 },
    });
  });

  it('LinkedIn берёт вакансию, которая есть только там; hh.ru и сайт компании ближе', () => {
    const LINKEDIN_URL = 'https://www.linkedin.com/jobs/view/501';
    const SITE_URL = 'https://example.test/jobs/1';
    const at = (primaryUrl: string, ...urls: string[]) => {
      const item = row({ url: primaryUrl });
      const sources = [primaryUrl, ...urls].map((sourceUrl) => ({
        sourceId: sourceUrl.includes('hh.ru') ? 'hh' : sourceUrl.includes('linkedin') ? 'linkedin' : 'site',
        sourceUrl,
      }));
      return { ...item, cluster: { ...item.cluster, sources } } as MatchedVacancyItem;
    };
    const both = ['hh', 'linkedin'] as const;

    expect(autoApplyVacancyOf(at(LINKEDIN_URL), ROLES, both)).toMatchObject({ platform: 'linkedin', targetUrl: LINKEDIN_URL });
    expect(autoApplyVacancyOf(at(LINKEDIN_URL), ROLES, ['hh'])).toBeNull();
    expect(autoApplyVacancyOf(at(LINKEDIN_URL, HH_URL), ROLES, both)).toMatchObject({ platform: 'hh', targetUrl: HH_URL });
    expect(autoApplyVacancyOf(at(HH_URL, LINKEDIN_URL), ROLES, ['linkedin'])).toMatchObject({ platform: 'linkedin' });
    expect(autoApplyVacancyOf(at(SITE_URL), ROLES, both)).toBeNull();
  });

  it('форму работодателя берёт на узнанной площадке; hh.ru ближе, незнакомый сайт остаётся кандидату', () => {
    const FORM_URL = 'https://jobs.lever.co/acme/84b0f708-e0b1-4535-a34e-5baa5e14efb2';
    const all = ['hh', 'linkedin', 'site'] as const;
    expect(autoApplyVacancyOf(row({ url: FORM_URL }), ROLES, all)).toMatchObject({ platform: 'site', targetUrl: FORM_URL });
    expect(autoApplyVacancyOf(row({ url: FORM_URL }), ROLES, ['hh', 'linkedin'])).toBeNull();
    expect(autoApplyVacancyOf(row({ url: HH_URL }), ROLES, all)).toMatchObject({ platform: 'hh' });
    expect(autoApplyVacancyOf(row({ url: 'https://example.test/jobs/1' }), ROLES, all)).toBeNull();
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

  it.each([
    ['hh', HH_URL],
    ['linkedin', 'https://www.linkedin.com/jobs/view/42'],
  ] as const)('%s: вакансию, на которую кандидат откликнулся сам, очередь не берёт', (platform, url) => {
    const candidateStore = {
      listApplications: vi.fn((): unknown[] => []),
      findSentApplication: vi.fn((): unknown => null),
    };
    const fill = createAutoApplyFillPorts(
      { log } as never,
      { candidateStore } as never,
      { repository: {}, hh: { attemptsFor: () => [] } } as never,
      async () => null,
    );
    const own = autoApplyVacancyOf(row({ url }), ROLES, ['hh', 'linkedin'])!;
    expect(own.platform).toBe(platform);
    expect(fill.isTaken('alice', own)).toBe(false);
    candidateStore.findSentApplication.mockReturnValueOnce({ id: 'a1' });
    expect(fill.isTaken('alice', own)).toBe(true);
    candidateStore.listApplications.mockReturnValueOnce([{ clusterId: 'c1' }]);
    expect(fill.isTaken('alice', own)).toBe(true);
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

describe('кому готовятся письма', () => {
  it.each([
    ['поручение v1.3 и Max', 'actions_on_behalf-v1.3', 'max', true],
    ['поручение v1.2 и Max', 'actions_on_behalf-v1.2', 'max', true],
    ['поручения нет', null, 'max', false],
    ['поручение прежнее', 'actions_on_behalf-v1.1', 'max', false],
    ['тариф не Max', 'actions_on_behalf-v1.2', 'pro', false],
  ])('%s', async (_name, version, plan, expected) => {
    const { isAllowed } = createAutoApplyFillPorts(
      { log: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } } as never,
      {
        billingStore: { accountOfCandidate: async () => ({ plan }) },
        capabilityConsentStore: { hasConsentVersion: (_id: string, _key: string, asked: string) => asked === version },
      } as never,
      { repository: {}, hh: {}, forms: {} } as never,
      async () => null,
    );
    expect(await isAllowed('alice')).toBe(expected);
  });
});

describe('готовность LinkedIn', () => {
  const ready = (over: { step?: string; stopped?: boolean } = {}) =>
    createAutoApplyFillPorts(
      { log: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } } as never,
      {
        candidateActionRepository: {
          getKillSwitch: () => (over.step ? { active: true, reason: `auto_apply:${over.step}` } : null),
          isKillSwitchActive: () => over.stopped ?? false,
        },
      } as never,
      { repository: {}, hh: { getSnapshot: () => null }, forms: {} } as never,
      async () => null,
    ).isReady('alice', 'linkedin');

  it('резюме есть, шага от кандидата не нужно: письма готовятся', () => {
    expect(ready()).toBe(true);
    resume.has = false;
    expect(ready()).toBe(false);
  });

  it.each([
    ['LinkedIn просит войти', { step: 'linkedin_not_signed_in' }],
    ['LinkedIn остановлен', { stopped: true }],
  ])('%s: письма заранее не пишутся', (_name, over) => {
    expect(ready(over)).toBe(false);
  });
});

describe('вопросы формы работодателя', () => {
  const FORM_URL = 'https://jobs.lever.co/acme/84b0f708-e0b1-4535-a34e-5baa5e14efb2';
  const site = autoApplyVacancyOf(row({ url: FORM_URL }), ROLES, ['site'])!;
  const LINKEDIN = 'https://www.linkedin.com/in/alice';
  const contact = { email: 'a@example.test', phone: '+7', links: [LINKEDIN] };
  const ports = (
    reading: SiteFormReading,
    { questions = [], primaryUrl = FORM_URL, candidate = { fullName: 'Alice Doe', contact }, warn = vi.fn(), problem, consents, answers = () => ({}) }: {
      questions?: readonly unknown[]; primaryUrl?: string; candidate?: object; answers?: () => object;
      warn?: ReturnType<typeof vi.fn>; problem?: SiteFormProblem; consents?: object;
    } = {},
  ) =>
    createAutoApplyFillPorts(
      { log: { warn, info: vi.fn(), error: vi.fn() } } as never,
      {
        candidateStore: { listApplications: () => [], findSentApplication: () => null, getResumeCandidate: () => candidate },
        multiSourceEngine: { getActiveCluster: () => ({ ...row({ url: primaryUrl }).cluster }) },
        capabilityConsentStore: consents,
      } as never,
      { repository: { getSettings: () => ({ rules: { formAnswers: answers() } }) }, hh: { attemptsFor: () => [] }, forms: { get: () => ({ questions, answers: [] }) } } as never,
      async () => null,
      async (_url, report) => {
        if (problem) report?.(problem);
        return reading;
      },
    );
  const text = (label: string) => ({ label, kind: 'text' as const });
  const contacts = [text('Full name'), text('Email'), text('Phone'), { label: 'Resume/CV', kind: 'file' as const }];

  it('форма просит только контакты и резюме: отклик уходит без кандидата', async () => {
    const fill = ports(contacts);
    expect(await fill.asksCandidate!('alice', site)).toBe(false);
    expect(fill.isTaken('alice', site)).toBe(false);
  });

  it('обязательный LinkedIn есть в профиле — не препятствие, нет его — отвечает кандидат', async () => {
    const form = [...contacts, text('LinkedIn URL')];
    expect(await ports(form).asksCandidate!('alice', site)).toBe(false);
    const without = { fullName: 'Alice Doe', contact: { ...contact, links: [] } };
    expect(await ports(form, { candidate: without }).asksCandidate!('alice', site)).toBe(true);
  });

  it.each([
    ['обязательный вопрос', [...contacts, text('Why us?')]],
    ['обязательный выбор', [...contacts, { label: 'Email', kind: 'other' as const }]],
    ['форму заранее не прочитать', 'unreadable' as const],
  ])('%s: отклик остаётся кандидату, сутки не пробуется снова', async (_name, reading) => {
    const fill = ports(reading);
    expect(await fill.asksCandidate!('alice', site)).toBe(true);
    expect(fill.isTaken('alice', site)).toBe(true);
  });

  it('B1012: не хватает ответа из «Настроить»: вакансия ждёт его и после ответа берётся снова', async () => {
    const consents = { hasConsentVersion: () => true };
    const form = [...contacts, { label: 'Are you willing to undergo a background check?', kind: 'other' as const }];
    let answers: object = {};
    const fill = ports(form, { consents, answers: () => answers });
    expect(await fill.asksCandidate!('alice', site)).toBe(true);
    expect(fill.isTaken('alice', site)).toBe(true);
    answers = { background: true };
    expect(fill.isTaken('alice', site)).toBe(false);
    expect(await fill.asksCandidate!('alice', site)).toBe(false);
  });

  it('B1012: ответ «нет» или прежнее поручение: на такую форму откликается кандидат', async () => {
    const form = [...contacts, { label: 'I agree to binding arbitration', kind: 'other' as const }];
    const no = ports(form, { consents: { hasConsentVersion: () => true }, answers: () => ({ arbitration: false }) });
    expect(await no.asksCandidate!('alice', site)).toBe(true);
    const old = ports(form, { answers: () => ({ arbitration: true }) });
    expect(await old.asksCandidate!('alice', site)).toBe(true);
  });

  it('сбой чтения: сейчас не уходит, в следующий проход читается снова', async () => {
    const fill = ports('failed');
    expect(await fill.asksCandidate!('alice', site)).toBe(true);
    expect(fill.isTaken('alice', site)).toBe(false);
  });

  it('площадка отказала: её вакансии пропускаются без откладывания', async () => {
    resetSiteFormRefusals();
    const fill = ports('paused');
    expect(fill.isFormPaused!(site)).toBe(false);
    await readSiteForm(FORM_URL, undefined, async () => new Response('', { status: 429 }));
    expect(fill.isFormPaused!(site)).toBe(true);
    expect(await fill.asksCandidate!('alice', site)).toBe(true);
    expect(fill.isTaken('alice', site)).toBe(false);
    resetSiteFormRefusals();
  });

  it.each(['https://apply.workable.com/acme/j/ABBA75AE4B', 'https://jobs.ashbyhq.com/acme/84b0f708-e0b1-4535-a34e-5baa5e14efb2'])(
    'приложение пока заполняет форму с ошибками, откликается кандидат: %s',
    async (primaryUrl) => {
      expect(await ports(contacts, { primaryUrl }).asksCandidate!('alice', site)).toBe(true);
    },
  );

  it.each([
    ['https://acme.bamboohr.com/careers/42', true],
    ['https://acme.breezy.hr/p/abc', true],
    ['https://acme.applytojob.com/apply/abc', true],
    ['https://acme.jobs.personio.de/job/1', true],
    ['https://acme.jobs.personio.com/job/1', true],
    ['https://recruiting.paylocity.com/recruiting/jobs/Details/1/acme', true],
    [FORM_URL, false],
    ['https://bamboohr.com.example.test/careers/42', false],
  ])('последнее нажатие за кандидатом: %s — %s', (primaryUrl, expected) => {
    expect(ports(contacts, { primaryUrl }).byHand!.isFor('alice', site)).toBe(expected);
  });

  it('B1012: условия и заверение в форме проходят только по новой редакции поручения', async () => {
    const ticks = ['I agree to the terms and conditions & privacy policy', 'I certify that the information provided is true'];
    const form = [...contacts, ...ticks.map((label) => ({ label, kind: 'other' as const }))];
    const accepted = (version: string) => ({ hasConsentVersion: (_id: string, _kind: string, one: string) => one === `actions_on_behalf-${version}` });
    expect(await ports(form, { consents: accepted('v1.4') }).asksCandidate!('alice', site)).toBe(false);
    expect(await ports(form, { consents: accepted('v1.3') }).asksCandidate!('alice', site)).toBe(true);
    expect(await ports(form).asksCandidate!('alice', site)).toBe(true);
    const primaryUrl = 'https://www.careers-page.com/acme/job/63698R9W';
    expect(ports(form, { primaryUrl, consents: accepted('v1.4') }).byHand!.isFor('alice', site)).toBe(false);
    expect(ports(form, { primaryUrl, consents: accepted('v1.3') }).byHand!.isFor('alice', site)).toBe(true);
  });

  it('город из профиля закрывает обязательный вопрос о городе', async () => {
    const form = [...contacts, text('City')];
    const moscow = { fullName: 'Alice Doe', contact: { ...contact, location: 'Moscow, Russia' } };
    expect(await ports(form, { candidate: moscow }).asksCandidate!('alice', site)).toBe(false);
    expect(await ports(form).asksCandidate!('alice', site)).toBe(true);
  });

  it('причина сбоя чтения попадает в журнал без данных кандидата', async () => {
    const warn = vi.fn();
    const problem = { board: 'lever', reason: 'timeout', ms: 8_000 } as const;
    const fill = ports('failed', { warn, problem });
    await fill.asksCandidate!('alice', site);
    expect(warn).toHaveBeenCalledWith({ clusterId: site.clusterId, ...problem }, 'auto-apply-form-unread');
  });

  it('вопрос, который приложение видело в самой форме, тоже считается', async () => {
    const seen = (id: string, required = true) => ({ id, text: 'Почему мы?', required, kind: 'text' });
    expect(await ports(contacts, { questions: [seen('ats-1')] }).asksCandidate!('alice', site)).toBe(true);
    const harmless = [seen('ats-1', false), seen('std-salary')];
    expect(await ports(contacts, { questions: harmless }).asksCandidate!('alice', site)).toBe(false);
  });

  it('форма больше не узнаётся: отклик остаётся кандидату', async () => {
    expect(await ports(contacts, { primaryUrl: 'https://example.test/jobs/1' }).asksCandidate!('alice', site)).toBe(true);
  });

  it('у hh.ru и LinkedIn вопросы здесь не проверяются', async () => {
    expect(await ports('unreadable').asksCandidate!('alice', { ...site, platform: 'linkedin' })).toBe(false);
  });
});
