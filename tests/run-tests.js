const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const { generateKeyPairSync, sign } = require('node:crypto');
const { OAuth2Client } = require('google-auth-library');
const { createDatabase, createTursoRepository } = require('../backend/db');
const { createTursoHttpClient } = require('../backend/turso-http');
const { createApiHandler } = require('../backend/app');
const { serveStatic } = require('../server');

function startMockTursoServer(sqlitePath) {
  const pyScript = `
import http.server, json, sqlite3, sys

db_path = sys.argv[1]
conn = sqlite3.connect(db_path, check_same_thread=False)
conn.isolation_level = None

def decode_arg(arg):
    t = arg.get('type')
    if t == 'null': return None
    if t == 'integer': return int(arg['value'])
    if t == 'float': return float(arg['value'])
    return arg.get('value')

def encode_cell(val):
    if val is None: return {'type': 'null'}
    if isinstance(val, bool): return {'type': 'integer', 'value': '1' if val else '0'}
    if isinstance(val, int): return {'type': 'integer', 'value': str(val)}
    if isinstance(val, float): return {'type': 'float', 'value': val}
    return {'type': 'text', 'value': str(val)}

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_POST(self):
        if self.path != '/v2/pipeline':
            self.send_response(404); self.end_headers(); return
        length = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(length).decode('utf-8'))
        results = []
        for req in body.get('requests', []):
            if req.get('type') == 'close':
                results.append({'type': 'ok', 'response': {'type': 'close'}})
                continue
            if req.get('type') == 'execute':
                stmt = req['stmt']
                sql = stmt['sql']
                args = [decode_arg(a) for a in stmt.get('args', [])]
                try:
                    cur = conn.cursor()
                    cur.execute(sql, args)
                    cols = [{'name': d[0], 'decltype': None} for d in (cur.description or [])]
                    rows = [[encode_cell(v) for v in r] for r in cur.fetchall()] if cur.description else []
                    results.append({
                        'type': 'ok',
                        'response': {
                            'type': 'execute',
                            'result': {
                                'cols': cols,
                                'rows': rows,
                                'affected_row_count': cur.rowcount if cur.rowcount >= 0 else 0,
                                'last_insert_rowid': cur.lastrowid
                            }
                        }
                    })
                except Exception as exc:
                    results.append({
                        'type': 'error',
                        'error': {'message': str(exc), 'code': 'SQLITE_ERROR'}
                    })
        payload = json.dumps({'results': results}).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

server = http.server.HTTPServer(('127.0.0.1', 0), Handler)
print(server.server_port, flush=True)
server.serve_forever()
`;

  return new Promise((resolve, reject) => {
    const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
    const proc = spawn(pyCmd, ['-u', '-c', pyScript, sqlitePath], {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stderr = '';
    let settled = false;
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.stdout.once('data', (chunk) => {
      const port = parseInt(chunk.toString().trim(), 10);
      if (!port) {
        settled = true;
        reject(new Error(`Failed to start SQLite Hrana server: ${stderr}`));
        return;
      }
      settled = true;
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((done) => {
            if (proc.exitCode !== null || proc.killed) return done();
            proc.once('exit', () => done());
            proc.kill();
          })
      });
    });
    proc.on('exit', (code) => {
      if (!settled) {
        settled = true;
        reject(new Error(`SQLite Hrana server exited (${code}): ${stderr}`));
      }
    });
    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

function createCookieJar() {
  const cookies = new Map();
  return {
    updateFromHeaders(setCookieHeader) {
      if (!setCookieHeader) return;
      const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
      for (const raw of list) {
        const first = raw.split(';')[0];
        const eq = first.indexOf('=');
        if (eq > 0) {
          const name = first.slice(0, eq).trim();
          const val = first.slice(eq + 1).trim();
          if (!val || /Max-Age=0/i.test(raw)) {
            cookies.delete(name);
          } else {
            cookies.set(name, val);
          }
        }
      }
    },
    header() {
      return Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
    }
  };
}

async function apiFetch(baseUrl, pathname, { method = 'GET', body, jar } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (jar && jar.header()) headers.Cookie = jar.header();

  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  if (jar) {
    const setCookie = typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : res.headers.get('set-cookie');
    jar.updateFromHeaders(setCookie);
  }

  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data };
}

// Exercise Google's actual verifier with a local signing key, without contacting Google.
const clientId = 'test.apps.googleusercontent.com';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const googleClient = new OAuth2Client();
googleClient.getFederatedSignonCertsAsync = async () => ({
  certs: { test: publicKey.export({ type: 'spki', format: 'pem' }) }
});

function makeCredential(nonce, overrides = {}) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const header = encode({ alg: 'RS256', kid: 'test' });
  const payload = encode({
    iss: 'https://accounts.google.com', aud: clientId, sub: 'test-student',
    iat: now, exp: now + 3600, nonce, ...overrides
  });
  const input = header + '.' + payload;
  return input + '.' + sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url');
}

async function runSuite(dbOptions, label) {
  console.log(`\n--- Running suite: ${label} ---`);
  // The Python mock supports individual Hrana statements, not the SDK's batch protocol.
  let db;
  if (dbOptions.mockUrl) {
    const repo = createTursoRepository(createTursoHttpClient({ url: dbOptions.mockUrl }));
    await repo.ensureSchema();
    await repo.seedAdmin({ code: dbOptions.adminCode, fullName: dbOptions.adminName });
    db = { repo, ensureReady: async () => {} };
  } else {
    db = createDatabase(dbOptions);
  }
  const handleApi = createApiHandler({ db, skipEnv: true, googleClientId: clientId, googleClient });
  await db.ensureReady();

  const server = http.createServer((req, res) => {
    if ((req.url || '/').startsWith('/api/')) {
      handleApi(req, res);
    } else {
      serveStatic(req, res);
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health & static security checks
    const health = await apiFetch(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);

    const homePage = await apiFetch(baseUrl, '/index.html');
    assert.equal(homePage.status, 200);
    assert.match(homePage.data, /Hỗ trợ Tin học 6/);

    const adminPage = await apiFetch(baseUrl, '/admin.html');
    assert.equal(adminPage.status, 200);

    const blockedBackend = await apiFetch(baseUrl, '/backend/db.js');
    assert.equal(blockedBackend.status, 404);
    const blockedEnv = await apiFetch(baseUrl, '/.env.example');
    assert.equal(blockedEnv.status, 404);

    // 2. Unauthenticated checks
    const guestJar = createCookieJar();
    const meGuest = await apiFetch(baseUrl, '/api/auth/me', { jar: guestJar });
    assert.equal(meGuest.status, 200);
    assert.equal(meGuest.data.user, null);

    const unauthAdmin = await apiFetch(baseUrl, '/api/admin/users', { jar: guestJar });
    assert.equal(unauthAdmin.status, 401);

    // 3. Teacher login without password (and role mismatch check)
    const teacherWrongTab = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { code: 'gv-test', expectedRole: 'student' }
    });
    assert.equal(teacherWrongTab.status, 403);

    const teacherJar = createCookieJar();
    const teacherLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { code: 'gv-test', expectedRole: 'teacher' },
      jar: teacherJar
    });
    assert.equal(teacherLogin.status, 200);
    assert.equal(teacherLogin.data.user.role, 'teacher');
    assert.equal(teacherLogin.data.user.code, 'GV-TEST');

    // 4. Teacher creates students (single & batch); missing fullName is rejected
    const missingName = await apiFetch(baseUrl, '/api/admin/users', {
      method: 'POST',
      body: { fullName: '', className: '6A2', code: '6A2-WAIT' },
      jar: teacherJar
    });
    assert.equal(missingName.status, 400);

    const createdPre = await apiFetch(baseUrl, '/api/admin/users', {
      method: 'POST',
      body: { fullName: 'Nguyễn Văn An', className: '6A1', code: '6a1-01' },
      jar: teacherJar
    });
    assert.equal(createdPre.status, 201);
    assert.equal(createdPre.data.user.code, '6A1-01');

    const batchRes = await apiFetch(baseUrl, '/api/admin/users/batch', {
      method: 'POST',
      body: { className: '6A3', prefix: '6A3', names: ['Lê Minh', 'Phạm Hoa', 'Võ Nam'] },
      jar: teacherJar
    });
    assert.equal(batchRes.status, 201);
    assert.equal(batchRes.data.users.length, 3);

    // 5. Registration endpoint is disabled; only teacher-created codes can log in
    const regRemoved = await apiFetch(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { code: '6A1-01', fullName: 'Ai Đó' }
    });
    assert.equal(regRemoved.status, 404);

    const badLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { code: 'NOT-FOUND' }
    });
    assert.equal(badLogin.status, 401);

    // Pre-created student from batch logs in directly and cannot access admin routes
    const studentJar = createCookieJar();
    const batchStudentCode = batchRes.data.users[0].code;
    const batchLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { code: batchStudentCode },
      jar: studentJar
    });
    assert.equal(batchLogin.status, 200);
    assert.equal(batchLogin.data.user.className, '6A3');

    // Student cannot access admin routes
    const studentAdmin = await apiFetch(baseUrl, '/api/admin/users', { jar: studentJar });
    assert.equal(studentAdmin.status, 403);

    // Pre-named student logs in directly
    const preJar = createCookieJar();
    const preLogin = await apiFetch(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { code: '6A1-01' },
      jar: preJar
    });
    assert.equal(preLogin.status, 200);
    assert.equal(preLogin.data.user.fullName, 'Nguyễn Văn An');

    // 6. Data #1: Lesson progress
    const p1 = await apiFetch(baseUrl, '/api/progress/toggle', {
      method: 'POST',
      body: { lessonId: 1, forceDone: true },
      jar: preJar
    });
    assert.equal(p1.status, 200);
    assert.deepEqual(p1.data.completedLessons, [1]);

    const p5 = await apiFetch(baseUrl, '/api/progress/toggle', {
      method: 'POST',
      body: { lessonId: 5, forceDone: true },
      jar: preJar
    });
    assert.deepEqual(p5.data.completedLessons, [1, 5]);

    const p1Again = await apiFetch(baseUrl, '/api/progress/toggle', {
      method: 'POST',
      body: { lessonId: 1, forceDone: true },
      jar: preJar
    });
    assert.deepEqual(p1Again.data.completedLessons, [1, 5]);

    // 7. Data #3: Crossword scores (best score preserved)
    const cw1 = await apiFetch(baseUrl, '/api/crossword/scores', {
      method: 'POST',
      body: { lessonId: 1, score: 60 },
      jar: preJar
    });
    assert.equal(cw1.status, 200);
    assert.equal(cw1.data.bestScore, 60);
    assert.equal(cw1.data.attempts, 1);

    const cw2 = await apiFetch(baseUrl, '/api/crossword/scores', {
      method: 'POST',
      body: { lessonId: 1, score: 90 },
      jar: preJar
    });
    assert.equal(cw2.data.bestScore, 90);
    assert.equal(cw2.data.attempts, 2);

    const cw3 = await apiFetch(baseUrl, '/api/crossword/scores', {
      method: 'POST',
      body: { lessonId: 1, score: 50 },
      jar: preJar
    });
    assert.equal(cw3.data.bestScore, 90);
    assert.equal(cw3.data.attempts, 3);

    const cwAll = await apiFetch(baseUrl, '/api/crossword/scores', { jar: preJar });
    assert.deepEqual(cwAll.data.scores, { '1': 90 });

    // 8. Admin checks stats, details, lock, reset, delete
    const adminList = await apiFetch(baseUrl, '/api/admin/users', { jar: teacherJar });
    assert.equal(adminList.status, 200);
    const anRow = adminList.data.users.find((u) => u.code === '6A1-01');
    assert.ok(anRow);
    assert.equal(anRow.completedCount, 2);
    assert.equal(anRow.crosswordPlayed, 1);
    assert.equal(anRow.crosswordAvg, 90);

    const anDetail = await apiFetch(baseUrl, `/api/admin/users/${anRow.id}`, { jar: teacherJar });
    assert.equal(anDetail.status, 200);
    assert.equal(anDetail.data.completedLessons.length, 2);
    assert.equal(anDetail.data.crosswordScores[0].best_score, 90);

    const googleJar = createCookieJar();
    const google = (credential, code, jar = googleJar) => apiFetch(baseUrl, '/api/auth/google', {
      method: 'POST', body: { credential, code }, jar
    });
    const config = await apiFetch(baseUrl, '/api/auth/google/config', { jar: googleJar });
    assert.equal(config.data.clientId, clientId);
    const { nonce } = config.data;
    const token = makeCredential(nonce);
    const otherToken = makeCredential(nonce, { sub: 'other-student' });
    assert.equal((await google(token, undefined, createCookieJar())).status, 401);
    for (const claims of [{ aud: 'wrong' }, { iss: 'wrong' }, { exp: 1 }, { nonce: 'wrong' }, { sub: '' }]) {
      assert.equal((await google(makeCredential(nonce, claims))).status, 401);
    }
    assert.equal((await google(token + 'bad')).status, 401);
    assert.equal((await google(token)).data.needsCode, true);
    assert.equal((await google(token, 'GV-TEST')).status, 409);
    assert.equal((await google(token, 'INVALID')).status, 409);
    assert.equal((await apiFetch(baseUrl, '/api/auth/me', { jar: googleJar })).data.user, null);

    const linked = await google(token, '6a1-01');
    assert.equal(linked.data.user.id, anRow.id);
    assert.equal(linked.data.user.role, 'student');
    assert.equal(linked.data.user.code, undefined);
    assert.equal((await google(otherToken, '6A1-01')).status, 409);
    assert.equal((await google(token, batchStudentCode)).status, 409);
    assert.equal((await apiFetch(baseUrl, '/api/admin/users', { jar: googleJar })).status, 403);
    await apiFetch(baseUrl, '/api/auth/logout', { method: 'POST', jar: googleJar });
    assert.equal((await google(token)).data.user.id, anRow.id);
    assert.deepEqual((await apiFetch(baseUrl, '/api/progress', { jar: googleJar })).data.completedLessons, [1, 5]);
    assert.deepEqual((await apiFetch(baseUrl, '/api/crossword/scores', { jar: googleJar })).data.scores, { '1': 90 });

    const detailPath = `/api/admin/users/${anRow.id}`;
    assert.equal((await apiFetch(baseUrl, detailPath, { jar: teacherJar })).data.googleLinked, true);
    const unlink = (jar) => apiFetch(baseUrl, detailPath + '/google', { method: 'DELETE', jar });
    assert.equal((await unlink(googleJar)).status, 403);
    assert.equal((await unlink(teacherJar)).status, 200);
    assert.equal((await apiFetch(baseUrl, '/api/auth/me', { jar: googleJar })).data.user, null);
    assert.equal((await google(token)).data.needsCode, true);
    assert.equal((await google(otherToken, '6A1-01')).data.user.id, anRow.id);

    // Lock student and verify session immediately invalidates
    const lockRes = await apiFetch(baseUrl, `/api/admin/users/${anRow.id}`, {
      method: 'PATCH',
      body: { isActive: false },
      jar: teacherJar
    });
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.data.user.isActive, false);

    const meAfterLock = await apiFetch(baseUrl, '/api/auth/me', { jar: preJar });
    assert.equal(meAfterLock.data.user, null);

    assert.equal((await google(otherToken)).status, 403);
    assert.equal((await apiFetch(baseUrl, '/api/auth/me', { jar: googleJar })).data.user, null);
    await unlink(teacherJar);
    assert.equal((await google(token, '6A1-01')).status, 409);

    await apiFetch(baseUrl, detailPath, { method: 'PATCH', body: { isActive: true }, jar: teacherJar });
    assert.equal((await google(token, '6A1-01')).status, 200);

    // Reset & delete
    const resetRes = await apiFetch(baseUrl, `/api/admin/users/${anRow.id}/reset-progress`, {
      method: 'POST',
      jar: teacherJar
    });
    assert.equal(resetRes.status, 200);

    const delRes = await apiFetch(baseUrl, `/api/admin/users/${anRow.id}`, {
      method: 'DELETE',
      jar: teacherJar
    });
    assert.equal(delRes.status, 200);
    assert.equal((await google(token)).data.needsCode, true);
    assert.equal((await google(token, batchStudentCode)).status, 200);

    // Logout teacher
    const logoutRes = await apiFetch(baseUrl, '/api/auth/logout', {
      method: 'POST',
      jar: teacherJar
    });
    assert.equal(logoutRes.status, 200);
    const meAfterLogout = await apiFetch(baseUrl, '/api/auth/me', { jar: teacherJar });
    assert.equal(meAfterLogout.data.user, null);

    console.log(`PASS: ${label}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tinhoc6-test-'));
  const sqliteFile = path.join(tmpDir, 'turso-mock.db');
  const localJsonFile = path.join(tmpDir, 'local.json');

  const tursoMock = await startMockTursoServer(sqliteFile);
  try {
    await runSuite(
      {
        mockUrl: tursoMock.url,
        tursoToken: 'mock-turso-token',
        adminCode: 'GV-TEST',
        adminName: 'Thầy Test'
      },
      'Turso Hrana HTTP + Real SQLite'
    );

    await runSuite(
      { tursoUrl: 'file:' + path.join(tmpDir, 'sdk.db'), tursoToken: '', adminCode: 'GV-TEST' },
      'LibSQL SDK + SQLite'
    );

    await runSuite(
      {
        tursoUrl: '',
        localFilePath: localJsonFile,
        adminCode: 'GV-TEST',
        adminName: 'Thầy Test'
      },
      'Local JSON Dev Fallback'
    );
  } finally {
    await tursoMock.close();
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
