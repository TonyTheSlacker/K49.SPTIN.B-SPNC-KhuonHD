(() => {
  const TOTAL_LESSONS = 17;
  let allUsers = [];
  let lastBatchUsers = [];

  const gateCard = document.getElementById('adminGateCard');
  const gateTitle = document.getElementById('adminGateTitle');
  const gateDesc = document.getElementById('adminGateDesc');
  const gateActions = document.getElementById('adminGateActions');
  const workspace = document.getElementById('adminWorkspace');

  const heroStat = document.getElementById('adminHeroStat');
  const tbody = document.getElementById('adminUsersTbody');
  const searchInput = document.getElementById('adminSearchInput');
  const singleRoleSelect = document.getElementById('singleRole');
  const classFilter = document.getElementById('adminClassFilter');
  const statusFilter = document.getElementById('adminStatusFilter');

  const adminDropdowns = [];

  function closeAllAdminDropdowns(except = null) {
    adminDropdowns.forEach((dd) => {
      if (dd !== except) dd.setOpen(false);
    });
  }

  function createAdminDropdown(selectEl, { cols = 1, alignRight = false, ariaLabel = 'Danh sách lựa chọn' } = {}) {
    if (!selectEl) return null;

    const wrapper = document.createElement('div');
    wrapper.className = `admin-dropdown${alignRight ? ' admin-dropdown--align-right' : ''}`;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'admin-dropdown__trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'admin-dropdown__label';

    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'admin-dropdown__arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    `;

    trigger.append(labelSpan, arrowSpan);

    const panel = document.createElement('div');
    panel.className = 'admin-dropdown__panel';
    panel.setAttribute('role', 'listbox');
    panel.setAttribute('aria-label', ariaLabel);
    panel.hidden = true;

    selectEl.parentNode.insertBefore(wrapper, selectEl);
    selectEl.classList.add('admin-select-native');
    selectEl.tabIndex = -1;
    selectEl.setAttribute('aria-hidden', 'true');
    wrapper.append(selectEl, trigger, panel);

    const api = {
      wrapper,
      trigger,
      panel,
      isOpen() {
        return wrapper.classList.contains('is-open');
      },
      setOpen(nextOpen) {
        wrapper.classList.toggle('is-open', nextOpen);
        trigger.setAttribute('aria-expanded', String(nextOpen));
        panel.hidden = !nextOpen;
      },
      sync() {
        const options = Array.from(selectEl.options);
        const currentVal = selectEl.value;
        const selectedOpt = options.find((o) => o.value === currentVal) || options[0];
        labelSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

        let colClass = '';
        if (cols === 'auto') {
          if (options.length >= 7) colClass = ' admin-dropdown__grid--cols-3';
          else if (options.length >= 3) colClass = ' admin-dropdown__grid--cols-2';
        } else if (cols === 2) {
          colClass = ' admin-dropdown__grid--cols-2';
        } else if (cols === 3) {
          colClass = ' admin-dropdown__grid--cols-3';
        }

        const grid = document.createElement('div');
        grid.className = `admin-dropdown__grid${colClass}`;

        options.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'admin-dropdown__option';
          btn.setAttribute('role', 'option');
          const isSelected = opt.value === currentVal;
          btn.classList.toggle('is-selected', isSelected);
          btn.setAttribute('aria-selected', String(isSelected));
          btn.textContent = opt.textContent;
          btn.addEventListener('click', () => {
            const changed = selectEl.value !== opt.value;
            selectEl.value = opt.value;
            api.sync();
            api.setOpen(false);
            if (changed) {
              selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          grid.append(btn);
        });

        panel.replaceChildren(grid);
      }
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !api.isOpen();
      closeAllAdminDropdowns(api);
      api.setOpen(willOpen);
    });

    selectEl.addEventListener('change', () => api.sync());

    const associatedLabel = selectEl.id ? document.querySelector(`label[for="${selectEl.id}"]`) : null;
    associatedLabel?.addEventListener('click', (e) => {
      e.preventDefault();
      trigger.focus();
      const willOpen = !api.isOpen();
      closeAllAdminDropdowns(api);
      api.setOpen(willOpen);
    });

    api.sync();
    adminDropdowns.push(api);
    return api;
  }

  const roleDropdown = createAdminDropdown(singleRoleSelect, {
    cols: 2,
    ariaLabel: 'Chọn vai trò tài khoản'
  });
  const classDropdown = createAdminDropdown(classFilter, {
    cols: 'auto',
    alignRight: true,
    ariaLabel: 'Bộ lọc theo lớp'
  });
  const statusDropdown = createAdminDropdown(statusFilter, {
    cols: 1,
    alignRight: true,
    ariaLabel: 'Bộ lọc theo trạng thái'
  });

  document.addEventListener('click', (e) => {
    adminDropdowns.forEach((dd) => {
      if (dd.isOpen() && !dd.wrapper.contains(e.target)) {
        dd.setOpen(false);
      }
    });
  });

  const createFeedback = document.getElementById('createFeedback');
  const batchOutput = document.getElementById('batchOutput');
  const batchOutputText = document.getElementById('batchOutputText');

  const detailModal = document.getElementById('studentDetailModal');
  const detailTitle = document.getElementById('detailModalTitle');
  const detailBody = document.getElementById('detailModalBody');

  const editModal = document.getElementById('editUserModal');
  const editMsg = document.getElementById('editUserMsg');

  function auth() {
    return window.TinHoc6Auth;
  }

  function esc(val) {
    return auth().escapeHtml(val);
  }

  function showFeedback(text, isOk = true) {
    if (!text) {
      createFeedback.hidden = true;
      return;
    }
    createFeedback.hidden = false;
    createFeedback.textContent = text;
    createFeedback.className = `admin-feedback ${isOk ? 'admin-feedback--ok' : 'admin-feedback--err'}`;
  }

  function updateGateUI() {
    const user = auth()?.getUser();
    if (!user) {
      workspace.hidden = true;
      if (heroStat) heroStat.hidden = true;
      gateCard.hidden = false;
      gateTitle.textContent = 'Trang dành riêng cho Giáo viên';
      gateDesc.textContent = 'Hãy đăng nhập bằng mã giáo viên (không cần mật khẩu) để tạo mã học sinh và xem kết quả học tập.';
      gateActions.innerHTML = '<button type="button" class="admin-btn admin-btn--primary" id="gateLoginBtn">Đăng nhập bằng mã giáo viên</button>';
      document.getElementById('gateLoginBtn')?.addEventListener('click', () => {
        auth().openAuthModal('teacher');
      });
      return false;
    }

    if (user.role !== 'teacher') {
      workspace.hidden = true;
      if (heroStat) heroStat.hidden = true;
      gateCard.hidden = false;
      gateTitle.textContent = 'Không có quyền truy cập';
      gateDesc.textContent = `Bạn đang đăng nhập với tài khoản học sinh "${user.fullName || user.code}". Chỉ tài khoản giáo viên mới sử dụng được trang Quản trị.`;
      gateActions.innerHTML = '<a href="index.html" class="admin-btn admin-btn--outline">← Quay lại trang học tập</a>';
      return false;
    }

    gateCard.hidden = true;
    workspace.hidden = false;
    return true;
  }

  function renderStats() {
    if (!heroStat) return;
    const students = allUsers.filter((u) => u.role === 'student');
    const activeStudents = students.filter((u) => u.isActive);
    const lockedCount = students.length - activeStudents.length;

    heroStat.hidden = false;
    heroStat.innerHTML = `
      <div class="admin-hero-stat__num">${students.length}</div>
      <div class="admin-hero-stat__info">
        <div class="admin-hero-stat__label">Tài khoản học sinh</div>
        <div class="admin-hero-stat__sub">
          <span class="hero-stat-tag hero-stat-tag--ok">● ${activeStudents.length} đang hoạt động</span>
          <span class="hero-stat-tag hero-stat-tag--locked">● ${lockedCount} đang khóa</span>
        </div>
      </div>
    `;
  }

  function populateClassFilter() {
    const prev = classFilter.value;
    const classes = Array.from(
      new Set(allUsers.map((u) => u.className).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, 'vi'));

    classFilter.innerHTML = '<option value="ALL">Tất cả các lớp</option>' +
      classes.map((c) => `<option value="${esc(c)}">Lớp ${esc(c)}</option>`).join('');

    if (classes.includes(prev)) {
      classFilter.value = prev;
    }
    classDropdown?.sync();
  }

  function getFilteredUsers() {
    const query = searchInput.value.trim().toLowerCase();
    const cls = classFilter.value;
    const status = statusFilter.value;

    return allUsers.filter((u) => {
      if (cls !== 'ALL' && u.className !== cls) return false;
      if (status === 'teacher' && u.role !== 'teacher') return false;
      if (status === 'locked' && u.isActive) return false;
      if (status === 'active_student' && (u.role !== 'student' || !u.isActive)) return false;

      if (!query) return true;
      const hay = `${u.code} ${u.fullName} ${u.className}`.toLowerCase();
      return hay.includes(query);
    });
  }

  function renderTable() {
    const rows = getFilteredUsers();
    const me = auth().getUser();

    if (!rows.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 1.5rem; color: var(--text-muted); font-weight: 700;">
            Chưa có tài khoản nào phù hợp bộ lọc.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rows.map((u) => {
      const pct = Math.round((u.completedCount / TOTAL_LESSONS) * 100);
      let statusBadge = '<span class="status-pill status-pill--ok">Hoạt động</span>';
      if (!u.isActive) {
        statusBadge = '<span class="status-pill status-pill--locked">Đã khóa</span>';
      } else if (u.role === 'teacher') {
        statusBadge = '<span class="status-pill status-pill--teacher">Giáo viên</span>';
      }

      const nameDisplay = u.fullName
        ? `<strong>${esc(u.fullName)}</strong>`
        : `<strong>${esc(u.code)}</strong>`;

      return `
        <tr data-user-id="${u.id}">
          <td>
            <div class="admin-code-cell">
              <span class="code-pill">${esc(u.code)}</span>
              <button type="button" class="admin-btn admin-btn--outline admin-btn--sm" data-copy-code="${esc(u.code)}" title="Copy mã">Copy</button>
            </div>
          </td>
          <td>${nameDisplay}</td>
          <td>${u.className ? esc(u.className) : '—'}</td>
          <td>
            <strong>${u.completedCount}/${TOTAL_LESSONS} bài</strong> (${pct}%)
            <div class="mini-progress"><div class="mini-progress__fill" style="width: ${pct}%"></div></div>
          </td>
          <td>
            ${u.crosswordPlayed > 0
              ? `<strong>${u.crosswordPlayed} bài</strong> · TB ${u.crosswordAvg}đ`
              : '<span style="color: var(--text-muted);">Chưa chơi</span>'}
          </td>
          <td>${statusBadge}</td>
          <td>
            <div class="admin-actions-cell">
              <button type="button" class="admin-btn admin-btn--outline admin-btn--sm" data-action="detail">Chi tiết</button>
              <button type="button" class="admin-btn admin-btn--outline admin-btn--sm" data-action="edit">Sửa</button>
              ${me && u.id === me.id
                ? ''
                : '<button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-action="delete">Xóa</button>'}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  async function loadUsers() {
    if (!updateGateUI()) return;
    try {
      const res = await auth().apiRequest('/api/admin/users');
      allUsers = Array.isArray(res.users) ? res.users : [];
      renderStats();
      populateClassFilter();
      renderTable();
    } catch (err) {
      showFeedback(err.message, false);
    }
  }

  async function openStudentDetail(userId) {
    detailTitle.textContent = 'Đang tải chi tiết...';
    detailBody.innerHTML = '';
    detailModal.hidden = false;
    try {
      const res = await auth().apiRequest(`/api/admin/users/${userId}`);
      const u = res.user;
      const doneSet = new Map(res.completedLessons.map((item) => [Number(item.lesson_id), item.completed_at]));
      const scoreMap = new Map(res.crosswordScores.map((item) => [Number(item.lesson_id), item]));

      detailTitle.textContent = `${u.fullName || u.code} (${u.className ? 'Lớp ' + u.className : u.code})`;

      let cardsHtml = '';
      for (let i = 1; i <= TOTAL_LESSONS; i += 1) {
        const doneAt = doneSet.get(i);
        const cw = scoreMap.get(i);
        cardsHtml += `
          <div class="detail-lesson-item ${doneAt ? 'is-done' : ''}">
            <div><strong>Bài ${i}</strong>: ${doneAt ? '✅ Đã hoàn thành' : '⏳ Chưa xong'}</div>
            <div>Ô chữ: ${cw ? `<strong>${cw.best_score} điểm</strong> (${cw.attempts} lần)` : 'Chưa chơi'}</div>
          </div>
        `;
      }

      detailBody.innerHTML = `
        <p style="margin-bottom: 0.75rem; font-weight: 700;">
          Mã: <span class="code-pill">${esc(u.code)}</span> ·
          Đã học: <strong>${doneSet.size}/${TOTAL_LESSONS} bài</strong> ·
          Ô chữ đã chơi: <strong>${scoreMap.size}/${TOTAL_LESSONS} bài</strong>
        </p>
        ${res.googleLinked ? `
          <p style="margin-bottom: 0.75rem">Đã liên kết Google
            <button type="button" class="admin-btn admin-btn--outline admin-btn--sm" id="unlinkGoogleBtn">Gỡ liên kết</button>
          </p>` : ''}
        <div class="detail-lessons-grid">${cardsHtml}</div>
        <div style="margin-top: 1rem; display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" id="resetProgressBtn">Đặt lại tiến độ &amp; điểm của em này</button>
          <button type="button" class="admin-btn admin-btn--outline admin-btn--sm" id="closeDetailBottomBtn">Đóng</button>
        </div>
      `;

      document.getElementById('closeDetailBottomBtn')?.addEventListener('click', () => {
        detailModal.hidden = true;
      });
      document.getElementById('unlinkGoogleBtn')?.addEventListener('click', async (e) => {
        if (!window.confirm(`Gỡ liên kết Google của "${u.fullName || u.code}"? Em sẽ cần mã học sinh để liên kết lại. Tiến độ và điểm vẫn được giữ nguyên.`)) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          await auth().apiRequest(`/api/admin/users/${u.id}/google`, { method: 'DELETE' });
          detailModal.hidden = true;
          showFeedback('Đã gỡ liên kết Google.', true);
        } catch (err) {
          btn.disabled = false;
          showFeedback(err.message, false);
        }
      });
      document.getElementById('resetProgressBtn')?.addEventListener('click', async (e) => {
        if (!window.confirm(`Đặt lại toàn bộ tiến độ bài học và điểm ô chữ của "${u.fullName || u.code}"?`)) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          await auth().apiRequest(`/api/admin/users/${u.id}/reset-progress`, { method: 'POST' });
          detailModal.hidden = true;
          await loadUsers();
          showFeedback(`Đã đặt lại tiến độ của "${u.fullName || u.code}".`, true);
        } catch (err) {
          showFeedback(err.message || 'Không thể đặt lại tiến độ.', false);
        } finally {
          btn.disabled = false;
        }
      });
    } catch (err) {
      detailBody.innerHTML = `<p style="color: #B91C1C; font-weight: 800;">${esc(err.message)}</p>`;
    }
  }

  function openEditModal(user) {
    document.getElementById('editUserId').value = String(user.id);
    document.getElementById('editUserCode').value = user.code;
    document.getElementById('editUserName').value = user.fullName || '';
    document.getElementById('editUserClass').value = user.className || '';
    document.getElementById('editUserActive').checked = Boolean(user.isActive);
    editMsg.hidden = true;
    editMsg.textContent = '';
    editModal.hidden = false;
  }

  function exportCsv() {
    const rows = getFilteredUsers();
    const header = ['MaDangNhap', 'HoVaTen', 'Lop', 'VaiTro', 'TrangThai', 'BaiHoanThanh', 'SoBaiOChu', 'DiemTBOChu'];
    const csvLines = [header.join(',')];
    for (const u of rows) {
      const cells = [
        u.code,
        u.fullName || '',
        u.className || '',
        u.role === 'teacher' ? 'GiaoVien' : 'HocSinh',
        u.isActive ? 'HoatDong' : 'Khoa',
        `${u.completedCount}/${TOTAL_LESSONS}`,
        u.crosswordPlayed,
        u.crosswordAvg
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
      csvLines.push(cells.join(','));
    }

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'danh-sach-hoc-sinh-tinhoc6.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // Tabs tạo 1 vs tạo hàng loạt
  document.querySelectorAll('[data-create-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-create-tab');
      document.querySelectorAll('[data-create-tab]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.getElementById('createSingleForm').hidden = mode !== 'single';
      document.getElementById('createBatchForm').hidden = mode !== 'batch';
      if (mode !== 'batch' && batchOutput) {
        batchOutput.hidden = true;
      }
      showFeedback('');
    });
  });

  // Tạo 1 tài khoản
  document.getElementById('createSingleForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showFeedback('');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const fullName = document.getElementById('singleFullName').value.trim();
    const className = document.getElementById('singleClassName').value.trim();
    const code = document.getElementById('singleCode').value.trim();
    const role = document.getElementById('singleRole').value;

    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await auth().apiRequest('/api/admin/users', {
        method: 'POST',
        body: { fullName, className, code, role }
      });
      e.target.reset();
      roleDropdown?.sync();
      showFeedback(`Đã tạo tài khoản thành công! Mã đăng nhập: ${res.user.code}`, true);
      await loadUsers();
    } catch (err) {
      showFeedback(err.message, false);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  // Tạo hàng loạt
  document.getElementById('createBatchForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showFeedback('');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const className = document.getElementById('batchClassName').value.trim();
    const prefix = document.getElementById('batchPrefix').value.trim();
    const namesRaw = document.getElementById('batchNames').value;
    const names = namesRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await auth().apiRequest('/api/admin/users/batch', {
        method: 'POST',
        body: { className, prefix, names }
      });
      lastBatchUsers = res.users || [];
      batchOutput.hidden = false;
      batchOutputText.value = lastBatchUsers
        .map((u) => `${u.code}\t${u.fullName}\t${u.className || ''}`)
        .join('\n');
      showFeedback(`Đã tạo thành công ${lastBatchUsers.length} tài khoản học sinh lớp ${className}!`, true);
      document.getElementById('batchNames').value = '';
      await loadUsers();
    } catch (err) {
      showFeedback(err.message, false);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  document.getElementById('copyBatchCodesBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(batchOutputText.value);
      showFeedback('Đã copy danh sách mã vào bộ nhớ tạm!', true);
    } catch {
      batchOutputText.select();
    }
  });

  // Lọc và tìm kiếm
  searchInput?.addEventListener('input', renderTable);
  classFilter?.addEventListener('change', renderTable);
  statusFilter?.addEventListener('change', renderTable);
  document.getElementById('refreshUsersBtn')?.addEventListener('click', loadUsers);
  document.getElementById('exportCsvBtn')?.addEventListener('click', exportCsv);

  // Hành động trên từng dòng bảng
  tbody?.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const code = copyBtn.getAttribute('data-copy-code');
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = 'Đã copy';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1200);
      } catch {
        // Ignore clipboard errors
      }
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const tr = actionBtn.closest('tr[data-user-id]');
    if (!tr) return;
    const userId = Number(tr.getAttribute('data-user-id'));
    const user = allUsers.find((u) => u.id === userId);
    if (!user) return;

    const action = actionBtn.getAttribute('data-action');
    if (action === 'detail') {
      openStudentDetail(userId);
    } else if (action === 'edit') {
      openEditModal(user);
    } else if (action === 'delete') {
      if (!window.confirm(`Xóa tài khoản "${user.fullName || user.code}" (${user.code}) và toàn bộ tiến độ của em này?`)) return;
      try {
        await auth().apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
        await loadUsers();
      } catch (err) {
        showFeedback(err.message, false);
      }
    }
  });

  // Đóng modals
  document.getElementById('detailModalClose')?.addEventListener('click', () => { detailModal.hidden = true; });
  detailModal?.addEventListener('click', (e) => { if (e.target === detailModal) detailModal.hidden = true; });
  document.getElementById('editModalClose')?.addEventListener('click', () => { editModal.hidden = true; });
  editModal?.addEventListener('click', (e) => { if (e.target === editModal) editModal.hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openDd = adminDropdowns.find((dd) => dd.isOpen());
    if (openDd) {
      openDd.setOpen(false);
      openDd.trigger.focus();
      return;
    }
    if (detailModal && !detailModal.hidden) detailModal.hidden = true;
    if (editModal && !editModal.hidden) editModal.hidden = true;
  });

  document.getElementById('editUserForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const id = Number(document.getElementById('editUserId').value);
    const code = document.getElementById('editUserCode').value.trim();
    const fullName = document.getElementById('editUserName').value.trim();
    const className = document.getElementById('editUserClass').value.trim();
    const isActive = document.getElementById('editUserActive').checked;

    editMsg.hidden = true;
    if (submitBtn) submitBtn.disabled = true;
    try {
      await auth().apiRequest(`/api/admin/users/${id}`, {
        method: 'PATCH',
        body: { code, fullName, className, isActive }
      });
      editModal.hidden = true;
      await loadUsers();
    } catch (err) {
      editMsg.hidden = false;
      editMsg.className = 'auth-msg auth-msg--error';
      editMsg.textContent = err.message;
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  window.addEventListener('tinhoc6:auth-changed', () => {
    loadUsers();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (auth()?.ready) {
      auth().ready().then(() => loadUsers());
    }
  });
})();
