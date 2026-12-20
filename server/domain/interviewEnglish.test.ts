import { beforeAll, describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { inLanguage, registerRequestLanguage } from '../i18n/requestLanguage';
import { judgeInstructions } from './interviewAnswerJudge';
import { scoreInterviewAnswer } from './interviewSimulator';
import { buildSystemDesignTask } from './systemDesignTask';
import { parseSystemDesignTask, systemDesignTaskInstructions } from './systemDesignTaskModel';

const CYRILLIC = /[а-яё]/iu;
const VACANCY = { vacancyTitle: 'Backend Engineer', company: 'Arka Pay', description: 'Payments' };
const total = (answer: string, type: 'behavioral' | 'system_design') =>
  Object.values(scoreInterviewAnswer(answer, type).criteria).map((item) => item.points);

describe('B845: интервью на английском', () => {
  beforeAll(() => registerRequestLanguage(Fastify()));

  it('сильный английский ответ получает полный балл, «failed» не считается действием', () => {
    const answer =
      'When I joined the project, the goal was to meet the deadline. I led the migration and ' +
      'we reduced release time by 40%.';
    expect(total(answer, 'behavioral')).toEqual([2, 2, 2, 2]);
    expect(total('The release failed.', 'behavioral')).toEqual([0, 0, 0, 0]);
  });

  it('причины, задача и образец ответа — на языке запроса', () => {
    const { task, score } = inLanguage('en', () => ({
      task: buildSystemDesignTask(VACANCY),
      score: scoreInterviewAnswer('Hello', 'system_design'),
    }));
    expect(JSON.stringify(task)).not.toMatch(CYRILLIC);
    expect(JSON.stringify(score)).not.toMatch(CYRILLIC);
    expect(task.prompt).toContain('Design ');
    expect(buildSystemDesignTask(VACANCY).prompt).toContain('Спроектируйте ');
  });

  it('модели пишут на языке кабинета, русская задача в английский кабинет не проходит', () => {
    const input = { type: 'behavioral', question: 'Q', answer: 'A' } as const;
    expect(judgeInstructions({ ...input, language: 'en' })).toContain('по-английски');
    expect(judgeInstructions(input)).toContain('Пиши по-русски');
    expect(systemDesignTaskInstructions('en')).toContain('Все поля по-английски');
    const field = 'payment intake without double charges';
    const english = {
      title: 'Payments at 2,000 per second',
      service: 'a payment service',
      scope: field,
      points: ['Load peaks', 'Retries', 'Failures', 'Reconciliation'],
      requirements: field,
      components: field,
      tradeoff: field,
      operations: field,
    };
    expect(parseSystemDesignTask(english, VACANCY, 'en')?.title).toBe(english.title);
    expect(parseSystemDesignTask(english, VACANCY)).toBeNull();
    expect(parseSystemDesignTask({ ...english, title: 'Платежи' }, VACANCY, 'en')).toBeNull();
  });
});
