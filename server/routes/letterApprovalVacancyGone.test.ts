import { describe, expect, it } from 'vitest';
import { removeVacancy, setup } from '../testHelpers/letterApprovalHarness';

/** B878: закрытую вакансию чистка удаляет совсем — то, что человек собрал под неё, остаётся. */
describe('вакансия удалена из пула', () => {
  it('вариант резюме, отклик и письмо открываются, вариант помнит вакансию сам', async () => {
    const stand = await setup('Head of Platform');
    expect((await stand.approve()).statusCode).toBeLessThan(300);
    const [version] = stand.versions();
    expect(version).toMatchObject({
      title: 'Senior Platform Engineer',
      vacancyCompany: 'CloudScale Inc',
    });

    removeVacancy(stand.engine);

    const opened = await stand.call('GET', `/api/v1/candidate/resume/versions/${version!.id}`);
    expect(opened.statusCode).toBe(200);
    const applications = await stand.call('GET', '/api/v1/candidate/applications');
    expect(applications.statusCode).toBe(200);
    expect(applications.body).toContain('CloudScale Inc');
    const approval = await stand.readApproval();
    expect(approval.statusCode).toBe(200);
    expect((await stand.pitch()).json().error.code).toBe('vacancy_not_found');
  });
});
