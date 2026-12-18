// Original Cloudpad artwork, shared by the Pixel classic appearance.
const $ = id => document.getElementById(id);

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
function drawWordmark(sky) {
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
  const ink = sky === 'night' ? '#fffdee' : '#222d4a';
  drawSprite($('pixelSleep'), 'sleep', {'#':ink});
  const canvas = $('pixelWordmark');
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
export function drawPixelCat(awake = false, paw = false, wag = false) {
  const cat = $('pixelKitten');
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
  $('pixelSleep').hidden = awake;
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
export function drawPixelScenery(sky) {
  const colors = skies[sky];
  const canvas = $('pixelLandscape');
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
  if (sky === 'night') {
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

export function paintPixelSky(sky) {
  drawWordmark(sky);
  drawSprite($('pixelSceneIcon'), sky);
  drawPixelScenery(sky);
}

// Draw static sprites once, on first use of Pixel classic.
export function initPixelArt() {
  drawSprite($('pixelLogo'), 'logo');
  drawSprite($('pixelBalloon'), 'balloon', {'#':'#70445d', r:'#fe6955', R:'#cd4254', p:'#ff9d71'});
  document.querySelectorAll('[data-pixel-sprite]').forEach(icon => drawSprite(icon, icon.dataset.pixelSprite));
  for (const [x,y,s] of [[5,17,14],[26,12,17],[48,7,11],[71,10,14],[90,36,16],[96,41,9],[7,53,15],[16,39,12],[82,79,13],[25,84,11]]) {
    const star = document.createElement('canvas');
    drawSprite(star,'star',{y:'#fffef2',Y:'#fff'});
    star.className = 'pixel-glint';
    star.style.cssText = `left:${x}%;top:${y}%;width:${s}px;animation-delay:-${x/5}s`;
    $('pixelSkyDetails').append(star);
  }
}
