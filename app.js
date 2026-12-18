const $ = id => document.getElementById(id);
const editor = $('textarea');
const filename = $('fileName');
const draftKey = 'cloudpad-draft';
const prefs = {
  sky: 'day', typeface: 'mono', fontSize: '0', ruled: true, linenos: true, highlight: true, spell: false,
  sound: false, sparkles: true, companion: true, still: matchMedia('(prefers-reduced-motion: reduce)').matches
};
try {
  const saved = JSON.parse(localStorage.getItem('cloudpad-prefs')) || {};
  // Older settings saved the disabled default even when only the sky changed.
  if (!saved.version) delete saved.linenos;
  Object.assign(prefs, saved);
} catch { /* Settings are optional. */ }

let draftSaved = true;
try {
  const stored = localStorage.getItem(draftKey);
  // Only fall back for an unmigrated draft. A saved empty string is intentional.
  const draft = stored === null
    ? { text: localStorage.getItem('living-textarea-content'), name: localStorage.getItem('cloudpad-name') }
    : JSON.parse(stored);
  editor.value = draft?.text ?? '';
  filename.textContent = draft?.name || 'Untitled';
} catch { draftSaved = false; }

// Small sprites share a palette. Each character paints one pixel.
const palette = {
  '#':'#252d48', w:'#fffef7', b:'#b7d1f6', B:'#7797d9', c:'#68c6ff',
  o:'#ff9950', O:'#d8653d', y:'#ffdb54', Y:'#fff29c', p:'#ff93a3',
  r:'#f4657c', R:'#ba4764', l:'#c7a6fd', L:'#9872dd', g:'#60dcab', G:'#31ab8b'
};
const sprites = {
  file: [
    '..########......','..#wwwwww##.....','..#wwwwww#b#....','..#wwwwww#bb#...',
    '..#wwwwww#bbb#..','..#wwwwww#####..','..#wwwwwwwwwb#..','..#wwBBBBBwwb#..',
    '..#wwwwwwwwwb#..','..#wwBBBBBBwb#..','..#wwwwwwwwwb#..','..#wwBBBBwwwb#..',
    '..#wwwwwwwwwb#..','..#wwwwwwwwwb#..','..#bbbbbbbbbb#..','..############..'
  ],
  save: [
    '.############...','#l#wwwwwwww#l#..','#l#wBBwwwww#ll#.','#l#wBBwwwww#llL#',
    '#l#wBBwwwww#llL#','#l#bbbbbbbb#llL#','#ll########lllL#','#lllllllllllllL#',
    '#l############L#','#l#wwwwwwwwww#L#','#l#wwbbbbbbww#L#','#l#wwwwwwwwww#L#',
    '#l#wwbbbbbbww#L#','#l#wwwwwwwwww#L#','#L#bbbbbbbbbb#L#','.##############.'
  ],
  folder: [
    '................','.######.........','#YYYYyy#........','#yyyyyyy#######.',
    '#yoooooooooooo#.', '#yo############.','#y#wwwwwwwwwww#.','#y##############',
    '##YYYYYYYYYYYYy#','#Yyyyyyyyyyyyyy#','#Yyyyyyyyyyyyyy#','#Yyyyyyyyyyyyyo#',
    '#yyyyyyyyyyyyoo#','#yooooooooooooo#','.##############.','................'
  ],
  trash: [
    '......####......','.....#pppp#.....','..############..','.#pwwppppppppr#.',
    '.#rrrrrrrrrrrr#.','..############..','...#pppppppr#...','...#pw#pp#pr#...',
    '...#pw#pp#pr#...','...#pw#pp#pr#...','...#pw#pp#pr#...','...#pw#pp#pr#...',
    '...#pppppppr#...','...#prrrrrrr#...','....########....','................'
  ],
  stats: [
    '................','......####......','.....#gggg#.....','.....#gYgg#.....',
    '.....#gYgg#.###.','.....#gYgg##bbb#','.....#gggg##bwc#','.###.#gggg##bwc#',
    '#yyy##gggg##ccc#','#yYy##gggg##ccc#','#yYy##gggg##ccc#','#yyy##gggg##ccc#',
    '#yyy##gggg##ccc#','#ooo##GGGG##BBB#','################','................'
  ],
  wand: [
    '....y...........','...yYy.....##...','....y.....#ww#..','.........#wwww#.',
    '........#llww#..','..y....#llLl#...','.yYy..#llLL#....','..y..#llLL#..y..',
    '....#llLL#..yYy.','...#llLL#....y..','..#llLL#........','.#llLL#.........',
    '#llLL#.....y....','#lLL#.....yYy...','.#L#.......y....','..#.............'
  ],
  day: [
    '.......##.......','..#....##....#..','.##..........##.','...#.######.#...',
    '....#YYYYyy#....','...#YYyyyyyo#...','...#Yyyyyyyo#...','##.#Yyyyyyyo#.##',
    '##.#yyyyyyyo#.##','...#yyyyyyyo#...','...#yyyyyyoo#...','....#oooooo#....',
    '...#.######.#...','.##..........##.','..#....##....#..','.......##.......'
  ],
  dusk: [
    '.......##.......','..#....##....#..','...#........#...','......####......',
    '....##yyyy##....','...#yyyyyyyo#...','..#yyooyooooo#..','..#oooooooooo#..',
    '..#orrrrrrrro#..','################','..cccccccccccc..','....cccccccc....',
    '.BBBBBBBBBBBBBB.','.....BBBBBB.....','...LLLLLLLLLL...','................'
  ],
  night: [
    '.....####.......','...##yy#........','..#yYy#.....Y...','..#yYy#....YYY..',
    '.#yYyy#.....Y...','.#yYyy#.........','.#yYyyy#........','.#yyyyyy#.......',
    '.#yyyyyyy##...##','..#yyyyyyyy###y#','..#yyyyyyyyyyyo#','...#yyyyyyyyyo#.',
    '....##yyyyyoo#..','......#oooo##...','.......####.....','................'
  ],
  heart: ['.##.##.','#pp#rr#','#pwprr#','#pprrr#','.#rrr#.','..#r#..','...#...'],
  star: ['..y..','..y..','yyYyy','..y..','..y..'],
  logo: [
    '...........######.......y..','.........##wwwwww##....yYy.',
    '........#wwwwwwwwww#....y..','.......#wwwwwwwwwwww#......',
    '......#wwwwwwwwwwwwww#.....','....##wwwwwwwwwwwwwww#.....',
    '...#wwwwwwwwwwwwwwwwww##...','..#wwwwwwwwwwwwwwwwwwwww#..',
    '.#wwwwwwwwwwwwwwwwwwwwwww#.','.#wwwww##wwwwwwwww##wwwww#.',
    '#wwwwww##wwwwwwwww##wwwwww#','#wwwwww##wwwwwwwww##wwwwww#',
    '#wwwwppwww#wwwww#wwwppwwww#','#bwwppppwww#####wwwppppwwb#',
    '.#bwwwwwwwwwwwwwwwwwwwwwb#.','.#bbwwwwwwwwwwwwwwwwwwwbb#.',
    '..##bbbbbbbbbbbbbbbbbbb##..','....###################....'
  ],
  balloon: [
    '.........######.........','......###YYYYyy###......','.....#rr#YwwwYy#rr#.....',
    '....#pp#YYwwwYYy#pr#....','...#pp#YYYwwwwwYy#pr#...','..#ppp#YYwwwwwwYy#prr#..',
    '..#pp#YYwwwwwwwwYy#rr#..','.#ppr#YYwwwwwwwwYy#rrR#.','.#prr#YwwwwwwwwwYy#rrR#.',
    '.#rrr#YwwwwwwwwwYy#rrR#.','.#rrr#YwwwwwwwwwYy#rrR#.','.#rrr#YYwwwwwwwYYy#rrR#.',
    '.#rrr#YYwwwwwwYYyy#rRR#.','.#rrR#YYYwwwwYYYyy#rRR#.','..#rRR#YYYYYYYYyy#rrR#..',
    '..#rRR#yYYYYYYyyy#rRR#..','...#rrR#yyyyyyyy#rRR#...','...#RrR#yyyyyyyy#rRR#...',
    '....#RrR#yyyyyy#rRR#....','.....#Rr#yyyyyy#RR#.....','......#RR#oooo#RR#......',
    '.......#R#oooo#R#.......','.......##########.......','........#......#........',
    '........#......#........','.........#....#.........','........########........',
    '........#Yyyyyy#........','.........#oooO#.........','.........#ooOO#.........','..........####..........'
  ],
  sleep: ['.........######','.............##','............##.','...........##..','..........##...','.........######','...............','#####..........','...##..........','..##...........','.##............','#####..........']
};
function drawSprite(canvas, name, colors = {}) {
  const rows = sprites[name];
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((px,x) => {
    if (px === '.') return;
    ctx.fillStyle = colors[px] || palette[px];
    ctx.fillRect(x,y,1,1);
  }));
}
document.querySelectorAll('[data-art]').forEach(icon => drawSprite(icon, icon.dataset.art));
drawSprite($('logo'), 'logo');
drawSprite($('balloon'), 'balloon', {'#':'#70445d', r:'#fe6955', R:'#cd4254', p:'#ff9d71'});
function drawWordmark() {
  const letters = [
    ['00111110','01111111','11100011','11000000','11000000','11000000','11100011','01111111','00111110'],
    ['110','110','110','110','110','110','110','111','011'],
    ['0000000','0000000','0111110','1111111','1100011','1100011','1100011','1111111','0111110'],
    ['0000000','0000000','1100011','1100011','1100011','1100011','1100011','1111111','0111011'],
    ['0000011','0000011','0111011','1111111','1100011','1100011','1100011','1111111','0111011'],
    ['0000000','0000000','1101110','1111111','1100011','1100011','1100011','1111111','1101110','1100000','1100000'],
    ['0000000','0000000','0111110','0111111','0000011','0111111','1100011','1111111','0111011']
  ];
  letters.push(letters[4]);
  const ink = prefs.sky === 'night' ? '#fffdee' : '#222d4a';
  drawSprite($('sleep'), 'sleep', {'#':ink});
  const canvas = $('wordmark');
  canvas.width = letters.reduce((w,letter) => w + letter[0].length + 1, -1);
  canvas.height = 11;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = ink;
  let left = 0;
  for (const letter of letters) {
    letter.forEach((row,y) => [...row].forEach((v,x) => { if (+v) ctx.fillRect(left+x,y,1,1) }));
    left += letter[0].length + 1;
  }
}

// Mochi is built in layers so the eyes, paws and tail can move independently.
function drawCat(awake = false, paw = false, wag = false) {
  const cat = $('kitten');
  cat.width = 56; cat.height = 26;
  const ctx = cat.getContext('2d');
  const ink = '#30283a', fur = '#ffa753', shade = '#de6b36', white = '#fff6dc', cream = '#ffdbac';
  function box(x,y,w,h,color) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function bands(x, y, rows, color) {
    rows.forEach(([left,width],i) => box(x+left,y+i,width,1,color));
  }
  // Curled, striped tail
  const tail = [[39,17],[43,17],[46,16],[49,15],[50,13],[51,11],[51,9],[50,7],[49,6],[47,6]];
  if (wag) tail.slice(6).forEach(pt => pt[0] += 2);
  for (const outline of [true,false]) {
    const r = outline ? 3 : 2;
    tail.forEach(([x,y],i) => {
      const color = outline ? ink : i>7 ? white : [1,4,6].includes(i) ? shade : fur;
      box(x-r+1,y-r,r*2-1,r*2+1,color); box(x-r,y-r+1,r*2+1,r*2-1,color);
    });
  }
  bands(18,6,[[7,11],[4,17],[2,21],[1,24],[0,26],[0,27],[0,28],[0,28],[0,29],[0,29],[0,29],[0,29],[0,28],[0,27],[0,26],[1,23]],ink);
  bands(18,7,[[7,11],[4,17],[2,21],[1,24],[0,26],[0,27],[0,27],[0,28],[0,28],[0,28],[0,28],[0,27],[0,26],[0,25]],fur);
  box(31,7,3,4,shade); box(32,11,1,1,shade); box(37,8,2,4,shade); box(39,9,1,2,shade);
  box(25,19,19,2,shade); box(28,18,14,1,'#ffbe70');
  const lift = awake ? -1 : 0;
  ctx.translate(0,lift);
  // Head and ears
  for (const flip of [false,true]) {
    ctx.save(); if (flip) { ctx.translate(30,0); ctx.scale(-1,1) }
    bands(0,1,[[4,3],[3,5],[3,6],[3,8],[3,10],[3,11],[3,11]],ink);
    bands(0,2,[[4,3],[4,4],[4,5],[4,7],[4,9],[4,9]],fur);
    bands(0,4,[[5,1],[5,2],[5,3],[5,3],[5,2]],'#ff9384');
    ctx.restore();
  }
  bands(0,4,[[11,8],[9,12],[8,14],[7,16],[3,24],[2,26],[2,26],[1,28],[1,28],[1,28],[1,28],[1,28],[1,28],[2,26],[2,26],[3,24],[4,22],[6,18],[9,12]],ink);
  bands(0,5,[[11,8],[9,12],[8,14],[6,18],[3,24],[3,24],[2,26],[2,26],[2,26],[2,26],[2,26],[2,26],[3,24],[3,24],[4,22],[5,20],[7,16]],fur);
  box(14,5,2,4,shade); box(10,6,2,2,shade); box(18,6,2,2,shade);
  box(2,12,3,1,shade); box(25,12,3,1,shade);
  bands(0,11,[[14,2],[13,4],[13,4],[12,6],[10,10],[5,20],[3,24],[3,24],[4,22],[5,20],[7,16]],white);
  for (const x of [7,20]) {
    if (awake) { box(x+1,12,2,3,ink); box(x+1,12,1,1,white) }
    else { box(x,13,1,1,ink); box(x+1,14,2,1,ink); box(x+3,13,1,1,ink) }
  }
  box(5,15,3,1,'#fa8271'); box(22,15,3,1,'#fa8271');
  box(14,15,2,2,ink); box(12,17,2,1,ink); box(16,17,2,1,ink);
  box(11,16,1,1,ink); box(18,16,1,1,ink);
  ctx.resetTransform();
  for (let x of [3,20]) {
    const y = awake && paw === (x === 3) ? 16 : 18;
    bands(x,y,[[2,4],[1,6],[0,8],[0,8],[0,8],[1,6],[2,4]],ink);
    bands(x,y+1,[[2,4],[1,6],[1,6],[1,6],[2,4]],white);
    box(x+2,y+5,4,1,cream); box(x+3,y+4,1,1,cream); box(x+5,y+4,1,1,cream);
  }
  $('sleep').hidden = awake;
}


// Paint the scenery in a low-resolution coordinate system, independent of the UI.
const skies = {
  day: {
    sky: ['#71bafa','#a9e2ff','#fffbcd'], cloud: ['#fffef1','#fffdf4','#e4f5ff','#bcdffa'],
    peaks: ['#9bcfee','#7ab7de','#68a7cc'], lake: ['#7cc7e9','#95e1f3','#defcff'],
    lawn: ['#5aae86','#8bd478','#bbeb77','#71be67','#56a566'],
    bush: ['#388578','#54b568','#87cf53','#c1eb60'], bird:'#41699a'
  },
  dusk: {
    sky: ['#a793ed','#ffadb3','#ffe499'], cloud: ['#fff1c5','#ffd69c','#ffaca2','#e28da6'],
    peaks: ['#d593aa','#ae7c9f','#976693'], lake: ['#e28799','#ffa485','#fff1a5'],
    lawn: ['#7e738b','#c48381','#ffbe71','#c97469','#955f81'],
    bush: ['#634779','#8e5881','#cb6b79','#ff9e7a'], bird:'#83567b'
  },
  night: {
    sky: ['#202252','#49448e','#df8caa'], cloud: ['#aa97dd','#756fc0','#6058ad','#484997'],
    peaks: ['#6759a1','#554882','#3f386e'], lake: ['#453e89','#56559e','#afa6ef'],
    lawn: ['#323667','#4a5692','#5f7ab2','#3b457c','#30316c'],
    bush: ['#202348','#303574','#465596','#5776bc'], bird:'#e8c1f3'
  }
};
function drawScenery() {
  const colors = skies[prefs.sky];
  const canvas = $('landscape');
  const scale = Math.max(2, Math.round(Math.min(innerHeight/267, innerWidth/390)));
  const W = canvas.width = Math.ceil(innerWidth/scale), H = canvas.height = Math.ceil(innerHeight/scale);
  const ctx = canvas.getContext('2d');
  let seed = 7463;
  function random() { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  const rnd = n => Math.floor(random()*n);
  function rect(x,y,w,h,color) {
    ctx.fillStyle = color; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function oval(x,y,rx,ry,color) {
    for (let i=-ry; i<=ry; i++) {
      const span = Math.round(rx*Math.sqrt(1-(i/(ry+.2))**2));
      rect(x-span,y+i,span*2+1,1,color);
    }
  }
  const gradient = ctx.createLinearGradient(0,0,0,H*.9);
  colors.sky.forEach((value,i) => gradient.addColorStop([0,.66,1][i], value));
  rect(0,0,W,H,gradient);
  if (prefs.sky === 'night') {
    for (let i=0; i<W; i++) rect(rnd(W),rnd(H*.75),1,1,random()>.5?'#ffecbcaa':'#eadaff88');
    oval(W*.21,H*.165,11,11,'#ffffff14');
    oval(W*.21,H*.165,9,9,'#ffecb6');
    oval(W*.21-3,H*.165+3,2,2,'#ffdaa0');
  }
  // Clouds are banks of overlapping puffs with distinct sunlit rims and blue undersides.
  function cloud(cx,base,r,opacity) {
    ctx.globalAlpha = opacity;
    const puffs = [];
    for (const [dx,dy,size] of [[-1.6,.12,.33],[-1.28,.25,.47],[-.83,.38,.54],[-.38,.54,.66],[0,.66,.72],[.48,.5,.5],[.86,.34,.47],[1.24,.19,.41],[1.66,.08,.23]]) {
      const radius = r*size*(.84+random()*.35);
      puffs.push([cx+dx*r,base-dy*r,radius]);
      for (let i=0;i<4;i++) puffs.push([cx+dx*r+(random()-.5)*radius*1.6,base-dy*r-radius*random()*.7,radius*(.24+random()*.22)]);
    }
    const c = colors.cloud;
    for (const [x,y,size] of puffs) oval(x,y,Math.round(size*1.25),Math.round(size),c[0]);
    oval(cx,base,Math.round(r*2.15),Math.ceil(r*.115),c[0]);
    for (let i=0;i<17;i++) {
      const x = cx+(random()-.5)*r*3.4, radius = Math.max(1,Math.round((.09+random()*.29)*r));
      oval(x,base-radius*.38,Math.round(radius*1.5),radius,c[2]);
      if (i%2) oval(x+radius*.16,base-radius*.8,Math.round(radius*.8),Math.round(radius*.85),c[1]);
    }
    oval(cx,base+r*.08,Math.round(r*1.9),Math.ceil(r*.12),c[2]);
    for (let i=0;i<9;i++) rect(cx+(random()-.5)*r*3.4,base+r*(.11+random()*.18),2+rnd(r*.74),1,i%3 ? c[2] : c[3]);
    ctx.globalAlpha = 1;
  }
  const unit = Math.min(H/270,W/360);
  for (let i=0;i<21;i++) {
    const x=rnd(W), y=rnd(H*.55)+H*.16;
    rect(x,y,3+rnd(21),1,'#fffeee42'); rect(x+7,y-1,2+rnd(6),1,'#fffeee38');
  }
  cloud(W*.36,H*.125,7*unit,.5);
  cloud(W*.97,H*.31,25*unit,.87);
  cloud(W*.08,H*.285,14*unit,.85);
  cloud(W*.158,H*.25,5*unit,.67);
  cloud(W*.877,H*.49,9*unit,.76);
  cloud(W*.015,H*.64,31*unit,1);
  cloud(W*.985,H*.72,33*unit,1);
  for(let x=-15; x<W+15; x+=Math.max(28,Math.round(51*unit))) cloud(x,H*.78, (11+random()*11)*unit,.94);
  function birds(x,y) {
    for (const [dx,dy] of [[0,0],[10,4],[16,-3]]) {
      for (let i=0;i<3;i++) {
        rect(x+dx+i,y+dy+i,2,1,colors.bird); rect(x+dx+6-i,y+dy+i,2,1,colors.bird);
      }
    }
  }
  birds(W*.83,H*.15); birds(W*.043,H*.69);
  // Three irregular ridges recede towards the lake.
  const water = Math.round(H*.89);
  for (let layer=0;layer<3;layer++) {
    let noise = 0;
    for (let x=0;x<W;x++) {
      noise = noise*.92+random()*1.7-.85;
      const peak = Math.sin(x*.045+layer*7)+.42*Math.sin(x*.11+layer)+.2*Math.sin(x*.22);
      const y = water-H*(.092-layer*.046+.03*peak+.08*Math.abs(x/W-.5))+noise;
      rect(x,y,1,H-y,colors.peaks[layer]);
    }
  }
  rect(0,water,W,H-water,colors.lake[0]);
  for(let i=0;i<W*.49;i++) rect(rnd(W),water+rnd(H-water),rnd(13)+1,1,colors.lake[1+rnd(2)]);
  // Rolling fields, with a valley down the middle.
  const field = colors.lawn;
  for (let layer=0;layer<2;layer++) {
    for(let x=0;x<W;x++) {
      const edge = Math.abs(x/W-.5)*2;
      const y = Math.round(H*(.964+layer*.065-.14*edge**1.5+.019*Math.sin(x*.04+layer*2)));
      rect(x,y,1,H-y,field[layer]);
      if (!layer) {
        if (random()>.62) rect(x,y-rnd(4),2,5,field[0]);
      } else {
        rect(x,y,1,2+rnd(3),field[2]);
        for (let i=0;i<3;i++) rect(x,y+3+rnd(H-y),rnd(4)+1,1,field[2+rnd(2)]);
        rect(x,y+H*.049+rnd(5),1,H,field[3]);
      }
    }
  }
  function bush(cx,cy,r) {
    const lumps = [];
    for(let i=0;i<15;i++) {
      const dx = (random()-.5)*r*2;
      lumps.push([cx+dx,cy-r*.62+dx*dx/r*.75+random()*r*.35,Math.round(r*(.28+random()*.33))]);
    }
    for(let i=0;i<4;i++) {
      for(const [x,y,s] of lumps) {
        const size = Math.ceil(s*[1,.92,.72,.44][i]);
        oval(x-size*i*.09,y-s*i*.21,size,Math.ceil(size*.86),colors.bush[i]);
      }
    }
  }
  for (const edge of [0,1]) {
    for (const [dx,dy,r] of [[.107,.988,14],[.045,.93,21],[.005,.9,27],[.02,.985,26],[.14,1.035,17]]) {
      bush(Math.abs(edge-dx)*W, H*dy+rnd(7),r*Math.max(unit,.55));
    }
  }
  for (let i=0;i<W*.86;i++) {
    const x = rnd(W), y = H-rnd(H*.094*Math.abs(2*x/W-1)**1.4);
    const shade = colors.bush[rnd(3)];
    rect(x,y,1,3,shade); rect(x+1,y+1,1,1,shade);
    if (random()<.17) {
      const petals = ['#fff9e2','#ff88a0','#fff9ec','#ffd554'][rnd(4)];
      rect(x-1,y-1,3,1,petals); rect(x,y-2,1,3,petals); rect(x,y-1,1,1,'#f39838');
    }
  }
}
for (const [x,y,s] of [[5,17,14],[26,12,17],[48,7,11],[71,10,14],[90,36,16],[96,41,9],[7,53,15],[16,39,12],[82,79,13],[25,84,11]]) {
  const star = document.createElement('canvas');
  drawSprite(star,'star',{y:'#fffef2',Y:'#fff'});
  star.className = 'glint';
  star.style.cssText = `left:${x}%;top:${y}%;width:${s}px;animation-delay:-${x/5}s`;
  $('skyDetails').append(star);
}

// Document state and undo.
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => $('toast').hidden = true, 2400);
}
function storeDocument() {
  try {
    localStorage.setItem(draftKey, JSON.stringify({ text: editor.value, name: filename.textContent }));
    draftSaved = true;
  } catch { draftSaved = false; }
}
function storePrefs() {
  try { localStorage.setItem('cloudpad-prefs', JSON.stringify({ ...prefs, version: 2 })) }
  catch { notify('Settings will reset when you leave this page.') }
}
function snapshot() {
  return { text: editor.value, name: filename.textContent, start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop };
}
const revisions = [snapshot()];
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
  storeDocument();
  refresh();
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
  paintSyntax();
  layoutNumbers();
  syncScroll();
  const status = $('recordingStatus');
  status.textContent = draftSaved ? 'Saved locally' : 'Not saved';
  status.classList.toggle('error', !draftSaved);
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
// Paint code without replacing the textarea: input, selection and editing stay native.
const syntax = $('syntax');
const keywords = new Set(`as async await break case catch class const continue debugger def default
  delete do elif else enum except export extends finally fn for foreach from func function if implements
  import in instanceof interface is lambda let match mod namespace new not of or package pass private
  protected pub public raise return self static struct super switch this throw trait try type typeof
  use var void while with yield`.split(/\s+/));
const literals = new Set('true false null undefined NaN Infinity True False None nil'.split(' '));
const syntaxLexers = new Map();
function syntaxLexer(mode) {
  if (syntaxLexers.has(mode)) return syntaxLexers.get(mode);
  const comments = mode === 'python' ? String.raw`#[^\n]*` : String.raw`<!--[\s\S]*?(?:-->|$)|/\*[\s\S]*?(?:\*/|$)|//[^\n]*`;
  const strings = String.raw`"(?:[^"\\\n]|\\[^\n])*"?|'(?:[^'\\\n]|\\[^\n])*'?`;
  const identifier = String.raw`[$_\p{ID_Start}][$\p{ID_Continue}]*`;
  const tokens = [
    ['comment', comments],
    ['tag', mode === 'css' ? String.raw`(?<![\w-])[-a-zA-Z_][\w-]*(?=[ \t]*:)` : String.raw`</?[A-Za-z][\w:-]*(?=[\s/>])[^<>\n]*>`],
    ['string', strings + (mode === 'code' ? '|`(?:[^`\\\\]|\\\\[\\s\\S])*`?' : '')],
    ['number', (mode === 'css' ? String.raw`#[\da-fA-F]{3,8}\b|` : '') + String.raw`\b(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b`],
    ['call', identifier + String.raw`(?=[ \t]*\()`],
    ['identifier', identifier]
  ];
  const lexer = new RegExp(tokens.map(([kind, pattern]) => `(?<${kind}>${pattern})`).join('|'), 'gu');
  syntaxLexers.set(mode, lexer);
  return lexer;
}
let paintedText, paintedMode;
function paintSyntax() {
  const text = editor.value;
  if (!prefs.highlight || !text || text.length > 150000) {
    sheet.classList.remove('highlighted');
    return;
  }
  const name = filename.textContent;
  const mode = /\.pyw?$/i.test(name) ? 'python' : /\.css$/i.test(name) ? 'css' : 'code';
  if (text !== paintedText || mode !== paintedMode) {
    const nodes = document.createDocumentFragment();
    let last = 0;
    for (const token of text.matchAll(syntaxLexer(mode))) {
      const { groups, index } = token;
      const value = token[0];
      const kind = groups.identifier !== undefined || groups.call !== undefined
        ? keywords.has(value) ? 'keyword' : literals.has(value) ? 'number' : groups.call !== undefined ? 'call' : null
        : Object.keys(groups).find(key => groups[key] !== undefined);
      if (!kind) continue;
      if (index > last) nodes.append(text.slice(last, index));
      const span = document.createElement('span');
      span.className = `syntax-${kind}`;
      span.textContent = value;
      nodes.append(span);
      last = index + value.length;
    }
    nodes.append(text.slice(last));
    syntax.replaceChildren(nodes);
    syntax.toggleAttribute('data-trailing-newline', text.endsWith('\n'));
    paintedText = text;
    paintedMode = mode;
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
  const type = event.inputType;
  record(['insertText','deleteContentBackward','insertCompositionText'].includes(type) ? type : null);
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
    const particle = document.createElement('canvas');
    const color = ['#ffb438','#fd8897','#78c5ef'][i];
    drawSprite(particle,heart?'heart':'star',{y:color,Y:color});
    particle.className = 'particle';
    particle.style.cssText = `left:${x}px;top:${y}px;width:${heart?18:8}px`;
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
let sleepTimer, paw = false;
function wakeCat() {
  clearTimeout(sleepTimer);
  paw = !paw;
  drawCat(true,paw,paw);
  sleepTimer = setTimeout(() => drawCat(),1800);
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
const skyMenu = $('skyMenu');
function toggleMenu(show) {
  skyMenu.hidden = !show;
  $('btnTheme').setAttribute('aria-expanded',show);
}
function setScene(scene) {
  if (!Object.hasOwn(skies,scene)) scene = 'day';
  document.documentElement.dataset.sky = prefs.sky = scene;
  for (const option of skyMenu.children) {
    const active = option.dataset.scene === scene;
    option.setAttribute('aria-pressed', active);
    if (active) $('sceneLabel').textContent = option.textContent;
  }
  drawSprite($('sceneIcon'),scene);
  drawWordmark(); drawScenery(); toggleMenu(false);
}
$('btnTheme').onclick = () => toggleMenu(skyMenu.hidden);
for (const option of skyMenu.children) {
  option.onclick = () => { setScene(option.dataset.scene); storePrefs(); $('btnTheme').focus() };
}
document.addEventListener('click',event => {
  if (!event.target.closest('#skyMenu,#btnTheme')) toggleMenu(false);
});
function cycleScene() {
  const names = Object.keys(skies);
  setScene(names[(names.indexOf(prefs.sky)+1)%names.length]);
  storePrefs();
}
function applyPrefs() {
  document.body.classList.toggle('still',prefs.still);
  $('sheet').classList.toggle('numbered',prefs.linenos);
  $('shell').classList.toggle('plain',!prefs.ruled);
  editor.spellcheck = prefs.spell;
  paintSyntax();
  $('cat').hidden = !prefs.companion;
  const style = $('sheet').style;
  style.setProperty('--write', {mono:'var(--mono)',round:'var(--ui)',serif:'Georgia, serif'}[prefs.typeface]);
  style.setProperty('--size', +prefs.fontSize ? prefs.fontSize+'px' : '');
  style.setProperty('--line', +prefs.fontSize ? (+prefs.fontSize+20)+'px' : '');
  layoutNumbers();
}
for (const input of $('prefs').querySelectorAll('input,select')) {
  const prop = input.type === 'checkbox' ? 'checked' : 'value';
  input[prop] = prefs[input.id];
  input.onchange = () => { prefs[input.id] = input[prop]; applyPrefs(); storePrefs() };
}
$('settings').onclick = () => $('prefs').showModal();
function toggleFocus() {
  document.body.classList.toggle('focused');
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
  if (draftSaved) {
    // Remove the previous version's copy without ever relying on its absence.
    try { localStorage.removeItem('living-textarea-content') } catch { /* The new draft still takes precedence. */ }
    notify('Blank draft saved. Undo to restore.');
  } else {
    notify('Cleared here, but the browser couldn’t save it. The old draft may return after refresh.');
  }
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
function promptStory() {
  const beginnings = ['The last train arrived','A tiny door opened','My cat spoke for the first time','The sky turned to ink','We found a message'];
  const endings = ['at the edge of the map.','on the day gravity stopped.','just as the clocks struck thirteen.','inside a snow globe.','three minutes before sunrise.'];
  const pick = list => list[Math.floor(Math.random()*list.length)];
  insert(`${pick(beginnings)} ${pick(endings)} `);
}

// The palette and keyboard bindings share a command list.
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const shortcut = key => isMac ? key.replace('Ctrl','⌘') : key;
$('shortcut').textContent = shortcut('Ctrl K');
const commands = [
  ['Save to file', $('btnSave').onclick, 'Ctrl+S'],
  ['Open file', $('btnLoad').onclick, 'Ctrl+O', 'load'],
  ['Insert a story starter',promptStory,'','random prompt'],
  ['Writing stats',showStats,'Ctrl+Shift+S','statistics word count'],
  ['Toggle focus mode',toggleFocus,'F11','zen'],
  ['Change sky',cycleScene,'Ctrl+Shift+T','theme daylight sunset moonlight light dark'],
  ['Settings', $('settings').onclick,'','font line numbers syntax highlighting'],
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
  if (event.isComposing || event.target === titleInput || document.querySelector('dialog[open]')) return;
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
  resizeFrame = requestAnimationFrame(() => { drawScenery(); layoutNumbers() });
});
setScene(prefs.sky);
paintSound();
drawCat();
applyPrefs();
refresh();
document.fonts.ready.then(layoutNumbers);
if (matchMedia('(pointer:fine)').matches) editor.focus({preventScroll:true});
