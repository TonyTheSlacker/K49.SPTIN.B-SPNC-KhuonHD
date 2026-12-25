(() => {
  const guide = document.getElementById('guide');
  if (!guide.showModal) return;

  const opener = document.getElementById('open-guide');
  const steps = guide.querySelector('.guide-steps');
  const pages = [...guide.querySelectorAll('section')];
  const pointer = guide.querySelector('.guide-pointer');
  const back = document.getElementById('guide-back');
  const next = document.getElementById('guide-next');
  const seenKey = 'tinhoc6-guide-seen';
  let current = 0;

  const numbers = pages.map((page, index) => {
    const number = document.createElement('button');
    number.type = 'button';
    number.textContent = index + 1;
    number.setAttribute('aria-label', 'Bước ' + (index + 1) + '. ' + page.querySelector('h3').textContent);
    number.addEventListener('click', () => showPage(index));
    steps.append(number);
    return number;
  });

  function showPage(index) {
    current = index;
    pages.forEach((page, i) => {
      page.hidden = i !== index;
      numbers[i].setAttribute('aria-current', i === index ? 'step' : 'false');
    });
    pages[index].querySelector('.guide-target').append(pointer);
    back.disabled = index === 0;
    next.textContent = index === pages.length - 1 ? 'Chọn bài →' : 'Xem tiếp →';
  }

  function openGuide() {
    showPage(0);
    guide.showModal();
  }

  function advance() {
    if (current < pages.length - 1) {
      showPage(current + 1);
      next.focus();
      return;
    }
    guide.close();
    const firstTopic = document.querySelector('#curriculum-root .topic-header');
    if (firstTopic) {
      firstTopic.focus({ preventScroll: true });
      firstTopic.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  // Các ví dụ chỉ chuyển trang hướng dẫn, không ghi tiến độ học thật.
  guide.querySelectorAll('.guide-demo').forEach(demo => demo.addEventListener('click', advance));
  next.addEventListener('click', advance);
  back.addEventListener('click', () => {
    showPage(current - 1);
    if (back.disabled) next.focus();
  });
  document.getElementById('guide-skip').addEventListener('click', () => guide.close());
  guide.addEventListener('close', () => {
    try {
      sessionStorage.setItem(seenKey, '1');
    } catch { /* Trình duyệt có thể chặn lưu trữ. */ }
  });

  opener.hidden = false;
  opener.addEventListener('click', openGuide);
  try {
    if (sessionStorage.getItem(seenKey)) return;
  } catch { /* Vẫn mở được hướng dẫn khi không có bộ nhớ phiên. */ }
  openGuide();
})();
