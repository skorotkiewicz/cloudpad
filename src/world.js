import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ocean } from './ocean.js';

// Model the island in metres, with +z facing the writer. Bake stationary
// pieces into one vertex-coloured mesh per independently moving part.
const PI = Math.PI, { sin, cos } = Math;
const clay = new T.MeshStandardMaterial({vertexColors:true, roughness:1});
function group(parent,x=0,y=0,z=0,turn=0) {
  const g = new T.Group();
  g.position.set(x,y,z); g.rotation.y=turn; parent.add(g);
  return g;
}
function bake(root, material=clay) {
  const parts=[];
  root.updateWorldMatrix(true,true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse(m=>{
    if (!m.isMesh) return;
    const geo=m.geometry;
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    geo.deleteAttribute('uv');
    parts.push(geo.index ? geo.toNonIndexed() : geo);
  });
  root.clear();
  const mesh=new T.Mesh(mergeGeometries(parts),material);
  mesh.receiveShadow=mesh.castShadow=true;
  root.add(mesh);
  return root;
}
function piece(p,geo,color,x,y,z) {
  const m=new T.Mesh(geo,clay);
  const pos=geo.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const tint=new T.Color(color);
  geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  for(let i=0;i<pos.count;i++) {
    const shade=.77+.23*(pos.getY(i)-min.y)/(max.y-min.y||1);
    colors.setXYZ(i,tint.r*shade,tint.g*shade,tint.b*shade);
  }
  geo.setAttribute('color',colors);
  m.position.set(x,y,z); p.add(m); return m;
}
function box(p,c,x,y,z,w,h,d,r=0) {
  return piece(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z);
}
function ball(p,c,x,y,z,w,h=w,d=w,detail=0) {
  const geo=new T.IcosahedronGeometry(1,detail);
  const norm=geo.attributes.normal;
  for(let i=0;i<norm.count;i++) {
    const n=new T.Vector3().fromBufferAttribute(norm,i).lerp(new T.Vector3().fromBufferAttribute(geo.attributes.position,i),.72).normalize();
    norm.setXYZ(i,n.x,n.y,n.z);
  }
  return piece(p,geo.scale(w,h,d),c,x,y,z);
}
function cyl(p,c,x,y,z,t,b,h,n=12) {
  return piece(p,new T.CylinderGeometry(t,b,h,n),c,x,y,z);
}
function beam(p,c,a,b,r,n=7) {
  const v=new T.Vector3(...a), u=new T.Vector3(...b);
  const mid=v.clone().lerp(u,.5);
  const m=cyl(p,c,...mid,r,r,v.distanceTo(u),n);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());
  return m;
}
const cream=0xfff1cc, red=0xf14028, white=0xfffcf2, blue=0x28455c, glass=0x377898, wood=0x955132, honey=0xd67d3e;
let seed=45;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
const pick=a=>a[Math.floor(random()*a.length)];
const grass=0xa4d844;
function land(p,x,z,width,depth,levels) {
  const n=80;
  const points=Array.from({length:n},(_,i)=>{
    const a=2*PI*i/n;
    const r=1+.032*sin(3*a)+.027*cos(5*a)+.023*sin(8*a+.4)+.011*cos(14*a);
    return [width*r*cos(a),depth*r*sin(a)];
  });
  for(let i=1;i<levels.length;i++) {
    const [ra,ya]=levels[i-1], [rb,yb,c]=levels[i];
    const coords=[];
    const pt=(j,r,y)=>[points[j%n][0]*r,y,points[j%n][1]*r];
    for(let j=0;j<n;j++) coords.push(...pt(j,ra,ya),...pt(j,rb,yb),...pt(j+1,ra,ya),...pt(j+1,ra,ya),...pt(j,rb,yb),...pt(j+1,rb,yb));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.computeVertexNormals(); piece(p,geo,c,x,0,z);
  }
}
function flower(p,x,y,z,c,size=.14) {
  const f=group(p,x,y,z,random()-.5);
  beam(f,0x498e31,[0,0,0],[0,size*1.6,0],.025);
  const head=group(f,0,size*1.55,0);head.rotation.x=-.8;
  for(let i=0;i<5;i++) ball(head,c,size*.6*cos(i*1.257),size*.6*sin(i*1.257),0,size*.53,size*.53,size*.35);
  ball(head,0xffab0c,0,0,.03,size*.48);
}
function pine(p,x,y,z,h) {
  const t=group(p,x,y,z,random()*2);t.scale.setScalar(h);
  cyl(t,wood,0,.21,0,.038,.06,.42,8);
  const palette=pick([[0x087c57,0x129d56,0x51bf50],[0x116c5a,0x169466,0x36b764],[0x25843a,0x4ea62b,0x85ca30]]);
  for(let i=0;i<3;i++) {
    const r=.26-i*.047, top=.59+i*.205;
    cyl(t,palette[i],0,top-.182,0,.015,r,.37,9);
    cyl(t,palette[i],0,top-.385,0,r,r*.79,.04,9);
  }
}
function bush(p,x,y,z,r,c=pick([0x50af36,0x7dca39,0x269957])) {
  for(let i=-1;i<=1;i++) ball(p,c,x+i*r*.53,y+.22*r,z+random()*.23,r*.58,r*(i?.54:.81),r*.64,1);
}
function appleTree(p,x,y,z,h) {
  const t=group(p,x,y,z);t.scale.setScalar(h/3);
  cyl(t,wood,0,.85,0,.12,.21,1.7,8);
  for(const s of [-1,1]) beam(t,wood,[0,.72,0],[s*.7,1.7,0],.11);
  for(const [a,b,d,r,c] of [[-.64,1.96,0,.84,0x79c429],[.65,2.1,0,.91,0x58ab27],[0,2.7,-.15,1,0x87ce27],[.05,2,.55,.88,0x70c522]]) ball(t,c,a,b,d,r,r,r,2);
  for(const [a,b,d] of [[-.8,2,.83],[.4,1.95,1.34],[.24,2.87,.82],[1,2.27,.81],[-.25,1.68,1.33],[-.67,2.72,.61],[.94,1.8,-.72]]) {
    ball(t,red,a,b,d,.155,.16,.155,1); ball(t,0x367728,a+.04,b+.16,d,.1,.047,.05).rotation.z=.5;
  }
}
function fence(p,x,y,z,count,turn) {
  const f=group(p,x,y,z,turn);
  for(let i=0;i<=count;i++) {
    box(f,cream,i,.39,0,.18,.77,.17,.025);
    cyl(f,cream,i,.82,0,.03,.146,.11,4).rotation.y=PI/4;
  }
  for(const h of [.28,.58]) box(f,0xffdfa4,count/2,h,-.07,count,.12,.1);
}
function cottage(p) {
  const house=group(p,-2,.94,-.02,.37);
  box(house,wood,0,.16,0,3.98,.3,3.05,.08);
  box(house,0xffde94,0,1.36,0,3.88,2.32,3,.04);
  for(const s of [-1,1]) {
    for(const k of [-1,1]) box(house,wood,1.91*s,1.32,1.47*k,.19,2.45,.19,.04);
    const gable=new T.Shape(); gable.moveTo(-2,2.42);gable.lineTo(0,4.27);gable.lineTo(2,2.42);
    piece(house, new T.ShapeGeometry(gable),cream,0,0,1.51*s).rotation.y=s<0?PI:0;
    box(house,wood,0,2.45,1.52*s,4,.13,.12);
    const roof=group(house,0,4.32,0);roof.rotation.z=-s*.75;
    box(roof,0xa92e19,s*1.65,0,0,3.44,.22,4.03);
    for(let row=0;row<6;row++) {
      for(let j=0;j<9;j++) {
        const color=pick([0xf24a21,0xe94022,0xff5d26,0xfa5427]);
        box(roof,color,s*(.29+row*.56),.17,j*.447-1.79,.68,.19,.45,.07).rotation.z=s*.13;
      }
    }
    for(const side of [-1,1]) {
      box(roof,wood,s*1.65,-.04,side*2,3.54,.34,.19,.05);
      box(roof,cream,s*1.68,.012,side*2.08,3.47,.2,.11,.04);
    }
  }
  for(let i=-4;i<=4;i++) cyl(house,0xff6733,0,4.54,i*.46,.21,.21,.47,8).rotation.x=PI/2;
  box(house,0xab5534,-1.23,3.95,-.65,.58,1.72,.58,.04);
  for(let i=0;i<3;i++) box(house,0xe3794c,-1.23,4.04+i*.28,-.65,.62,.06,.62);
  box(house,0x76453a,-1.23,4.82,-.65,.75,.22,.75,.05);
  // Porthole and arched front door
  for(const [r,d,c] of [[.5,1.54,wood],[.415,1.61,cream],[.34,1.68,glass]]) cyl(house,c,0,3.22,d,r,r,.12,24).rotation.x=PI/2;
  for(let i=0;i<2;i++) box(house,cream,0,3.22,1.77,.06,.72,.06).rotation.z=i*PI/2;
  for(const [r,d,c] of [[.62,1.57,wood],[.5,1.68,0x209e99]]) {
    box(house,c,0,.89,d,2*r,1.42,.16);
    cyl(house,c,0,1.6,d,r,r,.16,24).rotation.x=PI/2;
  }
  for(let i=-2;i<=2;i++) box(house,0x157878,i*.19,.96,1.77,.017,1.53,.014);
  cyl(house,cream,0,1.58,1.8,.29,.29,.08,16).rotation.x=PI/2;
  cyl(house,glass,0,1.58,1.85,.22,.22,.06,16).rotation.x=PI/2;
  ball(house,0xffc634,.34,.93,1.87,.092,.092,.092,1);
  for(let i=0;i<2;i++) box(house,honey,0,.16-i*.1,1.88+i*.35,1.5+i*.3,.16,.46,.04);
  function windowAt(x,z,turn) {
    const w=group(house,x,1.38,z,turn);
    box(w,wood,0,0,0,1.03,1.22,.14);
    box(w,glass,0,0,.08,.85,1.04,.1);
    for(let i=-1;i<2;i++) {
      box(w,cream,i*.44,0,.15,.07,1.1,.07);
      box(w,cream,0,i*.52,.15,.94,.07,.07);
    }
    box(w,honey,0,-.59,.18,1.14,.28,.37,.03);
    bush(w,0,-.49,.18,.44);
    for(let i=-2;i<=2;i++) flower(w,i*.2,-.44,.37,pick([red,white,0xff7299]),.11);
  }
  windowAt(-1.26,1.51,0); windowAt(1.26,1.51,0); windowAt(-1.95,0,-PI/2);windowAt(1.95,0,PI/2);
}
function beacon(p) {
  const l=group(p,4.55,1.63,-1.52,-.19);
  cyl(l,blue,0,.13,0,1.11,1.18,.26,20);
  for(let i=0;i<4;i++) cyl(l,i%2?red:white,0,.76+i*1.02,0,.91-i*.085,1-i*.085,1.025,24);
  for(let i=0;i<3;i++) {
    const a=group(l,0,1.57+i*1.1,0,i*.94-.85);
    cyl(a,blue,0,0,.88-i*.085,.18,.18,.1,12).rotation.x=PI/2;
  }
  box(l,blue,0,.7,.964,.61,1.1,.16,.07);
  box(l,honey,0,.7,1.05,.49,1,.05);
  cyl(l,blue,0,4.38,0,1.02,.83,.26,20);
  cyl(l,0xffd75a,0,4.99,0,.58,.58,1,12);
  for(let i=0;i<12;i++) {
    const a=i*PI/6;
    cyl(l,blue,.96*cos(a),4.76,.96*sin(a),.037,.037,.58,6);
    if(!(i%2)) cyl(l,blue,.58*cos(a),4.98,.58*sin(a),.055,.055,1,6);
  }
  piece(l,new T.TorusGeometry(.96,.055,6,24),blue,0,5.04,0).rotation.x=PI/2;
  cyl(l,blue,0,5.48,0,.76,.76,.11,16);
  cyl(l,red,0,5.79,0,.098,.84,.59,16);
  ball(l,blue,0,6.14,0,.12);cyl(l,blue,0,6.37,0,.034,.034,.5);
  box(l,red,.29,6.5,0,.55,.26,.055);
}
function jetty(p) {
  const dock=group(p,-.75,0,4.73,-.37);
  for(let i=0;i<12;i++) box(dock,pick([0xe5a25e,0xd78f4e,0xefaf6a]),0,.52,i*.34,1.84+random()*.13,.19,.328,.04);
  for(const x of [-.84,.84]) {
    box(dock,wood,x,.32,1.9,.18,.24,4);
    for(const z of [.34,2,3.74]) {
      cyl(dock,wood,x,.27,z,.132,.155,1.27,10);
      cyl(dock,0xffce84,x,.92,z,.118,.118,.035,10);
      for(let i=0;i<2;i++) cyl(dock,cream,x,.69+i*.09,z,.15,.15,.056,10);
    }
  }
  const life=group(dock,.92,.79,3.26,1.14);
  for(let i=0;i<8;i++) piece(life,new T.TorusGeometry(.32,.106,8,6,PI/4+.01),i%2?white:red,0,0,0).rotation.z=i*PI/4;
}
function sailboat(p) {
  const b=group(p,10.85,0,3.28,-.67);
  function hull(y,top,bot,h,c) { cyl(b,c,0,y,0,top,bot,h,10).scale.set(1.69,1,.77) }
  hull(.18,.84,.63,.52,red);hull(.39,.88,.84,.14,cream);hull(.48,.91,.9,.09,wood);hull(.53,.82,.82,.03,honey);
  cyl(b,wood,0,1.81,0,.043,.07,2.63,8);
  for(const s of [-1,1]) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([.1*s,.88,0,1.24*s,.88,0,.1*s,s<0?2.89:2.55,0],3));
    geo.setIndex([0,1,2,2,1,0]);geo.computeVertexNormals();piece(b,geo,s<0?cream:white,0,0,0);
  }
  box(b,red,-.34,3,0,.68,.34,.05);
  return bake(b);
}
function landscape(p) {
  land(p,0,0,10.1,6.28,[[1,-.28],[.98,.13,0xffce72],[.93,.48,0xffda83],[.873,.59,0xffe6a3],[0,.59,0xffeab3]]);
  land(p,0,-.58,8.94,5.14,[[1,.56],[.997,.7,0xac742e],[.996,.82,0x6bb32f],[.96,.94,grass],[0,.94,grass]]);
  land(p,4.48,-1.56,3.27,2.94,[[1,.86],[.91,1.38,0x996c49],[.92,1.48,0x61ac3f],[.84,1.63,grass],[0,1.63,grass]]);
  cottage(p);beacon(p);jetty(p);
  // A stepping-stone path to the jetty
  for(let i=0;i<9;i++) {
    const t=i/8, x=-1.24+.74*sin(t*4.2);
    const z=2.21+t*2.58;
    const y=z>4.25?.59:.94;
    cyl(p,0xffdaa1,x,y+.012,z,.53,.53,.047,9).scale.z=.54;
  }
  for(const [x,z,h] of [[-7.44,-1,3.42],[-6.3,-1.54,4.68],[-5.37,-2.14,3.35],[-4.53,-2.49,5.06],[-3.4,-3.3,3.85],[.74,-3.39,4.31],[1.87,-3.32,3.28],[7.38,-1.18,3.33],[8.02,.2,2.5]]) pine(p,x,.94,z,h);
  pine(p,6.17,1.63,-1.74,3.61);pine(p,2.91,1.63,-2.35,2.8);
  appleTree(p,-5.86,.94,.97,2.95);appleTree(p,2.09,.94,.93,2.66);
  fence(p,-6.25,.95,2.25,4,-.37);fence(p,1.64,.95,3.33,4,.26);
  fence(p,5.41,1.63,.18,2,.52);
  for(const [x,z,r] of [[-7.64,.74,.98],[-5.13,1.98,.75],[-4.3,2.22,.54],[-2.8,3.08,.56],[.17,1.38,.68],[1.7,2.11,.8],[5.3,1.86,1],[6.68,1.31,.86],[7.69,.99,.53]]) bush(p,x,.94,z,r);
  for(let i=0;i<115;i++) {
    const x=random()*15-7.5,z=random()*4.1;
    if((x/8.35)**2+((z+.55)/4.77)**2>1 || (x>-4.5&&x<.4&&z<2.64) || (x> -1.72&&x<.31) || (x>2&&z<1.46)) continue;
    if(i%3) flower(p,x,.94,z,pick([white,white,0xff5e85,0xffaf00,0xff6935]),.09+.085*random());
    else for(let j=-1;j<2;j++) ball(p,0x679f24,x+j*.08,1.03,z,.05,.19,.055).rotation.z=-j*.51;
  }
  for(const [x,z,y,r] of [[-8.67,1,.56,.67],[-9,-1,.49,1.07],[-8.26,1.5,.57,.45],[7.7,2.38,.43,.84],[8.61,1.42,.53,1.01],[9.15,.88,.43,.74],[3.46,.92,1.18,.6],[2.99,.89,1.07,.58],[2.5,.63,.95,.55],[4.3,.94,1.06,.47],[-12.6,1.41,.03,.79],[-11.47,1.7,.01,.46],[12.76,-1.82,.03,.81],[13.62,-1.21,.03,.42]]) {
    ball(p,0x8996a3,x,y,z,r*1.15,r,r,1);
    ball(p,0xb0b6bc,x+.53*r,y,z+.7*r,r*.59,r*.42,r*.5);
  }
  for(let i=0;i<74;i++) {
    const a=random()*PI, r=.83+random()*.073;
    const x=10.12*r*cos(a),z=r*6.18*sin(a);
    if(x<-0.1&&x>-2.5) continue;
    const s=.037+random()*.086;
    ball(p,pick([0xffae51,white,0xf5c071]),x,.593,z,s,s*.48,s*.7);
  }
  // Bunting over the orchard
  const flagAt=t=>[t*4+.08,4.33-.96*sin(t*PI)+.57*t,1.02-1.91*t];
  for(let i=0;i<14;i++) {
    beam(p,wood,flagAt(i/14),flagAt((i+1)/14),.022);
    if(i%2) cyl(p,[red,0xffd500,0x30b4ff,cream][(i-1)/2%4],...flagAt(i/14),.185,.001,.42,4).translateY(-.21);
  }
  // Red postbox along the path
  const mail=group(p,.65,.94,3.53,-.42);
  box(mail,wood,0,.5,0,.13,1,.13); box(mail,red,0,1,0,.59,.56,.67,.12);
  box(mail,0x87293a,0,1.06,.34,.38,.07,.026);box(mail,cream,0,.9,.34,.21,.13,.03);
  return bake(p);
}

function extras(scene) {
  const items={};
  const make=(key,x,y,z,draw)=>{
    const g=group(scene,x,y,z);draw(g);items[key]=bake(g);
  };
  make('flowers',-2.95,.94,3.42,g=>{
    for(let i=0;i<8;i++) flower(g,random()*1.48-.7,0,random()*.45,pick([0xff317b,white,0xffdb14]),.24);
  });
  make('umbrella',5.9,.59,3.68,g=>{
    g.rotation.z=-.2;
    cyl(g,wood,0,.92,0,.045,.045,2);
    for(let i=0;i<10;i++) piece(g,new T.CylinderGeometry(.032,1.19,.55,2,1,false,i*PI/5,PI/5),i%2?white:0xff4867,0,1.8,0);
    box(g,0xff6a69,-.55,.09,0,1.34,.04,1.79);
  });
  make('balloon',-10.54,4.4,-3.35,g=>{
    for(let i=0;i<12;i++) piece(g,new T.SphereGeometry(1.29,3,14,i*PI/6,PI/6),i%2?cream:0xff432d,0,1.62,0).scale.y=1.12;
    for(const s of [-1,1]) beam(g,wood,[s*.3,-.4,0],[s*.54,.5,0],.04);
    box(g,honey,0,-.52,0,.81,.56,.73,.11);
  });
  make('ducks',-6.5,.06,7.37,g=>{
    for(let i=0;i<3;i++) {
      const duck=group(g,i*-1.11,0,sin(i)*.45);
      duck.scale.setScalar(i?.56:1);
      ball(duck,0xffc913,0,.22,0,.56,.33,.36,2);
      ball(duck,0xffdf21,.32,.49,0,.34,.34,.34,2);
      ball(duck,0xff6210,.62,.44,0,.21,.103,.17,1);
      for(const s of [-1,1]) ball(duck,blue,.48,.56,s*.26,.053);
    }
  });
  return items;
}
function fishSchool(scene) {
  const school=group(scene);
  for(let i=0;i<3;i++) {
    const fish=group(school,(i-1)*.84,0,sin(i*3+1)*1.21);
    ball(fish,0x138db1,0,.015,0,.47,.02,.16,1);
    cyl(fish,0x138db1,-.38,.015,0,.16,.01,.28,4).rotation.z=PI/2;
  }
  return bake(school,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.48}));
}
// Soft pools of lantern light and camera-facing halos at dusk and night.
function lanterns(scene) {
  const lights=group(scene);
  const texture=document.createElement('canvas');
  texture.width=texture.height=128;
  const ctx=texture.getContext('2d');
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fffa8a');g.addColorStop(.28,'#ffac29a0');
  g.addColorStop(.52,'#ff851144');g.addColorStop(1,'#ff781100');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(texture);
  map.colorSpace=T.SRGBColorSpace;
  function lamp(parent,x,y,z,size,power) {
    const light=new T.PointLight(0xffaf3c,power,3,.8);
    light.position.set(x,y,z);parent.add(light);
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}));
    sprite.position.set(x,y,z);sprite.scale.setScalar(size);parent.add(sprite);
  }
  lamp(lights,4.55,6.6,-.84,3.8,5);
  const house=group(lights,-2,.94,-.02,.37);
  lamp(house,0,3.22,1.9,1.42,1.3);
  for(const x of [-1.26,1.26]) lamp(house,x,1.38,1.88,2.1,2.05);
  return lights;
}
export function createWorld(canvas,prefs) {
  const context = canvas.getContext('webgl2', { alpha:true, antialias:true });
  if (!context) throw new Error('Writing Island requires WebGL 2.');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,220);
  const sea=ocean(),uniforms=sea.material.uniforms;
  // Software rasterizers need headroom for the editor and fishing meter.
  const gl=renderer.getContext();
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const sun=new T.DirectionalLight(0xfff0d7,2.31);
  sun.position.set(-7,13,6);sun.castShadow=true;
  sun.shadow.mapSize.setScalar(software?1024:2048);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:48});
  sun.shadow.normalBias=.023;sun.shadow.bias=-.00015;sun.shadow.radius=1.5;
  const hemi=new T.HemisphereLight(0xfffcff,0xaadfff,1.96);
  scene.add(sun,hemi,sea);
  seed=45;
  landscape(group(scene));
  const boat=sailboat(scene),items=extras(scene),lights=lanterns(scene);
  const schools=[fishSchool(scene),fishSchool(scene)];
  const smoke=Array.from({length:5},()=>{
    const g=group(scene);ball(g,white,0,0,0,.32,.3,.3,1);
    return bake(g,new T.MeshBasicMaterial({color:white,transparent:true,opacity:.8}));
  });
  const bobber=group(scene,6.5,.12,7.3);
  cyl(bobber,white,0,.14,0,.29,.26,.38);
  ball(bobber,red,0,.32,0,.3,.29,.3,1);cyl(bobber,blue,0,.68,0,.035,.035,.26);
  bake(bobber);bobber.visible=false;
  const line=new T.Line(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-1.35,1,7.88), new T.Vector3(2.6,.39,7.24), new T.Vector3(6.5,.7,7.3)
  ]),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.8}));
  scene.add(line);line.visible=false;
  const notebook = document.querySelector('main');
  let yaw=0,zoom=1,dirty=true,time=0,last=0,drag=null;
  let active=false, frame=0;
  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(draw);
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const mobile=w<=700;
    const top=mobile && h>550?115:Math.min(h*.11,94);
    if (!active || !w || !h) return;
    const bottom = notebook.getBoundingClientRect().top;
    const reserve=mobile && h>550?Math.min(h*.125,115):0;
    const space=Math.max(50,bottom-top-reserve);
    const unit=Math.max(8,Math.min((space-4)/11.96,w/(mobile?25.7:28.5)))*zoom;
    const origin=top+space*.495+unit*2.08;
    uniforms.horizon.value=1-Math.max(.09,Math.min((origin-unit*2.45)/h,mobile?.287:.23));
    document.documentElement.style.setProperty('--island-sea',`${(1-uniforms.horizon.value)*h}px`);
    Object.assign(camera,{top:origin/unit,bottom:(origin-h)/unit,left:-w/2/unit,right:w/2/unit});
    camera.updateProjectionMatrix();
    if(canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    invalidate();
  }
  function update(equipped) {
    for(const [id,g] of Object.entries(items)) g.visible=equipped.includes(id);
    const night=prefs.sky==='night',dusk=prefs.sky==='dusk';
    lights.visible=night||dusk;
    sun.color.set(night?0xbbcdff:dusk?0xffab68:0xfff0d7);
    sun.intensity=night?1.1:2.31;
    hemi.color.set(night?0x888bd6:dusk?0xffb6c4:0xfffcff);
    hemi.groundColor.set(night?0x6a60ae:0xaadfff);
    uniforms.tint.value.set(...(night?[.42,.43,.69]:dusk?[1,.77,.84]:[1,1,1]));
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }
  function draw(now) {
    frame = 0;
    if (!active) return;
    if (!dirty && now-last < 32) { schedule(); return; }
    time+=Math.min(.1,(now-last)/1000);last=now;dirty=false;
    camera.position.set(65*sin(yaw),30,65*cos(yaw));camera.lookAt(0,0,0);
    uniforms.yaw.value=yaw; uniforms.time.value=time;
    boat.rotation.x=sin(time*1.6)*.048;boat.position.y=.065*sin(2*time);
    items.balloon.position.y=4.4+.2*cos(time);
    items.ducks.position.x=-6.5+sin(time*.56);
    bobber.position.y=.14+.083*sin(time*4);
    schools.forEach((g,i)=>g.position.set((i?8:-14)+4*sin(.32*time+i),0,11+cos(.55*time+i)));
    smoke.forEach((g,i)=>{
      const t=(time*.25+i*.2)%1;
      g.position.set(-3.39-t*t*2.32,5.96+2.42*t,-.19);
      g.scale.setScalar(.54+t);g.children[0].material.opacity=.8*(1-t);
    });
    renderer.render(scene,camera);
    if (!software && !prefs.still) schedule();
  }
  canvas.onpointerdown=e=>{drag={x:e.clientX,yaw};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag) return;
    yaw=drag.yaw+(drag.x-e.clientX)*.009;invalidate();
  };
  canvas.onpointerup=e=>{
    if(drag && Math.abs(e.clientX-drag.x)<5) {
      const ray = new T.Raycaster();
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
      const hit=ray.intersectObjects(scene.children,true).find(h=>h.object!==sea);
      if(!hit) return;
      const {x,z}=hit.point;
      if(hit.object.parent===boat || (z>5 && z<8.6 && Math.abs(x+1.3)<2)) document.getElementById('fish').click();
      else if(x>3 && z<.5) document.getElementById('quests').click();
      else if(x>-4.6 && x<.3 && z<2) document.getElementById('shop').click();
      else if(x>0 && x<1.3 && z>3) document.getElementById('inspire').click();
    }
  };
  canvas.onlostpointercapture=()=>drag=null;
  function reset(){yaw=0;zoom=1;resize()}
  canvas.ondblclick=reset;
  renderer.setPixelRatio(Math.min(software?1.25:1.75,devicePixelRatio));
  const observer=new ResizeObserver(resize);
  function setActive(visible) {
    if (active === visible) return;
    active = visible;
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      observer.disconnect();
      drag = null;
      return;
    }
    observer.observe(canvas);
    observer.observe(notebook);
    resize();
  }
  return {update,reset,setActive,zoom(step){zoom=T.MathUtils.clamp(zoom+step,.65,1.65);resize()},fish(show){line.visible=bobber.visible=show;reset()}};
}
