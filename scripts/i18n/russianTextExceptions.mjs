/**
 * B845: русский текст, который остаётся русским на любом языке. Ключ — `файл` или
 * `файл#объявление`: файл целиком годится только для данных и разбора, где экранного текста нет.
 */
const REASONS = {
  'словарь, а не текст в коде': ['shared/i18n/catalogs/{de,en,es,fr,pt-BR}.ts'],
  'название языка на нём самом': [
    'shared/i18n/language.ts#INTERFACE_LANGUAGE_NAMES',
    'shared/siteLanguages.ts#LANGUAGE_PAGES',
  ],
  'на каждом языке своя запись, словарь ещё не загружен': [
    'src/features/b640/CabinetB640Bootstrap.tsx#OPENING',
    'src/features/coach/apiMessages.ts#RUSSIAN',
  ],
  'слова для разбора ответа в тренировке, на экран не выводятся': [
    'server/domain/interviewSimulator.ts#{CASE_CRITERIA,RUBRIC_CRITERIA}',
    'server/domain/systemDesignSchema.ts',
    'server/domain/systemDesignSchemaLinks.ts',
    'server/domain/systemDesignTask.ts#FAMILY_PATTERNS',
    'server/domain/systemDesignTaskSpecs.ts#DOMAINS',
    'server/domain/trainingCase.ts#{HANDS_ON,LEADER,SOFTWARE_TITLE}',
  ],
  'слова для разбора резюме, вакансии и чужой формы': [
    'shared/{candidateName,cityLabel,employerFigures,employerName,offerLetterParse}.ts',
    'shared/{pdnRedaction,vacancyRoleTitleMatch,workplaceTeamSize,linkedinProfileV2}.ts',
    'src/features/b640/adaptation/responseCompanies.ts',
    'src/features/b640/apply/ats/atsIdentity.ts',
    'src/features/career-map/roleHypothesisAdapter.ts',
    'src/features/connections/connectorSession.ts#looksLikeHhVpnBlock',
    'src/features/workspace/{resumeDatedBlocks,resumeEducationPeriod,resumeParser}.ts',
    'src/features/workspace/{resumeParserConstants,resumeParserSections,resumeResidence}.ts',
    'src/features/workspace/resumeSourceText.ts',
    'src/services/connectors/{hhMonths,hhProfileParser,hhResumeCards,hhResumeParser}.ts',
    'src/services/connectors/hhResumePlaces.ts#hhPlaceText',
  ],
  'справочник мест: название на своём языке даёт placeLabel': [
    'shared/geo/{countryNames,geoDirectory,moscowArea}.ts',
    'shared/{locationGazetteer,locationTree,placeNames,remoteScope,salaryCountryCities}.ts',
    'src/features/b640/career/conditionsPlaces.ts',
    'src/features/i18n/placeLabel.ts#countryCode',
    'src/features/b640/today/startCityModel.ts#CITY_CHOICES',
    'src/features/b640/vacancies/cityChoice.ts#fold',
    'src/features/b640/vacancies/list/filterModel.ts#REMOTE_LOCATION',
    'src/features/workspace/candidateRegions.ts#CANDIDATE_REGION_CATALOGUE',
  ],
  'русское название языка — ключ, показывает languageNames': [
    'shared/languageNames.ts#LANGUAGE_NAMES_RU',
  ],
  'русские падежи и имена: на других языках не вызываются': [
    'src/features/b640/apply/model/referralModel.ts#{MALE_NAMES_ENDING_IN_A,dativeGivenRu}',
    'src/features/b640/apply/model/referralModel.ts#{instrumentalGivenRu,dativeFullRu}',
    'src/features/b640/profile/cityCases.ts#CITY_IN',
    'src/features/b640/companies/writeTo.ts#{IRREGULAR,dative}',
    'src/features/b640/platforms/format.ts#ON_WEEKDAY',
    'src/features/b640/platforms/journal/journalModel.ts#{FLEETING,givenNameDative}',
    'src/features/b640/vacancies/card/ComposeView.tsx#dative',
    'src/features/b640/vacancies/card/acquaintances.ts#DATIVE_ENDINGS',
    'src/features/today/dativeNameRu.ts',
    'src/features/today/todayFormat.ts#COMMON_RUSSIAN_GIVEN_NAMES',
  ],
  'значение хранится или сравнивается, на экран идёт перевод': [
    'shared/deviceLabelText.ts#deviceLabelText',
    'src/features/b640/account/tariffGrid.ts#LIMIT_ROWS',
    'src/features/b640/apply/ats/atsOwnConsent.ts',
    'src/features/b640/apply/ats/atsQuestions.ts#{NO,YES}',
    'src/features/b640/apply/model/choiceModel.ts#optionText',
    'src/features/b640/apply/model/referralModel.ts#NO_RELATION',
    'src/features/b640/apply/model/standardQuestion.ts#shownQuestionText',
    'src/features/b640/apply/visibilityQuestion.ts#{VISIBILITY_QUESTION,VISIBILITY_YES}',
    'src/features/b640/career/professionPathModel.ts#GENERAL_MANAGEMENT',
    'src/features/b640/career/relocationCostsApi.ts#BASIS',
    'src/features/b640/career/relocationTaxNames.ts#CONTRIBUTION_NAMES',
    'src/features/onboarding/executiveOnboarding.ts',
    'src/features/site/tariffsPageContent.ts#COMPARE_ROWS',
  ],
  'уходит работодателю, на hh.ru или в само резюме': [
    'shared/resumeBuilder/model.ts#{HEADINGS,jobPeriod}',
    'server/domain/resumeAtsText.ts',
    'src/features/applications/companyReminderDraft.ts',
    'src/features/b640/apply/ats/atsRun.ts#AUTO_SEND_COMMAND',
    'src/features/b640/apply/ats/atsRun.ts#SEND_COMMAND',
    'src/features/b640/apply/hh/hhDesktop.ts#sectionsOf',
    'src/features/b640/apply/hh/hhHiddenCopy.ts#UNTITLED',
    'src/features/b640/apply/model/resumeSheet.ts#EXTRA_TITLES',
    'src/features/b640/responses/model/reminderDraft.ts#reminderDraft',
  ],
  'название площадки': ['shared/vacancyBoards.ts#VACANCY_BOARDS'],
  'новый кабинет этот текст не показывает: он для прежнего и публичных страниц': [
    'shared/countryFit/{germanyOpportunityCard,index,mobilityData,mobilityRoutes}.ts',
    'shared/countryFit/{mobilityRoutesWaveOne,mobilityScenarioBuilders}.ts',
    'shared/countryFit/{mobilitySources,residenceDocuments}.ts',
    'shared/taxCalculators/{index,waveOnePayroll,westernPayroll}.ts',
    'shared/taxData/{costOfLiving,index,waveOneTaxData,westernTaxData}.ts',
    'shared/{applyTarget,skipReasons,vacancyTrustSignals}.ts',
    'src/features/account/{AccountDesktopSections,AccountDialogs,AccountMobileSections}.tsx',
    'src/features/applications/offerCompensation.ts#DEFAULT_SOURCE_LABEL',
    'src/features/diary/careerDiaryPlanning.ts',
    'src/features/interview/interviewPrepEngine.ts#{buildCompanyOverview,buildInterviewerFocus}',
    'src/features/interview/interviewPrepEngine.ts#{unknownStarAnswer,buildTechnicalQuestion}',
    'src/features/interview/interviewPrepEngine.ts#{buildBehavioralQuestion,buildMotivationQuestion}',
    'src/features/tariffs/tariffsData.ts#TARIFF_LEVELS',
    'src/features/vacancies/useMatchedPool.ts#sourceFailureContext',
    'src/features/vacancies/vacancyLetterResumePreview.ts',
  ],
  'витрина деталей /app/kit и образцы данных для тестов': [
    'src/features/b640/kit/{Showcase,showcaseControls,showcaseSections}.tsx',
    'src/features/b640/kit/testDom.ts',
    'src/features/b640/responses/model/testApplication.ts',
    'src/features/b640/vacancies/card/desktop/testFit.ts',
    'src/features/b640/vacancies/list/fixtures.ts',
  ],
};

/** `a/{b,c}.ts` → `a/b.ts`, `a/c.ts`. */
function expanded(pattern) {
  const [, before, names, after] = /^(.*?)\{([^}]+)\}(.*)$/u.exec(pattern) ?? [];
  if (names === undefined) return [pattern];
  return names.split(',').flatMap((name) => expanded(`${before}${name}${after}`));
}

export const KEPT_RUSSIAN = Object.fromEntries(
  Object.entries(REASONS).flatMap(([reason, patterns]) =>
    patterns.flatMap(expanded).map((key) => [key, reason]),
  ),
);
