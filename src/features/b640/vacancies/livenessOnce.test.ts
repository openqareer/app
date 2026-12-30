import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkVacancyOnce, forgetVacancyChecksForTests } from './livenessOnce';

const api = vi.hoisted(() => ({ postVacancyLiveness: vi.fn() }));
vi.mock('./b640Api', () => api);

afterEach(() => {
  forgetVacancyChecksForTests();
  vi.resetAllMocks();
});

describe('B909: одна проверка на карточку и «Откликнуться»', () => {
  it('идущую проверку не повторяет', async () => {
    api.postVacancyLiveness.mockResolvedValue({ closed: false });
    await Promise.all([checkVacancyOnce('cluster-1'), checkVacancyOnce('cluster-1')]);
    expect(api.postVacancyLiveness).toHaveBeenCalledTimes(1);
  });

  it('«не закрыта» не запоминает: сервер мог не успеть — спрашивает снова', async () => {
    api.postVacancyLiveness.mockResolvedValueOnce({ closed: false });
    await checkVacancyOnce('cluster-2');
    api.postVacancyLiveness.mockResolvedValue({ closed: true });
    expect(await checkVacancyOnce('cluster-2')).toEqual({ closed: true });
  });

  it('«снята» помнит', async () => {
    api.postVacancyLiveness.mockResolvedValue({ closed: true });
    await checkVacancyOnce('cluster-3');
    await checkVacancyOnce('cluster-3');
    expect(api.postVacancyLiveness).toHaveBeenCalledTimes(1);
  });

  it('сбой не запоминается', async () => {
    api.postVacancyLiveness.mockRejectedValueOnce(new Error('сеть'));
    await expect(checkVacancyOnce('cluster-4')).rejects.toThrow('сеть');
    api.postVacancyLiveness.mockResolvedValue({ closed: true });
    expect(await checkVacancyOnce('cluster-4')).toEqual({ closed: true });
  });
});
