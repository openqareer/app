import { describe, expect, it } from 'vitest';
import { setTranslatorSource } from '../../shared/i18n/t';
import { inLanguage, languageTranslator, requestLanguage } from '../i18n/requestLanguage';
import { RU_ROLE, russianRoleLabel } from './catalogRoleNamesRu';
import { nearbyListings } from './catalogNearbyListings';
import { catalogFilterGroupsFromListings } from './vacancyCatalogFilters';
import { buildListingPageFromEntries } from './vacancyCatalogPage';

setTranslatorSource(() => languageTranslator(requestLanguage()));

/** Роли русских списков из /sitemaps/yandex-1.xml на 23.12: 182 адреса. */
const SITEMAP_ROLES = `
  account-executive account-manager accountant ai-engineer analitik-1c analytics-engineer
  application-security-engineer arhitektor-1c backend-engineer business-analyst
  business-development-manager business-development-representative client-success-manager
  controller creative-strategist customer-service-representative customer-success-manager
  customer-support-specialist data-analyst data-engineer data-scientist devops-engineer
  director-business-development engineer engineering-manager enterprise-account-executive
  event-manager executive-assistant financial-analyst financial-controller
  forward-deployed-engineer frontend-engineer full-stack-developer full-stack-engineer
  full-stack-software-engineer general-application graphic-designer head-of-sales
  infrastructure-engineer initiativbewerbung java-developer konsultant-1c lawyer lead-accountant
  logistician machine-learning-engineer marketer marketing-manager ml-engineer network-engineer
  operations-manager platform-engineer pr-manager principal-accountant principal-engineer
  product-designer product-engineer product-manager product-marketing-manager product-owner
  program-manager programmist-1c project-manager qa-engineer razrabotchik-1c recruiter
  regional-sales-manager sales-development-representative sales-director sales-engineer
  sales-executive sales-manager sales-representative salesforce-developer security-engineer
  site-engineer site-reliability-engineer smm-manager social-media-manager software-developer
  software-engineer solution-architect solutions-architect solutions-engineer specialist-1c
  systems-analyst technical-account-manager technical-program-manager technical-project-manager
  technical-recruiter technical-support-engineer video-editor wordpress-developer
`
  .trim()
  .split(/\s+/u);

const listing = (place: string, role: string, roleLabel: string) => ({
  place,
  placeLabel: place === 'remote' ? 'Удалённо' : 'Москва',
  role,
  roleLabel,
  path: `/vacancies/${place}/${role}`,
  count: 30,
});
const SMM = listing('moscow', 'smm-manager', 'SMM Manager');
const PR = listing('moscow', 'pr-manager', 'PR Manager');
const SUPPORT = listing('remote', 'customer-support-specialist', 'Customer Support Specialist');

describe('B912: русские названия ролей', () => {
  it('есть у каждой роли из карты сайта', () => {
    const without = SITEMAP_ROLES.filter(
      (slug) => !/[а-яё]/iu.test(russianRoleLabel(slug, 'English')),
    );
    expect(without).toEqual([]);
  });

  it('не повторяются: у разных списков разные заголовки', () => {
    // Оба адреса главного бухгалтера опубликованы по-русски с этим названием.
    const names = Object.entries(RU_ROLE)
      .filter(([slug]) => slug !== 'principal-accountant')
      .map(([, name]) => name);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it('стоят в заголовке, title и описании списка', () => {
    const page = buildListingPageFromEntries([], SUPPORT, 1, 30);
    expect(page.heading).toBe('Специалист поддержки клиентов — удалённые вакансии');
    expect(page.documentTitle).toContain('Специалист поддержки клиентов');
    expect(page.description).toContain('Специалист поддержки клиентов');
    expect(buildListingPageFromEntries([], PR, 1, 30).heading).toBe(
      'PR-менеджер — вакансии, Москва',
    );
  });

  it('стоят в фильтрах и соседних ссылках', () => {
    const filters = catalogFilterGroupsFromListings([SMM, PR], { place: 'moscow' });
    const labels = filters.flatMap((group) => group.links.map((link) => link.label));
    expect(labels).toEqual(['SMM-менеджер', 'PR-менеджер']);
    expect(nearbyListings([SMM], PR)[0]!.label).toBe('SMM-менеджер, Москва');
  });

  it('на других языках название остаётся как в источнике', () => {
    inLanguage('fr', () => {
      expect(buildListingPageFromEntries([], PR, 1, 30).heading).toContain('PR Manager');
      const [group] = catalogFilterGroupsFromListings([SMM], { place: 'moscow' });
      expect(group!.links[0]!.label).toBe('SMM Manager');
    });
  });
});
