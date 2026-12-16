/**
 * B859: разовые отчёты читают таблицу пользователей только из SQLite. При пользователях на PostgreSQL
 * они показали бы пустые или устаревшие числа, поэтому отказывают явно.
 */
export function requireSqliteUsers(env = process.env) {
  if (env.OPENQAREER_USERS_DB === 'postgres') {
    throw new Error('только SQLite: при OPENQAREER_USERS_DB=postgres таблица пользователей в SQLite устарела');
  }
}
