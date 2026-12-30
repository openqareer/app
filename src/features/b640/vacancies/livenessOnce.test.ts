import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkVacancyOnce, forgetVacancyChecksForTests } from './livenessOnce';

const api = vi.hoisted(() => ({ postVacancyLiveness: vi.fn() }));
vi.mock('./b640Api', () => api);

afterEach(() => {
  forgetVacancyChecksForTests();
  vi.resetAllMocks();
});

describe('B909: одна проверка на карточку и «Откликнуться»', () => {
  it('идущую и только что прошедшую проверку не повторяет', async () => {
    api.postVacancyLiveness.mockResolvedValue({ closed: false });
    const [first, second] = [checkVacancyOnce('cluster-1'), checkVacancyOnce('cluster-1')];
    await Promise.all([first, second]);
    await checkVacancyOnce('cluster-1');
    expect(api.postVacancyLiveness).toHaveBeenCalledTimes(1);
  });

  it('сбой не запоминается', async () => {
    api.postVacancyLiveness.mockRejectedValueOnce(new Error('сеть'));
    await expect(checkVacancyOnce('cluster-2')).rejects.toThrow('сеть');
    api.postVacancyLiveness.mockResolvedValue({ closed: true });
    expect(await checkVacancyOnce('cluster-2')).toEqual({ closed: true });
  });
});
