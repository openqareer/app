/**
 * B991: ключ отката. `OPENQAREER_PLACE_COUNTRY=off` возвращает прежнее чтение страны в разметке
 * вакансии, в странах удалёнки и в фильтре региона.
 */
export function placeCountryEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OPENQAREER_PLACE_COUNTRY !== 'off';
}
