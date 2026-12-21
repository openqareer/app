import type { LocalizedGuide } from '../../guides/localized';
import { ES_BAJA_VOLUNTARIA } from './bajaVoluntaria';
import { ES_BUSCAR_EN_LINKEDIN } from './buscarEnLinkedin';
import { ES_CAMBIAR_A_LOS_50 } from './cambiarALos50';
import { ES_CARTA_PRESENTACION } from './cartaPresentacion';
import { ES_CURRICULUM_ATS } from './curriculumAts';
import { ES_CURRICULUM_CON_IA } from './curriculumConIa';
import { ES_HABLAME_DE_TI } from './hablameDeTi';
import { ES_INFOJOBS_ESTADOS } from './infojobsEstados';
import { ES_NEGOCIAR_SALARIO } from './negociarSalario';
import { ES_NO_ME_LLAMAN } from './noMeLlaman';
import { ES_OFERTAS_FALSAS } from './ofertasFalsas';
import { ES_PREGUNTAS_ENTREVISTA } from './preguntasEntrevista';
import { ES_PRETENSIONES_SALARIALES } from './pretensionesSalariales';

/** B885: served with noindex until the language is open. */
export const ES_POSTS: readonly LocalizedGuide[] = [
  ES_CURRICULUM_ATS,
  ES_PRETENSIONES_SALARIALES,
  ES_NO_ME_LLAMAN,
  ES_INFOJOBS_ESTADOS,
  ES_OFERTAS_FALSAS,
  ES_CAMBIAR_A_LOS_50,
  ES_CURRICULUM_CON_IA,
  ES_HABLAME_DE_TI,
  ES_NEGOCIAR_SALARIO,
  ES_BUSCAR_EN_LINKEDIN,
  ES_CARTA_PRESENTACION,
  ES_PREGUNTAS_ENTREVISTA,
  ES_BAJA_VOLUNTARIA,
];
