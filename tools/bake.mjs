import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import * as T from 'three'; import fs from 'fs'; import zlib from 'zlib';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS); // node tools/bake.mjs <models-dir>   (GLB של Quaternius, למשל public/glb מתוך trebeljahr/quaternius-showcase)
const G=process.argv[2].replace(/\/?$/,'/');
const chunks=[];let off=0; const push=(ta)=>{const b=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength);const pad=(4-(b.length%4))%4;const o=off;chunks.push(b,Buffer.alloc(pad));off+=b.length+pad;return o};
// corner list -> smoothed indexed geometry
function build(tris,crease,skinned){ // tris: [{p:[3 V3], slot, j:[3],w:[3]}]
  const cos=Math.cos(crease*Math.PI/180);const key=p=>`${Math.round(p.x*2e3)},${Math.round(p.y*2e3)},${Math.round(p.z*2e3)}`;
  const map=new Map();for(const t of tris){const a=t.p[1].clone().sub(t.p[0]),b=t.p[2].clone().sub(t.p[0]);t.n=a.cross(b);t.area=t.n.length();if(t.area<1e-12){t.skip=1;continue}t.n.normalize();
    t.ang=t.p.map((p,i)=>{const u=t.p[(i+1)%3].clone().sub(p).normalize(),v=t.p[(i+2)%3].clone().sub(p).normalize();return Math.acos(Math.max(-1,Math.min(1,u.dot(v))))});
    t.p.forEach((p,i)=>{const k=key(p);(map.get(k)||map.set(k,[]).get(k)).push([t,i])})}
  const verts=[],vm=new Map(),idx=[];
  for(const t of tris){if(t.skip)continue;t.p.forEach((p,i)=>{const n=new T.Vector3();for(const[o,k]of map.get(key(p)))if(o.slot===t.slot&&o.n.dot(t.n)>=cos)n.addScaledVector(o.n,o.ang[k]);if(n.lengthSq()<1e-9)n.copy(t.n);n.normalize();
    const nq=[n.x,n.y,n.z].map(x=>Math.round(x*127));const id=key(p)+'|'+nq.map(x=>Math.round(x/6))+'|'+t.slot+(skinned?'|'+t.j[i]:'');let v=vm.get(id);if(v==null){v=verts.length;vm.set(id,v);verts.push({p,nq,slot:t.slot,j:t.j?.[i],w:t.w?.[i]})}idx.push(v)})}
  return {verts,idx}}
function pack(g,skinned){const n=g.verts.length;const mn=new T.Vector3(1e9,1e9,1e9),mx=mn.clone().negate();g.verts.forEach(v=>{mn.min(v.p);mx.max(v.p)});const c=mn.clone().add(mx).multiplyScalar(.5);const h=Math.max(mx.x-mn.x,mx.y-mn.y,mx.z-mn.z)/2||1;
  const P=new Int16Array(n*3),N=new Int8Array(n*4),I=n>65535?new Uint32Array(g.idx):new Uint16Array(g.idx);
  g.verts.forEach((v,i)=>{P[i*3]=Math.round((v.p.x-c.x)/h*32767);P[i*3+1]=Math.round((v.p.y-c.y)/h*32767);P[i*3+2]=Math.round((v.p.z-c.z)/h*32767);N[i*4]=v.nq[0];N[i*4+1]=v.nq[1];N[i*4+2]=v.nq[2];N[i*4+3]=v.slot});
  const o={n,k:g.idx.length,c:[c.x,c.y,c.z].map(x=>+x.toFixed(5)),h:+h.toFixed(6),p:push(P),nr:push(N),i:push(I)};
  if(skinned){const J=new Uint8Array(n*4),W=new Uint8Array(n*4);g.verts.forEach((v,i)=>{let s=v.w.reduce((a,b)=>a+b,0)||1;let q=v.w.map(x=>Math.round(x/s*255));q[q.indexOf(Math.max(...q))]+=255-q.reduce((a,b)=>a+b,0);for(let k=0;k<4;k++){J[i*4+k]=v.j[k];W[i*4+k]=q[k]}});o.j=push(J);o.w=push(W)}
  return o}
const prims=(node)=>node.getMesh().listPrimitives();
const mat4=a=>new T.Matrix4().fromArray(a);
const lin=c=>'#'+new T.Color(c[0],c[1],c[2]).getHexString();
const out={props:{}};
// ---- characters
const pick={men:{hair:{short:'Suit',messy:'Casual2',spiky:'Casual',beard:'Adventurer',mohawk:'Punk',crown:'King',cowboy:'Farmer'},top:{tee:'Casual2',hoodie:'Casual',tank:'Beach',suit:'Suit',vest:'Punk',shirt:'Adventurer'},legs:{jeans:'Casual2',shorts:'Casual',suit:'Suit',ripped:'Punk',cargo:'Adventurer',swim:'Beach'}},
 women:{hair:{bob:'Casual',updo:'Formal',sleek:'Soldier',side:'SciFi',mohawk:'Punk',witch:'Witch'},top:{tee:'Casual',dress:'Formal',crop:'Punk',blazer:'Suit',witch:'Witch',tank:'Soldier'},legs:{pants:'Casual',dress:'Formal',ripped:'Punk',suit:'Suit',witch:'Witch',cargo:'Soldier'}}};
// הדמויות הוחלפו ב־tools/bake-people.mjs (MakeHuman). כאן נשארים רק האביזרים של העולם
for(const sex of []){const docs={};let joints=null,ref=null;const O=out[sex];O.parts={};
  for(const kind of ['hair','top','legs'])for(const[id,f]of Object.entries(pick[sex][kind])){
    const doc=docs[f]??=await io.read(`${G}modular_${sex}/${f}.glb`);
    for(const node of doc.getRoot().listNodes().filter(n=>n.getMesh()&&n.getSkin())){const nm=node.getMesh().getName();const isP={hair:/Head$/,top:/Body$/,legs:/(Legs|Pants|Feet)$/}[kind].test(nm);if(!isP)continue;
      const sk=node.getSkin();const js=sk.listJoints();const names=js.map(j=>j.getName());const ib=sk.getInverseBindMatrices();
      if(!joints){joints=names;ref=js.map((j,i)=>{const m=mat4(ib.getElement(i,[]));return m});
        O.joints=js.map((j,i)=>{const par=js.findIndex(q=>q.listChildren().includes(j));const wm=mat4(j.getWorldMatrix());const a=new T.Vector3(),b=new T.Quaternion(),c=new T.Vector3();wm.decompose(a,b,c);return {n:names[i],p:par,w:new T.Matrix4().compose(a,b,new T.Vector3(1,1,1)).elements.map(x=>+x.toFixed(5))}});
        O.G=mat4(js[1].getWorldMatrix()).multiply(ref[1]);js.forEach((j,i)=>{const g2=mat4(j.getWorldMatrix()).multiply(ref[i]);const d=Math.max(...g2.elements.map((x,k)=>Math.abs(x-O.G.elements[k])));if(d>0.02)console.log('rest!=bind',names[i],d.toFixed(3))});console.log(sex,'G',O.G.elements.map(x=>+x.toFixed(3)).join())}
      const remap=names.map(n=>joints.indexOf(n));
      // bring to the reference bind: v' = refBind * ib * v (per joint) ; check identical
      let dmax=0;names.forEach((n,i)=>{const m=mat4(ib.getElement(i,[]));const r=ref[remap[i]];m.elements.forEach((x,k)=>dmax=Math.max(dmax,Math.abs(x-r.elements[k])))});
      if(dmax>1e-3)console.log('bind differs',sex,f,nm,dmax.toFixed(4));
      const key=kind+':'+id;const E=O.parts[key]??={tris:[],slots:[]};
      for(const pr of prims(node)){const mt=pr.getMaterial();const sn=/Feet$/.test(nm)?'F_'+mt.getName():mt.getName();let s=E.slots.findIndex(q=>q[0]===sn);if(s<0){s=E.slots.length;E.slots.push([sn,lin(mt.getBaseColorFactor())])}
        const P=pr.getAttribute('POSITION'),J=pr.getAttribute('JOINTS_0'),W=pr.getAttribute('WEIGHTS_0'),I=pr.getIndices();const cnt=I?I.getCount():P.getCount();
        for(let t=0;t<cnt;t+=3){const T3={p:[],slot:s,j:[],w:[]};for(let k=0;k<3;k++){const v=I?I.getScalar(t+k):t+k;T3.p.push(new T.Vector3(...P.getElement(v,[])).applyMatrix4(O.G));T3.j.push(J.getElement(v,[]).map(x=>remap[x]));T3.w.push(W.getElement(v,[]))}E.tris.push(T3)}}
    }}
  let tot=0;for(const[k,E]of Object.entries(O.parts)){const g=build(E.tris,k.startsWith('hair')?50:62,true);O.parts[k]={...pack(g,true),s:E.slots};tot+=g.verts.length}
  delete O.G;console.log(sex,'verts',tot,'joints',joints.length);for(const[k,E]of Object.entries(O.parts))console.log('  ',k,E.n,E.k/3,E.s.map(s=>s.join('=')).join(' '))}
// ---- props
const PR={chair:['house_interior_pack/Chair_2',40],table:['house_interior_pack/Table_RoundSmall',40],couch:['house_interior_pack/Couch_Medium1',50],plantA:['house_interior_pack/Houseplant_6',50],plantB:['house_interior_pack/Houseplant_5',50],lamp:['house_interior_pack/Light_Floor3',50],curtain:['house_interior_pack/Curtains_Double',50],
 palmA:['nature_pack/PalmTree_1',45],palmB:['nature_pack/PalmTree_3',45],fern:['nature_pack/Plant_1',45],bush:['nature_pack/BushBerries_1',50],flower:['nature_pack/Flowers',45],grass:['nature_pack/Grass',45],rockA:['nature_pack/Rock_Moss_2',30],rockB:['nature_pack/Rock_Moss_5',30],tree:['nature_pack/CommonTree_2',45],
 houseA:['buildings_pack_3/2Story_Balcony_Mat',20],houseC:['buildings_pack_3/4Story_Mat',20],street:['street_pack/Streetlight_Triple',40],
 heart:['platformer_game_pack/Heart',60],star:['platformer_game_pack/Star',35],gemP:['platformer_game_pack/Gem_Pink',10],gemB:['platformer_game_pack/Gem_Blue',10],cloud:['platformer_game_pack/Cloud_1',80]};
let pt=0;for(const[k,[f,cr]]of Object.entries(PR)){const doc=await io.read(G+f+'.glb');const tris=[],slots=[];const scene=doc.getRoot().getDefaultScene()||doc.getRoot().listScenes()[0];
  scene.traverse(node=>{if(!node.getMesh())return;const M=mat4(node.getWorldMatrix());for(const pr of prims(node)){const mt=pr.getMaterial();const nm=mt?.getName()||'x';let s=slots.findIndex(q=>q[0]===nm);if(s<0){s=slots.length;slots.push([nm,lin(mt?.getBaseColorFactor()||[1,1,1])])}const P=pr.getAttribute('POSITION'),I=pr.getIndices();const cnt=I?I.getCount():P.getCount();for(let t=0;t<cnt;t+=3){const q={p:[],slot:s};for(let c=0;c<3;c++)q.p.push(new T.Vector3(...P.getElement(I?I.getScalar(t+c):t+c,[])).applyMatrix4(M));if(M.determinant()<0)q.p.reverse();tris.push(q)}}});
  const g=build(tris,cr,false);out.props[k]={...pack(g,false),s:slots};pt+=g.verts.length;console.log(k,g.verts.length,g.idx.length/3,slots.map(s=>s.join('=')).join(' '))}
console.log('props verts',pt);
const js=Buffer.from(JSON.stringify(out));const pad=(4-(js.length%4))%4;const head=Buffer.alloc(8);head.writeUInt32LE(0x33444253,0);head.writeUInt32LE(js.length+pad,4);
const all=Buffer.concat([head,js,Buffer.alloc(pad,32),...chunks]);fs.writeFileSync('models/world.dat',zlib.gzipSync(all,{level:9}));console.log('bytes',all.length, 'json',js.length);
