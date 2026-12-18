import "@fontsource/dm-mono/latin-400.css";
import "@fontsource/fredoka/latin-700.css";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-900.css";
import "./styles.css";
import "./pixel-theme.css";
import "./island-theme.css";
import { initPixelArt, paintPixelSky, drawPixelScenery, drawPixelCat } from "./pixel-art.js";
import { openNotebookStorage, saveNotebookChange } from "./notebook-storage.js";

const $ = id => document.getElementById(id);
const editor = $('textarea');
const filename = $('fileName');
const prefs = {
  sky: 'day', appearance: 'illustrated', typeface: 'mono', fontSize: '0', ruled: true, linenos: true, highlight: true, spell: false,
  sound: false, sparkles: true, companion: true, still: matchMedia('(prefers-reduced-motion: reduce)').matches
};
try {
  const saved = JSON.parse(localStorage.getItem('cloudpad-prefs')) || {};
  // Older settings saved the disabled default even when only the sky changed.
  if (!saved.version) delete saved.linenos;
  Object.assign(prefs, saved);
} catch { /* Settings are optional. */ }

if (!['illustrated', 'pixel', 'island'].includes(prefs.appearance)) prefs.appearance = 'illustrated';
let island, islandLoading;
let pendingIslandWords = 0;

function blankPage(name, order) {
  const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
  return { id, order, name, text: '', goal: 0 };
}
let pages = ['Untitled', 'Ideas', 'Dreams'].map(blankPage);
let active = 0;
let notebookDb;
const saveStates = new Map();
const histories = new WeakMap();
const stickers = ['star', 'heart', 'night', 'leaf', 'day', 'wand'];
function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 32 32"><use href="#art-${name}"/></svg>`;
}
function showTabs() {
  const tabs = $('pages');
  tabs.replaceChildren();
  const start = Math.max(0, active-2);
  for (let i=start; i<start+3; i++) {
    const button = document.createElement('button');
    const sticker = stickers[i%stickers.length];
    button.className = sticker;
    button.innerHTML = icon(sticker);
    button.setAttribute('aria-pressed', active === i);
    button.setAttribute('aria-label', button.title = `${i+1}. ${pages[i].name}`);
    button.onclick = () => active === i ? openNotebook() : switchPage(i);
    tabs.append(button);
  }
  const add = document.createElement('button');
  add.setAttribute('aria-label', add.title = 'Manage pages / add a page');
  add.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg>';
  add.onclick = openNotebook;
  tabs.append(add);
}
function openNotebook() {
  $('pageList').replaceChildren();
  pages.forEach(({ name },i) => {
    const button = document.createElement('button');
    button.innerHTML = icon(stickers[i%stickers.length]);
    button.append(`${i+1}. ${name}`);
    button.setAttribute('aria-pressed', i === active);
    button.onclick = () => switchPage(i);
    $('pageList').append(button);
  });
  $('notebook').showModal();
  $('pageList').children[active].scrollIntoView({block:'nearest'});
}
$('newPage').onclick = () => {
  pages.push(blankPage('Untitled', pages.length));
  switchPage(pages.length - 1, true);
  $('changeTitle').click();
};
function switchPage(index, isNew = false) {
  $('notebook').close();
  rememberCursor();
  histories.set(pages[active], { revisions, revision });
  active = index;
  const page = pages[index];
  editor.value = page.text;
  filename.textContent = page.name;
  const history = histories.get(page);
  revisions = history?.revisions || [snapshot()];
  revision = history?.revision || 0;
  lastEditType = '';
  editor.focus();
  const entry = revisions[revision];
  editor.setSelectionRange(entry.start, entry.end);
  editor.scrollTop = entry.scroll;
  saveChange(isNew ? page : undefined, page.id);
  refresh();
}

// Decorative details use a fixed seed so they stay put as the window resizes.
function decorate() {
  let seed = 7463;
  function random() { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  const colors = ['#fffefa','#ffd358','#fff8db','#ff9eab','#ffa75e'];
  let flowers = '';
  for (let i=0; i<210; i++) {
    const x = random()*1440, y = 732 + random()*183;
    if (y < 740 + Math.sin(x/430)*80) continue;
    const scale = (y-700)*(.001+random()*.0018);
    flowers += `<use href="#daisy" transform="translate(${x} ${y}) scale(${scale})" color="${colors[i%5]}"/>`;
  }
  for (const [x,y,size] of [[15,790,1.1],[61,817,1.55],[116,774,1],[144,854,1.4],[209,834,.85],[273,881,1.22],[1167,896,1.4],[1237,824,1.05],[1300,859,1.5],[1367,784,1.28],[1411,832,1.52],[1102,878,.8]]) {
    const angle = random()*55 - 26;
    const color = colors[Math.floor(random()*4)];
    flowers += `<g transform="translate(${x} ${y}) scale(${size}) rotate(${angle})">
      <path d="M0 97V45Q-25 43 -28 18Q-3 21 0 42V14H3V61Q11 38 35 41Q29 62 3 65V97Z" fill="#9cda6b"/>
      <use href="#daisy" color="${color}"/></g>`;
  }
  $('wildflowers').innerHTML = flowers;
  $('rings').innerHTML = '<i></i>'.repeat(10);
}
decorate();

// Document state and undo.
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden = true, 2400);
}
function updateSaveStatus() {
  const status = $('recordingStatus');
  const failed = !notebookDb || [...saveStates.values()].some(state => state.failed);
  const pending = !failed && saveStates.size > 0;
  status.textContent = failed ? 'Not saved' : pending ? 'Saving…' : 'Saved locally';
  status.classList.toggle('error', failed);
  status.classList.toggle('pending', pending);
  status.parentElement.title = failed ? 'Autosave failed. Use Save to download your page.' : '';
}
async function saveChange(page, activeId) {
  if (!notebookDb) return;
  // Page edits and bookmark selection track their own writes. An older
  // transaction cannot mark a more recent edit as saved.
  const keys = [page?.id, activeId === undefined ? undefined : 'active'].filter(key => key !== undefined);
  const state = { failed: false };
  for (const key of keys) saveStates.set(key, state);
  updateSaveStatus();
  try {
    await saveNotebookChange(notebookDb, { page, activeId });
    for (const key of keys) if (saveStates.get(key) === state) saveStates.delete(key);
  } catch {
    state.failed = true;
  }
  updateSaveStatus();
}
function storeDocument() {
  const page = pages[active];
  Object.assign(page, { text: editor.value, name: filename.textContent });
  saveChange(page);
}
function storePrefs() {
  try { localStorage.setItem('cloudpad-prefs', JSON.stringify({ ...prefs, version: 2 })) }
  catch { notify('Settings will reset when you leave this page.') }
}
function snapshot() {
  return { text: editor.value, name: filename.textContent, start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop };
}
let revisions = [snapshot()];
let revision = 0;
let lastEditTime = 0;
let lastEditType = '';
let stats;
function rememberCursor() {
  const current = revisions[revision];
  if (editor.value === current.text) {
    current.start = editor.selectionStart;
    current.end = editor.selectionEnd;
    current.scroll = editor.scrollTop;
  }
}
function record(type) {
  const current = snapshot();
  const prev = revisions[revision];
  if (current.text === prev.text && current.name === prev.name) return;
  const now = Date.now();
  // Coalesce continuous typing, but not pastes, replacements or commands.
  const group = type && type === lastEditType && now-lastEditTime < 650 &&
    prev.start === prev.end && current.end === prev.end + current.text.length - prev.text.length;
  if (!group) revision++;
  revisions.splice(revision, revisions.length, current);
  if (revisions.length > Math.max(3,Math.min(100, 8000000 / Math.max(1,current.text.length)))) {
    revisions.shift(); revision--;
  }
  lastEditTime = now;
  lastEditType = type;
  const goal = pages[active].goal;
  const belowGoal = stats.words < goal;
  storeDocument();
  refresh();
  if (belowGoal && stats.words >= goal) celebrate();
}
function restore(step) {
  const entry = revisions[revision+step];
  if (!entry) return;
  rememberCursor();
  revision += step;
  lastEditType = '';
  editor.value = entry.text;
  filename.textContent = entry.name;
  editor.focus();
  editor.setSelectionRange(entry.start, entry.end);
  editor.scrollTop = entry.scroll;
  storeDocument();
  refresh();
}
function replace(text, start = 0, end = editor.value.length, select = false) {
  rememberCursor();
  editor.focus();
  editor.setRangeText(text,start,end,select ? 'select' : 'end');
  record();
  const cursor = caretPosition();
  if (cursor.y < 0 || cursor.y > editor.clientHeight-cursor.height) {
    editor.scrollTop += cursor.y-editor.clientHeight/2;
  }
}
function insert(text) { replace(text, editor.selectionStart, editor.selectionEnd) }
function refresh() {
  const text = editor.value;
  stats = {
    words: text.match(/\S+/gu)?.length || 0,
    chars: [...text].length,
    lines: text.split('\n').length
  };
  $('wordCount').textContent = stats.words.toLocaleString();
  $('wordUnit').textContent = stats.words === 1 ? 'word' : 'words';
  $('charCount').textContent = stats.chars.toLocaleString();
  $('charUnit').textContent = stats.chars === 1 ? 'character' : 'characters';
  $('undo').disabled = revision === 0;
  $('redo').disabled = revision === revisions.length-1;
  updatePosition();
  renderHighlights();
  layoutNumbers();
  syncScroll();
  updateGoal();
  if ($('pages').dataset.active !== String(active)) {
    $('pages').dataset.active = active;
    showTabs();
  }
  const tab = $('pages').querySelector('[aria-pressed=true]');
  tab.setAttribute('aria-label', tab.title = `${active+1}. ${filename.textContent}`);
}
function updatePosition() {
  const index = editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd;
  const before = editor.value.slice(0,index);
  const column = [...before.slice(before.lastIndexOf('\n')+1)].length+1;
  $('lineCol').textContent = `Ln ${before.split('\n').length}, Col ${column}`;
}
function showStats() {
  const info = [
    [stats.words,'Words'], [stats.chars,'Characters'], [stats.lines,'Lines'],
    [[...editor.value.replace(/\s/gu,'')].length,'Non-space characters'],
    [Math.ceil(stats.words/200)+' min','Reading time'], [Math.ceil(stats.words/130)+' min','Speaking time']
  ];
  $('statsList').innerHTML = info.map(([value,label]) => `<div><strong>${value.toLocaleString()}</strong>${label}</div>`).join('');
  $('stats').showModal();
}

// Measure soft wraps with the same font and usable width as the textarea.
const sheet = $('sheet'), mirror = $('mirror');
function measureWritingWidth() {
  const style = getComputedStyle(editor);
  const width = editor.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  sheet.style.setProperty('--writing-width', `${width}px`);
}
// Original Living Textarea rules, matched once against the source rather than
// repeatedly replacing text in generated markup.
const highlights = $('highlights');
const classicRules = [
  ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
  ['string', /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/],
  ['keyword', /\b(?:const|let|var|function|return|if|else|for|while|class|import|export|from|async|await|try|catch|finally|new|this|super|extends|implements|interface|type|enum|public|private|protected|static|abstract|default|switch|case|break|continue|do|in|of|instanceof|typeof|void|delete|yield|true|false|null|undefined)\b/],
  ['number', /\b\d+\.?\d*\b/],
  ['function', /\b[a-zA-Z_$][\w$]*(?=\s*\()/],
  ['bracket', /[{}()[\]]/],
  ['operator', /[=+\-*/%<>!&|^~?:]/]
];
const classicTokens = new RegExp(classicRules.map(([kind, pattern]) => `(?<${kind}>${pattern.source})`).join('|'), 'g');
let paintedText;
function renderHighlights() {
  const text = editor.value;
  if (!prefs.highlight || !text || text.length > 150000) {
    sheet.classList.remove('highlighted');
    return;
  }
  if (text !== paintedText) {
    const nodes = document.createDocumentFragment();
    let last = 0;
    for (const token of text.matchAll(classicTokens)) {
      const { groups, index } = token;
      if (index > last) nodes.append(text.slice(last, index));
      const span = document.createElement('span');
      span.className = 'token ' + classicRules.find(([kind]) => groups[kind] !== undefined)[0];
      span.textContent = token[0];
      nodes.append(span);
      last = index + token[0].length;
    }
    nodes.append(text.slice(last));
    highlights.replaceChildren(nodes);
    highlights.toggleAttribute('data-trailing-newline', text.endsWith('\n'));
    paintedText = text;
  }
  sheet.classList.add('highlighted');
}
editor.addEventListener('compositionstart', () => sheet.classList.add('composing'));
editor.addEventListener('compositionend', () => sheet.classList.remove('composing'));

function caretPosition() {
  measureWritingWidth();
  const range = document.createRange();
  mirror.textContent = editor.value + '\u200b';
  range.setStart(mirror.firstChild,editor.selectionEnd);
  range.collapse(true);
  const rect = range.getBoundingClientRect();
  const bounds = editor.getBoundingClientRect();
  return { x:rect.left, y:rect.top-bounds.top-editor.scrollTop, height:rect.height };
}
function layoutNumbers() {
  const numbers = $('numbers');
  measureWritingWidth();
  numbers.replaceChildren();
  if (!prefs.linenos) return;
  const lines = editor.value.split('\n');
  const fragment = document.createDocumentFragment();
  for (const text of lines) {
    const line = document.createElement('div');
    line.textContent = text || '\u200b';
    fragment.append(line);
  }
  mirror.replaceChildren(fragment);
  let i = 0;
  for (const line of mirror.children) {
    const number = document.createElement('span');
    number.textContent = ++i;
    number.style.top = line.offsetTop+'px';
    fragment.append(number);
  }
  numbers.append(fragment);
}
function syncScroll() {
  $('sheet').style.setProperty('--scroll',editor.scrollTop+'px');
  $('numbers').style.transform = `translateY(${-editor.scrollTop}px)`;
}
editor.addEventListener('scroll',syncScroll);
document.addEventListener('selectionchange', () => {
  if (document.activeElement === editor) updatePosition();
});
editor.addEventListener('beforeinput', event => {
  if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
    event.preventDefault();
    restore(event.inputType === 'historyUndo' ? -1 : 1);
  } else {
    if (revisions[revision].end !== editor.selectionEnd) lastEditType = '';
    rememberCursor();
  }
});
editor.addEventListener('input', event => {
  const previousWords = stats.words;
  const type = event.inputType;
  record(['insertText','deleteContentBackward','insertCompositionText'].includes(type) ? type : null);
  const addedWords = stats.words - previousWords;
  if (prefs.appearance === 'island' && addedWords > 0) {
    if (island) island.write(addedWords);
    else pendingIslandWords += addedWords;
  }
  if (!event.isComposing && type !== 'insertFromPaste') reactToTyping(event.data);
});
$('undo').onclick = () => restore(-1);
$('redo').onclick = () => restore(1);
$('counts').onclick = $('btnStats').onclick = showStats;

// A quiet chime, a little stardust and a cat who keeps up with the keyboard.
let audio;
function chime(note) {
  if (!prefs.sound) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator(), gain = audio.createGain();
    const time = audio.currentTime;
    osc.frequency.value = 261.63 * 2**(note/12);
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(.045,time+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,time+.22);
    osc.connect(gain).connect(audio.destination);
    osc.start(time); osc.stop(time+.23);
  } catch {
    prefs.sound = false;
    paintSound();
    notify('Typing sounds are unavailable in this browser.');
  }
}
function paintSound() {
  $('sound').setAttribute('aria-pressed', prefs.sound);
  $('sound').title = `Typing sounds: ${prefs.sound?'on':'off'}`;
  $('sound').innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="${prefs.sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M17 10l5 5m0-5-5 5'}"/></svg>`;
}
$('sound').onclick = () => {
  prefs.sound = !prefs.sound;
  paintSound(); chime(7); storePrefs();
};
function burst(x,y,heart=false) {
  if (prefs.still) return;
  for(let i=0;i<3;i++) {
    const particle = document.createElement('span');
    const color = ['#ffb438','#fd8897','#78c5ef'][i];
    particle.className = 'particle';
    particle.textContent = heart ? '♥' : '✦';
    particle.style.cssText = `left:${x}px;top:${y}px;color:${heart?'#ff648b':color};font-size:${heart?24:16}px`;
    document.body.append(particle);
    const dx = (i-1)*(heart?36:20)+Math.random()*10;
    const animation = particle.animate([
      {opacity:1,transform:'scale(.4)'},
      {opacity:1,transform:`translate(${dx*.7}px,-${heart?25:14}px) scale(1)`},
      {opacity:0,transform:`translate(${dx}px,-${(heart?65:34)+Math.random()*12}px) scale(.5)`}
    ],{duration:heart?950:530,easing:'ease-out'});
    animation.onfinish = () => particle.remove();
  }
}
let sleepTimer, pixelPaw = false;
function wakeCat() {
  clearTimeout(sleepTimer);
  $('cat').classList.add('awake');
  if (prefs.appearance === 'pixel') {
    pixelPaw = !pixelPaw;
    drawPixelCat(true, pixelPaw, pixelPaw);
  }
  sleepTimer = setTimeout(() => {
    $('cat').classList.remove('awake');
    if (prefs.appearance === 'pixel') drawPixelCat();
  }, 1800);
}
$('cat').onclick = () => {
  if (!prefs.still) wakeCat();
  else notify('Mochi says meow!');
  const bounds = $('cat').getBoundingClientRect();
  burst(bounds.left+bounds.width*.25,bounds.top,true);
  chime(12); setTimeout(() => chime(16),110);
};
function reactToTyping(data) {
  if (document.body.classList.contains('focused')) return;
  chime([0,2,4,7,9,12][(data?.codePointAt(0) || 0)%6]);
  if (prefs.still) return;
  if (prefs.companion) wakeCat();
  if (prefs.sparkles && data && editor.value.length < 50000) {
    const cursor = caretPosition();
    if (cursor.y>=0 && cursor.y<=editor.clientHeight) burst(cursor.x,editor.getBoundingClientRect().top+cursor.y);
  }
}

// Appearance and dialogs.
const scenes = ['day','dusk','night'];
const root = document.documentElement;
let pixelArtReady = false;
const skyMenu = $('skyMenu');
function toggleMenu(show) {
  skyMenu.hidden = !show;
  $('btnTheme').setAttribute('aria-expanded',show);
}
function setScene(scene) {
  if (!scenes.includes(scene)) scene = 'day';
  root.dataset.sky = prefs.sky = scene;
  for (const option of skyMenu.children) {
    const active = option.dataset.scene === scene;
    option.setAttribute('aria-pressed', active);
    if (active) $('sceneLabel').textContent = option.textContent;
  }
  $('sceneIcon').setAttribute('href', '#art-'+scene);
  if (root.dataset.look === 'pixel') paintPixelSky(scene);
  if (root.dataset.look === 'island') island?.update();
  toggleMenu(false);
}
$('btnTheme').onclick = () => toggleMenu(skyMenu.hidden);
for (const option of skyMenu.children) {
  option.onclick = () => { setScene(option.dataset.scene); storePrefs(); $('btnTheme').focus() };
}
document.addEventListener('click',event => {
  if (!event.target.closest('#skyMenu,#btnTheme')) toggleMenu(false);
});
function cycleScene() {
  setScene(scenes[(scenes.indexOf(prefs.sky)+1)%scenes.length]);
  storePrefs();
}
function syncIsland() {
  const selected = root.dataset.look === 'island';
  const visible = selected && !$('prefs').open && !document.body.classList.contains('focused');
  island?.setActive(visible);
  if (!selected || island || islandLoading) return;
  islandLoading = import('./game.js').then(({ createGame }) => {
    island = createGame(prefs, { notify, chime, burst });
    syncIsland();
    island.write(pendingIslandWords);
    pendingIslandWords = 0;
  }).catch(() => {
    if (root.dataset.look === 'island') notify('Could not load Writing Island. Your notebook still works.');
  }).finally(() => { islandLoading = null; });
}
function applyAppearance() {
  if (root.dataset.look === prefs.appearance) return;
  if (prefs.appearance === 'pixel') {
    if (!pixelArtReady) {
      initPixelArt();
      pixelArtReady = true;
    }
    paintPixelSky(prefs.sky);
    drawPixelCat($('cat').classList.contains('awake'), pixelPaw, pixelPaw);
  }
  root.dataset.look = prefs.appearance;
  editor.placeholder = prefs.appearance === 'island' ? 'Start writing to earn XP and coins…' : 'Start writing...';
  syncIsland();
}
function applyPrefs() {
  applyAppearance();
  document.body.classList.toggle('still',prefs.still);
  if (prefs.appearance === 'island') island?.update();
  $('sheet').classList.toggle('numbered',prefs.linenos);
  $('shell').classList.toggle('plain',!prefs.ruled);
  editor.spellcheck = prefs.spell;
  $('cat').hidden = !prefs.companion;
  const style = $('sheet').style;
  style.setProperty('--write', {mono:'var(--mono)',round:'var(--ui)',serif:'Georgia, serif'}[prefs.typeface]);
  style.setProperty('--size', +prefs.fontSize ? prefs.fontSize+'px' : '');
  style.setProperty('--line', +prefs.fontSize ? (+prefs.fontSize+20)+'px' : '');
  renderHighlights();
  layoutNumbers();
}
for (const input of $('prefs').querySelectorAll('input,select')) {
  const prop = input.type === 'checkbox' ? 'checked' : 'value';
  input[prop] = prefs[input.id];
  input.onchange = () => { prefs[input.id] = input[prop]; applyPrefs(); storePrefs() };
}
$('settings').onclick = () => {
  $('prefs').showModal();
  syncIsland();
};
$('prefs').addEventListener('close', syncIsland);
function toggleFocus() {
  document.body.classList.toggle('focused');
  syncIsland();
  editor.focus();
  layoutNumbers();
}
$('btnFocus').onclick = $('exitFocus').onclick = toggleFocus;
for (const dialog of document.querySelectorAll('dialog')) {
  const close = document.createElement('button');
  close.className = 'close';
  close.setAttribute('aria-label','Close');
  close.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg>';
  close.onclick = () => dialog.close();
  dialog.querySelector('.dialogTitle').append(close);
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close();
  };
}

// Document actions.
const titleInput = $('titleInput');
$('changeTitle').onclick = () => {
  titleInput.value = filename.textContent;
  $('changeTitle').hidden = true;
  titleInput.hidden = false;
  titleInput.select();
};
titleInput.onblur = () => {
  titleInput.hidden = true;
  $('changeTitle').hidden = false;
  filename.textContent = titleInput.value.trim() || 'Untitled';
  record();
};
titleInput.onkeydown = event => {
  if (event.key === 'Escape') titleInput.value = filename.textContent;
  if (['Enter','Escape'].includes(event.key)) {
    event.preventDefault();
    editor.focus();
  }
};
function download(html = false) {
  let content = editor.value;
  let name = filename.textContent.replace(/[\\/:*?"<>|]/g,'-');
  if (html) {
    const pre = document.createElement('pre');
    pre.textContent = content;
    content = `<!doctype html><meta charset="utf-8"><title>Cloudpad export</title><style>body{background:#fffefa;color:#25304c;max-width:760px;margin:3rem auto;padding:0 20px}pre{font:18px/1.8 monospace;white-space:pre-wrap;overflow-wrap:anywhere}</style>${pre.outerHTML}`;
    name = name.replace(/\.[^.]+$/,'')+'.html';
  } else if (!/\.[\w-]+$/.test(name)) name += '.txt';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content],{type:html?'text/html;charset=utf-8':'text/plain;charset=utf-8'}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
  notify(`Downloaded ${name}`);
}
$('btnSave').onclick = () => download();
$('btnLoad').onclick = () => $('fileInput').click();
$('fileInput').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const text = await file.text();
    rememberCursor();
    editor.value = text;
    filename.textContent = file.name.replace(/\.txt$/i,'') || 'Untitled';
    editor.setSelectionRange(0,0);
    editor.scrollTop = 0;
    editor.focus();
    record();
    notify('Opened file. Undo to return to your last draft.');
  } catch { notify('Could not open that file.') }
};
$('btnClear').onclick = () => {
  if (!editor.value) return notify('Already a blank page!');
  $('clearBox').showModal();
};
$('cancelClear').onclick = () => $('clearBox').close();
$('acceptClear').onclick = () => {
  $('clearBox').close();
  replace('');
  notify('Cleared. Undo to restore.');
};
$('copy').onclick = async () => {
  if (!editor.value) return notify('Nothing to copy yet.');
  const text = editor.value.substring(editor.selectionStart,editor.selectionEnd) || editor.value;
  try {
    await navigator.clipboard.writeText(text);
    notify('Copied to clipboard');
  } catch {
    const {start,end} = snapshot();
    editor.focus();
    if (start === end) editor.select();
    if (document.execCommand('copy')) {
      editor.setSelectionRange(start,end);
      notify('Copied to clipboard');
    } else notify('Copy the selected text with your keyboard.');
  }
};
function speak() {
  if (!('speechSynthesis' in window)) return notify('Speech is unavailable in this browser.');
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return }
  if (!editor.value) return notify('Write something first.');
  const utterance = new SpeechSynthesisUtterance(editor.value);
  utterance.onerror = event => {
    if (!['canceled','interrupted'].includes(event.error)) notify('Speech is unavailable.');
  };
  speechSynthesis.speak(utterance);
  notify('Reading aloud. Press Esc to stop.');
}
function transform(fn) {
  return () => {
    if (!editor.value) return notify('Write something first.');
    const {text,start,end} = snapshot();
    if (start === end) replace(fn(text));
    else replace(fn(text.slice(start,end)),start,end,true);
  };
}
function shuffle(text) {
  const lines = text.split('\n');
  for (let i=lines.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [lines[i],lines[j]] = [lines[j],lines[i]];
  }
  return lines.join('\n');
}
// Word goals are local to the page. A flower opens at each fifth of the goal.
function updateGoal() {
  const goal = pages[active].goal;
  const percent = goal ? Math.min(100, 100*stats.words/goal) : 0;
  $('progress').textContent = goal ? `${Math.floor(percent)}% of ${goal}` : 'Set goal';
  $('goal').style.setProperty('--progress', percent+'%');
  $('goal').classList.toggle('achieved', percent === 100);
}
$('goal').onclick = () => {
  const { goal } = pages[active];
  $('target').value = goal || 250;
  $('removeGoal').hidden = !goal;
  $('goalText').textContent = !goal ? 'Set a goal and watch a flower bloom every 20%.' :
    stats.words >= goal ? `In full bloom! ${stats.words} words written.` : `${stats.words} of ${goal} words · ${goal-stats.words} to go`;
  const count = goal ? Math.floor(5*stats.words/goal) : 0;
  $('garden').innerHTML = ['#ff829b','#ffce5c','#b9a2ff','#ff997b','#78baff'].map((color,i) =>
    i < count ? `<svg viewBox="-23 -23 46 46" style="color:${color}"><use href="#daisy"/></svg>` : icon('leaf')).join('');
  $('goalBox').showModal();
};
function setGoal(value) {
  pages[active].goal = value;
  $('goalBox').close();
  storeDocument();
  refresh();
  editor.focus();
}
$('goalForm').onsubmit = event => { event.preventDefault(); setGoal($('target').valueAsNumber) };
$('removeGoal').onclick = () => setGoal(0);
function celebrate() {
  notify('In full bloom! Word goal reached.');
  if (prefs.still || document.body.classList.contains('focused')) return;
  for (let i=0; i<16; i++) burst(Math.random()*innerWidth, Math.random()*innerHeight, i%4 === 0);
  [0,4,7,12].forEach((note,i) => setTimeout(()=>chime(note), i*100));
}

const prompts = {
  Fantasy: [
    ['A tiny door opened','The forest started singing','My cat spoke for the first time','The sky turned to ink'],
    ['at the edge of the map.','on the day gravity stopped.','just as the clocks struck thirteen.','inside a snow globe.']
  ],
  Mystery: [
    ['There was a key','I discovered a picture of myself','Someone had hidden a clock','We found a handwritten confession'],
    ['beneath the floorboards.','in the last carriage of the midnight train.','under a false name.','inside a sealed jar.']
  ],
  'Sci-fi': [
    ['The robots fell silent','Our spaceship changed course','Nobody slept','The last human woke up'],
    ['when the moon cracked.','on the first day of our second century.','when Earth called back.','as the twin suns rose.']
  ],
  Journal: [
    ['What surprised you','What made you laugh','What would you have done differently','When did you feel most alive'],
    ['today?','last summer?','this week?','on your last trip?']
  ]
};
function shufflePrompt() {
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const [starts,ends] = prompts[$('genre').value];
  const previous = $('prompt').textContent;
  $('prompt').textContent = `${pick(starts.filter(s=>!previous.startsWith(s)))} ${pick(ends)}`;
}
function promptStory() {
  shufflePrompt();
  $('story').showModal();
}
$('genre').onchange = $('shuffle').onclick = shufflePrompt;
$('inspire').onclick = promptStory;
$('usePrompt').onclick = () => {
  $('story').close();
  insert($('prompt').textContent+' ');
  reactToTyping('!');
};

// The palette and keyboard bindings share a command list.
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const shortcut = key => isMac ? key.replace('Ctrl','⌘') : key;
$('shortcut').textContent = shortcut('Ctrl K');
const commands = [
  ['Story spark',promptStory,'Ctrl+Shift+P','insert a story starter random prompt'],
  ['Grow a word garden', $('goal').onclick,'','word goal target'],
  ['Notebook pages',openNotebook,'','new page switch tab'],
  ['Save to file', $('btnSave').onclick, 'Ctrl+S'],
  ['Open file', $('btnLoad').onclick, 'Ctrl+O', 'load'],
  ['Writing stats',showStats,'Ctrl+Shift+S','statistics word count'],
  ['Toggle focus mode',toggleFocus,'F11','zen'],
  ['Change sky',cycleScene,'Ctrl+Shift+T','theme daylight sunset moonlight light dark'],
  ['Settings', $('settings').onclick,'','font line numbers appearance illustrated pixel classic writing island 3d'],
  ['Read aloud / stop',speak,'','speech'],
  ['Convert to UPPERCASE',transform(text => text.toUpperCase())],
  ['Convert to lowercase',transform(text => text.toLowerCase())],
  ['Convert to Title Case',transform(text => text.toLowerCase().replace(/(^|\s)\p{L}/gu, part => part.toUpperCase()))],
  ['Reverse text',transform(text => [...text].reverse().join(''))],
  ['Shuffle lines',transform(shuffle)],
  ['Sort lines',transform(text => text.split('\n').sort((a,b) => a.localeCompare(b)).join('\n'))],
  ['Remove duplicate lines',transform(text => [...new Set(text.split('\n'))].join('\n'))],
  ['Trim whitespace',transform(text => text.split('\n').map(line => line.trim()).join('\n'))],
  ['Add line numbers to text',transform(text => text.split('\n').map((line,i,lines) => `${String(i+1).padStart(String(lines.length).length,'0')}. ${line}`).join('\n'))],
  ['Insert timestamp',() => insert(new Date().toISOString().replace('T',' ').slice(0,19))],
  ['Insert Lorem Ipsum',() => insert('Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.')],
  ['Export as HTML',() => download(true)],
  ['Clear text', $('btnClear').onclick,'Ctrl+Shift+X']
];
const cmdInput = $('cmdInput'), cmdList = $('cmdList');
let selected = 0;
function renderCommands() {
  const query = cmdInput.value.trim().toLowerCase();
  cmdList.replaceChildren();
  selected = 0;
  commands.forEach(([label,action,keys='',aliases=''],i) => {
    if (!`${label} ${keys} ${aliases}`.toLowerCase().includes(query)) return;
    const option = document.createElement('button');
    option.id = 'command'+i;
    option.tabIndex = -1;
    option.setAttribute('role','option');
    option.textContent = label;
    if (keys) {
      const key = document.createElement('kbd');
      key.textContent = shortcut(keys);
      option.append(key);
    }
    option.onclick = () => {
      $('cmdPalette').close();
      editor.focus();
      action();
    };
    cmdList.append(option);
  });
  if (!cmdList.children.length) {
    cmdInput.removeAttribute('aria-activedescendant');
    cmdList.textContent = 'No matching commands.';
  } else highlightCommand();
}
function highlightCommand() {
  for(const [i,item] of Array.from(cmdList.children).entries()) {
    item.setAttribute('aria-selected',i === selected);
    if (i === selected) {
      item.scrollIntoView({block:'nearest'});
      cmdInput.setAttribute('aria-activedescendant',item.id);
    }
  }
}
$('btnCmd').onclick = () => {
  cmdInput.value = '';
  $('cmdPalette').showModal();
  renderCommands();
  cmdInput.focus();
};
cmdInput.oninput = renderCommands;
cmdInput.onkeydown = event => {
  const count = cmdList.children.length;
  if (!count) return;
  if (['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault();
    selected = (selected + (event.key==='ArrowDown'?1:-1) + count)%count;
    highlightCommand();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    cmdList.children[selected].click();
  }
};
let tabEscaped = false;
document.addEventListener('keydown',event => {
  if (editor.closest('main').inert || event.isComposing || event.target === titleInput || document.querySelector('dialog[open]')) return;
  const key = event.key.toUpperCase();
  const ctrl = event.ctrlKey || event.metaKey;
  if (key === 'ESCAPE') {
    if (!skyMenu.hidden) { toggleMenu(false); $('btnTheme').focus() }
    else if (window.speechSynthesis?.speaking) speechSynthesis.cancel();
    else if (document.body.classList.contains('focused')) toggleFocus();
    else tabEscaped = true;
    return;
  }
  const allowTab = tabEscaped;
  tabEscaped = false;
  if ((ctrl || key === 'F11') && !event.altKey) {
    const chord = (ctrl?'Ctrl+':'')+(event.shiftKey?'Shift+':'')+key;
    const action = commands.find(command => command[2] === chord)?.[1];
    if (action) { event.preventDefault(); action() }
    else if (chord === 'Ctrl+K') { event.preventDefault(); $('btnCmd').click() }
    else if (['Ctrl+Z','Ctrl+Shift+Z','Ctrl+Y'].includes(chord)) {
      event.preventDefault();
      restore(chord==='Ctrl+Z' ? -1 : 1);
    }
    return;
  }
  if (event.target !== editor) return;
  if (key === 'TAB' && !event.shiftKey && !allowTab) {
    event.preventDefault();
    insert('  ');
  }
  if (key === 'ENTER') {
    const line = editor.value.slice(0,editor.selectionStart).split('\n').pop();
    const indent = line.match(/^[ \t]+/);
    if (indent) { event.preventDefault(); insert('\n'+indent[0]) }
  }
});

let resizeFrame;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    if (prefs.appearance === 'pixel') drawPixelScenery(prefs.sky);
    layoutNumbers();
  });
});
async function startNotebook() {
  setScene(prefs.sky);
  paintSound();
  applyPrefs();
  try {
    const saved = await openNotebookStorage(pages);
    notebookDb = saved.db;
    pages = saved.pages;
    active = Math.max(0, pages.findIndex(page => page.id === saved.activeId));
  } catch {
    notify('Could not open browser storage. Use Save to download any new writing.');
  }
  editor.value = pages[active].text;
  filename.textContent = pages[active].name;
  revisions = [snapshot()];
  updateSaveStatus();
  refresh();
  editor.closest('main').inert = false;
  if (matchMedia('(pointer:fine)').matches && document.activeElement === document.body) {
    editor.focus({ preventScroll: true });
  }
}
// Re-measure wrapped lines when a bundled font finishes loading, including after a typeface change.
document.fonts.addEventListener('loadingdone', layoutNumbers);
startNotebook();
