// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { SkillCaseFacts, type SkillCaseFactsProps } from './SkillCaseFacts';

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const FACTS = {
  status: 'pending',
  memoryIds: [],
  items: [
    { id: 'a', domain: 'skill', statement: 'Вёл релизы', sourceExcerpt: 'вёл релизы' },
    { id: 'b', domain: 'outcome', statement: 'Нанял команду', sourceExcerpt: 'нанял команду' },
  ],
} as unknown as SkillCaseFactsProps['facts'];

function render() {
  const onSend = vi.fn();
  view = mount(<SkillCaseFacts facts={FACTS} busy={false} failed={false} onSend={onSend} />);
  return onSend;
}

const buttons = () => [...view!.container.querySelectorAll('button')];
const named = (text: string) => buttons().find((item) => item.textContent?.startsWith(text))!;

describe('B851: «Что добавить в профиль» после ответа на кейс', () => {
  it('все факты отмечены, кнопка считает выбранные и отправляет их', () => {
    const onSend = render();
    expect(named('Добавить в профиль').textContent).toBe('Добавить в профиль · 2');
    click(named('Добавить в профиль'));
    expect(onSend).toHaveBeenCalledWith(['a', 'b']);
  });

  it('снятый факт не уходит в профиль', async () => {
    const onSend = render();
    const first = view!.container.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    await act(async () => first.click());
    expect(named('Добавить в профиль').textContent).toBe('Добавить в профиль · 1');
    click(named('Добавить в профиль'));
    expect(onSend).toHaveBeenCalledWith(['b']);
  });

  it('«Пропустить» отправляет пустой список', () => {
    const onSend = render();
    click(named('Пропустить'));
    expect(onSend).toHaveBeenCalledWith([]);
  });
});
