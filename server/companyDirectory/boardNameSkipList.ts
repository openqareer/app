/**
 * B969: TalentReef clients whose `clientName` is not an employer name, checked by hand against
 * their postings (27.12). Kept by client id: a rule by words would also drop real companies.
 */
const CUT_OFF = 'обрывок названия (DHL Supply Chain)';
const PLACEHOLDER = 'заглушка или тест';
const INACTIVE = 'помечен INACTIVE на площадке';
const GROUP = 'группа франчайзи или офис сети, не одно юрлицо';
const PLACE_OR_PERSON = 'место или человек';
const UNPROVEN = 'название компании по карточкам не подтверждено';

export const NAMELESS_TALENTREEF_CLIENTS: ReadonlyMap<string, string> = new Map([
  ['14637', CUT_OFF],
  ['19313', PLACEHOLDER],
  ['20989', PLACEHOLDER],
  ['19117', PLACEHOLDER],
  ['14643', PLACEHOLDER],
  ['17485', INACTIVE],
  ['20762', INACTIVE],
  ['19444', INACTIVE],
  ['15660', INACTIVE],
  ['20963', INACTIVE],
  ['19408', INACTIVE],
  ['20035', INACTIVE],
  ['21114', INACTIVE],
  ['17863', INACTIVE],
  ['19827', GROUP],
  ['19585', GROUP],
  ['17626', GROUP],
  ['21056', GROUP],
  ['20931', GROUP],
  ['10760', UNPROVEN],
  ['11377', 'на деле Hartford Noodles, LLC'],
  ['13046', PLACE_OR_PERSON],
  ['12920', PLACE_OR_PERSON],
  ['11341', PLACE_OR_PERSON],
  ['13283', PLACE_OR_PERSON],
  ['11453', PLACE_OR_PERSON],
  ['21509', PLACE_OR_PERSON],
  ['11820', UNPROVEN],
]);
