const { createTursoHttpClient } = require('./turso-http');

/**
 * Create a SQL client for Turso: prefers @libsql/client if installed,
 * and falls back to the built-in zero-dependency Hrana HTTP client.
 */
function createTursoClient({ url, authToken }) {
  try {
    const { createClient } = require('@libsql/client');
    const client = createClient({
      url,
      authToken: authToken || undefined
    });
    return {
      driver: '@libsql/client',
      async execute(stmtOrSql, args = []) {
        const stmt = typeof stmtOrSql === 'string' ? { sql: stmtOrSql, args } : stmtOrSql;
        const res = await client.execute(stmt);
        return {
          columns: res.columns,
          rows: res.rows,
          rowsAffected: res.rowsAffected,
          lastInsertRowid:
            res.lastInsertRowid !== undefined && res.lastInsertRowid !== null
              ? Number(res.lastInsertRowid)
              : undefined
        };
      },
      async batch(statements) {
        return client.batch(statements, 'write');
      }
    };
  } catch {
    const httpClient = createTursoHttpClient({ url, authToken });
    return {
      driver: 'turso-http',
      ...httpClient
    };
  }
}

module.exports = { createTursoClient };
