import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { teamLineOf, toldAboutTeam, type JobRow } from './profileModel';

const job = (result: string): JobRow => ({
  id: 'e1',
  title: 'Head of PMO',
  employer: 'Nord Stroy',
  period: '',
  team: '40 people',
  teamSize: 40,
  results: [result],
  stack: '',
  editPath: '/app/profile/experience/e1',
});

const english = createTranslator('en', { 'Команда {team}': ['Team of ', ['team']] });
afterEach(() => setTranslatorSource(null));

describe('B845: размер команды под местом работы', () => {
  it.each([
    'Команда 40 человек',
    'В подчинении 40 сотрудников',
    'Led a team of 40',
    'Team von 40 Personen',
    'Équipe de 40 personnes',
  ])('«%s» уже называет размер: второй строки нет', (result) => {
    setTranslatorSource(() => english);
    expect(teamLineOf(job(result))).toBeNull();
  });

  it.each([
    'Собрал команду',
    'Снизил сроки на 40%',
    'Логистика для 40 магазинов',
    'Команда 9 человек',
  ])('«%s» размера не называет: строка остаётся', (result) => {
    setTranslatorSource(() => english);
    expect(teamLineOf(job(result))).toBe('Team of 40 people');
  });

  it('по-русски на 1440 строку, как в макете, прячет любое упоминание команды', () => {
    expect(toldAboutTeam(job('Собрал команду'))).toBe(true);
    setTranslatorSource(() => english);
    expect(toldAboutTeam(job('Собрал команду'))).toBe(false);
  });
});
