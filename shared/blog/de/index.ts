import type { LocalizedGuide } from '../../guides/localized';
import { DE_BEWERBUNG_MIT_KI } from './bewerbungMitKi';
import { DE_GEHALTSVORSTELLUNG } from './gehaltsvorstellung';
import { DE_JOBWECHSEL_MIT_50 } from './jobwechselMit50';
import { DE_KEINE_ANTWORT } from './keineAntwort';
import { DE_LEBENSLAUF_ATS } from './lebenslaufAts';
import { DE_LUECKE_IM_LEBENSLAUF } from './lueckeImLebenslauf';
import { DE_OHNE_ANSCHREIBEN } from './ohneAnschreiben';
import { DE_QUEREINSTEIGER } from './quereinsteiger';
import { DE_XING_JOBSUCHE } from './xingJobsuche';

/** B885: served with noindex until the language is open. */
export const DE_POSTS: readonly LocalizedGuide[] = [
  DE_KEINE_ANTWORT,
  DE_LEBENSLAUF_ATS,
  DE_LUECKE_IM_LEBENSLAUF,
  DE_GEHALTSVORSTELLUNG,
  DE_OHNE_ANSCHREIBEN,
  DE_QUEREINSTEIGER,
  DE_BEWERBUNG_MIT_KI,
  DE_JOBWECHSEL_MIT_50,
  DE_XING_JOBSUCHE,
];
