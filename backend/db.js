const { createTursoClient } = require('./turso-client');
const { createLocalStore } = require('./local-store');

function createTursoRepository(client) {
  return {
    mode: `turso (${client.driver})`,

    async ensureSchema() {
      await client.batch([
        {
          sql: `CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE,
            full_name TEXT NOT NULL DEFAULT '',
            class_name TEXT NOT NULL DEFAULT '',
            role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher')),
            is_active INTEGER NOT NULL DEFAULT 1,
            claimed_at TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
          )`,
          args: []
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS student_google_links (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            google_sub TEXT NOT NULL UNIQUE,
            link_id TEXT NOT NULL UNIQUE
          )`,
          args: []
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS lesson_progress (
            user_id INTEGER NOT NULL,
            lesson_id INTEGER NOT NULL,
            completed_at TEXT NOT NULL DEFAULT (datetime('now')),
            PRIMARY KEY (user_id, lesson_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
          )`,
          args: []
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS crossword_scores (
            user_id INTEGER NOT NULL,
            lesson_id INTEGER NOT NULL,
            best_score INTEGER NOT NULL DEFAULT 0,
            attempts INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL DEFAULT (datetime('now')),
            PRIMARY KEY (user_id, lesson_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
          )`,
          args: []
        },
        { sql: `CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)`, args: [] },
        { sql: `CREATE INDEX IF NOT EXISTS idx_users_class ON users(class_name)`, args: [] }
      ]);
    },

    async seedAdmin({ code, fullName }) {
      await client.execute({
        sql: `INSERT OR IGNORE INTO users (code, full_name, class_name, role, is_active, claimed_at)
              VALUES (?, ?, '', 'teacher', 1, datetime('now'))`,
        args: [code, fullName]
      });
    },

    async getUserByCode(code) {
      const res = await client.execute({
        sql: `SELECT id, code, full_name, class_name, role, is_active, claimed_at, created_at, updated_at
              FROM users WHERE code = ? LIMIT 1`,
        args: [code]
      });
      return res.rows[0] || null;
    },

    async getUserById(id) {
      const res = await client.execute({
        sql: `SELECT u.*, g.link_id AS google_link_id
              FROM users u LEFT JOIN student_google_links g ON g.user_id = u.id
              WHERE u.id = ? LIMIT 1`,
        args: [Number(id)]
      });
      return res.rows[0] || null;
    },

    async getGoogleStudent(sub) {
      const res = await client.execute({
        sql: `SELECT u.*, g.link_id AS google_link_id
              FROM student_google_links g JOIN users u ON u.id = g.user_id
              WHERE g.google_sub = ? AND u.role = 'student'`,
        args: [sub]
      });
      return res.rows[0] || null;
    },

    async linkGoogleStudent(sub, code, linkId) {
      // Check the code, role and lock in the same statement as the unique insert.
      const res = await client.execute({
        sql: `INSERT OR IGNORE INTO student_google_links (user_id, google_sub, link_id)
              SELECT id, ?, ? FROM users
              WHERE code = ? AND role = 'student' AND is_active = 1`,
        args: [sub, linkId, code]
      });
      return res.rowsAffected === 1;
    },

    async unlinkGoogleStudent(userId) {
      await client.execute({
        sql: 'DELETE FROM student_google_links WHERE user_id = ?',
        args: [Number(userId)]
      });
    },

    async createUser({ code, fullName = '', className = '', role = 'student', isActive = 1 }) {
      await client.execute({
        sql: `INSERT INTO users (code, full_name, class_name, role, is_active, claimed_at)
              VALUES (?, ?, ?, ?, ?, CASE WHEN ? <> '' THEN datetime('now') ELSE NULL END)`,
        args: [code, fullName, className, role, isActive ? 1 : 0, fullName]
      });
      return this.getUserByCode(code);
    },

    async createUsersBatch(items) {
      if (!items.length) return [];
      const stmts = items.map((item) => {
        const fullName = item.fullName || '';
        return {
          sql: `INSERT INTO users (code, full_name, class_name, role, is_active, claimed_at)
                VALUES (?, ?, ?, ?, 1, CASE WHEN ? <> '' THEN datetime('now') ELSE NULL END)`,
          args: [item.code, fullName, item.className || '', item.role || 'student', fullName]
        };
      });
      await client.batch(stmts);
      const codes = items.map((i) => i.code);
      const placeholders = codes.map(() => '?').join(',');
      const res = await client.execute({
        sql: `SELECT id, code, full_name, class_name, role, is_active, claimed_at, created_at, updated_at
              FROM users WHERE code IN (${placeholders})`,
        args: codes
      });
      return res.rows;
    },

    async claimStudentCode({ userId, fullName, className }) {
      if (className !== undefined) {
        await client.execute({
          sql: `UPDATE users
                SET full_name = ?, class_name = ?, claimed_at = COALESCE(claimed_at, datetime('now')), updated_at = datetime('now')
                WHERE id = ?`,
          args: [fullName, className, Number(userId)]
        });
      } else {
        await client.execute({
          sql: `UPDATE users
                SET full_name = ?, claimed_at = COALESCE(claimed_at, datetime('now')), updated_at = datetime('now')
                WHERE id = ?`,
          args: [fullName, Number(userId)]
        });
      }
      return this.getUserById(userId);
    },

    async touchClaimedAt(userId) {
      await client.execute({
        sql: `UPDATE users
              SET claimed_at = COALESCE(claimed_at, datetime('now')), updated_at = datetime('now')
              WHERE id = ? AND claimed_at IS NULL`,
        args: [Number(userId)]
      });
    },

    async updateUser(userId, patch) {
      const fields = [];
      const args = [];
      if (patch.code !== undefined) {
        fields.push('code = ?');
        args.push(patch.code);
      }
      if (patch.fullName !== undefined) {
        fields.push('full_name = ?');
        args.push(patch.fullName);
        if (patch.fullName) {
          fields.push("claimed_at = COALESCE(claimed_at, datetime('now'))");
        }
      }
      if (patch.className !== undefined) {
        fields.push('class_name = ?');
        args.push(patch.className);
      }
      if (patch.isActive !== undefined) {
        fields.push('is_active = ?');
        args.push(patch.isActive ? 1 : 0);
      }
      if (!fields.length) return this.getUserById(userId);

      fields.push("updated_at = datetime('now')");
      args.push(Number(userId));

      await client.execute({
        sql: `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        args
      });
      return this.getUserById(userId);
    },

    async deleteUser(userId) {
      const id = Number(userId);
      const results = await client.batch([
        { sql: 'DELETE FROM lesson_progress WHERE user_id = ?', args: [id] },
        { sql: 'DELETE FROM crossword_scores WHERE user_id = ?', args: [id] },
        { sql: 'DELETE FROM student_google_links WHERE user_id = ?', args: [id] },
        { sql: 'DELETE FROM users WHERE id = ?', args: [id] }
      ]);
      const userDeleteResult = results[3];
      return (userDeleteResult?.rowsAffected || 0) > 0;
    },

    async resetUserProgress(userId) {
      const id = Number(userId);
      await client.batch([
        { sql: 'DELETE FROM lesson_progress WHERE user_id = ?', args: [id] },
        { sql: 'DELETE FROM crossword_scores WHERE user_id = ?', args: [id] }
      ]);
    },

    async listUsersWithStats() {
      const res = await client.execute({
        sql: `SELECT
                u.id,
                u.code,
                u.full_name,
                u.class_name,
                u.role,
                u.is_active,
                u.claimed_at,
                u.created_at,
                COALESCE(lp.completed_count, 0) AS completed_count,
                COALESCE(cs.crossword_played, 0) AS crossword_played,
                COALESCE(cs.crossword_avg, 0) AS crossword_avg,
                COALESCE(cs.crossword_total, 0) AS crossword_total
              FROM users u
              LEFT JOIN (
                SELECT user_id, COUNT(*) AS completed_count
                FROM lesson_progress
                GROUP BY user_id
              ) lp ON lp.user_id = u.id
              LEFT JOIN (
                SELECT
                  user_id,
                  COUNT(*) AS crossword_played,
                  ROUND(AVG(best_score)) AS crossword_avg,
                  SUM(best_score) AS crossword_total
                FROM crossword_scores
                GROUP BY user_id
              ) cs ON cs.user_id = u.id
              ORDER BY u.role DESC, u.class_name ASC, u.full_name ASC, u.id DESC`,
        args: []
      });
      return res.rows;
    },

    async getStudentDetails(userId) {
      const id = Number(userId);
      const user = await this.getUserById(id);
      if (!user) return null;
      const [lpRes, csRes] = await client.batch([
        {
          sql: 'SELECT lesson_id, completed_at FROM lesson_progress WHERE user_id = ? ORDER BY lesson_id ASC',
          args: [id]
        },
        {
          sql: 'SELECT lesson_id, best_score, attempts, updated_at FROM crossword_scores WHERE user_id = ? ORDER BY lesson_id ASC',
          args: [id]
        }
      ]);
      return {
        user,
        completedLessons: lpRes.rows,
        crosswordScores: csRes.rows
      };
    },

    async getCompletedLessons(userId) {
      const res = await client.execute({
        sql: 'SELECT lesson_id FROM lesson_progress WHERE user_id = ? ORDER BY lesson_id ASC',
        args: [Number(userId)]
      });
      return res.rows.map((r) => Number(r.lesson_id));
    },

    async setLessonComplete(userId, lessonId, completed) {
      const id = Number(userId);
      const lid = Number(lessonId);
      if (completed) {
        await client.execute({
          sql: 'INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)',
          args: [id, lid]
        });
      } else {
        await client.execute({
          sql: 'DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?',
          args: [id, lid]
        });
      }
      return this.getCompletedLessons(id);
    },

    async getCrosswordScores(userId) {
      const res = await client.execute({
        sql: 'SELECT lesson_id, best_score FROM crossword_scores WHERE user_id = ?',
        args: [Number(userId)]
      });
      const map = {};
      for (const row of res.rows) {
        map[String(row.lesson_id)] = Number(row.best_score);
      }
      return map;
    },

    async saveCrosswordScore(userId, lessonId, score) {
      const id = Number(userId);
      const lid = Number(lessonId);
      const val = Number(score);
      await client.execute({
        sql: `INSERT INTO crossword_scores (user_id, lesson_id, best_score, attempts, updated_at)
              VALUES (?, ?, ?, 1, datetime('now'))
              ON CONFLICT(user_id, lesson_id) DO UPDATE SET
                best_score = MAX(crossword_scores.best_score, excluded.best_score),
                attempts = crossword_scores.attempts + 1,
                updated_at = datetime('now')`,
        args: [id, lid, val]
      });
      const res = await client.execute({
        sql: 'SELECT lesson_id, best_score, attempts FROM crossword_scores WHERE user_id = ? AND lesson_id = ? LIMIT 1',
        args: [id, lid]
      });
      const row = res.rows[0];
      return {
        lessonId: lid,
        bestScore: row ? Number(row.best_score) : val,
        attempts: row ? Number(row.attempts) : 1
      };
    }
  };
}

const DEFAULT_TURSO_URL = 'libsql://hotrotinhoc6-spnc-tutink49-hoaianh162.aws-ap-southeast-1.turso.io';

function createDatabase(options = {}) {
  const tursoToken = (options.tursoToken ?? process.env.TURSO_AUTH_TOKEN ?? '').trim();
  const explicitUrl = options.tursoUrl !== undefined
    ? String(options.tursoUrl).trim()
    : (process.env.TURSO_DATABASE_URL ?? '').trim();
  const tursoUrl = explicitUrl || (options.tursoUrl === undefined && tursoToken ? DEFAULT_TURSO_URL : '');
  const adminCode = (options.adminCode ?? process.env.ADMIN_CODE ?? 'GV-TINHOC6').trim().toUpperCase();
  const adminName = (options.adminName ?? process.env.ADMIN_NAME ?? 'Giáo viên Tin học').trim();

  const repo = tursoUrl
    ? createTursoRepository(createTursoClient({ url: tursoUrl, authToken: tursoToken }))
    : createLocalStore(options.localFilePath);

  let readyPromise = null;

  async function ensureReady() {
    if (!readyPromise) {
      readyPromise = (async () => {
        await repo.ensureSchema();
        if (adminCode) {
          await repo.seedAdmin({ code: adminCode, fullName: adminName });
        }
      })().catch((err) => {
        readyPromise = null;
        throw err;
      });
    }
    return readyPromise;
  }

  return {
    repo,
    adminCode,
    ensureReady
  };
}

module.exports = { createDatabase, createTursoRepository };
