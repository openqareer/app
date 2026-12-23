import { describe, expect, it } from 'vitest';
import { readTeamtailorCard } from './teamtailorCards';
import { extractSemanticHtmlJobs } from './genericCorporateSiteAdapter';

const LINK_CLASS = 'no-company-style transition focus-visible--inset';

/** Разметка карточки списка вакансий Teamtailor (jobs.indy.fr, careers.mkspamp.com), без стилей. */
function card(href: string, title: string, shown: string, meta: readonly string[]): string {
  const spans = meta
    .map(
      (part, index) =>
        `${index ? '<span class="mx-[2px]">&middot;</span>' : ''}<span>${part}</span>`,
    )
    .join('\n');
  return `<li class="group block-grid-item"><a class="${LINK_CLASS}" data-turbo="false" href="${href}">
    <span class=" text-block-base-link company-link-style wrap-anywhere " title="${title}" >
      ${shown}
    </span>
    <div class="text-md mt-4">${spans}</div>
  </a></li>`;
}

describe('readTeamtailorCard', () => {
  it('takes the title from its own element and keeps department, place and mode apart', () => {
    const html = card(
      'https://jobs.indy.fr/jobs/8020585-team-lead-tech',
      'Team Lead Tech',
      'Team Lead Tech',
      [
        'Tech',
        'Lyon, Paris',
        '<span class="inline-flex"> Hybride <i class="fas fa-wifi"></i> </span>',
      ],
    );
    const inner = html.slice(html.indexOf('>', html.indexOf('<a ')) + 1, html.indexOf('</a>'));
    expect(readTeamtailorCard(inner)).toEqual({
      title: 'Team Lead Tech',
      department: 'Tech',
      location: 'Lyon, Paris',
      mode: 'hybrid',
    });
  });

  it('replaces a title cut with an ellipsis by the full one from the title attribute', () => {
    const inner = `<span class="company-link-style" title="Project Manager - Electrical Underground Utility Construction">
      Project Manager - Electrical Underground Utilit...</span>
      <div class="text-md mt-4"><span>Charlotte</span></div>`;
    expect(readTeamtailorCard(inner)).toEqual({
      title: 'Project Manager - Electrical Underground Utility Construction',
      location: 'Charlotte',
    });
  });

  it('does not take a lone department for a place when the mode is given', () => {
    const inner = `<span class="company-link-style" title="Division Manager">Division Manager</span>
      <div class="text-md"><span>All Divisions</span><span class="mx-[2px]">&middot;</span><span>Hybrid</span></div>`;
    expect(readTeamtailorCard(inner)).toEqual({
      title: 'Division Manager',
      department: 'All Divisions',
      mode: 'hybrid',
    });
  });

  it('knows remote and on-site words in several languages', () => {
    const read = (mode: string) =>
      readTeamtailorCard(`<span class="company-link-style" title="A B">A B</span>
        <div class="text-md"><span>Care</span><span>Lyon</span><span>${mode}</span></div>`)?.mode;
    expect(read('Entièrement à distance')).toBe('remote');
    expect(read('Remote')).toBe('remote');
    expect(read('Sur place')).toBe('onsite');
    expect(read('Onsite')).toBe('onsite');
    expect(read('Hybrid')).toBe('hybrid');
  });

  it('returns nothing for a link that is not a Teamtailor card', () => {
    expect(readTeamtailorCard('Engineer | Berlin · Remote')).toBeUndefined();
  });
});

describe('extractSemanticHtmlJobs on Teamtailor lists', () => {
  const page = `<ul>${[
    card('https://jobs.indy.fr/jobs/8020585-team-lead-tech', 'Team Lead Tech', 'Team Lead Tech', [
      'Tech',
      'Lyon, Paris',
      'Hybride',
    ]),
    card(
      'https://careers.mkspamp.com/jobs/8718627-end-user-support-engineer',
      'End User Support Engineer',
      'End User Support Engineer',
      ['IT', 'Barcelona', 'Hybrid'],
    ),
    card(
      'https://careers.infinity.contractors/jobs/725049-project-manager-electrical-underground-ut',
      'Project Manager - Electrical Underground Utility Construction',
      'Project Manager - Electrical Underground Utilit...',
      ['Charlotte'],
    ),
    card(
      'https://jobs.indy.fr/jobs/7725987-customer-care-specialist-full-remote',
      'Customer Care Specialist - Full remote',
      'Customer Care Specialist - Full remote',
      ['Customer Care', 'Lyon', 'Entièrement à distance'],
    ),
  ].join('')}</ul>`;

  const jobs = extractSemanticHtmlJobs(page, 'https://jobs.indy.fr/jobs');

  it('leaves only the position in the title', () => {
    expect(jobs.map((job) => job.title)).toEqual([
      'Team Lead Tech',
      'End User Support Engineer',
      'Project Manager - Electrical Underground Utility Construction',
      'Customer Care Specialist - Full remote',
    ]);
  });

  it('puts the place into the place and does not call hybrid remote', () => {
    expect(jobs.map((job) => job.location)).toEqual([
      'Lyon, Paris',
      'Barcelona',
      'Charlotte',
      'Lyon',
    ]);
    expect(jobs.map((job) => job.isRemote)).toEqual([false, false, false, true]);
  });

  it('keeps ordinary titles with a bar, a dot or a dash untouched', () => {
    const plain = `<a href="/jobs/1-a">Engineer | Berlin · Remote</a>
      <a href="/jobs/2-b"><h3>Sales - EMEA · Senior</h3></a>`;
    const [first, second] = extractSemanticHtmlJobs(plain, 'https://example.com/careers');
    expect(first?.title).toBe('Engineer | Berlin · Remote');
    expect(second?.title).toBe('Sales - EMEA · Senior');
  });
});
