/**
 * Zero-dependency Turso Hrana v2 HTTP Pipeline client using built-in fetch.
 * Used automatically if @libsql/client is not installed.
 */

function toHttpBaseUrl(rawUrl) {
  let normalized = String(rawUrl || '').trim();
  if (normalized.startsWith('libsql://')) {
    normalized = 'https://' + normalized.slice('libsql://'.length);
  }
  return normalized.replace(/\/+$/, '');
}

function encodeHranaValue(val) {
  if (val === null || val === undefined) {
    return { type: 'null' };
  }
  if (typeof val === 'boolean') {
    return { type: 'integer', value: val ? '1' : '0' };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) {
      throw new Error('Cannot encode non-finite number for Turso');
    }
    if (Number.isInteger(val)) {
      return { type: 'integer', value: String(val) };
    }
    return { type: 'float', value: val };
  }
  return { type: 'text', value: String(val) };
}

function decodeHranaValue(cell) {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer') return Number(cell.value);
  if (cell.type === 'float') return Number(cell.value);
  if (cell.type === 'text') return cell.value;
  if (cell.type === 'blob') return cell.base64;
  return cell.value ?? null;
}

function decodeHranaResult(execResult) {
  const columns = (execResult.cols || []).map((c) => c.name);
  const rows = (execResult.rows || []).map((rowArr) => {
    const obj = {};
    for (let i = 0; i < columns.length; i += 1) {
      obj[columns[i]] = decodeHranaValue(rowArr[i]);
    }
    return obj;
  });

  return {
    columns,
    rows,
    rowsAffected: execResult.affected_row_count ?? 0,
    lastInsertRowid:
      execResult.last_insert_rowid !== null && execResult.last_insert_rowid !== undefined
        ? Number(execResult.last_insert_rowid)
        : undefined
  };
}

function createTursoHttpClient({ url, authToken }) {
  const baseUrl = toHttpBaseUrl(url);
  if (!baseUrl) {
    throw new Error('TURSO_DATABASE_URL is required');
  }
  const pipelineUrl = `${baseUrl}/v2/pipeline`;

  async function runPipeline(statements) {
    const requests = statements.map((stmt) => ({
      type: 'execute',
      stmt: {
        sql: stmt.sql,
        args: (stmt.args || []).map(encodeHranaValue)
      }
    }));
    requests.push({ type: 'close' });

    const headers = {
      'Content-Type': 'application/json'
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    const res = await fetch(pipelineUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ requests })
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Turso HTTP ${res.status}: ${text || res.statusText}`);
    }

    const data = await res.json();
    const results = data.results || [];
    const output = [];

    for (let i = 0; i < statements.length; i += 1) {
      const item = results[i];
      if (!item) {
        throw new Error('Incomplete response from Turso pipeline');
      }
      if (item.type === 'error') {
        const err = new Error(item.error?.message || 'Turso SQL error');
        err.code = item.error?.code;
        throw err;
      }
      output.push(decodeHranaResult(item.response.result));
    }

    return output;
  }

  return {
    async execute(stmtOrSql, args = []) {
      const stmt = typeof stmtOrSql === 'string' ? { sql: stmtOrSql, args } : stmtOrSql;
      const [res] = await runPipeline([stmt]);
      return res;
    },
    async batch(statements) {
      if (!statements.length) return [];
      return runPipeline(statements);
    }
  };
}

module.exports = { createTursoHttpClient };
