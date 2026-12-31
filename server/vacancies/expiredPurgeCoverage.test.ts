/**
 * B878: чистка снятых вакансий не должна проглядеть ссылку людей. Тест обходит
 * настоящую схему приложения (и объявления таблиц, которые она не создаёт):
 * каждый столбец с id вакансии и каждое запечатанное или JSON-поле у данных
 * человека — либо в PEOPLE_REFERENCES, либо здесь с причиной.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { openSideTablesForPurgeTest } from '../routes/accountPurgeTestHarness';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const ID_COLUMN =
  /^(?:\w*(?:vacancy|cluster|subject|job|posting|card|record(?!ing))\w*_(?:id|key|ids|token)|source_id|external_id)$/u;
const OPAQUE_COLUMN = /(?:_json|cipher|payload|snapshot|record)$/u;
const OWNER_COLUMN =
  /^(?:candidate_id|user_id|candidate_user_id|candidate_key|application_id|interview_id|recording_id|conversation_id|attempt_id|contact_id)$/u;

const POOL = 'служебная таблица пула или каталога, данных человека в ней нет';
const ADMIN = 'служебное действие администратора, не ссылка человека на вакансию';
const COLLECTOR = 'id источника в буфере сбора (B934), не ссылка человека на вакансию';
const SALARY_DRAFT =
  'черновой файл расчёта зарплат рядом с базой: только вакансии пула, удаляется после расчёта';

/** Столбцы с id, за которыми не стоит ссылка человека. */
const ID_EXCEPTIONS: Readonly<Record<string, string>> = {
  'application_sent_postings.posting_token':
    'отпечаток текста объявления у отклика; сама вакансия держится applications.cluster_id',
  'b640_own_vacancies.candidate_key': 'это ключ кандидата; своя вакансия хранится целиком у него',
  'candidate_send_checks.posting_id':
    'номер на площадке, чтобы проверить отклик; вакансию держит карточка отклика',
  'candidate_vacancy_sends.vacancy_key':
    'односторонний отпечаток для запрета повторного отклика: id не восстановить',
  'vacancy_fit_answers.vacancy_key':
    'односторонний ключ: id не восстановить, после чистки читается карточка',
  'vacancy_fit_own_rows.vacancy_key':
    'односторонний ключ: id не восстановить, после чистки читается карточка',
  'vacancy_subscription_items.vacancy_id': 'ссылается на таблицу vacancies, а не на пул',
  'vacancy_versions.vacancy_id': 'ссылается на таблицу vacancies, а не на пул',
  'vacancies.external_id': 'отдельная таблица подписок, не пул',
  'vacancy_hidden.source_id': 'скрытие компании служебной задачей, не ссылка человека',
  'vacancy_hidden.vacancy_id':
    'скрытие компании служебной задачей, не ссылка человека; строка остаётся после чистки',
  'candidate_outreach.client_record_id': 'номер обращения, который завёл клиент, не вакансии',
  'candidate_notifications.source_id': 'id отклика, интервью или черновика, не вакансии',
  'admin_audit.subject_user_id': ADMIN,
  'company_rename_job.job_id': ADMIN,
  'vacancy_visibility_job.job_id': ADMIN,
  'vacancy_visibility_job.source_id': ADMIN,
  'vacancy_source_switch.source_id': ADMIN,
  'linkedin_pool_job_cards.job_id': 'карточки служебных аккаунтов LinkedIn, не кандидата',
  'cluster_split_journal.old_cluster_id': POOL,
  'closed_cards.cluster_id': POOL,
  'closed_card_moves.cluster_id': POOL,
  'closed_card_new.cluster_id': POOL,
  'closed_card_moves.closed_id': POOL,
  'cluster_split_progress.cluster_id': POOL,
  'vacancy_catalog_redirects.new_cluster_id': POOL,
  'absorb_redirect_journal.new_cluster_id': POOL,
  'catalog_card_rollout.cluster_id': POOL,
  'catalog_dead_card.cluster_id': POOL,
  'catalog_entries.cluster_id': POOL,
  'catalog_entries_seen.cluster_id': POOL,
  'catalog_first_seen.cluster_id':
    'дата первого появления карточки в каталоге; строка уходит вместе с карточкой',
  'catalog_entry_facets.cluster_id':
    'формат работы и зарплата в рублях для фильтров каталога; строка уходит вместе с карточкой',
  'catalog_ru_summaries.cluster_id': POOL,
  'catalog_text_record_dirty.cluster_id': POOL,
  'catalog_text_hidden.cluster_id':
    'служебная таблица скрытия карточки без текста; строку уносит триггер вместе с карточкой',
  'catalog_text_short.cluster_id':
    'служебная отметка «только выдержка» для порядка списка; строку уносит триггер вместе с карточкой',
  'catalog_sources.source_id': POOL,
  'collector_source_read.source_id': COLLECTOR,
  'result.source_id': COLLECTOR,
  'result_failed.source_id': COLLECTOR,
  'cluster_text_pending.vacancy_id': POOL,
  'company_board_adoption.source_id': POOL,
  'company_board_shared.source_id': POOL,
  'company_discovery_queue.sample_vacancy_id': POOL,
  'company_placement.source_id': POOL,
  'detail_text_priority.source_id': POOL,
  'detail_text_priority.vacancy_id': POOL,
  'vacancy_absent_control.card_id': POOL,
  'vacancy_absent_control.source_id': POOL,
  'vacancy_absent_first.card_id': POOL,
  'vacancy_absent_queue.card_id': POOL,
  'vacancy_confirmed_gone.vacancy_id': POOL,
  'vacancy_restore.source_id': POOL,
  'vacancy_sweep_cursor.source_id': POOL,
  'vacancy_sweep_verdict.source_id': POOL,
  'vacancy_sweep_removed.source_id': POOL,
  'vacancy_sweep_removed.vacancy_id': POOL,
  'vacancy_restore.vacancy_id': POOL,
  'vacancy_absent_queue.source_id': POOL,
  'vacancy_absent_queue.vacancy_id': POOL,
  'hh_text_priority.vacancy_id': POOL,
  'link_reading_rule.source_id': POOL,
  'link_review_log.source_id': POOL,
  'link_review_queue.source_id': POOL,
  'site_page_check.source_id': POOL,
  'sf_page_answers.source_id': POOL,
  'sf_page_answers.vacancy_id': POOL,
  'site_page_build.source_id': POOL,
  'salary_market_classified.cluster_id': SALARY_DRAFT,
  'salary_market_cursor.cluster_id': SALARY_DRAFT,
  'selection_liveness.vacancy_id': POOL,
  'selection_liveness_tried.vacancy_id': POOL,
  'vacancy_cluster_keys.cluster_id': POOL,
  'vacancy_city_places.cluster_id': POOL,
  'vacancy_city_members.cluster_id': POOL,
  'vacancy_city_members.record_id': POOL,
  'vacancy_city_dirty.cluster_id': POOL,
  'vacancy_city_big.cluster_id': POOL,
  'vacancy_company.vacancy_id': POOL,
  'vacancy_pool.source_id': POOL,
  'vacancy_pool_index.source_id': POOL,
  'vacancy_text_need.source_id': POOL,
  'vacancy_requirements_cache.cluster_id': POOL,
  'vacancy_requirements_cache.vacancy_id': POOL,
  'source_reading_position.source_id': POOL,
  'vacancy_source_state.source_id': POOL,
};

/** Поля, внутри которых id вакансии есть, а удержать по нему нельзя: читается карточка. */
const IDS_INSIDE: Readonly<Record<string, string>> = {
  'career_commands.command_cipher':
    'команда на hh с номером вакансии; отправку держит hh_apply_attempts.vacancy_id',
  'candidate_resume_versions.content_cipher':
    'зашифровано: вариант резюме под вакансию переживает её как текст, название берётся из карточки',
  'candidate_fact_corrections.payload_cipher':
    'зашифрованный журнал правок; неотправленные правки откатываются по своим id без пула',
  'role_skill_assessment_runs.run_cipher':
    'зашифрованный прошлый разбор роли, вакансии только в нём',
  'turns.result_cipher': 'зашифрованный ответ консультанта; кнопка письма откроет карточку',
  'sealed_matched_lists.cipher': 'кэш подборки, пересчитывается',
  'sealed_matched_list_choices.cipher': 'кэш подборки, пересчитывается',
  'matched_snapshot_seals.cipher': 'кэш подборки, пересчитывается',
  'vacancy_fit_seals.cipher': 'кэш процента совпадения, пересчитывается',
  'vacancy_fit_answers.answer_cipher': 'ответы кандидата по вакансии под односторонним ключом',
  'vacancy_fit_answers.facts_cipher': 'ответы кандидата по вакансии под односторонним ключом',
  'vacancy_fit_cache.result_cipher': 'кэш процента совпадения, пересчитывается',
  'vacancy_fit_latest.result_cipher': 'кэш процента совпадения, пересчитывается',
  'vacancy_fit_queue.input_cipher': 'очередь расчёта процента, временная',
};

/** Ссылка той же строки уже стоит в PEOPLE_REFERENCES. */
const ROW_IS_HELD = [
  'application_questionnaires.questions_json',
  'application_questionnaires.answers_cipher',
  'applications.vacancy_cipher',
  'applications.notes_cipher',
  'candidate_auto_apply_queue.payload_cipher',
  'candidate_resume_edit_choices.choices_cipher',
  'manual_apply_queue.payload_cipher',
  'text_variants.text_cipher',
  'text_variants.payload_cipher',
  'text_variants.wish_cipher',
  'vacancy_applications.vacancy_cipher',
];

/**
 * Своей ссылки на вакансию пула в поле нет: либо модуль, который его пишет, не
 * знает vacancyId и clusterId, либо строка принадлежит отклику, а отклик
 * удержан по applications.cluster_id (поиск по коду 16.12).
 */
const NO_VACANCY_IDS = [
  'b640_own_vacancies.payload_cipher',
  'application_auto_replies.answers_cipher',
  'application_chat_requests.text_cipher',
  'application_chats.messages_cipher',
  'application_contacts.name_cipher',
  'application_events.payload_cipher',
  'application_interviews.prep_cipher',
  'application_interviews.debrief_cipher',
  'application_notes.body_cipher',
  'application_offers.terms_cipher',
  'application_referral_track.body_cipher',
  'application_rejection_reasons.note_cipher',
  'application_star_prep.body_cipher',
  'apply_consent_journal.payload_cipher',
  'assessments.submission_cipher',
  'assessments.result_cipher',
  'candidate_account_deletions.pause_snapshot',
  'candidate_action_receipts.letter_cipher',
  'candidate_application_operations.result_json',
  'candidate_auto_apply_journal.company_cipher',
  'candidate_auto_apply_schedule.schedule_cipher',
  'candidate_auto_apply_settings.rules_cipher',
  'candidate_auto_apply_stops.company_cipher',
  'candidate_career_vector.answers_cipher',
  'candidate_career_vector.rationale_json',
  'candidate_company_wants.next_step_cipher',
  'candidate_decision_profile.profile_cipher',
  'candidate_documents.file_name_cipher',
  'candidate_documents.content_cipher',
  'candidate_documents.extracted_text_cipher',
  'candidate_footprint_audits.payload_cipher',
  'candidate_import_walks.sections_json',
  'candidate_income.income_cipher',
  'candidate_interview_design_schemas.body_cipher',
  'candidate_interview_design_tasks.body_cipher',
  'candidate_interview_sessions.body_cipher',
  'candidate_linkedin_strategy.strategy_json',
  'candidate_media.bytes_cipher',
  'candidate_notification_telegram_chats.chat_id_cipher',
  'candidate_outreach.contact_cipher',
  'candidate_relocation_places.places_json',
  'candidate_reputation_audits.consistency_findings_json',
  'candidate_reputation_audits.reputation_findings_json',
  'candidate_source_connections.receipt_cipher',
  'candidate_star_stories.body_cipher',
  'candidate_status_changes.target_cipher',
  'candidate_status_changes.previous_target_cipher',
  'candidate_status_changes.applied_json',
  'candidate_telegram_usernames.username_cipher',
  'candidate_workspaces.workspace_cipher',
  'career_diary_achievements.payload_cipher',
  'career_diary_adaptation_applications.payload_cipher',
  'career_diary_adaptation_details.payload_cipher',
  'career_diary_checkpoints.payload_cipher',
  'career_diary_entries.payload_cipher',
  'career_diary_goal_details.payload_cipher',
  'career_diary_goals.payload_cipher',
  'career_diary_interview_practices.payload_cipher',
  'career_diary_kpi_imports.source_cipher',
  'career_diary_kpi_imports.draft_cipher',
  'career_diary_measurements.payload_cipher',
  'career_diary_people.payload_cipher',
  'career_diary_task_suggestions.text_cipher',
  'career_diary_week_summaries.payload_cipher',
  'career_diary_weekly_reviews.payload_cipher',
  'career_diary_workplaces.payload_cipher',
  'career_strategies.strategy_cipher',
  'company_rename_journal.snapshot',
  'consultant_dialog_summaries.summary_cipher',
  'consultant_summaries.summary_cipher',
  'executive_requests.request_cipher',
  'hh_resume_snapshots.snapshot_cipher',
  'interview_debrief_analyses.findings_cipher',
  'interview_employer_feedback.text_cipher',
  'interview_interviewers.name_cipher',
  'interview_recording_files.name_cipher',
  'interview_recording_segments.text_cipher',
  'market_profiles.submission_cipher',
  'market_profiles.result_cipher',
  'memory.statement_cipher',
  'messages.body_cipher',
  'profile_change_log.label_cipher',
  'profile_change_log.previous_cipher',
  'profile_change_log.applied_cipher',
  'profile_change_log.fact_states_json',
  'profile_packages.content_cipher',
  'profile_packages.applied_cipher',
  'profile_revisions.previous_text_cipher',
  'profile_revisions.applied_text_cipher',
  'relocation_questionnaire_profiles.profile_cipher',
  'relocation_scenarios.payload',
  'resume_drafts.draft_cipher',
  'resume_drafts.evidence_snapshot_cipher',
  'skill_quiz_attempts.attempt_cipher',
  'user_passkeys.transports_json',
  'user_two_factor.secret_cipher',
  'user_two_factor.pending_cipher',
  'users.admin_permissions_json',
  'vacancy_subscriptions.query_cipher',
  'work_preference_runs.run_cipher',
];

const SERVER = join(import.meta.dirname, '..');
const directory = mkdtempSync(join(tmpdir(), 'oq-purge-refs-'));
const columns: { table: string; column: string; personal: boolean }[] = [];
const inSchema = new Set<string>();

function add(table: string, names: readonly string[]): void {
  const personal = names.some((name) => OWNER_COLUMN.test(name));
  for (const column of names) columns.push({ table, column, personal });
}

/** Таблицы, которых нет в базе приложения: столбцы берём из их объявления. */
function declaredElsewhere(): void {
  const files = readdirSync(SERVER, { recursive: true, encoding: 'utf8' }).filter(
    (file) => file.endsWith('.ts') && !file.includes('.test.'),
  );
  for (const file of files) {
    const source = readFileSync(join(SERVER, file), 'utf8');
    for (const part of source.split(/(?=CREATE\s+(?:VIRTUAL\s+)?TABLE)/iu)) {
      const table = /^CREATE\s+(?:VIRTUAL\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\(/iu.exec(
        part,
      )?.[1];
      if (!table || inSchema.has(table) || /(?:_v1[45]|_product_case_only)$/u.test(table)) continue;
      const body = part.slice(part.indexOf('(') + 1).split('`')[0]!;
      add(
        table,
        body.split(/[,\n]/u).map((line) => line.trim().split(/\s+/u)[0]!),
      );
    }
  }
}

beforeAll(async () => {
  const databasePath = join(directory, 'app.sqlite');
  const config = { ...baseConfig, databasePath };
  const candidateStore = new SqliteCandidateStore({
    databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const app = await buildApp({
    config,
    candidateStore,
    authService: noSessions,
    coachProvider: {} as never,
    serveStatic: false,
  });
  await app.ready();
  openSideTablesForPurgeTest(databasePath, config.dataEncryptionKey, candidateStore);
  new SqliteVacancyPoolStore({ databasePath }).close();
  const database = new DatabaseSync(databasePath, { readOnly: true });
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  for (const { name } of tables as { name: string }[]) {
    inSchema.add(name);
    const info = database.prepare(`PRAGMA table_info("${name}")`).all() as { name: string }[];
    add(
      name,
      info.map((column) => column.name),
    );
  }
  database.close();
  await app.close();
  candidateStore.close();
  declaredElsewhere();
});
afterAll(() => rmSync(directory, { recursive: true, force: true }));

const held = new Set(PEOPLE_REFERENCES.map(([table, column]) => `${table}.${column}`));
const names = (pick: (item: (typeof columns)[number]) => boolean) => [
  ...new Set(columns.filter(pick).map((item) => `${item.table}.${item.column}`)),
];
const idColumns = () => names((item) => ID_COLUMN.test(item.column));
const opaqueColumns = () =>
  names(
    (item) =>
      item.personal &&
      OPAQUE_COLUMN.test(item.column) &&
      !item.table.startsWith('consultant_messages_fts'),
  );
const explainedOpaque = () => [...Object.keys(IDS_INSIDE), ...ROW_IS_HELD, ...NO_VACANCY_IDS];

describe('B878: все ссылки людей на вакансии учтены', () => {
  it('каждый столбец с id вакансии — в PEOPLE_REFERENCES или в исключениях', () => {
    expect(idColumns().filter((name) => !held.has(name) && !(name in ID_EXCEPTIONS))).toEqual([]);
  });

  it('каждое запечатанное или JSON-поле данных человека разобрано', () => {
    const known = new Set(explainedOpaque());
    expect(opaqueColumns().filter((name) => !known.has(name) && !held.has(name))).toEqual([]);
  });

  it('в списках нет столбцов, которых уже нет', () => {
    const present = new Set(names(() => true));
    const listed = [...Object.keys(ID_EXCEPTIONS), ...explainedOpaque()];
    expect(listed.filter((name) => !present.has(name))).toEqual([]);
  });

  it('строка с удержанной ссылкой действительно удержана', () => {
    const tables = new Set<string>(PEOPLE_REFERENCES.map(([table]) => table));
    expect(ROW_IS_HELD.filter((name) => !tables.has(name.split('.')[0]!))).toEqual([]);
  });
});
