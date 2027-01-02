import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logConnectorDiagnostic } from '../../../connections/connectorSession';
import { formOf, type AtsForm } from './atsRun';
import type { AtsField, AtsFormReport } from './atsFormTypes';

vi.mock('../../../connections/connectorSession', () => ({ logConnectorDiagnostic: vi.fn() }));

const field = (key: string, label: string, more: Partial<AtsField> = {}): AtsField => ({
  key,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
  ...more,
});
const options = (count: number, prefix: string) =>
  Array.from({ length: count }, (_, n) => ({ value: `${prefix}${n}`, label: `${prefix}${n}` }));
const open = (fields: readonly AtsField[], state: AtsFormReport['state'] = 'ready') =>
  formOf(
    { state, adapter: 'dayforce', host: 'h', form: { fields, step: 'next' } } as AtsFormReport,
    'h',
    'Acme',
  );
const noted = () => vi.mocked(logConnectorDiagnostic).mock.calls.map((call) => call.slice(1));

beforeEach(() => vi.clearAllMocks());

describe('B1012: большие списки и причина ручного режима', () => {
  it('списки стран и штатов сверх предела анкеты не уводят в ручной режим', () => {
    const lists = ['code', 'country', 'state', 'past0', 'past1', 'past2'].map((name) =>
      field(`id:${name}`, name, { kind: 'combobox', options: options(300, name) }),
    );
    const form = open([
      ...lists,
      field('id:source', 'Source', { kind: 'combobox', options: options(5, 's') }),
    ]);
    expect(form).toHaveProperty('page');
    if (!('page' in form)) return;
    const total = form.page.reduce((sum, one) => sum + one.options.length, 0);
    expect(total).toBeLessThanOrEqual(1_500);
    // Короткие списки остаются целиком, длинный спрашивается строкой.
    expect(form.page.at(-1)!.options).toHaveLength(5);
  });

  it('причина и имя поля идут в журнал, значения — нет', () => {
    open([field('id:Sections.0_Pick', 'Pick one', { kind: 'radio' })]);
    expect(noted()).toEqual([['manual_no_options', 'sections-0_pick']]);
  });

  it('непрочитанная страница называется своим состоянием', () => {
    open([], 'unreadable');
    expect(noted()).toEqual([['manual_read_unreadable', undefined]]);
  });

  it('остановка после первого шага пишет устройство страницы без подписей и значений', () => {
    const before = { passed: [field('id:name', 'Full name')] } as unknown as AtsForm;
    const fields = [field('id:Sms Consent', 'Имя Фамилия', { kind: 'checkbox', required: false })];
    const report = {
      state: 'unreadable',
      adapter: 'dayforce',
      host: 'h',
      form: { fields, step: 'next', state: 'loading', loaded: true, offer: true },
    } as unknown as AtsFormReport;
    formOf(report, 'h', 'Acme', before);
    expect(noted()).toEqual([
      ['page_state', 'loading_fields1_loaded1_offer1'],
      ['page_field', 'o_checkbox_sms-consent'],
      ['manual_read_unreadable', undefined],
    ]);
    expect(JSON.stringify(noted())).not.toContain('Имя');
  });

  it('поле без подписи: необязательное не останавливает анкету, обязательное пишет устройство', () => {
    const report = (required: boolean) =>
      ({
        state: 'ready',
        adapter: 'smartrecruiters',
        host: 'h',
        form: {
          fields: [
            field('id:why', 'Why us?'),
            field('id:q', '', { required, around: ['spl-autocomplete.id.required', 'div.class'] }),
          ],
          step: 'next',
        },
      }) as unknown as AtsFormReport;
    const kept = formOf(report(false), 'h', 'Acme') as AtsForm;
    expect(kept.page).toHaveLength(2);
    expect(noted()).toEqual([]);
    expect((formOf(report(true), 'h', 'Acme') as AtsForm).page).toHaveLength(2);
    expect(noted()).toEqual([
      ['page_around', 'spl-autocomplete-id-required'],
      ['page_around', 'div-class'],
      ['manual_no_label', 'q'],
    ]);
  });
});
