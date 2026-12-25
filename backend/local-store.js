const fs = require('node:fs');
const path = require('node:path');

/**
 * Simple local JSON fallback store used ONLY when TURSO_DATABASE_URL is not configured.
 * Allows running/testing the UI locally before connecting a real Turso database.
 */
function createLocalStore(filePath = path.join(process.cwd(), '.local-db.json')) {
  function readData() {
    try {
      if (!fs.existsSync(filePath)) {
        return { nextUserId: 1, users: [], lessonProgress: [], crosswordScores: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        nextUserId: parsed.nextUserId || 1,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        lessonProgress: Array.isArray(parsed.lessonProgress) ? parsed.lessonProgress : [],
        crosswordScores: Array.isArray(parsed.crosswordScores) ? parsed.crosswordScores : []
      };
    } catch {
      return { nextUserId: 1, users: [], lessonProgress: [], crosswordScores: [] };
    }
  }

  function writeData(data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  function nowIso() {
    return new Date().toISOString().replace('T', ' ').slice(0, 19);
  }

  return {
    mode: 'local-json',

    async ensureSchema() {
      const data = readData();
      if (!fs.existsSync(filePath)) {
        writeData(data);
      }
    },

    async seedAdmin({ code, fullName }) {
      const data = readData();
      const existing = data.users.find((u) => u.code === code);
      if (!existing) {
        const now = nowIso();
        data.users.push({
          id: data.nextUserId++,
          code,
          full_name: fullName,
          class_name: '',
          role: 'teacher',
          is_active: 1,
          claimed_at: now,
          created_at: now,
          updated_at: now
        });
        writeData(data);
      }
    },

    async getUserByCode(code) {
      const data = readData();
      return data.users.find((u) => u.code === code) || null;
    },

    async getUserById(id) {
      const data = readData();
      return data.users.find((u) => u.id === Number(id)) || null;
    },

    async getGoogleStudent(sub) {
      return readData().users.find((u) => u.role === 'student' && u.google_sub === sub) || null;
    },

    async linkGoogleStudent(sub, code, linkId) {
      const data = readData();
      const user = data.users.find((u) => u.code === code && u.role === 'student' && u.is_active);
      if (!user || user.google_sub || data.users.some((u) => u.google_sub === sub)) return false;
      user.google_sub = sub;
      user.google_link_id = linkId;
      writeData(data);
      return true;
    },

    async unlinkGoogleStudent(userId) {
      const data = readData();
      const user = data.users.find((u) => u.id === Number(userId));
      if (!user) return;
      delete user.google_sub;
      delete user.google_link_id;
      writeData(data);
    },

    async createUser({ code, fullName = '', className = '', role = 'student', isActive = 1 }) {
      const data = readData();
      if (data.users.some((u) => u.code === code)) {
        const err = new Error('UNIQUE constraint failed: users.code');
        err.code = 'SQLITE_CONSTRAINT_UNIQUE';
        throw err;
      }
      const now = nowIso();
      const user = {
        id: data.nextUserId++,
        code,
        full_name: fullName,
        class_name: className,
        role,
        is_active: isActive ? 1 : 0,
        claimed_at: fullName ? now : null,
        created_at: now,
        updated_at: now
      };
      data.users.push(user);
      writeData(data);
      return user;
    },

    async createUsersBatch(items) {
      const data = readData();
      const now = nowIso();
      const created = [];
      const seen = new Set(data.users.map((u) => u.code));

      for (const item of items) {
        if (seen.has(item.code)) {
          const err = new Error(`Mã "${item.code}" đã tồn tại`);
          err.code = 'SQLITE_CONSTRAINT_UNIQUE';
          throw err;
        }
        seen.add(item.code);
        const user = {
          id: data.nextUserId++,
          code: item.code,
          full_name: item.fullName || '',
          class_name: item.className || '',
          role: item.role || 'student',
          is_active: 1,
          claimed_at: item.fullName ? now : null,
          created_at: now,
          updated_at: now
        };
        data.users.push(user);
        created.push(user);
      }
      writeData(data);
      return created;
    },

    async claimStudentCode({ userId, fullName, className }) {
      const data = readData();
      const user = data.users.find((u) => u.id === Number(userId));
      if (!user) return null;
      const now = nowIso();
      user.full_name = fullName;
      if (className !== undefined) user.class_name = className;
      user.claimed_at = user.claimed_at || now;
      user.updated_at = now;
      writeData(data);
      return user;
    },

    async touchClaimedAt(userId) {
      const data = readData();
      const user = data.users.find((u) => u.id === Number(userId));
      if (!user || user.claimed_at) return;
      user.claimed_at = nowIso();
      user.updated_at = user.claimed_at;
      writeData(data);
    },

    async updateUser(userId, patch) {
      const data = readData();
      const user = data.users.find((u) => u.id === Number(userId));
      if (!user) return null;
      if (patch.code !== undefined) {
        const dup = data.users.find((u) => u.code === patch.code && u.id !== user.id);
        if (dup) {
          const err = new Error('UNIQUE constraint failed: users.code');
          err.code = 'SQLITE_CONSTRAINT_UNIQUE';
          throw err;
        }
        user.code = patch.code;
      }
      if (patch.fullName !== undefined) {
        user.full_name = patch.fullName;
        if (patch.fullName && !user.claimed_at) {
          user.claimed_at = nowIso();
        }
      }
      if (patch.className !== undefined) user.class_name = patch.className;
      if (patch.isActive !== undefined) user.is_active = patch.isActive ? 1 : 0;
      user.updated_at = nowIso();
      writeData(data);
      return user;
    },

    async deleteUser(userId) {
      const id = Number(userId);
      const data = readData();
      const idx = data.users.findIndex((u) => u.id === id);
      if (idx === -1) return false;
      data.users.splice(idx, 1);
      data.lessonProgress = data.lessonProgress.filter((p) => p.user_id !== id);
      data.crosswordScores = data.crosswordScores.filter((s) => s.user_id !== id);
      writeData(data);
      return true;
    },

    async resetUserProgress(userId) {
      const id = Number(userId);
      const data = readData();
      data.lessonProgress = data.lessonProgress.filter((p) => p.user_id !== id);
      data.crosswordScores = data.crosswordScores.filter((s) => s.user_id !== id);
      writeData(data);
    },

    async listUsersWithStats() {
      const data = readData();
      return data.users
        .map((u) => {
          const lp = data.lessonProgress.filter((p) => p.user_id === u.id);
          const cs = data.crosswordScores.filter((s) => s.user_id === u.id);
          const totalScore = cs.reduce((sum, item) => sum + item.best_score, 0);
          return {
            ...u,
            completed_count: lp.length,
            crossword_played: cs.length,
            crossword_avg: cs.length ? Math.round(totalScore / cs.length) : 0,
            crossword_total: totalScore
          };
        })
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'teacher' ? -1 : 1;
          if (a.class_name !== b.class_name) return a.class_name.localeCompare(b.class_name);
          if (a.full_name !== b.full_name) return a.full_name.localeCompare(b.full_name);
          return b.id - a.id;
        });
    },

    async getStudentDetails(userId) {
      const id = Number(userId);
      const data = readData();
      const user = data.users.find((u) => u.id === id);
      if (!user) return null;
      const completedLessons = data.lessonProgress
        .filter((p) => p.user_id === id)
        .map((p) => ({ lesson_id: p.lesson_id, completed_at: p.completed_at }))
        .sort((a, b) => a.lesson_id - b.lesson_id);
      const crosswordScores = data.crosswordScores
        .filter((s) => s.user_id === id)
        .map((s) => ({
          lesson_id: s.lesson_id,
          best_score: s.best_score,
          attempts: s.attempts,
          updated_at: s.updated_at
        }))
        .sort((a, b) => a.lesson_id - b.lesson_id);
      return { user, completedLessons, crosswordScores };
    },

    async getCompletedLessons(userId) {
      const id = Number(userId);
      const data = readData();
      return data.lessonProgress
        .filter((p) => p.user_id === id)
        .map((p) => p.lesson_id)
        .sort((a, b) => a - b);
    },

    async setLessonComplete(userId, lessonId, completed) {
      const id = Number(userId);
      const lid = Number(lessonId);
      const data = readData();
      const idx = data.lessonProgress.findIndex((p) => p.user_id === id && p.lesson_id === lid);
      if (completed && idx === -1) {
        data.lessonProgress.push({ user_id: id, lesson_id: lid, completed_at: nowIso() });
        writeData(data);
      } else if (!completed && idx !== -1) {
        data.lessonProgress.splice(idx, 1);
        writeData(data);
      }
      return this.getCompletedLessons(id);
    },

    async getCrosswordScores(userId) {
      const id = Number(userId);
      const data = readData();
      const map = {};
      for (const row of data.crosswordScores) {
        if (row.user_id === id) {
          map[String(row.lesson_id)] = row.best_score;
        }
      }
      return map;
    },

    async saveCrosswordScore(userId, lessonId, score) {
      const id = Number(userId);
      const lid = Number(lessonId);
      const val = Number(score);
      const data = readData();
      const existing = data.crosswordScores.find((s) => s.user_id === id && s.lesson_id === lid);
      if (existing) {
        existing.best_score = Math.max(existing.best_score, val);
        existing.attempts += 1;
        existing.updated_at = nowIso();
        writeData(data);
        return { lessonId: lid, bestScore: existing.best_score, attempts: existing.attempts };
      }
      data.crosswordScores.push({
        user_id: id,
        lesson_id: lid,
        best_score: val,
        attempts: 1,
        updated_at: nowIso()
      });
      writeData(data);
      return { lessonId: lid, bestScore: val, attempts: 1 };
    }
  };
}

module.exports = { createLocalStore };
