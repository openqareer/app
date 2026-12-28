import { t } from '../../../../shared/i18n/t';
import { useEffect, useState } from 'react';
import type { B640CompanyPerson } from '../../../../shared/b640Companies';
import { companyLookupKey } from '../../vacancies/vacancyScreenCollections';
import { getB640CompanyPeople } from '../companies/companiesApi';
import { PLATFORM_MEMBER } from '../vacancies/card/acquaintances';

const NONE: readonly B640CompanyPerson[] = [];

/** Люди компании отклика; сбой чтения не прячет остальной отклик. */
function useHiringPeople(company: string): readonly B640CompanyPerson[] {
  const key = companyLookupKey(company) || company;
  const [loaded, setLoaded] = useState({ key, people: NONE });
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    getB640CompanyPeople(key, 0, controller.signal).then(
      (page) => live && setLoaded({ key, people: page.items ?? NONE }),
      () => live && setLoaded({ key, people: NONE }),
    );
    return () => {
      live = false;
      controller.abort();
    };
  }, [key]);
  return loaded.key === key ? loaded.people : NONE;
}

function personLine(person: B640CompanyPerson): string {
  const name = person.platformMember ? PLATFORM_MEMBER : (person.name ?? t('Без имени'));
  const who = person.roleTitle ? `${name}, ${person.roleTitle}` : name;
  return person.circle === 3 ? who : [who, t('{circle} круг', { circle: person.circle })].join(' · ');
}

/** «Кто нанимает · N» под вакансией раскрытого отклика (макет responses). Без людей блока нет. */
export function ResponseHiring({ company }: { readonly company: string }) {
  const people = useHiringPeople(company);
  if (people.length === 0) return null;
  return (
    <details className="ot-hiring">
      <summary>{t('Кто нанимает · {count}', { count: people.length })}</summary>
      <ul>
        {people.map((person) => (
          <li key={person.id}>{personLine(person)}</li>
        ))}
      </ul>
    </details>
  );
}
