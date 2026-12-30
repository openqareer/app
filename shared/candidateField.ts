import { nameFact, whole, type NameFact } from './candidateName';

/** B787: о чём подпись поля формы работодателя. Одно правило для приложения и сервера (B922). */
export type LabelFact =
  | NameFact
  | 'email'
  | 'phone'
  | 'linkedin'
  | 'location'
  | 'city'
  | 'country'
  | 'website';

const LABELS: readonly (readonly [RegExp, LabelFact])[] = [
  [
    whole(
      '(?:confirm |re-?enter |repeat |verify )?(?:your )?e-?mail(?:[ -]?(?:address|adresse|adres|adress))?|correo(?: electrónico)?|adresse e-?mail|courriel|indirizzo e-?mail|posta elettronica|endereço de e-?mail|электронная почта|эл\\. почта|почта|адрес(?: электронной)? почты|email-?адрес|e-post(?:adress)?|sähköposti|adres e-?mail|електронна пошта',
    ),
    'email',
  ],
  [
    whole(
      '(?:mobile |cell |tele|contact )?phone(?: number)?|mobile(?: number)?|(?:контактный |мобильный )?телефон|номер телефона|telefon(?:nummer|o|e)?|teléfono(?: móvil)?|téléphone(?: portable)?|numéro de téléphone|número de teléfono|numero di telefono|cellulare|móvil|celular|handynummer|mobilnummer|mobiltelefon|telefoonnummer|numer telefonu|puhelin(?:numero)?',
    ),
    'phone',
  ],
  [
    whole('country(?: of residence)?|страна(?: проживания)?|land|pays|país|paese|kraj|maa'),
    'country',
  ],
  [
    whole(
      'city|current city|город(?: проживания)?|stadt|wohnort|ville|ciudad|città|cidade|stad|woonplaats|miasto|ort',
    ),
    'city',
  ],
  [
    whole(
      '(?:current )?location(?: ?,? city)?|место ?жительства|локация|местоположение|ubicación|localização',
    ),
    'location',
  ],
  [
    whole('(?:personal )?web ?site(?: url)?|portfolio(?: (?:url|link|website))?|сайт|портфолио'),
    'website',
  ],
];

const LINKEDIN =
  /^(?:your |link to your |ссылка на )?(?:профиль (?:в )?)?linked-?in(?:[ -]?(?:profile|url|link|page|account|profil|профиль|ссылка|perfil))*(?: ?\(.*\))?$|^(?:profil|perfil|profilo|lien|enlace|link|url) (?:de |do |di |para |zu |au )?linked-?in$/iu;

/** Поле о другом человеке или о чужом контакте. */
export const NOT_CANDIDATE =
  /^(?:work|employment|education)(?: \p{L}+)? ?#?\d*:|refer|manager|supervisor|emergency|recruiter|employer|company|how did|where did|рекоменд|руковод|экстрен|компани|работодат|узнали|self-identif/iu;

/** Подпись без двоеточия и звёздочки обязательного поля. */
export const tidyLabel = (label: string): string => label.trim().replace(/\s*[:*✱]+$/u, '');

/** О чём спрашивает подпись; `labels` — подписи всей формы, `null` — это не данные кандидата. */
export function labelFact(text: string, labels: readonly string[]): LabelFact | null {
  const label = tidyLabel(text);
  if (NOT_CANDIDATE.test(label)) return null;
  if (LINKEDIN.test(label)) return 'linkedin';
  const known = LABELS.find(([pattern]) => pattern.test(label));
  return known ? known[1] : nameFact(label, labels.map(tidyLabel));
}

/** Без нажатия кандидата приложение само ставит только это; на остальное отвечает он. */
export const AUTO_FACTS: ReadonlySet<LabelFact> = new Set<LabelFact>([
  'fullName',
  'firstName',
  'lastName',
  'email',
  'phone',
  'city',
  'linkedin',
]);
