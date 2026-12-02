const { createTursoHttpClient } = require('./turso-http');

function normalizeResult(res) {
  const columns = Array.isArray(res.columns) ? res.columns : [];
  const rows = (res.rows || []).map((row) => {
    const obj = {};
    for (let i = 0; i < columns.length; i += 1) {
      const col = columns[i];
      obj[col] = row[col] !== undefined ? row[col] : row[i];
    }
    return obj;
  });

  return {
    columns,
    rows,
    rowsAffected: res.rowsAffected ?? 0,
    lastInsertRowid:
      res.lastInsertRowid !== undefined && res.lastInsertRowid !== null
        ? Number(res.lastInsertRowid)
        : undefined
  };
}

function normalizeStatement(stmtOrSql, args = []) {
  if (typeof stmtOrSql === 'string') {
    return { sql: stmtOrSql, args: Array.isArray(args) ? args : [] };
  }
  return {
    sql: stmtOrSql.sql,
    args: Array.isArray(stmtOrSql.args) ? stmtOrSql.args : []
  };
}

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
        const res = await client.execute(normalizeStatement(stmtOrSql, args));
        return normalizeResult(res);
      },
      async batch(statements) {
        if (!statements.length) return [];
        const normalized = statements.map((stmt) => normalizeStatement(stmt));
        const results = await client.batch(normalized, 'write');
        return results.map(normalizeResult);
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
