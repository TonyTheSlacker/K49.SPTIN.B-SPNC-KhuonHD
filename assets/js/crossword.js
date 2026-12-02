const { lessons, glossary } = window.TinHoc6;

const STORAGE_PREFIX = 'crosswordScore';

const lessonDropdown = document.getElementById('lessonDropdown');
const lessonPickerTrigger = document.getElementById('lessonPickerTrigger');
const lessonPickerLabel = document.getElementById('lessonPickerLabel');
const topicPicker = document.getElementById('topicPicker');
const board = document.getElementById('crosswordBoard');
const boardTitle = document.getElementById('boardTitle');
const checkButton = document.getElementById('checkButton');
const resetButton = document.getElementById('resetButton');
const statusMessage = document.getElementById('statusMessage');
const savedScore = document.getElementById('savedScore');
const confettiLayer = document.getElementById('confettiLayer');
const howToPlayBtn = document.getElementById('howToPlayBtn');
const howToPlayModal = document.getElementById('howToPlayModal');
const howToPlayClose = document.getElementById('howToPlayClose');
const howToPlayOk = document.getElementById('howToPlayOk');

const storage = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // The game remains playable when storage is disabled.
    }
  }
};

function toAnswer(term) {
  return term
    .replace(/\s*\([^)]*\)/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLesson(number) {
  return lessons.find((lesson) => lesson.number === number);
}

function getLessonWords(lesson) {
  return glossary
    .filter((item) => item.lesson === lesson.number)
    .map((item) => ({ ...item, answer: toAnswer(item.term) }))
    .filter((item) => item.answer.replace(/ /g, '').length > 0);
}

function pickWords(lesson) {
  const pool = getLessonWords(lesson);

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool;
}

let currentLesson = lessons[0];
let currentWords = [];
let rows = [];

function setDropdownOpen(isOpen) {
  if (!lessonDropdown || !lessonPickerTrigger || !topicPicker) return;
  lessonDropdown.classList.toggle('is-open', isOpen);
  lessonPickerTrigger.setAttribute('aria-expanded', String(isOpen));
  topicPicker.hidden = !isOpen;
}

function setHowToOpen(isOpen) {
  if (!howToPlayModal || !howToPlayBtn) return;
  if (isOpen) setDropdownOpen(false);
  howToPlayModal.hidden = !isOpen;
  howToPlayBtn.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) {
    howToPlayClose?.focus();
  } else {
    howToPlayBtn.focus();
  }
}

function renderLessonPicker() {
  const grid = document.createElement('div');
  grid.className = 'lesson-dropdown__grid';

  lessons.forEach((lesson) => {
    const button = document.createElement('button');
    button.className = 'lesson-dropdown__option';
    button.type = 'button';
    button.setAttribute('role', 'option');
    button.dataset.lesson = String(lesson.number);
    button.title = `Bài ${lesson.number}. ${lesson.title}`;
    button.textContent = `Bài ${lesson.number}`;

    button.addEventListener('click', () => {
      setDropdownOpen(false);
      startLesson(lesson);
    });
    grid.append(button);
  });

  topicPicker.replaceChildren(grid);
  updateLessonPicker();
}

function updateLessonPicker() {
  if (lessonPickerLabel) {
    lessonPickerLabel.textContent = `Bài ${currentLesson.number}`;
  }

  topicPicker.querySelectorAll('.lesson-dropdown__option').forEach((button) => {
    const isSelected = button.dataset.lesson === String(currentLesson.number);
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-selected', String(isSelected));
  });
}

function createRow(word, index) {
  const row = document.createElement('div');
  row.className = 'word-row';

  const clue = document.createElement('div');
  clue.className = 'word-row__clue';

  const number = document.createElement('span');
  number.className = 'word-row__number';
  number.textContent = String(index + 1);

  const text = document.createElement('p');
  text.id = `clue-${index + 1}`;
  text.textContent = word.definition;

  clue.append(number, text);

  const cells = document.createElement('div');
  cells.className = 'word-row__cells';

  const inputs = [];
  const wordParts = word.answer.split(' ');

  wordParts.forEach((part, partIndex) => {
    if (partIndex > 0) {
      const gap = document.createElement('span');
      gap.className = 'cell cell--gap';
      gap.setAttribute('aria-hidden', 'true');
      cells.append(gap);
    }

    const group = document.createElement('span');
    group.className = 'word-group';

    Array.from(part).forEach(() => {
      const cell = document.createElement('div');
      cell.className = 'cell cell--active';

      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'text';
      input.autocomplete = 'off';
      input.autocapitalize = 'characters';
      input.spellcheck = false;
      input.dataset.row = String(index);
      input.dataset.index = String(inputs.length);
      input.setAttribute('aria-label', `Từ hàng ${index + 1}, chữ cái ${inputs.length + 1}`);
      input.setAttribute('aria-describedby', text.id);

      input.addEventListener('input', handleInput);
      input.addEventListener('keydown', handleKeydown);
      input.addEventListener('focus', () => {
        cell.classList.remove('cell--wrong', 'cell--correct');
        input.select();
      });

      cell.append(input);
      group.append(cell);
      inputs.push(input);
    });

    cells.append(group);
  });

  row.append(clue, cells);

  return { element: row, inputs, answer: word.answer.replace(/ /g, '') };
}

function renderBoard() {
  const fragment = document.createDocumentFragment();
  rows = currentWords.map((word, index) => createRow(word, index));
  rows.forEach((row) => fragment.append(row.element));
  board.replaceChildren(fragment);

  boardTitle.textContent = `Bài ${currentLesson.number}. ${currentLesson.title}`;
  statusMessage.textContent = '';
  statusMessage.className = 'status';
  confettiLayer.replaceChildren();
}

function focusInput(rowIndex, index) {
  rows[rowIndex]?.inputs[index]?.focus();
}

function handleInput(event) {
  const input = event.target;
  input.parentElement?.classList.remove('cell--wrong', 'cell--correct');
  const normalized = input.value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'D');
  const value = normalized.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(-1);
  input.value = value;

  const rowIndex = Number(input.dataset.row);
  const index = Number(input.dataset.index);

  if (value && index < rows[rowIndex].inputs.length - 1) {
    focusInput(rowIndex, index + 1);
  }
}

function handleKeydown(event) {
  const input = event.target;
  const rowIndex = Number(input.dataset.row);
  const index = Number(input.dataset.index);
  const lastIndex = rows[rowIndex].inputs.length - 1;

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    focusInput(rowIndex, Math.max(0, index - 1));
    return;
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    focusInput(rowIndex, Math.min(lastIndex, index + 1));
    return;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    const prevRow = Math.max(0, rowIndex - 1);
    focusInput(prevRow, Math.min(index, rows[prevRow].inputs.length - 1));
    return;
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    const nextRow = Math.min(rows.length - 1, rowIndex + 1);
    focusInput(nextRow, Math.min(index, rows[nextRow].inputs.length - 1));
    return;
  }

  if (event.key === 'Backspace' && !input.value && index > 0) {
    event.preventDefault();
    const previousInput = rows[rowIndex].inputs[index - 1];
    previousInput.value = '';
    focusInput(rowIndex, index - 1);
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    checkAnswers();
  }
}

function getRowAnswer(row) {
  return row.inputs.map((input) => input.value.trim().toUpperCase()).join('');
}

function showStatus(message, type) {
  statusMessage.className = `status status--${type}`;
  statusMessage.textContent = message;
}

function markRow(row, isCorrect) {
  row.inputs.forEach((input, index) => {
    const cell = input.parentElement;
    const current = input.value.trim().toUpperCase();

    cell.classList.remove('cell--wrong', 'cell--correct');
    if (isCorrect || current === row.answer[index]) {
      cell.classList.add('cell--correct');
    } else if (current) {
      cell.classList.add('cell--wrong');
    }
  });
}

function createConfetti() {
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  if (prefersReducedMotion) return;

  confettiLayer.replaceChildren();
  const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#b967ff', '#ff8fab'];

  for (let i = 0; i < 80; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    const startX = Math.random() * 100;
    const drift = (Math.random() * 2 - 1) * 120;
    piece.style.left = `${startX}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--x', '0px');
    piece.style.setProperty('--x-end', `${drift}px`);
    piece.style.animationDelay = `${Math.random() * 120}ms`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    confettiLayer.append(piece);
  }

  window.setTimeout(() => confettiLayer.replaceChildren(), 1400);
}

let remoteScores = null;

function getScoreKey(lesson) {
  return `${STORAGE_PREFIX}:lesson-${lesson.number}`;
}

function getAuthHelper() {
  return window.TinHoc6Auth || null;
}

async function syncRemoteScores() {
  const auth = getAuthHelper();
  if (!auth || !auth.getUser()) {
    remoteScores = null;
    loadScore();
    return;
  }
  const scores = await auth.fetchCrosswordScores();
  if (scores) {
    remoteScores = scores;
  }
  loadScore();
}

function loadScore() {
  const auth = getAuthHelper();
  if (auth && auth.getUser()) {
    const score = Number(remoteScores?.[String(currentLesson.number)] ?? 0);
    savedScore.textContent = Number.isFinite(score) && score > 0 ? String(score) : '0';
    return;
  }
  const score = Number(storage.get(getScoreKey(currentLesson)));
  savedScore.textContent = Number.isFinite(score) && score > 0 ? String(score) : '0';
}

function saveScore(score) {
  const auth = getAuthHelper();
  if (auth && auth.getUser()) {
    const key = String(currentLesson.number);
    const currentBest = Number(remoteScores?.[key] ?? 0);
    const optimisticBest = Math.max(score, currentBest);
    if (!remoteScores) remoteScores = {};
    remoteScores[key] = optimisticBest;
    savedScore.textContent = String(optimisticBest);

    auth.saveCrosswordScore(currentLesson.number, score)
      .then((res) => {
        if (res && typeof res.bestScore === 'number') {
          remoteScores[key] = res.bestScore;
          if (currentLesson.number === res.lessonId) {
            savedScore.textContent = String(res.bestScore);
          }
        }
      })
      .catch((err) => {
        console.warn('Không thể lưu điểm ô chữ lên máy chủ:', err.message);
      });
    return;
  }

  const best = Math.max(score, Number(storage.get(getScoreKey(currentLesson))) || 0);
  storage.set(getScoreKey(currentLesson), String(best));
  savedScore.textContent = String(best);
}

function checkAnswers() {
  const unfinished = rows.find((row) => getRowAnswer(row).length < row.answer.length);

  if (unfinished) {
    showStatus('Hãy điền đủ chữ cái cho tất cả các từ trước khi kiểm tra.', 'error');
    focusInput(rows.indexOf(unfinished), unfinished.inputs.findIndex((input) => !input.value));
    return;
  }

  let correctCount = 0;
  rows.forEach((row) => {
    const isCorrect = getRowAnswer(row) === row.answer;
    if (isCorrect) correctCount += 1;
    markRow(row, isCorrect);
  });

  const score = Math.round((correctCount / rows.length) * 100);
  saveScore(score);

  if (correctCount === rows.length) {
    showStatus(`Chính xác cả ${rows.length} từ! Em được ${score} điểm.`, 'success');
    createConfetti();
    return;
  }

  showStatus(`Đúng ${correctCount}/${rows.length} từ (${score} điểm). Hãy sửa lại những ô màu đỏ nhé.`, 'error');
}

function resetGame() {
  rows.forEach((row) => {
    row.inputs.forEach((input) => {
      input.value = '';
      input.parentElement.classList.remove('cell--correct', 'cell--wrong');
    });
  });

  statusMessage.textContent = '';
  statusMessage.className = 'status';
  confettiLayer.replaceChildren();
  focusInput(0, 0);
}

function startLesson(lesson) {
  currentLesson = lesson;
  currentWords = pickWords(lesson);
  updateLessonPicker();
  renderBoard();
  loadScore();
}

if (topicPicker && board && boardTitle && checkButton && resetButton && statusMessage && savedScore && confettiLayer) {
  checkButton.addEventListener('click', checkAnswers);
  resetButton.addEventListener('click', resetGame);

  lessonPickerTrigger?.addEventListener('click', (event) => {
    event.stopPropagation();
    const isOpen = lessonDropdown?.classList.contains('is-open');
    setDropdownOpen(!isOpen);
  });

  howToPlayBtn?.addEventListener('click', () => {
    setHowToOpen(true);
  });

  howToPlayClose?.addEventListener('click', () => {
    setHowToOpen(false);
  });

  howToPlayOk?.addEventListener('click', () => {
    setHowToOpen(false);
  });

  howToPlayModal?.addEventListener('click', (event) => {
    if (event.target === howToPlayModal) {
      setHowToOpen(false);
    }
  });

  document.addEventListener('click', (event) => {
    if (lessonDropdown && !lessonDropdown.contains(event.target)) {
      setDropdownOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (howToPlayModal && !howToPlayModal.hidden) {
        setHowToOpen(false);
        return;
      }
      if (lessonDropdown?.classList.contains('is-open')) {
        setDropdownOpen(false);
        lessonPickerTrigger?.focus();
      }
    }
  });

  renderLessonPicker();
  startLesson(currentLesson);

  window.addEventListener('tinhoc6:auth-changed', () => {
    remoteScores = null;
    syncRemoteScores();
  });

  if (window.TinHoc6Auth?.ready) {
    window.TinHoc6Auth.ready().then(() => {
      syncRemoteScores();
    });
  }
}
