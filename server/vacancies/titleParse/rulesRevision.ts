/** Подставляется сборкой (`scripts/build-server.mjs`): отпечаток исходников правил разметки названий. */
declare const __OPENQAREER_RULES_FP__: string | undefined;

/**
 * B901: разовые правки разметки (`seniorManagerCorrections` и др.) гнали по 2,1 млн строк `title_parse`
 * (17,5 с синхронного SQL) на каждой выкатке, потому что версией был номер выпуска. Версия — отпечаток
 * исходников самих правил: выкатка без их изменения правку не повторяет.
 */
export function rulesRevision(): string {
  return typeof __OPENQAREER_RULES_FP__ === 'string' ? __OPENQAREER_RULES_FP__ : 'local';
}
