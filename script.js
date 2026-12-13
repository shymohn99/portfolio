'use strict';

const root = document.documentElement;
const gallery = document.querySelector('.gallery');
const entries = [...gallery.children];
const filters = document.querySelectorAll('[data-filter]');
const layouts = document.querySelectorAll('[data-view]');
const languages = document.querySelectorAll('[data-lang]');
const theme = document.querySelector('.theme');
const menu = document.querySelector('.menu');
const nav = document.querySelector('#nav');
const header = document.querySelector('.masthead');

function readPreference(key) {
  try { return localStorage.getItem('shymohn-portfolio-' + key); } catch { return null; }
}

function savePreference(key, value) {
  try { localStorage.setItem('shymohn-portfolio-' + key, value); } catch {}
}

function select(buttons, selected) {
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
}

function updateCount() {
  const count = entries.filter(item => !item.hidden).length;
  document.querySelector('#result-count').textContent = root.lang === 'en'
    ? count + (count === 1 ? ' entry' : ' entries')
    : '実績 ' + count + '件';
}

filters.forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  select(filters, button);
  for (const item of entries) {
    item.hidden = filter !== 'all' && item.dataset.category !== filter;
  }
  updateCount();
}));

function setLayout(layout) {
  gallery.dataset.layout = layout;
  select(layouts, document.querySelector('[data-view="' + layout + '"]'));
}

setLayout(readPreference('layout') === 'list' ? 'list' : 'grid');
layouts.forEach(button => button.addEventListener('click', () => {
  setLayout(button.dataset.view);
  savePreference('layout', button.dataset.view);
}));

// The HTML contains the default Japanese text, including the entire gallery.
const copy = [...document.querySelectorAll('[data-en], [data-en-label]')].map(el => {
  const label = el.hasAttribute('data-en-label');
  return {
    el, label,
    ja: label ? el.getAttribute('aria-label') : el.textContent,
    en: label ? el.dataset.enLabel : el.dataset.en,
  };
});
const pageTitle = document.title;
const description = document.querySelector('meta[name="description"]');
const originalDescription = description.content;

function setLanguage(lang) {
  root.lang = lang;
  const english = lang === 'en';
  for (const entry of copy) {
    if (entry.label) entry.el.setAttribute('aria-label', entry[lang]);
    else entry.el.textContent = entry[lang];
  }
  select(languages, document.querySelector('[data-lang="' + lang + '"]'));
  document.title = english ? 'Shymohn (Koga Shimosaki) | Achievements and projects' : pageTitle;
  description.content = english
    ? 'Portfolio of Koga Shimosaki, a 2026 International Nuclear Science Olympiad gold medalist. Explore my competitions, research, and projects.'
    : originalDescription;
  document.querySelector('meta[property="og:locale"]').content = english ? 'en_US' : 'ja_JP';
  document.querySelector('meta[property="og:locale:alternate"]').content = english ? 'ja_JP' : 'en_US';
  document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach(el => el.content = document.title);
  document.querySelectorAll('meta[property="og:description"], meta[name="twitter:description"]').forEach(el => el.content = description.content);
  updateCount();
}

setLanguage(readPreference('language') === 'en' ? 'en' : 'ja');
languages.forEach(button => button.addEventListener('click', () => {
  setLanguage(button.dataset.lang);
  savePreference('language', root.lang);
}));

theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', String(dark));
  savePreference('theme', root.dataset.theme);
});

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open) nav.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

header.classList.add('interactive');
document.querySelectorAll('.languages, .theme, .menu, .filters, .views').forEach(el => el.hidden = false);
