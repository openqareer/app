import { describe, expect, it } from 'vitest';
import { taleoColumnHeaders, taleoPostedAt } from './taleoColumns';

const closing = `<table><thead><tr class="headers subtitle">
  <th scope="col"><span class="hidden-audible">Icons</span></th>
  <th width="50%" scope="col">Requisition Title</th>
  <th width="30%" scope="col">Location</th>
  <th width="20%" scope="col">Unposting Date</th>
  <th scope="col"> Actions </th></tr></thead></table>`;
const posting = closing.replace('Unposting Date', 'Posting Date');

describe('Taleo: столбец даты в списке (B889)', () => {
  it('читает подписи столбцов без значка и «Действий»', () => {
    expect(taleoColumnHeaders(closing)).toEqual([
      'Requisition Title',
      'Location',
      'Unposting Date',
    ]);
  });

  it('срок снятия не принимается за дату публикации (Agnico Eagle: 20 вакансий «из января»)', () => {
    const columns = ['Process Plant Operator', '["Ontario"]', 'Jan 5, 2027'];
    expect(taleoPostedAt(columns, taleoColumnHeaders(closing))).toBeUndefined();
  });

  it('дата под подписью «Posting Date» остаётся датой публикации', () => {
    const columns = ['Process Plant Operator', '["Ontario"]', 'Jan 5, 2026'];
    expect(taleoPostedAt(columns, taleoColumnHeaders(posting))).toBe('Jan 5, 2026');
  });

  it('без подписей столбцов берёт первую дату, как раньше', () => {
    expect(taleoPostedAt(['Title', 'Loc', 'Jan 5, 2026'], [])).toBe('Jan 5, 2026');
  });
});
