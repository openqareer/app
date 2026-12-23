/**
 * B919: words that open requirement sentences in German, Spanish, French and
 * Portuguese vacancies. They are not skills, and German writes every noun with
 * a capital, so the capital alone says nothing there.
 */
const GERMAN =
  'der die das den dem des ein eine einen einem einer eines und oder mit von für zu zum zur im an auf bei aus als auch wie ' +
  'sie wir du dein deine deinen deiner ihr ihre ihren unser unsere unseren ist sind sowie gute guter gutes sehr idealerweise ' +
  'erfahrung erfahrungen berufserfahrung kenntnis kenntnisse fähigkeit fähigkeiten ausbildung studium abgeschlossene abgeschlossenes ' +
  'sicher sichere sicherer sicheren obstkorb anforderungen profil aufgaben wünschenswert umgang bereich mehrjährige erste jahre arbeitsweise teamfähigkeit kommunikationsfähigkeit qualifikation';

const SPANISH =
  'el la los las un una unos unas y o de del en con para por al que como se su sus tu tus nuestro nuestra es son ' +
  'experiencia conocimiento conocimientos capacidad habilidades buen buena excelente requisitos perfil funciones valorable ' +
  'imprescindible años grado licenciatura equipo trabajo persona buscamos ofrecemos dominio nivel formación';

const FRENCH =
  'le les une des du et ou à aux avec pour par sur dans qui vous nous votre vos notre nos est ' +
  'expérience connaissance connaissances capacité maîtrise bonne bon excellente profil requis missions souhaité ans ' +
  'diplôme formation équipe travail poste recherchons niveau rigueur autonomie';

const PORTUGUESE =
  'os um uma do da dos das em na com seu sua você nós nosso nossa são ' +
  'ter possuir experiência conhecimento conhecimentos capacidade boa bom requisitos atividades desejável anos graduação ensino superior ' +
  'equipe trabalho pessoa buscamos oferecemos domínio nível formação';

const STOP = new Set([GERMAN, SPANISH, FRENCH, PORTUGUESE].join(' ').split(' '));

/** An abbreviation in capitals stays a skill even when it spells a small word: «OS», «SE». */
export function isForeignStopWord(word: string): boolean {
  return !/^\p{Lu}{2,}$/u.test(word) && STOP.has(word.toLowerCase());
}
