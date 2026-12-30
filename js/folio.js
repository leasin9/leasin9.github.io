const works = [
  {
    title: '赤域', label: 'Red Shift', color: '#ff430b', paper: '#f2f1ed',
    notes: [130.81, 196, 293.66, 392],
    story: '城市的最后一束光穿过目镜。她摘下耳机，信号还在颅骨里回响。'
  },
  {
    title: '蓝潮', label: 'Blue Tide', color: '#1644ff', paper: '#f4f2f0',
    notes: [293.66, 440, 659.25, 880, 1174.66],
    story: '潜到阳光照不到的地方，能看见断裂的海底光缆。每逢涨潮，它们就会聚成一只透明的水母。'
  },
  {
    title: '夜行', label: 'Nocturne', color: '#ffb600', paper: '#f1efed',
    notes: [98, 146.83, 116.54, 73.42],
    story: '停电后的第九分钟，黑豹走出了充电舱。整条街上，只剩下一双金色的眼睛。'
  }
];

const $ = selector => document.querySelector(selector);
const pages = [...document.querySelectorAll('.page')];
const art = $('.art');
const images = [...art.children];
const dialog = $('dialog');
const canvas = $('.canvas');
const sound = $('#sound');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const number = i => String(i + 1).padStart(2, '0');
let current = 0;
let audio;

function navigate() {
  const page = pages.find(item => '#' + item.id === location.hash) || $('#home');
  dialog.close();
  pages.forEach(item => { item.hidden = item !== page; });
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', navigate);
navigate();

// Each artwork has a short synthesized motif. Audio starts only after an explicit click.
function play() {
  if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
  works[current].notes.forEach((frequency, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + i * .11;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.055, start + .03);
    gain.gain.exponentialRampToValueAtTime(.0001, start + 1.6);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 1.7);
  });
}

if (!window.AudioContext) sound.hidden = true;
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', enabled);
  $('.state').textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
  if (enabled) {
    audio = new AudioContext();
    audio.resume();
    play();
  } else {
    audio.close();
    audio = null;
  }
};

function select(index) {
  current = (index + works.length) % works.length;
  const item = works[current];
  const style = document.documentElement.style;
  style.setProperty('--paper', item.paper);
  style.setProperty('--accent', item.color);
  style.setProperty('--progress', current * 100 + '%');
  $('meta[name="theme-color"]').content = item.paper;
  images.forEach((img, i) => {
    img.classList.toggle('active', i === current);
    img.setAttribute('aria-hidden', i !== current);
  });
  $('.counter b').textContent = number(current);
  $('.caption .fig').textContent = 'FIG. ' + number(current);
  $('.caption .name').innerHTML = item.title + ' <span>' + item.label.toUpperCase() + '</span>';
  $('.caption').setAttribute('aria-label', '放大查看' + item.title);
  canvas.setAttribute('aria-pressed', 'false');
  $('.canvas img').src = images[current].src;
  $('.canvas img').alt = images[current].alt;
  $('.details .eyebrow').textContent = 'FIG. ' + number(current) + ' / ' + item.label.toUpperCase();
  $('.details h2').textContent = item.title;
  $('.details p').textContent = item.story;
  play();
}

function view(index) {
  select(index);
  dialog.showModal();
  dialog.scrollTop = 0;
}
$('.caption').onclick = art.onclick = () => view(current);
$('.close').onclick = () => dialog.close();
document.querySelectorAll('.prev').forEach(button => button.onclick = () => select(current - 1));
document.querySelectorAll('.next').forEach(button => button.onclick = () => select(current + 1));

works.forEach((item, i) => {
  const button = document.createElement('button');
  button.className = 'work';
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = '<span class="thumb"><img alt="" src="' + images[i].src + '"></span>' +
    '<strong><span class="fig">' + number(i) + '</span>' + item.title + ' / ' + item.label +
    '<svg class="icon"><use href="#up-right"/></svg></strong>';
  button.onclick = () => view(i);
  $('.gallery').append(button);
});

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if ($('#home').hidden && !dialog.open) return;
  if (event.key === 'ArrowLeft') select(current - 1);
  if (event.key === 'ArrowRight') select(current + 1);
});

// Slight movement within the bleed of the image keeps its edges off screen.
$('#home').onpointermove = event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches || innerWidth <= 760) return;
  const x = (event.clientX / innerWidth - .5) * 1.2;
  const y = (event.clientY / innerHeight - .5) * .8;
  art.style.transform = 'translate(' + x + '%, ' + y + '%) scale(1.018)';
};
$('#home').onpointerleave = () => { art.style.transform = ''; };

function zoomPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const offset = value => Math.max(-50, Math.min(50, (0.5 - value) * 100)) + '%';
  canvas.style.setProperty('--dx', event.detail === 0 && event.type === 'click' ? '0%' : offset((event.clientX - rect.left) / rect.width));
  canvas.style.setProperty('--dy', event.detail === 0 && event.type === 'click' ? '0%' : offset((event.clientY - rect.top) / rect.height));
}
canvas.onclick = event => {
  zoomPoint(event);
  canvas.setAttribute('aria-pressed', canvas.getAttribute('aria-pressed') !== 'true');
};
canvas.onpointermove = event => {
  if (canvas.getAttribute('aria-pressed') === 'true') zoomPoint(event);
};

for (const area of [$('#home'), dialog]) {
  let start;
  area.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  area.addEventListener('touchend', event => {
    if (!start || (dialog.open && canvas.getAttribute('aria-pressed') === 'true')) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) select(current + (dx > 0 ? -1 : 1));
    start = null;
  }, { passive: true });
}
