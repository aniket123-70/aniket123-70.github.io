'use strict';
const $ = selector => document.querySelector(selector);
const nav = $('#navigation');
const menu = $('#menu');
const theme = $('#theme');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => $(link.hash));

$('#year').textContent = new Date().getFullYear();
function readTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' theme');
  $('meta[name="theme-color"]').content = dark ? '#101121' : '#ffffff';
}
theme.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('ad-theme', root.dataset.theme); } catch {}
  readTheme();
});
readTheme();

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) setMenu(false);
});
matchMedia('(min-width:826px)').addEventListener('change', () => setMenu(false));
let lastActive = -1;
function updateActive() {
  const marker = $('header').offsetHeight + 85;
  let next = sections.reduce((index, section, i) => section.getBoundingClientRect().top <= marker ? i : index, 0);
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) next = links.length - 1;
  if (next === lastActive) return;
  links.forEach((a, i) => i === next ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  lastActive = next;
}
window.addEventListener('scroll', updateActive, {passive:true});
window.addEventListener('resize', updateActive);
updateActive();

let timer;
$('#copy').addEventListener('click', async () => {
  const address = $('.email-box a');
  const copy = $('#copy');
  const notice = $('#notice');
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(address.textContent.trim());
    copy.classList.add('success');
    notice.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    notice.textContent = 'Email selected. Use Copy to save it.';
  }
  timer = setTimeout(() => {copy.classList.remove('success');notice.textContent='';}, 2700);
});

for (const trigger of document.querySelectorAll('[data-open]')) {
  const dialog = document.getElementById(trigger.dataset.open);
  trigger.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
    if (dialog.id === 'editor') renderExample();
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
const snippet = $('#snippet');
const preview = $('#preview');
const example = snippet.value;
function renderExample() {
  // Keep the exercise local. Only copy text, formatting and styles to a sandboxed frame.
  const template = document.createElement('template');
  template.innerHTML = snippet.value;
  const allowed = new Set('STYLE P B STRONG I EM DIV SPAN H1 H2 H3 H4 H5 H6 SMALL SECTION HEADER MAIN FOOTER UL OL LI BR HR CODE PRE MARK BUTTON BLOCKQUOTE'.split(' '));
  for (const element of template.content.querySelectorAll('*')) {
    if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !allowed.has(element.tagName)) {
      element.remove();
      continue;
    }
    for (const attr of [...element.attributes]) {
      if (!['class','id','style'].includes(attr.name)) element.removeAttribute(attr.name);
    }
  }
  preview.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>body{background:white;color:#1a1c32;overflow-wrap:anywhere;margin:19px;font:16px/1.4 system-ui}h1,p{margin:.2em 0}</style>` + template.innerHTML;
}
$('#reset').addEventListener('click', () => { snippet.value = example; renderExample(); });
snippet.addEventListener('input', renderExample);
