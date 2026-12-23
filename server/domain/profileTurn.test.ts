import { describe, expect, it } from 'vitest';
import { REQUESTS } from '../../scripts/profile-package-evals/requests';
import { STORIES } from '../../scripts/profile-package-evals/stories';
import { selectCoachPhase } from '../orchestration/coachPhaseRouter';
import { profileTurn } from './profilePackageTrigger';

describe('просьбы к консультанту', () => {
  it.each(REQUESTS)('$id: ответ полный', ({ text, collects, phase }) => {
    const turn = profileTurn(text);
    expect(turn.brief).toBe(false);
    if (collects) expect(turn.collects).toBe(true);
    // Реплика — просьба и тогда, когда консультант ждёт ответа на вопрос о пакете.
    expect(profileTurn(text, true).brief).toBe(false);
    if (phase) expect(selectCoachPhase({ content: text, previousPhase: null })).toBe(phase);
  });

  it.each([
    'Я бы убрал второй абзац',
    'Добавь туда цифры',
    'Меня уволили вчера, я в растерянности',
    'Меня позвали в Озон на финал',
    'Я руковожу отделом, но выгорел и думаю уйти',
    'Я управлял складом 5 лет. Нужны варианты, куда расти',
    'Работаю продавцом, хочу в IT. С чего начинать',
    'I managed a team of 8, how do I present that',
    'I feel stuck after 10 years in banking',
  ])('продолжение разговора не укорачивает ответ: %s', (text) => {
    expect(profileTurn(text).brief).toBe(false);
  });

  it('слова вакансии в профиль не собираются', () => {
    const pasted = REQUESTS.filter(({ id }) => id.includes('pasted'));
    expect(pasted).toHaveLength(4);
    for (const { text } of pasted) expect(profileTurn(text).collects).toBe(false);
  });
});

describe('рассказы о себе', () => {
  it.each(STORIES)('$id: пакет и короткий ответ', ({ story }) => {
    expect(profileTurn(story)).toEqual({ collects: true, brief: true });
  });

  it('длинный рассказ со словом «отклик» остаётся разговором о профиле', () => {
    const story = STORIES.find(({ id }) => id === 'founder-two-products')!.story;
    const content = `${story} Сервис ведёт человека от резюме до отправленного отклика.`;
    expect(selectCoachPhase({ content, previousPhase: null })).toBe('resume');
  });

  it.each([
    'Проекты размести отдельным разделом, в опыте оставь короткий итог. Затем дополни навыки и предложи новый раздел «О себе» на четыре предложения. Вот факты: создал сервис подбора квартир и выпустил первую версию через неделю, вывел сайт на четыре языка, ввёл подписку с автоплатежом.',
    'Добавь в навыки Python и SQL',
    'Я руководил складом.',
  ])('просьба к самому профилю — тоже рассказ: %s', (text) => {
    expect(profileTurn(text)).toEqual({ collects: true, brief: true });
  });

  it('ответ на вопрос о пакете собирается, вежливость и вопрос — нет', () => {
    expect(profileTurn('не помню', true)).toEqual({ collects: true, brief: true });
    expect(profileTurn('Спасибо', true).collects).toBe(false);
    expect(profileTurn('Какие вакансии посмотреть?', true).collects).toBe(false);
  });
});
