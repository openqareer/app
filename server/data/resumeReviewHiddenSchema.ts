/**
 * B811: плашка «Резюме прочитано» закрыта. Отдельная nullable-колонка, а не поле запечатанного
 * конверта `draft_cipher`: прежняя версия читает конверт строгой схемой {draft, reader} и после
 * отката должна открывать любое резюме, а её `INSERT … ON CONFLICT` колонку не трогает.
 * В таблице по строке на кандидата, добавление колонки мгновенное.
 */
export const RESUME_REVIEW_HIDDEN_MIGRATION = `
ALTER TABLE resume_drafts ADD COLUMN review_hidden_at TEXT;
`;
