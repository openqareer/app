import { useId, type ReactNode } from 'react';
import type { HhResumeSections } from '../../../../../shared/hhCandidateSession';
import { isPositionTerms } from '../../../../../shared/hhPositionTerms';
import { t } from '../../../../../shared/i18n/t';

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  const id = useId();
  return (
    <section className="hh2-sec" aria-labelledby={id}>
      <h3 className="mod-title" id={id}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Text({ text }: { readonly text: string }) {
  return (
    <p className="hh2-now">
      {text.split('\n').map((line, index) => (
        <span className="hh2-line" key={`${index}-${line.slice(0, 16)}`}>
          {line}
        </span>
      ))}
    </p>
  );
}

/** Резюме так, как его прочитали на hh.ru. */
export function ResumeContent({ sections }: { readonly sections: HhResumeSections }) {
  return (
    <>
      <Section title={t('Должность')}>
        <Text text={sections.title} />
      </Section>
      <Section title={t('Опыт по местам')}>
        <ul className="hh2-rows">
          {sections.places.map((place, index) => (
            <li className="hh2-r" key={`${index}-${place.employer}`}>
              <p className="hh2-place">
                {[place.employer, place.title, place.period].filter(Boolean).join(' · ')}
              </p>
              {place.text ? <Text text={place.text} /> : null}
            </li>
          ))}
        </ul>
      </Section>
      {sections.skills.length > 0 ? (
        <Section title={t('Навыки')}>
          <Text text={sections.skills.join(', ')} />
        </Section>
      ) : null}
      {sections.about && !isPositionTerms(sections.about) ? (
        <Section title={t('О себе')}>
          <Text text={sections.about} />
        </Section>
      ) : null}
    </>
  );
}
