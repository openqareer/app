import type { Guide } from '../guides/types';
import { BLOG_COLLECTION, collectionPath } from '../guides/collection';
import { PROBATION_PERIOD } from './posts/probationPeriod';
import { HOW_TO_QUIT_A_JOB } from './posts/howToQuitAJob';
import { JOB_OFFER_CHECKLIST } from './posts/jobOfferChecklist';
import { QUESTIONS_TO_ASK_AN_EMPLOYER } from './posts/questionsToAskAnEmployer';
import { INTERVIEW_QUESTIONS_AND_ANSWERS } from './posts/interviewQuestionsAndAnswers';
import { WHAT_JOB_SUITS_ME } from './posts/whatJobSuitsMe';
import { CREATE_A_RESUME_ONLINE } from './posts/createAResumeOnline';
import { WHERE_TO_FIND_A_JOB } from './posts/whereToFindAJob';
import { RESUME_TEMPLATE } from './posts/resumeTemplate';
import { REASON_FOR_LEAVING } from './posts/reasonForLeaving';
import { RECOMMENDATION_LETTER } from './posts/recommendationLetter';
import { WORKING_ABROAD } from './posts/workingAbroad';
import { CAREER_GAP_IN_RESUME } from './posts/careerGapInResume';
import { CHANGE_PROFESSION } from './posts/changeProfession';
import { DECLINE_JOB_OFFER } from './posts/declineJobOffer';
import { FIND_FIRST_JOB } from './posts/findFirstJob';
import { FIND_JOB_AFTER_40 } from './posts/findJobAfter40';
import { FIND_JOB_FAST } from './posts/findJobFast';
import { FIND_JOB_NO_EXPERIENCE } from './posts/findJobNoExperience';
import { FIND_REMOTE_JOB } from './posts/findRemoteJob';
import { COUNTEROFFER } from './posts/counteroffer';
import { UNUSED_VACATION_PAY } from './posts/unusedVacationPay';
import { ELECTRONIC_EMPLOYMENT_RECORD } from './posts/electronicEmploymentRecord';
import { JOB_BURNOUT } from './posts/jobBurnout';
import { SECOND_JOB } from './posts/secondJob';
import { REGISTER_AS_UNEMPLOYED } from './posts/registerAsUnemployed';
import { HOW_MANY_APPLICATIONS } from './posts/howManyApplications';
import { HOW_TO_PASS_INTERVIEW } from './posts/howToPassInterview';
import { HR_INTERVIEW_QUESTIONS } from './posts/hrInterviewQuestions';
import { LINKEDIN_JOB_SEARCH } from './posts/linkedinJobSearch';
import { NEED_COVER_LETTER } from './posts/needCoverLetter';
import { NEGOTIATE_JOB_OFFER } from './posts/negotiateJobOffer';
import { NO_REPLIES_TO_APPLICATIONS } from './posts/noRepliesToApplications';
import { NOTICE_PERIOD_HANDOVER } from './posts/noticePeriodHandover';
import { ONLINE_INTERVIEW } from './posts/onlineInterview';
import { QUIT_BY_AGREEMENT } from './posts/quitByAgreement';
import { QUIT_WITHOUT_TWO_WEEKS } from './posts/quitWithoutTwoWeeks';
import { RELOCATION_JOBS } from './posts/relocationJobs';
import { RESIGNATION_LETTER } from './posts/resignationLetter';
import { RESUME_ACCOUNTANT } from './posts/resumeAccountant';
import { RESUME_FOR_ATS } from './posts/resumeForAts';
import { RESUME_FOR_STUDENT } from './posts/resumeForStudent';
import { RESUME_NO_EXPERIENCE } from './posts/resumeNoExperience';
import { RESUME_ON_HH } from './posts/resumeOnHh';
import { RESUME_SALES_MANAGER } from './posts/resumeSalesManager';
import { SALARY_EXPECTATIONS } from './posts/salaryExpectations';
import { EMPLOYMENT_OR_CIVIL_CONTRACT } from './posts/employmentOrCivilContract';
import { UNOFFICIAL_SALARY } from './posts/unofficialSalary';
import { DISMISSAL_DURING_PROBATION } from './posts/dismissalDuringProbation';
import { RETURN_TO_WORK_AFTER_PARENTAL_LEAVE } from './posts/returnToWorkAfterParentalLeave';
import { RESUME_ENGINEER } from './posts/resumeEngineer';
import { ASK_FOR_A_RAISE } from './posts/askForARaise';
import { SHORT_COVER_LETTER } from './posts/shortCoverLetter';
import { STRENGTHS_AND_WEAKNESSES } from './posts/strengthsAndWeaknesses';
import { TELL_ABOUT_YOURSELF } from './posts/tellAboutYourself';
import { WORK_EXPERIENCE_IN_A_RESUME } from './posts/workExperienceInResume';
import { RESUME_MANAGER } from './posts/resumeManager';
import { CAREER_CONSULTANT } from './posts/careerConsultant';
import { RECRUITMENT_AGENCIES } from './posts/recruitmentAgencies';
import { JOB_SCAMS } from './posts/jobScams';
import { TAKE_HOME_PAY } from './posts/takeHomePay';
import { ABOUT_ME_IN_A_RESUME } from './posts/aboutMeInResume';
import { WHICH_COUNTRY_TO_MOVE_TO } from './posts/whichCountryToMoveTo';
import { AI_FOR_JOB_SEARCH } from './posts/aiForJobSearch';
import { REPLY_TO_A_REJECTION } from './posts/replyToARejection';
import { INTERVIEW_IN_ENGLISH } from './posts/interviewInEnglish';
import { WORKING_IN_UAE } from './posts/workingInUae';
import { AVITO_JOB_SEARCH } from './posts/avitoJobSearch';
import { REDUNDANCY_PAYMENTS } from './posts/redundancyPayments';
import { HH_RU_JOB_SEARCH } from './posts/hhRuJobSearch';
import { WORK_IN_SERBIA } from './posts/workInSerbia';
import { ACHIEVEMENTS_IN_RESUME } from './posts/achievementsInResume';
import { JOB_SEARCH_IN_MOSCOW } from './posts/jobSearchInMoscow';
import { RESUME_IN_ENGLISH } from './posts/resumeInEnglish';
import { IN_DEMAND_PROFESSIONS } from './posts/inDemandProfessions';
import { HH_APPLICATION_STATUSES } from './posts/hhApplicationStatuses';
import { RESPOND_TO_VACANCY } from './posts/respondToVacancy';

import { AI_JOB_SEARCH_SERVICES } from './posts/aiJobSearchServices';
import { JOB_SITES_COMPARED } from './posts/jobSitesCompared';
/**
 * B617: статьи блога. Каждая попадает сюда только смёрженным PR после вычитки
 * по чеклисту (хук, ответ в первых 100 словах, цифры с источником) — массовая
 * публикация без вычитки запрещена.
 */
export const BLOG_ROOT = BLOG_COLLECTION.root;

export const BLOG_POSTS: readonly Guide[] = [
  AI_JOB_SEARCH_SERVICES,
  JOB_SITES_COMPARED,
  ABOUT_ME_IN_A_RESUME,
  INTERVIEW_QUESTIONS_AND_ANSWERS,
  QUESTIONS_TO_ASK_AN_EMPLOYER,
  REASON_FOR_LEAVING,
  WHERE_TO_FIND_A_JOB,
  WORKING_ABROAD,
  CREATE_A_RESUME_ONLINE,
  RESUME_TEMPLATE,
  WHAT_JOB_SUITS_ME,
  JOB_OFFER_CHECKLIST,
  PROBATION_PERIOD,
  HOW_TO_QUIT_A_JOB,
  CAREER_GAP_IN_RESUME,
  CHANGE_PROFESSION,
  DECLINE_JOB_OFFER,
  FIND_FIRST_JOB,
  FIND_JOB_AFTER_40,
  FIND_JOB_FAST,
  FIND_JOB_NO_EXPERIENCE,
  FIND_REMOTE_JOB,
  COUNTEROFFER,
  UNUSED_VACATION_PAY,
  ELECTRONIC_EMPLOYMENT_RECORD,
  JOB_BURNOUT,
  SECOND_JOB,
  REGISTER_AS_UNEMPLOYED,
  HOW_MANY_APPLICATIONS,
  HOW_TO_PASS_INTERVIEW,
  HR_INTERVIEW_QUESTIONS,
  LINKEDIN_JOB_SEARCH,
  NEED_COVER_LETTER,
  NEGOTIATE_JOB_OFFER,
  NO_REPLIES_TO_APPLICATIONS,
  NOTICE_PERIOD_HANDOVER,
  ONLINE_INTERVIEW,
  QUIT_BY_AGREEMENT,
  QUIT_WITHOUT_TWO_WEEKS,
  RELOCATION_JOBS,
  RESIGNATION_LETTER,
  RESUME_ACCOUNTANT,
  RESUME_FOR_ATS,
  RESUME_FOR_STUDENT,
  RESUME_NO_EXPERIENCE,
  RESUME_ON_HH,
  RESUME_SALES_MANAGER,
  SALARY_EXPECTATIONS,
  EMPLOYMENT_OR_CIVIL_CONTRACT,
  UNOFFICIAL_SALARY,
  DISMISSAL_DURING_PROBATION,
  RETURN_TO_WORK_AFTER_PARENTAL_LEAVE,
  RESUME_ENGINEER,
  ASK_FOR_A_RAISE,
  SHORT_COVER_LETTER,
  STRENGTHS_AND_WEAKNESSES,
  TELL_ABOUT_YOURSELF,
  WORK_EXPERIENCE_IN_A_RESUME,
  RESUME_MANAGER,
  CAREER_CONSULTANT,
  RECRUITMENT_AGENCIES,
  JOB_SCAMS,
  TAKE_HOME_PAY,
  RECOMMENDATION_LETTER,
  WHICH_COUNTRY_TO_MOVE_TO,
  AI_FOR_JOB_SEARCH,
  REPLY_TO_A_REJECTION,
  INTERVIEW_IN_ENGLISH,
  WORKING_IN_UAE,
  AVITO_JOB_SEARCH,
  REDUNDANCY_PAYMENTS,
  HH_RU_JOB_SEARCH,
  WORK_IN_SERBIA,
  ACHIEVEMENTS_IN_RESUME,
  JOB_SEARCH_IN_MOSCOW,
  RESUME_IN_ENGLISH,
  IN_DEMAND_PROFESSIONS,
  HH_APPLICATION_STATUSES,
  RESPOND_TO_VACANCY,
];

export function blogPath(slug: string): string {
  return collectionPath(BLOG_COLLECTION, slug);
}

export function findBlogPost(slug: string): Guide | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
