import type { ResumeDraft } from '../../resume/resumeTypes';
import { desktopTotalYears } from './desktopModel';
import { ProfileTabsInline } from './ProfileMobileTop';
import { PlaceEdit } from './DesktopPlaceForm';
import { EducationCard, OtherPlaces } from './PlaceAside';

interface Props {
  readonly draft: ResumeDraft;
  readonly statements: ReadonlyMap<string, string>;
  /** Правится это место работы. */
  readonly editId: string;
}

/** s01 на 1440, правка места работы (макет g09): форма в карточке «Опыт», остальные места и учёба под ней. */
export function DesktopPlacePage({ draft, statements, editId }: Props) {
  const edited = draft.experience.find((entry) => entry.id === editId);
  if (!edited) return null;
  return (
    <>
      <ProfileTabsInline className="mx-tabs" />
      <section className="card" aria-labelledby="mx-exp">
        <div className="sec-h">
          <h2 id="mx-exp">Опыт</h2>
          <span className="num">{desktopTotalYears(draft.experience, new Date())}</span>
        </div>
        <PlaceEdit entry={edited} statements={statements} />
        <OtherPlaces draft={draft} statements={statements} editId={editId} />
      </section>
      <EducationCard draft={draft} />
    </>
  );
}
