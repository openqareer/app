import { t } from '../../../../shared/i18n/t';
import { useState, type ReactElement } from 'react';
import { useIsMobile } from '../kit/useMediaQuery';
import type {
  CareerDiaryPeopleMap,
  CareerDiaryPersonInput,
  CareerDiaryPersonView,
} from '../../../../shared/careerDiaryPeople';
import { ActionDock } from '../kit/ActionDock';
import { Button } from '../kit/Button';
import { Icon } from '../kit/Icon';
import { StatusLine } from '../kit/ResultLine';
import type { B640Node } from '../routes';
import { addPerson, removePerson, scheduleMeeting, updatePerson } from './adaptationApi';
import { dayLabel, mapSummary } from './adaptationModel';
import { AdaptationGate } from './AdaptationGate';
import { CADENCE, MeetingDialog, PersonDialog, personName } from './PeopleDialogs';
import type { AdaptationData } from './useAdaptation';

const PAGE = 20;
/** 390: с четвёртой группы список свёрнут, как «Согласования и надзор» в макете. */
const OPEN_GROUPS = 3;

function roles(count: number): string {
  return t('{count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}', { count });
}
type Open =
  | { kind: 'person'; person: CareerDiaryPersonView | null }
  | { kind: 'meeting'; personId: string | null }
  | null;

/** 390: у человека с назначенной встречей прошлая подписана «последняя …». */
function personSub(person: CareerDiaryPersonView, mobile: boolean): string {
  const day = person.lastMetOn ? dayLabel(person.lastMetOn) : null;
  const last = mobile && person.status === 'scheduled';
  const met = day ? (last ? t('последняя {day}', { day }) : day) : t('не встречались');
  return [person.name ? person.role : '', CADENCE[person.cadence], met].filter(Boolean).join(' · ');
}

function PersonRow({
  person,
  onEdit,
  onMove,
}: {
  readonly person: CareerDiaryPersonView;
  readonly onEdit: () => void;
  readonly onMove: () => void;
}) {
  const mobile = useIsMobile();
  const meeting = person.status === 'scheduled' ? person.meeting : null;
  const move = meeting ? (
    <button
      className="row-act ap-resched"
      type="button"
      aria-label={mobile ? t('Перенести встречу {day}', { day: dayLabel(meeting.date) }) : undefined}
      onClick={onMove}
    >
      {mobile ? t('Перенести') : t('Встреча {day} · Перенести', { day: dayLabel(meeting.date) })}
    </button>
  ) : null;
  return (
    <li className="row">
      <div>
        <div className="row-title">{personName(person)}</div>
        <div className="row-sub">{personSub(person, mobile)}</div>
        {mobile ? move : null}
      </div>
      <span className="ap-row-end">
        {mobile ? null : move}
        {person.status === 'none' ? <span className="tag part">{t('без встречи')}</span> : null}
        <button
          className="icon-btn"
          type="button"
          aria-label={t('Изменить: {personName}', { personName: personName(person) })}
          onClick={onEdit}
        >
          <Icon name={mobile ? 'note' : 'edit'} />
        </button>
      </span>
    </li>
  );
}

function Groups({
  map,
  limit,
  setOpen,
}: {
  readonly map: CareerDiaryPeopleMap;
  readonly limit: number;
  readonly setOpen: (open: Open) => void;
}) {
  let left = limit;
  const mobile = useIsMobile();
  return (
    <>
      {map.groups.map((group, index) => {
        const shown = group.people.slice(0, Math.max(0, left));
        left -= shown.length;
        if (shown.length === 0) return null;
        // 390: число у группы только когда за строкой стоит несколько человек.
        const several = mobile ? group.headcount > group.people.length : group.headcount > 1;
        const count = several ? ` · ${group.headcount}` : '';
        const rows = (
          <ul className="rows">
            {shown.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                onEdit={() => setOpen({ kind: 'person', person })}
                onMove={() => setOpen({ kind: 'meeting', personId: person.id })}
              />
            ))}
          </ul>
        );
        return (
          <section className="mod" key={group.name} aria-label={group.name}>
            {mobile && index >= OPEN_GROUPS ? (
              <details className="ap-fold">
                <summary>{`${group.name} · ${roles(group.headcount)}`}</summary>
                {rows}
              </details>
            ) : (
              <>
                <h3 className="mod-title">{`${group.name}${count}`}</h3>
                {rows}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}

/** 390: безымянная роль внутри строки пишется со строчной. */
function nextName(person: CareerDiaryPersonView, mobile: boolean): string {
  const name = personName(person);
  return mobile && !person.name ? name.charAt(0).toLowerCase() + name.slice(1) : name;
}

function NextMeeting({ mobile, text }: { readonly mobile: boolean; readonly text: string }) {
  return mobile ? <StatusLine state="ok" text={text} /> : <p className="lead-text">{text}</p>;
}

function PeopleDock({
  empty,
  addButton,
  setOpen,
}: {
  readonly empty: boolean;
  readonly addButton: ReactElement;
  readonly setOpen: (open: Open) => void;
}) {
  const mobile = useIsMobile();
  return (
    <ActionDock
      kind="commit"
      primary={
        empty ? (
          <Button
            variant="primary"
            icon="plus"
            onClick={() => setOpen({ kind: 'person', person: null })}
          >
            {t('Добавить человека')}
          </Button>
        ) : (
          <Button
            variant="primary"
            icon="calendar"
            onClick={() => setOpen({ kind: 'meeting', personId: null })}
          >
            {t('Назначить встречу')}
          </Button>
        )
      }
      secondary={!empty && !mobile ? addButton : undefined}
    />
  );
}

function PeopleLead({
  map,
  setOpen,
}: {
  readonly map: CareerDiaryPeopleMap | null;
  readonly setOpen: (open: Open) => void;
}) {
  const mobile = useIsMobile();
  const people = map?.groups.flatMap((group) => group.people) ?? [];
  const next = map?.nextMeeting
    ? people.find((person) => person.id === map.nextMeeting!.personId)
    : undefined;
  const addButton = (
    <Button icon="plus" onClick={() => setOpen({ kind: 'person', person: null })}>
      {t('Добавить человека')}
    </Button>
  );
  return (
    <section className="lead" aria-labelledby="pm-title">
      <h2 className="lead-title is-long" id="pm-title">
        {mobile ? t('Карта людей') : t('Карта людей: с кем и как часто')}
      </h2>
      <p className="lead-sub">
        {map && map.total > 0
          ? mapSummary(map)
          : t('На карте пока никого')}
      </p>
      {mobile && people.length > 0 ? <div className="ap-add">{addButton}</div> : null}
      {next && map?.nextMeeting ? (
        <NextMeeting
          mobile={mobile}
          text={t('Встреча: {nextName} · {day}', { nextName: nextName(next, mobile), day: dayLabel(map.nextMeeting.date) })}
        />
      ) : null}
      <PeopleDock empty={people.length === 0} addButton={addButton} setOpen={setOpen} />
    </section>
  );
}

function PeopleBody({ data }: { readonly data: AdaptationData }) {
  const id = data.workplace.id;
  const [map, setMap] = useState<CareerDiaryPeopleMap | null>(data.people);
  const [open, setOpen] = useState<Open>(null);
  const [limit, setLimit] = useState(PAGE);
  const people = map?.groups.flatMap((group) => group.people) ?? [];
  const save = (person: CareerDiaryPersonView | null) => async (input: CareerDiaryPersonInput) =>
    setMap(await (person ? updatePerson(id, person.id, input) : addPerson(id, input)));
  return (
    <>
      <PeopleLead map={map} setOpen={setOpen} />
      {map ? <Groups map={map} limit={limit} setOpen={setOpen} /> : null}
      {people.length > limit ? (
        <button className="btn" type="button" onClick={() => setLimit(limit + PAGE)}>
          {t('Показать ещё')}
        </button>
      ) : null}
      {open?.kind === 'person' ? (
        <PersonDialog
          person={open.person}
          groups={map?.groups.map((group) => group.name) ?? []}
          onClose={() => setOpen(null)}
          onSave={save(open.person)}
          onRemove={
            open.person ? async () => setMap(await removePerson(id, open.person!.id)) : null
          }
        />
      ) : null}
      {open?.kind === 'meeting' ? (
        <MeetingDialog
          people={people}
          chosen={open.personId}
          onClose={() => setOpen(null)}
          onSave={async (personId, date, topic) =>
            setMap(await scheduleMeeting(id, personId, date, topic))
          }
        />
      ) : null}
    </>
  );
}

/** Экран d01d «Карта людей»: с кем и как часто встречаться, встречи уходят в план. */
export function PeopleScreen({ node }: { readonly node: B640Node }) {
  return <AdaptationGate node={node}>{(data) => <PeopleBody data={data} />}</AdaptationGate>;
}
