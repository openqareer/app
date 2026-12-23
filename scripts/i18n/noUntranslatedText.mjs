// B845: в переведённых разделах русский текст стоит только внутри `t()`.
const CYRILLIC = /[а-яё]/iu;

function insideTranslator(node) {
  for (let current = node; current.parent; current = current.parent) {
    const { parent } = current;
    if (
      parent.type === 'CallExpression' &&
      parent.callee.type === 'Identifier' &&
      parent.callee.name === 't' &&
      parent.arguments[0] === current
    ) {
      return true;
    }
  }
  return false;
}

export const noUntranslatedText = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { untranslated: 'Русский текст вне t(): на другом языке он останется русским.' },
  },
  create(context) {
    const check = (node, text) => {
      if (CYRILLIC.test(text) && !insideTranslator(node)) {
        context.report({ node, messageId: 'untranslated' });
      }
    };
    return {
      Literal: (node) => typeof node.value === 'string' && check(node, node.value),
      TemplateElement: (node) => check(node, node.value.cooked ?? node.value.raw),
      JSXText: (node) => check(node, node.value),
    };
  },
};

/**
 * Файлы, переведённые целиком. Раздел добавляется сюда в том же PR, что и его перевод.
 * Из общих частей осталась витрина `/app/kit`.
 */
export const TRANSLATED_FILES = [
  'server/auth/{appSignIn,passkeyAdded,passwordReset,emailVerification}Email.ts',
  'server/auth/emailPrivacyFooter.ts',
  'server/billing/billingReminderEmail.ts',
  'server/notifications/notificationDelivery.ts',
  'server/billing/{billingRoutes,tariffFeatures,tariffQuotas}.ts',
  'server/routes/{hhSession,notification,passkey,twoFactor}Routes.ts',
  'server/domain/{candidateStatus,footprintRisk,footprintText,growthGoal,profileHistoryText,roleSkillText}.ts',
  'server/orchestration/candidateActions.ts',
  'shared/{candidateStatus,footprintRisk}.ts',
  'src/features/site/{MatchDialog,LandingFeed,AppSignInPage}.tsx',
  'src/features/desktopNotify/desktopNotification{Service,Policy}.ts',
  'src/features/b640/CabinetB640.tsx',
  'src/features/b640/routes.ts',
  'src/features/b640/routes/*.ts',
  'src/features/b640/today/**/*.{ts,tsx}',
  'src/features/b640/profile/**/*.{ts,tsx}',
  // `relocationCostsApi`: там русское значение, которое хранит расчёт.
  'src/features/b640/career/{[!r],r[!e],re[!l],relocation[!C],relocationCostsM}*.{ts,tsx}',
  'src/features/b640/vacancies/{*,card/*,card/desktop/{[!t],t[!e]}*,list/{[!f],f[!i],fi[!x]}*}.{ts,tsx}',
  // Письмо компании идёт на языке вакансии, testApplication — образец данных для проверок.
  'src/features/b640/responses/{*,data/*,model/{[!rt]*,responseList,responseRow,review*}}.{ts,tsx}',
  // Заголовки «Задачи» и «в офисе» ищутся в чужом тексте: вакансии и письме с оффером.
  'src/features/b640/adaptation/{[!r],r[!e]}*.{ts,tsx}',
  'src/features/b640/offers/{*,model/offerForm}.{ts,tsx}',
  'src/features/b640/diary/*.{ts,tsx}',
  // Вне списка `tariffGrid` и `model`: рядом с переводом там русский ключ с лендинга и сервера.
  'src/features/b640/account/{[!mt]*,t[ew]*}.{ts,tsx}',
  'src/features/legal/capabilityConsents.ts',
  'src/features/b640/interview/**/*.{ts,tsx}',
  // Падежи имён, разбор подписей чужих форм и то, что уходит на hh.ru и в журнал согласий, остаются русскими.
  'src/features/b640/apply/{[!v]*,linkedin/*,wide/*,ats/{Ats*,atsS*},hh/{Hh*,use*,hhS*},model/{applyM,chatF,form,phone,quota}*}.{ts,tsx}',
  'src/features/b640/footprint/**/*.{ts,tsx}',
  'src/features/skills/roleSkillLabels.ts',
  'src/features/tariffs/ladderRefusals.ts',
  'src/features/b640/shell/*.{ts,tsx}',
  'src/features/b640/hints/*.{ts,tsx}',
  'src/features/b640/kit/{ActionDock,Button,Composer,DateInput,Dialog,Icon,InfoTip,PagedList,ResultLine,RowAction,Section,SegControl,Settings,Toast}.tsx',
  'src/features/b640/kit/dateText.ts',
  // Русские падежи имён в `writeTo` остаются.
  'src/features/b640/companies/{[!w]*,{card,list,wide}/*}.{ts,tsx}',
];
