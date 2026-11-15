const filterButtons = [...document.querySelectorAll('[data-filter]')];
const projectCards = [...document.querySelectorAll('[data-category]')];
const projectCount = document.querySelector('[data-project-count]');
for (const button of filterButtons) button.addEventListener('click', () => {
  filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  let visible = 0;
  projectCards.forEach(card => {
    card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
    if (!card.hidden) visible++;
  });
  if (projectCount) projectCount.textContent = `Показано: ${visible} из ${projectCards.length}`;
});

const menuButton = document.querySelector('[data-menu]');
const navigation = document.querySelector('#main-nav');
menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation?.addEventListener('click', event => {
  if (event.target.closest('a')) {
    menuButton?.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    menuButton.focus();
  }
});

const briefForm = document.querySelector('#brief-form');
const resultPanel = document.querySelector('#brief-result');
const resultText = document.querySelector('#brief-text');
const briefStatus = document.querySelector('#brief-status');
briefForm?.addEventListener('submit', event => {
  event.preventDefault();
  if (!briefForm.reportValidity()) return;
  const values = new FormData(briefForm);
  const lines = [
    'Запрос на расчёт проекта',
    `Направление: ${values.get('service')}`,
    `Задача: ${String(values.get('description')).trim()}`,
    `Срок: ${String(values.get('deadline')).trim() || 'Обсудим'}`,
    `Бюджет: ${values.get('budget')}`,
    '',
    'Прошу уточнить состав работ, срок и стоимость.'
  ];
  resultText.value = lines.join('\n');
  resultPanel.hidden = false;
  briefStatus.textContent = 'Текст готов. Ничего не отправлено. Скопируйте или скачайте бриф.';
  const emailButton = document.querySelector('[data-email-brief]');
  if (emailButton) emailButton.href = `mailto:${emailButton.dataset.emailBrief}?subject=${encodeURIComponent('Расчёт проекта')}&body=${encodeURIComponent(resultText.value)}`;
  resultPanel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
  resultText.focus({ preventScroll: true });
});
document.querySelector('[data-copy]')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(resultText.value);
    briefStatus.textContent = 'Бриф скопирован. Теперь его можно вставить в сообщение.';
  } catch {
    resultText.focus(); resultText.select();
    briefStatus.textContent = 'Выделен весь бриф. Скопируйте его сочетанием Ctrl+C или ⌘C.';
  }
});
document.querySelector('[data-download]')?.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([resultText.value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'brief-sergey.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  briefStatus.textContent = 'Файл брифа подготовлен к скачиванию. Ничего не отправлено.';
});
