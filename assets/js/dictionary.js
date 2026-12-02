const { lessons, glossary } = window.TinHoc6;

const ALL_LESSONS = 'Tất cả';
const openLessonIds = new Set();

let state = {
  query: '',
  lesson: ALL_LESSONS
};

const dictionaryGrid = document.getElementById('dictionaryGrid');
const emptyState = document.getElementById('emptyState');
const resultCount = document.getElementById('resultCount');
const searchInput = document.getElementById('searchInput');
const lessonDropdown = document.getElementById('lessonDropdown');
const lessonFilterTrigger = document.getElementById('lessonFilterTrigger');
const lessonFilterLabel = document.getElementById('lessonFilterLabel');
const lessonFilters = document.getElementById('lessonFilters');

function getLesson(number) {
  return lessons.find((lesson) => lesson.number === number);
}

function getLessonLabel(number) {
  return `Bài ${number}`;
}

function normalizeText(value) {
  return value
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function setDropdownOpen(isOpen) {
  if (!lessonDropdown || !lessonFilterTrigger || !lessonFilters) return;
  lessonDropdown.classList.toggle('is-open', isOpen);
  lessonFilterTrigger.setAttribute('aria-expanded', String(isOpen));
  lessonFilters.hidden = !isOpen;
}

function updateFilterUI() {
  if (lessonFilterLabel) {
    lessonFilterLabel.textContent = state.lesson === ALL_LESSONS
      ? ALL_LESSONS
      : getLessonLabel(state.lesson);
  }

  lessonFilters?.querySelectorAll('.lesson-dropdown__option').forEach((optionBtn) => {
    const isSelected = optionBtn.dataset.lesson === String(state.lesson);
    optionBtn.classList.toggle('is-selected', isSelected);
    optionBtn.setAttribute('aria-selected', String(isSelected));
  });
}

function selectLessonFilter(value) {
  state = { ...state, lesson: value };
  updateFilterUI();
  setDropdownOpen(false);
  renderGlossary();
}

function renderFilters() {
  if (!lessonFilters) return;

  const grid = document.createElement('div');
  grid.className = 'lesson-dropdown__grid';

  const options = [ALL_LESSONS, ...lessons.map((lesson) => lesson.number)];

  options.forEach((option) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lesson-dropdown__option';
    btn.setAttribute('role', 'option');
    btn.dataset.lesson = String(option);
    btn.textContent = option === ALL_LESSONS ? ALL_LESSONS : getLessonLabel(option);
    if (option !== ALL_LESSONS) {
      const lesson = getLesson(option);
      if (lesson) btn.title = `Bài ${option}. ${lesson.title}`;
    }
    btn.addEventListener('click', () => selectLessonFilter(option));
    grid.append(btn);
  });

  lessonFilters.replaceChildren(grid);
  updateFilterUI();
}

function getFilteredGlossary() {
  const query = normalizeText(state.query.trim());

  return glossary.filter((item) => {
    const lesson = getLesson(item.lesson);
    const searchableText = [item.term, item.definition, lesson.title, getLessonLabel(item.lesson)]
      .map(normalizeText)
      .join(' ');

    const matchesQuery = !query || searchableText.includes(query);
    const matchesLesson = state.lesson === ALL_LESSONS || item.lesson === state.lesson;

    return matchesQuery && matchesLesson;
  });
}

function createTermCard(item, index) {
  const card = document.createElement('article');
  card.className = 'term-card';

  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = getLessonLabel(item.lesson);

  const heading = document.createElement('h3');
  heading.id = `term-${item.lesson}-${index + 1}`;
  heading.textContent = item.term;

  const definition = document.createElement('p');
  definition.textContent = item.definition;

  card.setAttribute('aria-labelledby', heading.id);
  card.append(tag, heading, definition);

  return card;
}

function createLessonSection(lesson, items, isOpen) {
  const section = document.createElement('section');
  section.className = `topic-block lesson-terms${isOpen ? ' is-open' : ''}`;
  section.dataset.lessonId = String(lesson.number);
  section.setAttribute('aria-labelledby', `lesson-terms-${lesson.number}`);

  const bodyId = `lesson-terms-body-${lesson.number}`;

  const headerButton = document.createElement('button');
  headerButton.type = 'button';
  headerButton.className = 'topic-header';
  headerButton.setAttribute('aria-expanded', String(isOpen));
  headerButton.setAttribute('aria-controls', bodyId);

  const info = document.createElement('div');
  info.className = 'topic-header-info';

  const heading = document.createElement('h3');
  heading.id = `lesson-terms-${lesson.number}`;
  heading.className = 'topic-title';
  heading.textContent = `Bài ${lesson.number}. ${lesson.title}`;

  const count = document.createElement('span');
  count.className = 'topic-count-badge';
  count.textContent = `${items.length} thuật ngữ`;

  info.append(heading, count);

  const arrow = document.createElement('span');
  arrow.className = 'topic-toggle-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  `;

  headerButton.append(info, arrow);

  headerButton.addEventListener('click', () => {
    const nextOpen = !section.classList.contains('is-open');
    section.classList.toggle('is-open', nextOpen);
    headerButton.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) {
      openLessonIds.add(lesson.number);
    } else {
      openLessonIds.delete(lesson.number);
    }
  });

  const body = document.createElement('div');
  body.className = 'lesson-terms__body';
  body.id = bodyId;

  const actions = document.createElement('div');
  actions.className = 'lesson-terms__actions';

  const link = document.createElement('a');
  link.className = 'lesson-terms__link';
  link.href = lesson.href;
  link.textContent = 'Mở bài học →';

  actions.append(link);

  const grid = document.createElement('div');
  grid.className = 'dictionary-grid';
  items.forEach((item, index) => grid.append(createTermCard(item, index)));

  body.append(actions, grid);
  section.append(headerButton, body);

  return section;
}

function renderGlossary() {
  if (!dictionaryGrid) return;

  const filtered = getFilteredGlossary();
  const isSearching = state.query.trim().length > 0;
  const fragment = document.createDocumentFragment();
  dictionaryGrid.setAttribute('aria-busy', 'true');

  lessons.forEach((lesson) => {
    const items = filtered.filter((item) => item.lesson === lesson.number);
    if (items.length === 0) return;
    const isOpen = isSearching || state.lesson !== ALL_LESSONS || openLessonIds.has(lesson.number);
    fragment.append(createLessonSection(lesson, items, isOpen));
  });

  dictionaryGrid.replaceChildren(fragment);
  dictionaryGrid.setAttribute('aria-busy', 'false');

  if (resultCount) {
    resultCount.textContent = filtered.length > 0
      ? `Hiển thị ${filtered.length} thuật ngữ`
      : 'Không tìm thấy thuật ngữ nào';
  }
  if (emptyState) emptyState.hidden = filtered.length > 0;
}

searchInput?.addEventListener('input', (event) => {
  state = { ...state, query: event.target.value };
  renderGlossary();
});

lessonFilterTrigger?.addEventListener('click', (event) => {
  event.stopPropagation();
  const isOpen = lessonDropdown?.classList.contains('is-open');
  setDropdownOpen(!isOpen);
});

document.addEventListener('click', (event) => {
  if (lessonDropdown && !lessonDropdown.contains(event.target)) {
    setDropdownOpen(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lessonDropdown?.classList.contains('is-open')) {
    setDropdownOpen(false);
    lessonFilterTrigger?.focus();
  }
});

searchInput?.setAttribute('aria-controls', 'dictionaryGrid');
emptyState?.setAttribute('role', 'status');

renderFilters();
renderGlossary();
