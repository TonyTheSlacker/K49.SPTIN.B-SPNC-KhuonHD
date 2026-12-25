const { randomUUID } = require('node:crypto');
const { createGoogleClient, googleConfig, googleIdentity } = require('./google');
const { loadEnv } = require('./env');
const { createDatabase } = require('./db');
const {
  normalizeCode,
  generateAccessCode,
  verifyToken,
  extractSessionToken,
  buildSessionCookie,
  buildClearSessionCookie,
  createUserSessionToken,
  serializeUser
} = require('./auth');

const TOTAL_LESSONS = 17;

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(payload);
}

async function readJsonBody(req, maxBytes = 256 * 1024) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Dữ liệu gửi lên quá lớn'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Dữ liệu JSON không hợp lệ'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isValidLessonId(val) {
  const n = Number(val);
  return Number.isInteger(n) && n >= 1 && n <= TOTAL_LESSONS;
}

function isUniqueConstraintError(err) {
  const msg = String(err?.message || '').toUpperCase();
  const code = String(err?.code || '').toUpperCase();
  return msg.includes('UNIQUE') || code.includes('CONSTRAINT');
}

function serializeAdminUserRow(row) {
  return {
    ...serializeUser(row),
    completedCount: Number(row.completed_count || 0),
    crosswordPlayed: Number(row.crossword_played || 0),
    crosswordAvg: Number(row.crossword_avg || 0),
    crosswordTotal: Number(row.crossword_total || 0)
  };
}

function createApiHandler(options = {}) {
  if (!options.skipEnv) {
    loadEnv();
  }
  const db = options.db || createDatabase(options);
  const clientId = (options.googleClientId ?? process.env.GOOGLE_CLIENT_ID ?? '').trim();
  const googleClient = clientId
    ? options.googleClient || createGoogleClient()
    : null;

  function signIn(req, res, user, googleLinkId) {
    const token = createUserSessionToken(user, googleLinkId);
    const profile = serializeUser(user);
    if (googleLinkId) delete profile.code;
    return sendJson(res, 200, { user: profile }, { 'Set-Cookie': buildSessionCookie(req, token) });
  }

  async function resolveCurrentUser(req) {
    const token = extractSessionToken(req);
    if (!token) return null;
    const payload = verifyToken(token);
    if (!payload) return null;
    const user = await db.repo.getUserById(payload.uid);
    if (!user || !user.is_active) return null;
    if (payload.googleLinkId) {
      if (user.role !== 'student' || user.google_link_id !== payload.googleLinkId) return null;
      // Google sessions do not need to see the student's login code.
      return { ...user, code: undefined };
    }
    return user;
  }

  async function requireAuth(req, res) {
    const user = await resolveCurrentUser(req);
    if (!user) {
      sendJson(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục.' });
      return null;
    }
    return user;
  }

  async function requireTeacher(req, res) {
    const user = await requireAuth(req, res);
    if (!user) return null;
    if (user.role !== 'teacher') {
      sendJson(res, 403, { error: 'Chỉ tài khoản giáo viên mới có quyền truy cập.' });
      return null;
    }
    return user;
  }

  async function allocateUniqueCode(prefix) {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const candidate = generateAccessCode(prefix);
      const existing = await db.repo.getUserByCode(candidate);
      if (!existing) return candidate;
    }
    throw new Error('Không thể tạo mã duy nhất, vui lòng thử lại.');
  }

  return async function handleApi(req, res) {
    const urlObj = new URL(req.url, 'http://localhost');
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      await db.ensureReady();

      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, { ok: true, mode: db.repo.mode });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        const user = await resolveCurrentUser(req);
        return sendJson(res, 200, { user: serializeUser(user) });
      }

      if (pathname === '/api/auth/google/config' && method === 'GET') {
        return sendJson(res, 200, googleConfig(req, res, clientId));
      }

      if (pathname === '/api/auth/google' && method === 'POST') {
        if (!googleClient) {
          return sendJson(res, 503, { error: 'Chưa bật đăng nhập Google. Em hãy dùng mã học sinh.' });
        }
        const site = req.headers['sec-fetch-site'];
        if ((site && site !== 'same-origin') || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
          return sendJson(res, 403, { error: 'Yêu cầu đăng nhập không hợp lệ.' });
        }
        const body = await readJsonBody(req, 16384);
        const identity = await googleIdentity(req, body?.credential, clientId, googleClient);
        if (!identity) {
          return sendJson(res, 401, { error: 'Không xác minh được tài khoản Google. Em hãy chọn lại tài khoản.' });
        }

        const { sub, email } = identity;
        const code = normalizeCode(body.code);
        let student = await db.repo.getGoogleStudent(sub);
        if (!student && !code) {
          return sendJson(res, 200, { needsCode: true, email });
        }
        if (code) {
          const linkId = randomUUID();
          if (student || !await db.repo.linkGoogleStudent(sub, code, linkId)) {
            return sendJson(res, 409, {
              error: 'Không thể liên kết. Em hãy kiểm tra mã hoặc nhờ thầy cô kiểm tra tài khoản đã liên kết.'
            });
          }
          student = await db.repo.getGoogleStudent(sub);
          if (student?.google_link_id !== linkId) {
            return sendJson(res, 409, { error: 'Liên kết đã thay đổi. Em hãy đăng nhập lại.' });
          }
        }
        if (!student?.is_active || student.role !== 'student' || !student.google_link_id) {
          return sendJson(res, 403, { error: 'Tài khoản học sinh đã bị khóa. Em hãy hỏi thầy cô nhé.' });
        }
        await db.repo.touchClaimedAt(student.id);
        return signIn(req, res, student, student.google_link_id);
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(req);
        const code = normalizeCode(body.code);
        if (!code) {
          return sendJson(res, 400, { error: 'Em hãy nhập mã đăng nhập nhé.' });
        }

        const user = await db.repo.getUserByCode(code);
        if (!user || !user.is_active) {
          return sendJson(res, 401, {
            error: 'Mã đăng nhập không đúng hoặc đã bị khóa. Em hãy hỏi lại thầy/cô nhé!'
          });
        }

        if (body.expectedRole === 'teacher' && user.role !== 'teacher') {
          return sendJson(res, 403, {
            error: 'Mã này là tài khoản Học sinh. Vui lòng chọn mục Học sinh để đăng nhập.'
          });
        }
        if (body.expectedRole === 'student' && user.role !== 'student') {
          return sendJson(res, 403, {
            error: 'Đây là mã Giáo viên. Vui lòng chọn mục Giáo viên để đăng nhập.'
          });
        }

        await db.repo.touchClaimedAt(user.id);
        const freshUser = await db.repo.getUserById(user.id);
        return signIn(req, res, freshUser);
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': buildClearSessionCookie(req) }
        );
      }

      // 1. Lưu tiến độ bài học (1..17)
      if (pathname === '/api/progress' && method === 'GET') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const completedLessons = await db.repo.getCompletedLessons(user.id);
        return sendJson(res, 200, { completedLessons });
      }

      if (pathname === '/api/progress/toggle' && method === 'POST') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody(req);
        if (!isValidLessonId(body.lessonId)) {
          return sendJson(res, 400, { error: 'Mã bài học không hợp lệ (1-17).' });
        }
        const lessonId = Number(body.lessonId);
        const forceDone = Boolean(body.forceDone);
        const current = await db.repo.getCompletedLessons(user.id);
        const alreadyDone = current.includes(lessonId);
        const nextDone = forceDone ? true : !alreadyDone;
        const completedLessons = await db.repo.setLessonComplete(user.id, lessonId, nextDone);
        return sendJson(res, 200, {
          completed: completedLessons.includes(lessonId),
          completedLessons
        });
      }

      // 3. Lưu điểm trò chơi ô chữ
      if (pathname === '/api/crossword/scores' && method === 'GET') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const scores = await db.repo.getCrosswordScores(user.id);
        return sendJson(res, 200, { scores });
      }

      if (pathname === '/api/crossword/scores' && method === 'POST') {
        const user = await requireAuth(req, res);
        if (!user) return;
        const body = await readJsonBody(req);
        if (!isValidLessonId(body.lessonId)) {
          return sendJson(res, 400, { error: 'Mã bài học không hợp lệ (1-17).' });
        }
        const rawScore = Number(body.score);
        if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
          return sendJson(res, 400, { error: 'Điểm số phải từ 0 đến 100.' });
        }
        const result = await db.repo.saveCrosswordScore(
          user.id,
          Number(body.lessonId),
          Math.round(rawScore)
        );
        return sendJson(res, 200, result);
      }

      // Admin Panel APIs (chỉ giáo viên)
      if (pathname === '/api/admin/users' && method === 'GET') {
        const teacher = await requireTeacher(req, res);
        if (!teacher) return;
        const rows = await db.repo.listUsersWithStats();
        return sendJson(res, 200, { users: rows.map(serializeAdminUserRow) });
      }

      if (pathname === '/api/admin/users' && method === 'POST') {
        const teacher = await requireTeacher(req, res);
        if (!teacher) return;
        const body = await readJsonBody(req);
        const role = body.role === 'teacher' ? 'teacher' : 'student';
        const fullName = String(body.fullName || '').trim().replace(/\s+/g, ' ');
        const className = String(body.className || '').trim().replace(/\s+/g, ' ');
        let code = normalizeCode(body.code);

        if (fullName.length < 2 || fullName.length > 80) {
          return sendJson(res, 400, { error: 'Vui lòng nhập họ và tên (2-80 ký tự).' });
        }

        if (!code) {
          const prefix = role === 'teacher' ? 'GV' : (className || 'HS');
          code = await allocateUniqueCode(prefix);
        } else if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
          return sendJson(res, 400, {
            error: 'Mã đăng nhập chỉ gồm chữ không dấu, số, dấu - hoặc _ (3-32 ký tự).'
          });
        }

        try {
          const created = await db.repo.createUser({
            code,
            fullName,
            className: role === 'teacher' ? '' : className,
            role
          });
          return sendJson(res, 201, { user: serializeUser(created) });
        } catch (err) {
          if (isUniqueConstraintError(err)) {
            return sendJson(res, 409, { error: `Mã "${code}" đã tồn tại, hãy chọn mã khác.` });
          }
          throw err;
        }
      }

      if (pathname === '/api/admin/users/batch' && method === 'POST') {
        const teacher = await requireTeacher(req, res);
        if (!teacher) return;
        const body = await readJsonBody(req);
        const className = String(body.className || '').trim().replace(/\s+/g, ' ');
        const prefix = String(body.prefix || className || 'HS').trim();
        const names = Array.isArray(body.names)
          ? body.names.map((n) => String(n || '').trim().replace(/\s+/g, ' ')).filter(Boolean)
          : [];

        if (names.length < 1 || names.length > 100) {
          return sendJson(res, 400, { error: 'Vui lòng nhập từ 1 đến 100 tên học sinh (mỗi dòng 1 em).' });
        }

        const existingRows = await db.repo.listUsersWithStats();
        const usedCodes = new Set(existingRows.map((u) => u.code));
        const items = [];

        for (let i = 0; i < names.length; i += 1) {
          let code = '';
          for (let attempt = 0; attempt < 25; attempt += 1) {
            const candidate = generateAccessCode(prefix);
            if (!usedCodes.has(candidate)) {
              code = candidate;
              usedCodes.add(candidate);
              break;
            }
          }
          if (!code) {
            throw new Error('Không thể tạo đủ mã duy nhất.');
          }
          items.push({
            code,
            fullName: names[i],
            className,
            role: 'student'
          });
        }

        const created = await db.repo.createUsersBatch(items);
        return sendJson(res, 201, { users: created.map(serializeUser) });
      }

      const unlinkMatch = pathname.match(/^\/api\/admin\/users\/(\d+)\/google$/);
      if (unlinkMatch && method === 'DELETE') {
        if (!await requireTeacher(req, res)) return;
        await db.repo.unlinkGoogleStudent(Number(unlinkMatch[1]));
        return sendJson(res, 200, { ok: true });
      }

      const userIdMatch = pathname.match(/^\/api\/admin\/users\/(\d+)(\/reset-progress)?$/);
      if (userIdMatch) {
        const teacher = await requireTeacher(req, res);
        if (!teacher) return;
        const targetId = Number(userIdMatch[1]);
        const isReset = Boolean(userIdMatch[2]);

        if (isReset && method === 'POST') {
          const existing = await db.repo.getUserById(targetId);
          if (!existing) {
            return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
          }
          await db.repo.resetUserProgress(targetId);
          return sendJson(res, 200, { ok: true });
        }

        if (!isReset && method === 'GET') {
          const details = await db.repo.getStudentDetails(targetId);
          if (!details) {
            return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
          }
          return sendJson(res, 200, {
            user: serializeUser(details.user),
            googleLinked: Boolean(details.user.google_link_id),
            completedLessons: details.completedLessons,
            crosswordScores: details.crosswordScores
          });
        }

        if (!isReset && method === 'PATCH') {
          const existing = await db.repo.getUserById(targetId);
          if (!existing) {
            return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
          }
          const body = await readJsonBody(req);
          const patch = {};

          if (body.code !== undefined) {
            const code = normalizeCode(body.code);
            if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
              return sendJson(res, 400, {
                error: 'Mã đăng nhập chỉ gồm chữ không dấu, số, dấu - hoặc _ (3-32 ký tự).'
              });
            }
            patch.code = code;
          }
          if (body.fullName !== undefined) {
            patch.fullName = String(body.fullName || '').trim().replace(/\s+/g, ' ');
          }
          if (body.className !== undefined) {
            patch.className = String(body.className || '').trim().replace(/\s+/g, ' ');
          }
          if (body.isActive !== undefined) {
            if (targetId === Number(teacher.id) && !body.isActive) {
              return sendJson(res, 400, { error: 'Không thể tự khóa tài khoản đang đăng nhập.' });
            }
            patch.isActive = Boolean(body.isActive);
          }

          try {
            const updated = await db.repo.updateUser(targetId, patch);
            return sendJson(res, 200, { user: serializeUser(updated) });
          } catch (err) {
            if (isUniqueConstraintError(err)) {
              return sendJson(res, 409, { error: 'Mã đăng nhập này đã được sử dụng.' });
            }
            throw err;
          }
        }

        if (!isReset && method === 'DELETE') {
          if (targetId === Number(teacher.id)) {
            return sendJson(res, 400, { error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
          }
          const deleted = await db.repo.deleteUser(targetId);
          if (!deleted) {
            return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
          }
          return sendJson(res, 200, { ok: true });
        }
      }

      return sendJson(res, 404, { error: 'API endpoint không tồn tại.' });
    } catch (err) {
      const status = err?.status || 500;
      if (status >= 500) {
        console.error('[API Error]', method, pathname, err);
      }
      return sendJson(res, status, {
        error: status >= 500 ? 'Lỗi máy chủ, vui lòng thử lại sau.' : err.message
      });
    }
  };
}

module.exports = { createApiHandler };
