const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 899px)');

const photos = [
  { file: 4, title: 'Дети на крыше гаража' },
  { file: 2, title: 'Девочка с бантом в кресле' },
  { file: 1, title: 'Красные туфли и юла на ковре' },
  { file: 5, title: 'Дети прыгают с деревянного причала' },
  { file: 3, title: 'Ребёнок и собака на ковре' },
];
const gallery = document.querySelector('.gallery');
const slots = [...gallery.querySelectorAll('.photo')];
const previous = gallery.querySelector('.prev');
const next = gallery.querySelector('.next');
let currentPhoto = 2;
function renderPhotos() {
  slots.forEach((slot, index) => {
    const photo = photos[(currentPhoto + index - 2 + photos.length) % photos.length];
    slot.src = 'assets/photo-' + photo.file + '.webp';
    if (index === 2) slot.alt = photo.title;
  });
  document.querySelector('#photo-status').textContent =
    'Фото ' + (currentPhoto + 1) + ' из ' + photos.length + '. ' + photos[currentPhoto].title;
}

function move(step, button) {
  const positions = slots.map((slot) => slot.offsetLeft + slot.offsetWidth / 2);
  currentPhoto = (currentPhoto + step + photos.length) % photos.length;
  renderPhotos();
  if (!reducedMotion.matches && !mobileLayout.matches) {
    slots.forEach((slot, index) => {
      slot.getAnimations().forEach((animation) => animation.cancel());
      const from = positions[index + step];
      const offset = from === undefined
        ? step * (positions[1] - positions[0])
        : from - positions[index];
      slot.animate(
        [{ transform: 'translateX(' + offset + 'px)' }, { transform: 'translateX(0)' }],
        { duration: 230, easing: 'ease-out' }
      );
    });
  }
  button.classList.add('is-active');
  if (mobileLayout.matches || !button.matches(':hover')) {
    clearTimeout(button.flash);
    button.flash = setTimeout(() => button.classList.remove('is-active'), 260);
  }
}
for (const [button, step] of [[previous, -1], [next, 1]]) {
  button.addEventListener('click', () => move(step, button));
  button.addEventListener('pointerleave', () => button.classList.remove('is-active'));
}
gallery.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const forward = event.key === 'ArrowRight';
  move(forward ? 1 : -1, forward ? next : previous);
});

const galleryPhotos = gallery.querySelector('.gallery-photos');
let swipeStart = null;
galleryPhotos.addEventListener('pointerdown', (event) => {
  if (!mobileLayout.matches || event.pointerType !== 'touch' || !event.isPrimary) return;
  swipeStart = { x: event.clientX, y: event.clientY };
});
galleryPhotos.addEventListener('pointercancel', () => { swipeStart = null; });
galleryPhotos.addEventListener('pointerup', (event) => {
  if (!swipeStart || event.pointerType !== 'touch' || !event.isPrimary) return;
  const horizontal = event.clientX - swipeStart.x;
  const vertical = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(horizontal) < 35 || Math.abs(horizontal) <= Math.abs(vertical)) return;
  const forward = horizontal < 0;
  move(forward ? 1 : -1, forward ? next : previous);
});

const signup = document.querySelector('#signup');
const signupForm = document.querySelector('#signup-form');
const digits = [...signupForm.querySelectorAll('.digits input')];
const error = document.querySelector('#phone-error');
const close = signup.querySelector('.close');
const success = signup.querySelector('.success');

function clearPhoneError() {
  error.textContent = '';
  digits.forEach((field) => field.removeAttribute('aria-invalid'));
}

function focusDigit(index) {
  const field = digits[index];
  field.focus({ preventScroll: true });
  field.select();
}

function enterDigits(value, index) {
  let numbers = value.replace(/\D/g, '');
  if (numbers.length === 11 && /^[78]/.test(numbers)) numbers = numbers.slice(1);
  if (!numbers) return false;
  const start = numbers.length >= digits.length ? 0 : index;
  const inserted = numbers.slice(0, digits.length - start);
  for (const [offset, number] of [...inserted].entries()) {
    digits[start + offset].value = number;
  }
  clearPhoneError();
  focusDigit(Math.min(start + inserted.length, digits.length - 1));
  return true;
}

digits.forEach((field, index) => {
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', () => {
    const value = field.value;
    field.value = '';
    if (!enterDigits(value, index)) clearPhoneError();
  });
  field.addEventListener('paste', (event) => {
    event.preventDefault();
    enterDigits(event.clipboardData.getData('text'), index);
  });
  field.addEventListener('keydown', (event) => {
    const back = event.key === 'Backspace' && !field.value;
    if ((back || event.key === 'ArrowLeft') && index > 0) {
      event.preventDefault();
      if (back) digits[index - 1].value = '';
      if (back) clearPhoneError();
      focusDigit(index - 1);
    }
    if (event.key === 'ArrowRight' && index < digits.length - 1) {
      event.preventDefault();
      focusDigit(index + 1);
    }
  });
});
document.querySelectorAll('[data-signup]').forEach((button) => {
  button.addEventListener('click', () => {
    signupForm.reset();
    signupForm.hidden = false;
    success.hidden = true;
    signup.setAttribute('aria-labelledby', 'signup-title');
    clearPhoneError();
    signup.showModal();
    focusDigit(0);
  });
});
close.addEventListener('click', () => signup.close());
signup.addEventListener('click', (event) => {
  if (event.target !== signup) return;
  const rect = signup.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) signup.close();
});
signupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const missing = digits.findIndex((field) => !/^\d$/.test(field.value));
  if (missing !== -1) {
    error.textContent = 'Введите 10 цифр номера телефона.';
    digits[missing].setAttribute('aria-invalid', 'true');
    focusDigit(missing);
    return;
  }
  try {
    const contacts = JSON.parse(localStorage.getItem('pomnyu.demoContacts') ?? '[]');
    const number = '+7' + digits.map((field) => field.value).join('');
    if (!contacts.includes(number)) {
      localStorage.setItem('pomnyu.demoContacts', JSON.stringify([...contacts, number]));
    }
  } catch {
    error.textContent = 'Браузер не смог сохранить заявку. Попробуйте ещё раз.';
    return;
  }
  signupForm.hidden = true;
  success.hidden = false;
  signup.setAttribute('aria-labelledby', 'success-title');
  close.focus();
});
