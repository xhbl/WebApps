import './style.css';
import packageJson from '../package.json';

const LANG_KEY = 'xjgames-lang';
const I18N = {
  zh: {
    brand: '游戏',
    tagline: '经典纸牌与益智游戏合集',
    gameCount: '4 个游戏',
    about: {
      title: '关于',
      header: '基于JavaScript的经典游戏集',
      ok: '确定',
      email: 'newxhbl@hotmail.com'
    },
    fcel: { name: '空当接龙', desc: '经典四柱纸牌，考验策略与耐心', aria: '打开空当接龙', alt: '空当接龙图标' },
    soli: { name: '纸牌', desc: '熟悉的经典单人纸牌接龙', aria: '打开纸牌', alt: '纸牌图标' },
    spid: { name: '蜘蛛纸牌', desc: '多牌叠叠加，层层拆解的耐心挑战', aria: '打开蜘蛛纸牌', alt: '蜘蛛纸牌图标' },
    swpr: { name: '扫雷', desc: '数字推理，避开地雷的经典益智', aria: '打开扫雷', alt: '扫雷图标' }
  },
  en: {
    brand: 'Games',
    tagline: 'Classic card & puzzle games',
    gameCount: '4 Games',
    about: {
      title: 'About',
      header: 'A JavaScript-based classic game collection',
      ok: 'OK',
      email: 'newxhbl@hotmail.com'
    },
    fcel: { name: 'FreeCell', desc: 'Classic four-column solitaire of strategy and patience', aria: 'Open FreeCell', alt: 'FreeCell icon' },
    soli: { name: 'Solitaire', desc: 'The familiar classic single-player card game', aria: 'Open Solitaire', alt: 'Solitaire icon' },
    spid: { name: 'Spider Solitaire', desc: 'Layered card stacks, a patient challenge to unravel', aria: 'Open Spider Solitaire', alt: 'Spider Solitaire icon' },
    swpr: { name: 'Minesweeper', desc: 'Number logic — the classic puzzle of avoiding mines', aria: 'Open Minesweeper', alt: 'Minesweeper icon' }
  }
};

function detectLanguage() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'zh' || stored === 'en') return stored;
  } catch (e) {}
  return (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
}

let currentLang = detectLanguage();

function setLanguage(lang) {
  currentLang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = lang === 'zh' ? 'XJGames · 经典游戏合集' : 'XJGames · Classic Games';

  const manifestLink = document.querySelector('link[rel="manifest"]');
  if (manifestLink) manifestLink.href = `./manifest.${lang}.webmanifest`;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = key.split('.').reduce((o, k) => o && o[k], I18N[lang]) || el.textContent;
  });
  document.querySelectorAll('.card').forEach((card) => {
    const id = card.getAttribute('data-card');
    const dict = I18N[lang][id];
    if (!dict) return;
    card.setAttribute('aria-label', dict.aria);
    const img = card.querySelector('img');
    if (img) img.setAttribute('alt', dict.alt);
  });
  const label = document.getElementById('langToggleLabel');
  if (label) label.textContent = lang === 'zh' ? '中' : 'EN';
  const toggle = document.getElementById('langToggle');
  if (toggle) {
    toggle.setAttribute('aria-label', lang === 'zh'
      ? '当前中文，点击切换到 English' : 'Current English, click to switch to 中文');
    toggle.title = lang === 'zh' ? '点击切换到 English' : 'Click to switch to 中文';
  }
}

// 合并 PWA 内点击游戏卡片：写入入口标记，供游戏识别来源/返回目标。
// 链接 URL 不带 query，保证 Service Worker 预缓存可精确匹配（离线可用）。
document.querySelectorAll('.card').forEach((card) => {
  card.addEventListener('click', () => {
    try { sessionStorage.setItem('xjgamesHub', '1'); } catch (e) {}
  });
});

const langToggle = document.getElementById('langToggle');
if (langToggle) langToggle.addEventListener('click', () => {
  setLanguage(currentLang === 'zh' ? 'en' : 'zh');
});

// 底部 XHBL 链接：XP 风格关于对话框，与牌类游戏保持一致
function showAbout() {
  const about = I18N[currentLang].about;
  const emailLink = `<a href="mailto:${about.email}?subject=[xjgames]: Inquiry" target="_blank">${about.email}</a>`;
  const text = document.getElementById('msgbox-text');
  if (text) text.innerHTML = `${about.header}\n\nv${packageJson.version} by XHBL\n${emailLink}`;
  const overlay = document.getElementById('msgbox-overlay');
  if (overlay) overlay.style.display = 'block';
}

function closeAbout() {
  const overlay = document.getElementById('msgbox-overlay');
  if (overlay) overlay.style.display = 'none';
}

const aboutLink = document.getElementById('aboutLink');
if (aboutLink) aboutLink.addEventListener('click', (e) => { e.preventDefault(); showAbout(); });
const msgboxClose = document.getElementById('msgbox-close');
if (msgboxClose) msgboxClose.addEventListener('click', closeAbout);
const msgboxOk = document.getElementById('msgbox-ok');
if (msgboxOk) msgboxOk.addEventListener('click', closeAbout);

window.addEventListener('storage', (e) => {
  if (e.key === LANG_KEY && (e.newValue === 'zh' || e.newValue === 'en') && e.newValue !== currentLang) {
    setLanguage(e.newValue);
  }
});

setLanguage(currentLang);
