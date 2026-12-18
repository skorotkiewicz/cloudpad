import { createWorld } from './world.js';

const $ = id => document.getElementById(id);
const gameKey = 'cloudpad-island-v1';
const shop = [
  ['flowers', 'Wildflower bed', 8, 'leaf'],
  ['ducks', 'Duck family', 20, 'day'],
  ['umbrella', 'Beach parasol', 35, 'heart'],
  ['balloon', 'Hot air balloon', 60, 'star']
];
const fish = [
  ['Bluefin', '#52b9ff', 5], ['Coral tang', '#fa744b', 8], ['Mint koi', '#4ad8ad', 12],
  ['Moonfish', '#b08bfa', 18], ['Sun snapper', '#ffd038', 25]
];
function loadProgress() {
  const defaults = {words:0, coins:0, catches:[], owned:[], equipped:[], claimed:[], visited:false};
  try {
    const saved = JSON.parse(localStorage.getItem(gameKey));
    if (saved && Object.entries(defaults).every(([key,v])=>Array.isArray(v)?
      Array.isArray(saved[key]):typeof saved[key]===typeof v)) return saved;
  } catch { /* The game is also playable without browser storage. */ }
  return defaults;
}
function icon(id) {
  const size = ['coin','xp'].includes(id) ? 40 : 32;
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 ${size} ${size}"><use href="#art-${id}"/></svg>`;
}
function fishArt(i) {
  return `<svg viewBox="0 0 68 46" aria-hidden="true" class="fishArt">
    <path d="M25 14L30 4Q38 3 43 12M33 35L40 42L47 34M21 21Q14 15 4 14L8 24L4 35Q14 34 21 28" fill="#ffb236"/>
    <path d="M15 24Q34 -2 56 15Q61 19 63 26Q44 48 15 24Z" fill="${fish[i][1]}"/>
    <path d="M20 27Q44 34 61 24Q46 46 20 27Z" fill="white" stroke="none" opacity=".8"/>
    <path d="M43 13Q36 23 48 31M37 24Q24 19 26 26Q29 31 37 24" fill="none"/>
    <circle cx="52" cy="21" r="2" fill="currentColor"/>
  </svg>`;
}
export function createGame(prefs, {notify,chime,burst}) {
  const state = loadProgress();
  const panel=$('activity'), dialog=$('adventure');
  let world, storageError=false;
  const xp = () => state.words + state.catches.length*5;
  const level = () => Math.floor(xp()/50)+1;
  const variety = () => new Set(state.catches).size;
  const quests = [
    ['First lines', 'Write 10 words', ()=>state.words, 10, 5, 'book'],
    ['Gone fishing', 'Catch your first fish', ()=>state.catches.length, 1, 8, 'day'],
    ['Home sweet home', 'Buy a decoration', ()=>state.owned.length, 1, 6, 'heart'],
    ['Island tales', 'Write 100 words', ()=>state.words, 100, 25, 'wand'],
    ['Reef explorer', 'Catch 3 different species', variety, 3, 25, 'leaf'],
    ['Master scribe', 'Write 500 words', ()=>state.words, 500, 60, 'xp']
  ];
  const ready = ([,,count,target],i) => count()>=target && !state.claimed.includes(i);
  function update() { world?.update(state.equipped) }
  function paint() {
    $('coins').textContent=state.coins.toLocaleString();
    $('lvl').textContent=`Lv. ${level()}`;
    $('xpText').textContent=`${xp()%50} / 50 XP`;
    $('xpBar').style.setProperty('--percent',`${2*(xp()%50)}%`);
    $('badge').hidden=state.visited && !quests.some(ready);
  }
  function save() {
    paint();
    try { localStorage.setItem(gameKey,JSON.stringify(state)) }
    catch {
      if(!storageError) notify('Island progress can’t be saved on this device.');
      storageError=true;
    }
  }
  function bonus(previous) {
    const gained=level()-previous;
    if (gained>0) {
      state.coins+=gained*10;
      if(prefs.appearance === 'island' && !document.body.classList.contains('focused')) {
        notify(`Level ${level()}! +${gained*10} bonus coins`);
        [0,4,7,12].forEach((n,i)=>setTimeout(()=>chime(n),i*110));
        for(let i=0;i<12;i++) burst(Math.random()*innerWidth,Math.random()*innerHeight*.63);
      }
    }
    save();
    return gained*10;
  }
  function write(delta) {
    if(delta<=0) return;
    const before=level();
    state.words+=delta;
    state.coins+=delta;
    bonus(before);
    if(prefs.appearance === 'island' && !prefs.still) $('balance').animate([{transform:'scale(1.13)'},{transform:'scale(1)'}],{duration:270});
  }
  function show(title,html,mode='') {
    $('activityTitle').textContent=title;
    panel.innerHTML=html;
    dialog.className=mode;
    if(!dialog.open) dialog.showModal();
  }
  function row(symbol,title,caption,button) {
    return `<div class="task">${icon(symbol)}<div><b>${title}</b><small>${caption}</small></div>${button}</div>`;
  }
  function progress() {
    show(`Island level ${level()}`,`<div class="summary">${icon('xp')} ${xp().toLocaleString()} XP ${icon('coin')} ${state.coins.toLocaleString()} coins</div>
      <p>Each word earns 1 XP and 1 coin. Every 50 XP, you level up and earn 10 bonus coins.</p>
      <p>Drag the island to turn it. Visit the lighthouse for quests, shop at the cottage, or fish at the pier.</p>
      <div class="summary">${state.words.toLocaleString()} words · ${state.catches.length} fish caught</div>
      <div class="buttons"><button class="key" id="visitQuests">Quests</button><button class="key primary" id="visitShop">Island shop</button></div>`);
    $('visitQuests').onclick=questBoard;
    $('visitShop').onclick=store;
  }
  function questBoard() {
    state.visited=true;
    save();
    show('Island quests',quests.map(([title,text,count,target,reward,symbol],i)=> {
      const claimed=state.claimed.includes(i), complete=ready(quests[i],i);
      const action=claimed ? '<strong>✓</strong>' : `<button class="key ${complete?'primary':''}" data-claim="${i}" ${complete?'':'disabled'}>${complete?'Claim ':'+'}${reward} ${icon('coin')}</button>`;
      return row(symbol,title,`${text} · ${Math.min(target,count())}/${target}`,action);
    }).join(''));
    for(const button of panel.querySelectorAll('button[data-claim]')) button.onclick=()=>{
      const i=+button.dataset.claim;
      if(!ready(quests[i],i)) return;
      state.claimed.push(i);
      state.coins+=quests[i][4];
      chime(12);
      questBoard();
    };
  }
  function store() {
    show('Island shop',`<div class="summary">${icon('coin')} ${state.coins.toLocaleString()} coins · Earn 1 per word</div>`+shop.map(([id,name,cost,symbol])=>{
      const own=state.owned.includes(id),visible=state.equipped.includes(id);
      const action=own ? visible?'Hide':'Show' : `${cost} ${icon('coin')}`;
      return row(symbol,name,own?visible?'On your island':'In storage':'Island decoration',`<button class="key ${own?'':'primary'}" id="buy-${id}" ${!own&&state.coins<cost?'disabled':''}>${action}</button>`);
    }).join(''));
    for(const [id,,price] of shop) $(`buy-${id}`).onclick=()=>{
      if(!state.owned.includes(id)) {
        if(state.coins<price) return;
        state.coins-=price;
        state.owned.push(id);
      }
      if(state.equipped.includes(id)) state.equipped.splice(state.equipped.indexOf(id),1);
      else state.equipped.push(id);
      chime(9);save();update();store();
    };
  }
  function castMenu(message='',caught=-1) {
    const collection=fish.map((f,i)=>`<span title="${state.catches.includes(i)?f[0]:'Undiscovered'}" class="${state.catches.includes(i)?'':'unknown'}">${fishArt(i)}</span>`).join('');
    show('Fishing pier',`<div class="catch">${caught<0?'':fishArt(caught)}${message||'Stop the float in the green zone to land a fish.'}</div>
      <div class="collection">${collection}</div>
      <div class="row"><b>${variety()} / ${fish.length} species</b><button class="key primary" id="cast">${message?'Cast again':'Cast line'}</button></div>`);
    $('cast').onclick=cast;
    $('cast').focus();
  }
  function cast() {
    const roll=Math.random();
    const i=roll<.34?0:roll<.62?1:roll<.81?2:roll<.93?3:4;
    const [name,,value]=fish[i];
    const size=prefs.still?38:29-i*2.7;
    const start=10+Math.random()*(80-size);
    show('Reel it in!',`<p>Stop in the green zone! Tap Reel or press Space.</p>
      <div id="meter"><div style="left:${start}%;width:${size}%"></div><b id="float"></b></div>
      <button class="key primary" id="reel">Reel</button>`,'fishing');
    world?.fish(true);
    const cursor=$('float');
    const animation=cursor.animate({left:['0%','100%']},{duration:prefs.still?2400:1250-i*115,iterations:Infinity,direction:'alternate'});
    $('reel').focus();
    $('reel').onclick=()=>{
      animation.pause();
      const track=$('meter').getBoundingClientRect();
      const pos=100*(cursor.getBoundingClientRect().left+cursor.offsetWidth/2-track.left)/track.width;
      world?.fish(false);
      if(pos<start || pos>start+size) {
        chime(-4);castMenu('It got away! Try another cast.');return;
      }
      const previous=level();
      state.catches.push(i);state.coins+=value;
      const extra=bonus(previous);
      chime(12);
      castMenu(`${name}! +5 XP · +${value+extra} coins${extra?' (level up!)':''}`,i);
    };
  }
  dialog.onclose=()=>{if(dialog.className==='fishing')world?.fish(false)};
  $('level').onclick=progress;
  $('quests').onclick=questBoard;
  $('shop').onclick=$('balance').onclick=store;
  $('fish').onclick=()=>castMenu();
  paint();
  let tried3D = false;
  function setActive(active) {
    if (active && !tried3D) {
      tried3D = true;
      try {
        world = createWorld($('world'), prefs);
        update();
        $('camera').hidden = false;
        $('closer').onclick = () => world.zoom(.13);
        $('farther').onclick = () => world.zoom(-.13);
        $('resetView').onclick = world.reset;
      } catch {
        $('world').hidden = true;
        notify('WebGL unavailable. Writing and rewards still work.');
      }
    }
    world?.setActive(active);
  }
  return { update, write, setActive };
}
