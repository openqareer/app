/**
 * B919: пути переезда в статичных блоках страницы зависят от гражданства читателя.
 * Гражданину ЕС разрешения внутри ЕС не нужны, поэтому ему называют свободное
 * передвижение и пути в страны вне ЕС; остальным — пути, как на русской странице.
 */
import { grossForNetMonthly } from '../../../shared/countryFit/relocationEstimate';
import { isEuMember } from '../../../shared/countryFit/mobilityData';
import { t } from '../../../shared/i18n/t';
import { amountOf, relocationFacts } from './relocationFacts';
import { formatDate, formatMoney } from './relocationLanguage';

export type RelocationQuestion = readonly [question: string, answer: string];

export interface RelocationWay {
  readonly kind: 'offer' | 'search' | 'remote';
  readonly title: string;
  readonly text: string;
}

export interface RelocationPaths {
  readonly ways: readonly RelocationWay[];
  readonly summary: string;
  /** Первый ответ FAQ: как найти работу за границей. */
  readonly howToFind: string;
  readonly questions: readonly RelocationQuestion[];
}

type Facts = ReturnType<typeof relocationFacts>;

const remoteWay = (facts: Facts): RelocationWay => ({
  kind: 'remote',
  title: t('Удалёнка из другой страны'),
  text: t('Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.', {
    amount: amountOf(facts.uaeRemote),
  }),
});

function takeHomeQuestion(facts: Facts): RelocationQuestion {
  return [
    t('Сколько я буду получать на руки?'),
    t(
      'Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.',
      {
        gross: formatMoney(facts.germanGross, 'EUR'),
        net: formatMoney(facts.germanNet, 'EUR'),
        target: formatMoney(3_000, 'EUR'),
        needed: formatMoney(grossForNetMonthly('DE', 3_000) ?? 0, 'EUR'),
      },
    ),
  ];
}

function visaWays(facts: Facts): readonly RelocationWay[] {
  return [
    {
      kind: 'offer',
      title: t('Переезд под оффер компании'),
      text: t(
        'Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.',
        { amount: amountOf(facts.blueCard) },
      ),
    },
    {
      kind: 'search',
      title: t('Виза для поиска работы'),
      text: t(
        'Приезжаете и ищете на месте. Например, Chancenkarte в Германии по правилам {year} года — от {amount} в месяц на счёте.',
        {
          amount: amountOf(facts.opportunity),
          year: String(facts.opportunity.source.dataYear),
        },
      ),
    },
    remoteWay(facts),
  ];
}

function visaQuestions(facts: Facts): readonly RelocationQuestion[] {
  return [
    [
      t('Какая зарплата нужна для Blue Card в Германии?'),
      t(
        '{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.',
        { blueCard: amountOf(facts.blueCard), reduced: amountOf(facts.blueCardReduced) },
      ),
    ],
    [
      t('Можно ли переехать без оффера?'),
      t(
        'Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.',
      ),
    ],
    [
      t('Откуда пороги зарплаты?'),
      t(
        'С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.',
      ),
    ],
    takeHomeQuestion(facts),
  ];
}

function visaPaths(facts: Facts): RelocationPaths {
  return {
    ways: visaWays(facts),
    summary: t(
      'Blue Card в Германии в {blueCardYear} году — от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte по правилам {fundsYear} года — от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил, проверены {date}.',
      {
        blueCardYear: String(facts.blueCard.source.dataYear),
        fundsYear: String(facts.opportunity.source.dataYear),
        blueCard: amountOf(facts.blueCard),
        reduced: amountOf(facts.blueCardReduced),
        funds: amountOf(facts.opportunity),
        remote: amountOf(facts.uaeRemote),
        date: formatDate(facts.checkedAt),
      },
    ),
    howToFind: t(
      'Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.',
    ),
    questions: visaQuestions(facts),
  };
}

function euWays(facts: Facts): readonly RelocationWay[] {
  return [
    {
      kind: 'search',
      title: t('Переезд внутри ЕС'),
      text: t('Разрешение не нужно: гражданин ЕС ищет работу и работает в любой стране союза.'),
    },
    {
      kind: 'offer',
      title: t('Оффер в стране вне ЕС'),
      text: t(
        'Работодатель оформляет разрешение. Например, Skilled Worker в Великобритании — от {amount} в год.',
        { amount: amountOf(facts.skilledWorker) },
      ),
    },
    remoteWay(facts),
  ];
}

function euQuestions(facts: Facts): readonly RelocationQuestion[] {
  return [
    [
      t('Нужна ли виза для работы в другой стране ЕС?'),
      t(
        'Нет. Гражданин ЕС может искать работу и работать в любой стране союза без визы и разрешения на работу. Источник: europa.eu, проверено {date}.',
        { date: formatDate(facts.freeMovement.retrievedAt) },
      ),
    ],
    [
      t('Можно ли переехать без оффера?'),
      t(
        'Да. Внутри ЕС можно приехать и искать работу на месте, а за пределами есть удалённая работа по визе цифрового кочевника.',
      ),
    ],
    [
      t('Откуда пороги зарплаты?'),
      t(
        'С официальных сайтов стран: gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.',
      ),
    ],
    takeHomeQuestion(facts),
  ];
}

function euPaths(facts: Facts): RelocationPaths {
  return {
    ways: euWays(facts),
    summary: t(
      'Внутри ЕС разрешение на работу не нужно; Skilled Worker в Великобритании — от {skilled} в год до налогов; удалёнка из ОАЭ — от {remote} дохода в месяц. Официальные правила (europa.eu, gov.uk, u.ae), проверены {date}.',
      {
        skilled: amountOf(facts.skilledWorker),
        remote: amountOf(facts.uaeRemote),
        date: formatDate(facts.euCheckedAt),
      },
    ),
    howToFind: t(
      'Выберите путь переезда под ваш профиль. Внутри ЕС разрешение на работу не нужно, за пределами это оффер компании с разрешением или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.',
    ),
    questions: euQuestions(facts),
  };
}

export function relocationPaths(citizenship: string): RelocationPaths {
  const facts = relocationFacts();
  return isEuMember(citizenship) ? euPaths(facts) : visaPaths(facts);
}
