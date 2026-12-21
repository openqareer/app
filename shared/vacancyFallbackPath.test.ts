import { describe, expect, it } from 'vitest';
import { parseVacancyPath, vacancyKey, vacancyPath } from './vacancyCatalogRoutes';
import { publicPathViolation } from './seoSlugPolicy';

const pathOf = (title: string, place?: string, company = '', id = 'cluster-hh-1') =>
  vacancyPath({ id, title, company, ...(place ? { place } : {}) });

describe('B897: адрес вакансии без английского слага роли', () => {
  it('английские и переводимые названия дают прежний адрес', () => {
    expect(pathOf('Data Analyst', undefined, 'Acme')).toBe(
      `/vacancies/job/data-analyst-at-acme-${vacancyKey('cluster-hh-1')}`,
    );
    expect(pathOf('Аналитик данных', 'moscow')).toBe(
      `/vacancies/job/data-analyst-${vacancyKey('cluster-hh-1')}`,
    );
    expect(pathOf('Программист 1С')).toBe(
      `/vacancies/job/programmist-1c-${vacancyKey('cluster-hh-1')}`,
    );
  });

  it('кириллица: нейтральный адрес по месту, без транслита', () => {
    const key = vacancyKey('cluster-hh-1');
    expect(pathOf('Зуборезчик', 'moscow')).toBe(`/vacancies/job/vacancy-in-moscow-${key}`);
    expect(pathOf('Сталевар электропечи', 'remote')).toBe(`/vacancies/job/remote-vacancy-${key}`);
    expect(pathOf('Протяжчик')).toBe(`/vacancies/job/vacancy-${key}`);
  });

  it('японский и китайский без латиницы: нейтральный адрес', () => {
    const key = vacancyKey('cluster-hh-1');
    expect(pathOf('宿泊フロントアシスタントマネージャー', 'tokyo')).toBe(
      `/vacancies/job/vacancy-in-tokyo-${key}`,
    );
    expect(pathOf('営業部営業')).toBe(`/vacancies/job/vacancy-${key}`);
  });

  it('смешанные названия берут самый длинный латинский отрезок', () => {
    const key = vacancyKey('cluster-hh-1');
    expect(pathOf('Спам-аналитик / Spam analyst', 'moscow')).toBe(
      `/vacancies/job/spam-analyst-${key}`,
    );
    expect(pathOf('行政楼层主管 Executive Floor Supervisor')).toBe(
      `/vacancies/job/executive-floor-supervisor-${key}`,
    );
    // одно латинское слово — не отрезок: нейтральный адрес
    expect(pathOf('Специалист по продажам в салон iShop', 'kazan')).toBe(
      `/vacancies/job/vacancy-in-kazan-${key}`,
    );
  });

  it('латиница с диакритикой: диакритика снята, слова не переводятся', () => {
    const key = vacancyKey('cluster-hh-1');
    expect(pathOf('Encargado de Producción e Instalación')).toBe(
      `/vacancies/job/encargado-produccion-e-instalacion-${key}`,
    );
    expect(pathOf('Capitaine d’hélicoptère')).toBe(`/vacancies/job/capitaine-d-helicoptere-${key}`);
    expect(pathOf('Straßenbauer (m/w/d)')).toBe(`/vacancies/job/strassenbauer-m-w-d-${key}`);
  });

  it('любой такой адрес проходит политику публичных адресов и разбирается в ключ', () => {
    const titles = [
      'Зуборезчик',
      '営業部営業',
      'Ταμίας Καταστήματος',
      'Спам-аналитик / Spam analyst',
      'Développeur',
    ];
    for (const title of titles) {
      const path = pathOf(title, 'moscow', 'Рога и копыта', 'cluster-x-9')!;
      expect(path).not.toBeNull();
      expect(publicPathViolation(path)).toBeNull();
      expect(parseVacancyPath(path)).toBe(vacancyKey('cluster-x-9'));
    }
  });

  it('длинное название не раздувает адрес', () => {
    const title = Array.from({ length: 30 }, (_, i) => `Producción${i}`).join(' ');
    const slug = pathOf(title)!.split('/').at(-1)!;
    expect(slug.length).toBeLessThan(100);
  });

  it('адрес не зависит от места, когда слаг роли собирается', () => {
    expect(pathOf('Data Analyst', 'moscow')).toBe(pathOf('Data Analyst', 'paris'));
  });

  it('разные вакансии с одним названием различаются ключом', () => {
    expect(pathOf('Зуборезчик', 'moscow', '', 'a-1')).not.toBe(
      pathOf('Зуборезчик', 'moscow', '', 'a-2'),
    );
  });
});
