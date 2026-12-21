import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI
let seed=481201
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
function canvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function grain(){
 return canvas(2048,1024,(c,w,h)=>{
  const im=c.createImageData(w,h),p=im.data
  let k=0
  const wave=Float32Array.from({length:w},(_,x)=>6*Math.sin(x*.004)+3*Math.sin(x*.0026+2)+1.5*Math.sin(.016*x)+.6*Math.sin(.039*x))
  const lines=Float32Array.from({length:2048},()=>rnd()-.5)
  for(let y=0;y<h;y++){
   const plank=Math.floor(y/205),offset=plank*64,bias=[-3,6,-5,5,0][plank]
   const bend=Math.sin(y*.019+2)*.66+1.17
   for(let x=0;x<w;x++){
    const v=120+y+wave[x]*bend+offset
    let a=v*.172+.35*Math.sin(v*.15)+.9*Math.sin(v*.072)+.001*x
    let m=Math.sin(a)+.28*Math.sin(3*a)+.24*Math.sin(2*a+11)
    let l=lines[Math.floor(v)]*(1-v%1)+lines[Math.floor(v)+1]*(v%1)
    let s=11*l+5*Math.sin(v*1.92+a)+5*m-21*Math.pow((1+Math.cos(a))*.5,16)+bias+(rnd()-.5)*10
    if(y%205===0)s-=19
    p[k++]=159+s;p[k++]=96+s*.86;p[k++]=52+s*.62;p[k++]=255
   }
  }
  c.putImageData(im,0,0)
  for(let i=0;i<2400;i++){
   const x=rnd()*w,y=rnd()*h
   c.strokeStyle=i%3?'rgba(52,18,2,.15)':'rgba(255,217,161,.12)'
   c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rnd()*32,y+(rnd()-.5)*1.18);c.stroke()
  }
 })
}
function fabric(){
 return canvas(2048,1024,(c,w,h)=>{
  const im=c.createImageData(w,h),p=im.data
  for(let i=0,k=0;i<w*h;i++){
   const x=i%w,y=Math.floor(i/w),v=10*rnd()+10*rnd()+5*((x+y)%2)-11+1.7*Math.sin(.016*x)*Math.cos(.027*y)
   p[k++]=40+v;p[k++]=65+v;p[k++]=66+v;p[k++]=255
  }
  c.putImageData(im,0,0)
  c.strokeStyle='#162e2e';c.lineWidth=6;c.beginPath();c.roundRect(12,12,w-24,h-24,39);c.stroke()
  c.lineWidth=2.5;c.strokeStyle='#809386';c.setLineDash([5,4]);c.stroke();c.setLineDash([])
  c.strokeStyle='rgba(186,195,171,.45)';c.lineWidth=1.5
  for(let j=0;j<=80;j++){
   const x=w*.5+(j-40)*w/87
   c.beginPath();c.moveTo(x,h-35);c.lineTo(x,h-(j%10===0?57:j%5===0?51:44));c.stroke()
   if(j%10===0){c.fillStyle='#9dada1';c.font='16px Consolas';c.textAlign='center';c.fillText(String(j),x,h-65)}
  }
  for(const x0 of [56,w-56])for(const y0 of [54,h-129]){
   c.beginPath();c.moveTo(x0-9,y0);c.lineTo(x0+9,y0);c.moveTo(x0,y0-9);c.lineTo(x0,y0+9);c.stroke()
  }
  c.fillStyle='#9cada3';c.font='bold 22px Arial';c.fillText('C A R D R O O M',w-213,67)
  c.fillStyle='#d8b464';for(let i=0;i<4;i++)c.fillRect(w-337+i*8,49-i*3,5,16)
 })
}
function landscape(night,poster=false){
 return canvas(1024,700,(c,w,h)=>{
  let g=c.createLinearGradient(0,0,0,h*.8)
  g.addColorStop(0,night?'#071226':'#79afbe');g.addColorStop(.76,night?'#394466':'#f8dfb6');g.addColorStop(1,night?'#d28477':'#f8b56c')
  c.fillStyle=poster?'#f5dfb8':g;c.fillRect(0,0,w,h)
  if(night){for(let i=0;i<240;i++){c.fillStyle='rgba(254,246,207,'+rnd()+')';c.fillRect(rnd()*w,rnd()*h*.67,rnd()*3,2)}}
  c.beginPath();c.arc(671,234,poster?113:40,0,pi*2);c.fillStyle=poster?'#d75529':night?'#fff9e0':'#fff8cb';c.fill()
  for(let i=0;i<6;i++){
   const y0=315+i*67
   c.fillStyle=(poster?['#c6875a','#a56a45','#6f6446','#3f615a','#26444a','#182d35']:night?['#3b4561','#2d3756','#232e4a','#182238','#141d2b','#0e162a']:['#96a5a0','#718f91','#567779','#3b6260','#2b4f4e','#203d3e'])[i]
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w;x+=2){
    const y=y0+81*Math.sin(x*.006+i*1.16)+21*Math.cos(.026*x+i*8)+7*Math.sin(x*.072+i)+5*rnd()
    c.lineTo(x,y)
    if(i>2&&!poster&&rnd()<.19){c.lineTo(x+3,y-(i-2)*rnd()*31);c.lineTo(x+7,y)}
   }
   c.lineTo(w,h);c.closePath();c.fill()
  }
  if(poster){c.font='bold 43px Arial';c.fillStyle='#1f393b';c.fillText('A L P I N E',58,81);c.font='21px Consolas';c.fillText('46° 36′ N   /   12° 02′ E',60,122)}
 })
}
// Combine opaque parts within each prop, so off-screen props still cull
// independently. Transparent faces (including the clock) keep their draw order.
function batchProps(parent){
 const batches=new Map()
 for(const part of parent.children){
  if(part.isGroup)batchProps(part)
  if(!part.isMesh||part.material.transparent)continue
  const g=part.geometry
  const key=[part.material.id,part.castShadow,part.receiveShadow,!!g.index,!!g.attributes.uv].join(':')
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(part)
 }
 for(const parts of batches.values()){
  if(parts.length<2)continue
  const first=parts[0]
  for(const part of parts)part.updateMatrix()
  let mesh
  if(parts.every(part=>part.geometry===first.geometry)){
   mesh=new T.InstancedMesh(first.geometry,first.material,parts.length)
   parts.forEach((part,i)=>mesh.setMatrixAt(i,part.matrix))
  }else{
   const geometry=mergeGeometries(parts.map(part=>new T.BufferGeometry().copy(part.geometry).applyMatrix4(part.matrix)))
   if(!geometry)continue
   mesh=new T.Mesh(geometry,first.material)
  }
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow
  parent.remove(...parts)
  parent.add(mesh)
 }
}
function buildRoom(scene,renderer){
 const room=new T.Group();scene.add(room)
 const pm=new T.PMREMGenerator(renderer),set=new RoomEnvironment()
 const env=pm.fromScene(set,.04,.1,100,{size:128});scene.environment=env.texture
 scene.environmentIntensity=.43;pm.dispose();set.dispose()
 const M=(color,roughness=.65,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
 const basic=(color,map)=>new T.MeshBasicMaterial({color,map:map||null,toneMapped:false})
 const geo=new Map(),materials=new Map()
 function mat(m){if(m.isMaterial)return m;if(!materials.has(m))materials.set(m,M(m));return materials.get(m)}
 const add=(parent,geometry,m,x,y,z,cast=true)=>{
  const mesh=new T.Mesh(geometry,mat(m),x,y,z);mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 const group=(x=0,y=0,z=0,p=room)=>{let o=new T.Group();o.position.set(x,y,z);p.add(o);return o}
 function box(p,m,x,y,z,w,h,d,b=0){
  const key=[w,h,d,b].join(':')
  // RoundedBoxGeometry expands every triangle. Index shared corners before
  // batching, taking both normals and UV seams into account.
  if(!geo.has(key))geo.set(key,b?mergeVertices(new RoundedBoxGeometry(w,h,d,2,b),1e-7):new T.BoxGeometry(w,h,d))
  return add(p,geo.get(key),m,x,y,z)
 }
 function cyl(p,m,x,y,z,r,h,rb=r,n=48){return add(p,new T.CylinderGeometry(r,rb,h,n),m,x,y,z)}
 const sphere=new T.SphereGeometry(1,24,14)
 function sph(p,m,x,y,z,a,b=a,d=a){
  const o=add(p,sphere,m,x,y,z);o.scale.set(a,b,d);return o
 }
 function between(p,m,a,b,r,rb=r){
  const u=V(...a),v=V(...b),center=u.clone().lerp(v,.5)
  const o=cyl(p,m,...center.toArray(),r,u.distanceTo(v),rb,18)
  o.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());return o
 }
 function pipe(p,m,points,r){
  const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)))
  return add(p,new T.TubeGeometry(curve,32,r,9,false),m,0,0,0)
 }
 const quad=(p,m,x,y,z,w,h)=>add(p,new T.PlaneGeometry(w,h),m,x,y,z,false)
 const woodTex=grain(),wood=M(0xffffff,.43,.05,{map:woodTex,bumpMap:woodTex,bumpScale:.005})
 const walnut=M(0x9b8272,.49,0,{map:woodTex}),oak=M(0xffdfb9,.48,0,{map:woodTex})
 const coal=M(0x1c2427,.4,.29),rubber=M(0x121919,.87),gold=M(0xc08c4a,.3,.72),silver=M(0xc4c1b6,.29,.81),enamel=M(0x31534f,.27,.14)
 const page=M(0xe7d6b9,.89),stone=M(0xe4cfb4,.58),clay=M(0xb55e39,.53)
 const aoTex=canvas(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#000f');g.addColorStop(.45,'#0009');g.addColorStop(.8,'#0002');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 function blob(p,x,y,z,w,h,opacity=.65){
  let t=new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity,depthWrite:false})
  const m=quad(p,t,x,y,z,w,h);m.rotation.x=-pi/2;m.receiveShadow=false;return m
 }
 box(room,wood,0,-.164,0,14,.32,7.85,.079)
 box(room,walnut,0,-.365,.02,13.85,.107,7.65,.04)
 const legs=group()
 for(const x of [-6.1,6.1]){
  box(legs,coal,x,-3.93,0,.53,7.4,5.7,.06)
  box(legs,walnut,x*.9,-3.99,1.02,1.41,7.1,5.32,.051)
 }
 const pad=fabric(),felt=M(0xffffff,.91,0,{map:pad,bumpMap:pad,bumpScale:.003})
 box(room,0x182625,0,.029,.52,8.7,.062,4.36,.03)
 box(room,felt,0,.064,.52,8.695,.026,4.351,.012)
 const shelf=group(-.98,0,-2.81)
 box(shelf,walnut,0,.796,0,7.98,.157,1.66,.048)
 box(shelf,oak,0,.792,.833,7.72,.035,.013,.005)
 for(const x of [-3.62,3.62]){
  box(shelf,coal,x,.357,0,.14,.721,1.33,.037)
  box(shelf,gold,x,.053,0,.176,.07,1.37,.026)
  blob(shelf,x,.003,0,1.2,2.25)
 }
 blob(room,-1,.004,-2.64,11.7,3.75,.72)
 const clock=group(-.6,.877,.06,shelf)
 box(clock,wood,0,.475,0,2.32,.89,.676,.12)
 box(clock,coal,0,.475,.315,2.21,.785,.11,.052)
 box(clock,M(0x111617,.31,.15),0,.472,.365,2.13,.716,.028,.014)
 const digits=canvas(680,196,()=>{}),dm=basic(0xffffff,digits)
 dm.transparent=true;quad(clock,dm,0,.479,.384,2.076,.603)
 cyl(clock,gold,.745,.943,0,.09,.07)
 for(let i=0;i<2;i++)cyl(clock,rubber,(i-.5)*1.72,.029,0,.13,.058)
 blob(clock,0,.002,0,3.24,1.15)
 let clockValue=''
 function tick(){
  let now=new Date(),s=now.toTimeString().slice(0,5)
  if(s===clockValue)return
  clockValue=s
  const c=digits.image.getContext('2d');c.clearRect(0,0,680,196)
  c.fillStyle='#ffdd9b';c.shadowColor='#ff9b4d';c.shadowBlur=12;c.textAlign='center';c.font='bold 174px Consolas';c.fillText(s,310,152)
  c.font='bold 27px Consolas';c.fillStyle='#ffd785';c.fillText(['SUN','MON','TUE','WED','THU','FRI','SAT'][now.getDay()],609,89)
  c.font='24px Consolas';c.fillText(String(now.getDate()).padStart(2,'0'),609,125);digits.needsUpdate=true
 }
 tick()
 function books(p,x,y,z,n,w,d,h,cols){
  for(let i=0;i<n;i++){
   const o=group(x,y+i*h,z,p);o.rotation.y=(rnd()-.5)*.21
   box(o,page,0,h*.5,0,w-.069,h-.05,d-.06,.011)
   for(const j of [.016,h-.016])box(o,cols[i],0,j,0,w,.032,d,.009)
   box(o,cols[i],0,h*.5,d/2,w,h,.048,.018)
   for(const xx of [-w/2+.139,-w/2+.21,w/2-.15])box(o,gold,xx,h/2,d/2+.027,.023,h*.88,.012)
   for(let a=0;a<3;a++)box(o,page,0,h*(.31+a*.18),d/2+.027,(.28+rnd()*.23)*w,.012,.007)
  }
 }
 books(shelf,2.01,.875,.024,3,2.18,1.34,.258,[0x91472e,0xcb9947,0x245452])
 books(room,.3,0,-2.79,2,2.84,1.38,.203,[0x26383b,0x9d684a])

 function plant(x,y,z,f,p=room){
  const g=group(x,y,z,p);g.scale.setScalar(f)
  blob(g,0,.004,0,2.47,2.1)
  cyl(g,stone,0,.47,0,.664,.91,.49)
  cyl(g,stone,0,.897,0,.701,.14,.691)
  cyl(g,0x291b11,0,.972,0,.635,.03)
  cyl(g,clay,0,.079,0,.548,.11)
  for(let j=0;j<38;j++){
   const t=2*pi*j/38
   between(g,stone,[.487*Math.cos(t),.098,.487*Math.sin(t)],[.651*Math.cos(t),.849,.651*Math.sin(t)],.028)
  }
  const leaves=[0x526723,0x235638,0x567c39,0x17442b,0x769235].map(color=>M(color,.45))
  for(let j=0;j<37;j++){
   const t=j*2.399,rad=.42+(.66+j/82)*rnd(),len=.78+1.26*rnd()
   let a=V(Math.cos(t)*rad,0,Math.sin(t)*rad),b=V(a.x*.24,.96,a.z*.24)
   const tip=V(a.x*1.28,1+len*(1.1-rad*.6),a.z*1.28),mid=tip.clone().lerp(b,.5)
   mid.y+=.32
   const c=new T.QuadraticBezierCurve3(b,mid,tip)
   const g0=new T.BufferGeometry(),verts=[],ind=[]
   for(let k=0;k<=10;k++){
    let u=k/10,h=c.getPoint(u),w=(.14+j%5*.037)*Math.pow(Math.sin(pi*u),.71)
    for(let s=-1;s<2;s++)verts.push(h.x+s*w*Math.sin(t),h.y-.26*w*Math.abs(s),h.z-s*w*Math.cos(t))
    let i=3*k;if(k)ind.push(i-3,i,i+1,i-3,i+1,i-2,i-2,i+1,i+2,i-2,i+2,i-1)
   }
   g0.setAttribute('position',new T.Float32BufferAttribute(verts,3));g0.setIndex(ind);g0.computeVertexNormals()
   const m=leaves[j%5];m.side=T.DoubleSide
   add(g,g0,m,0,0,0)
   between(g,0x6e803f,b.toArray(),c.getPoint(.74).toArray(),.008,.012)
  }
 }
 plant(-5.27,0,-1.305,1.25)
 plant(2.08,1.661,-.04,.51,shelf)
 // Single bookshelf loudspeaker
 function speaker(x,y,z,angle){
  const g=group(x,y,z);g.rotation.y=angle
  box(g,wood,0,1.386,0,1.64,2.72,1.45,.099)
  box(g,coal,0,1.38,.682,1.54,2.61,.173,.08)
  const screws=group(0,0,0,g)
  for(let [v,r] of [[.92,.63],[2.122,.397]]){
   for(const [rr,dep,m] of [[1,.77,rubber],[.91,.832,silver],[.88,.85,coal],[.76,.86,rubber],[.64,.875,coal]]){
    cyl(g,m,0,v,dep,r*rr,.045).rotation.x=pi/2
   }
   sph(g,0x121619,0,v,.881,r*.334,r*.334,r*.18)
   for(let j=0;j<6;j++)sph(screws,silver,r*.932*Math.cos(j*pi/3),v+r*.932*Math.sin(j*pi/3),.841,.025)
  }
  box(g,gold,0,.165,.78,.334,.06,.03,.011)
  blob(g,0,.004,0,2.85,2.53)
 }
 speaker(3.988,0,-2.756,-.235)
 // Angled task lamp with a brass elbow and a warm bulb
 const lamp=group(5.81,0,-1.82)
 blob(lamp,0,.004,0,2.94,2.93)
 cyl(lamp,rubber,0,.044,0,1.03,.08)
 cyl(lamp,coal,0,.14,0,.958,.142,1.035)
 cyl(lamp,gold,0,.22,0,.227,.11)
 cyl(lamp,coal,0,1.89,0,.087,3.34)
 cyl(lamp,gold,0,3.58,0,.139,.426)
 between(lamp,gold,[.23,3.38,-.17],[-1.48,4.287,1.07],.074)
 sph(lamp,gold,-1.47,4.28,1.07,.15)
 const head=group(-1.444,4.2,1.07,lamp);head.rotation.z=-.53;head.rotation.x=-.14
 cyl(head,enamel,0,-.355,0,.287,.623,.34)
 cyl(head,enamel,0,-1.088,0,.34,.874,.87)
 cyl(head,gold,0,-1.525,0,.87,.045,.87)
 const diffuser=basic(0xffefbc)
 cyl(head,diffuser,0,-1.566,0,.825,.047)
 for(let j=0;j<8;j++)box(head,coal,Math.cos(j*pi/4)*.309,-.449,Math.sin(j*pi/4)*.309,.066,.246,.057,.018).rotation.y=-j*pi/4
 pipe(lamp,coal,[[0,.09,-.3],[.28,.23,-1.12],[-.26,.053,-1.88],[-.33,.06,-2.22],[-.35,-1,-2.33]],.038)
 const light=new T.SpotLight(0xffc078,35,11,.86,.89,2)
 light.position.set(3.55,2.682,-.43);light.target.position.set(2.51,0,.43);scene.add(light,light.target)
 // Stoneware, tea, coaster and sketchbook
 const cup=group(5.553,0,.733)
 blob(cup,0,.005,0,2.19,2.37)
 cyl(cup,0x966440,0,.055,0,.712,.1)
 cyl(cup,0x68402d,0,.109,0,.659,.021)
 cyl(cup,enamel,0,.623,0,.571,.99,.438)
 cyl(cup,stone,0,1.134,0,.57,.067)
 cyl(cup,0xa58b6a,0,1.17,0,.519,.013)
 cyl(cup,M(0x29140e,.17),0,1.18,0,.496,.013)
 const handle=add(cup,new T.TorusGeometry(.321,.086,16,32),enamel,.553,.658,0)
 cup.rotation.y=-.59
 const book=group(-5.761,.006,1.342);book.rotation.y=-.24
 blob(book,0,0,0,3.38,4.24)
 box(book,0x3c2015,0,.048,0,2.152,.076,2.95,.05)
 box(book,page,0,.135,0,2.11,.158,2.89,.032)
 box(book,M(0x995031,.68),0,.238,0,2.159,.066,2.958,.03)
 box(book,0x47271b,-1.04,.143,0,.108,.25,2.94,.05)
 box(book,0x362621,.806,.277,0,.118,.025,2.98,.012)
 const pencil=group(.224,.339,-.16,book);pencil.rotation.y=-.13
 between(pencil,0xd09738,[0,0,-1.07],[0,0,.884],.061)
 between(pencil,page,[0,0,.884],[0,0,1.136],.012,.061)
 between(pencil,coal,[0,0,1.125],[0,0,1.19],.002,.019)
 between(pencil,gold,[0,0,-1.18],[0,0,-1.011],.065)
 between(pencil,0xd77765,[0,0,-1.294],[0,0,-1.172],.06)
 // Side wall, framed print and slatted timber
 box(room,0x496562,0,2,-5.2,33,21,.28)
 box(room,0x314443,10.88,2,2,.24,21,16)
 box(room,walnut,0,-7.72,0,32,.25,30)
 const slats=group()
 for(let j=0;j<27;j++){
  box(slats,walnut,3.13+j*.288,2,-4.91,.212,21,.175,.018)
 }
 const frame=group(-.365,4.448,-4.859)
 box(frame,walnut,0,0,0,5.72,4.242,.22,.043)
 box(frame,page,0,0,.109,5.53,4.04,.06)
 quad(frame,M(0xffffff,.88,0,{map:landscape(false,true)}),0,0,.15,4.92,3.39)
 const day=landscape(false),dusk=landscape(true)
 const viewMat=basic(0xffffff,day)
 quad(room,viewMat,-7.07,4.9,-4.99,7.27,9.41)
 for(const x of [-10.65,-8.1,-5.73,-3.46])box(room,coal,x,4.92,-4.807,.124,9.6,.303)
 for(const y of [.16,4.62,9.63])box(room,coal,-7.038,y,-4.78,7.445,.162,.359)
 box(room,oak,-7.09,.092,-4.63,7.61,.18,.871,.032)
 box(room,0x395558,-10.643,3,2,.324,22,16)
 const bindings=group()
 for(let j=0;j<12;j++){
  const x=-5.7+j*.451
  box(bindings,j%3===0?enamel:j%3===1?clay:coal,x,0.668,-4.38,.388,1.28+(.39*rnd()),.759,.027)
 }
 const sky=new T.HemisphereLight(0xe3f1ff,0xffdfbf,1.12);scene.add(sky)
 const sun=new T.DirectionalLight(0xffebcd,2.52)
 sun.position.set(-4,7.9,-3.7);sun.target.position.set(0,0,.5);sun.castShadow=true
 sun.shadow.mapSize.setScalar(1536)
 Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.1,far:23})
 sun.shadow.bias=-.00021;sun.shadow.normalBias=.011;sun.shadow.radius=3;sun.shadow.camera.updateProjectionMatrix()
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xe6f1ff,1.03);fill.position.set(3.3,4.9,4.21);scene.add(fill)
 const rim=new T.PointLight(0xffbb78,8,6);rim.position.set(-.8,.49,-2.26);scene.add(rim)
 const deskLight=new T.SpotLight(0xffe7c9,24,12,.78,.85,2)
 deskLight.position.set(-1.5,3.6,2.9)
 deskLight.target.position.set(0,.09,.52)
 scene.add(deskLight,deskLight.target)
 const strip=basic(0xffdc95);box(shelf,strip,0,.699,.709,7.1,.029,.039)
 function mood(night){
  sun.intensity=night?.62:2.32;sun.color.set(night?0x91b6ff:0xffe6cc)
  viewMat.map=night?dusk:day;sky.intensity=night?.41:1.05
  fill.color.set(night?0x91bdff:0xe6f1ff)
  fill.intensity=night?.82:.87
  scene.environmentIntensity=night?.23:.39
  rim.intensity=night?9:2.5
  deskLight.intensity=night?45:26
  light.intensity=night?51:22
 }
 mood(false)
 batchProps(room)
 return {mood,tick,room,blob}
}
export {buildRoom}
