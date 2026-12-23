import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../../shared/i18n/t';
import { automationRoleOptions } from './automationRoles';

describe('automationRoleOptions (a04e)', () => {
  it('роли правил и роли поиска без повторов, с русским названием', () => {
    expect(
      automationRoleOptions(['CTO'], ['cto', 'Head of Engineering'], {
        'Head of Engineering': 'Руководитель разработки',
      }),
    ).toEqual([
      { value: 'CTO', label: 'CTO' },
      { value: 'Head of Engineering', label: 'Руководитель разработки' },
    ]);
  });

  it('правил ещё нет — роли поиска всё равно можно выбрать', () => {
    expect(automationRoleOptions([], ['CTO'])).toEqual([{ value: 'CTO', label: 'CTO' }]);
  });
});

describe('B845: роли в автоотклике', () => {
  afterEach(() => setTranslatorSource(null));

  it('вне русского интерфейса роль называется исходным названием', () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
    const [option] = automationRoleOptions([], ['Head of Delivery'], {
      'Head of Delivery': 'Руководитель доставки',
    });
    expect(option?.label).toBe('Head of Delivery');
  });
});
