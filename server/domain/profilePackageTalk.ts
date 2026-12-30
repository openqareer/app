import { quantityFacts } from './quantityFacts';

/** Чего в тексте правки быть не должно: разговор, слабые места, первое лицо, просьбы о разделах. */
/** Метки рассказа и разговорные обороты, которых в резюме не бывает. */
export const CHAT_TALK =
  /(?:^|[^\p{L}])(?:проект\s*№?\s*\d+|project\s*#?\d+|часть\s*\d+|факт:|наверное|по-моему|скорее всего|вроде бы|как бы|короче|в общем-то|честно говоря)(?=$|[^\p{L}])/iu;
/** Слабое место прямо в тексте правки: строка не идёт в профиль, даже если модель его не отметила. */
export const WEAKNESS =
  /(?:не\s+(?:умею|умеет|удалось|смог\p{L}*|справил\p{L}*|хватает|хватило|получил\p{L}*|довел\p{L}*|развивал\p{L}*|разбираюсь)|пока\s+(?:не|нет|без)(?!\p{L})|продаж\s+(?:пока\s+)?нет|слаб(?:ое|ые|ая)\s+(?:мест|сторон)|провал|weakness|failed to|not yet|struggled|lack of experience)/iu;

/** «Руковожу», «веду», «отвечаю»: первое лицо без местоимения. */
export const FIRST_PERSON_VERB =
  /(?:^|[^\p{L}])(?:руковожу|веду|пишу|вожу|делаю|умею|хочу|могу|\p{L}{2,}(?:аю|яю|ирую|изую|аюсь|яюсь))(?=$|[^\p{L}])/iu;

/** «Заведи отдельно», «оставь параллельно»: как разложить профиль, а не что сделано. */
const LAYOUT_REQUEST =
  /(?:^|[^\p{L}])(?:заведи|оставь|размести|перенеси|вынеси)(?=$|[^\p{L}])|^(?:please\s+)?(?:keep|move|put|split)\s/iu;
const PARALLEL = /параллельн|parallel|alongside/iu;
const DATES_ONLY = /параллельн|parallel|(?:19|20)\d{2}/iu;

/** Просьба о разделах, пересказанная как результат: «вёл параллельно с ноября 2025». */
export function retellsLayout(text: string, sentences: readonly string[]): boolean {
  return (
    sentences.length > 0 &&
    sentences.every((said) => LAYOUT_REQUEST.test(said)) &&
    DATES_ONLY.test(text) &&
    quantityFacts(text).every(({ value }) => value >= 1900 && value < 2100)
  );
}

/** «Параллельно» кандидат сказал только о том, как разложить профиль. */
export function leaksLayoutRequest(text: string, story: readonly string[]): boolean {
  if (!PARALLEL.test(text)) return false;
  const said = story.filter((own) => PARALLEL.test(own));
  return said.length > 0 && said.every((own) => LAYOUT_REQUEST.test(own));
}
