import * as T from 'three'
import {buildRoom} from './room'
import {loadCard} from './cards'
import {$,db,identify,catalogue,read,save,toast,icon} from './ui'
const V=(...v)=>new T.Vector3(...v),clamp=T.MathUtils.clamp,pi=Math.PI
const Q=(x=0,y=0,z=0,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
const canvas=$('room'),MIDDLE=.52,HEIGHT=.077
let renderer
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})}
catch(e){$('loadingText').textContent='WebGL 2 is unavailable. Enable hardware acceleration or open Play.html in Chrome.';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13
renderer.setClearColor(0x394440)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.009,60)
const {blob,mood,tick}=buildRoom(scene,renderer)
let night=read('night',false),sound=read('sound',true),audio
function beep(f=612,d=.075,g=.037){
 if(!sound||!window.AudioContext)return
 try{
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
  o.type='sine';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.49,t+d)
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.005);v.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(v);v.connect(audio.destination);o.start();o.stop(t+d+.01)
 }catch{}
}
function labels(){
 $('light').innerHTML=icon(night?'moon':'sun');$('sound').innerHTML=icon(sound?'sound':'mute')
 mood(night)
}
labels()
const shadow=blob(scene,0,HEIGHT+.002,0,1,1,.63)
const contact=blob(scene,0,HEIGHT+.001,0,1,1,.84)
const marker=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xf7c46a,transparent:true,opacity:.15,depthWrite:false}))
marker.rotation.x=-pi/2;scene.add(marker)
const rim=new T.LineSegments(new T.EdgesGeometry(marker.geometry),new T.LineBasicMaterial({color:0xffdf95}));marker.add(rim)
const scrim=new T.Mesh(new T.PlaneGeometry(40,30),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,color:0x071313}))
scrim.renderOrder=3;scene.add(scrim)
let card=null,backup=null,busy=false,placing=false,inspect=false,spinning=false,speed=0,hide=false
let x=0,z=MIDDLE,yaw=-.135,over=false,zoom=1,azimuth=.068,elev=.704
let cameraAt=V(0,.136,.436),cameraGoal=cameraAt.clone(),distance=8.98,curAngle=azimuth,curElev=elev
let spinRot=Q(),viewRot=Q(),detailZoom=1,detailGoal=1,pan=new T.Vector2(),drag=null,lift=0
const plane=new T.Plane(V(0,1,0),-HEIGHT)
const ray=new T.Raycaster(),pointer=new T.Vector2(),tmp=V()
const previous=()=>({id:card?.id??0,x,z,yaw,over})
const record=()=>{if(!placing&&!busy)save('desk',previous())}
const active=()=>card&&db.get(card.id)
const open=catalogue(choose,active,beep)
const modals=()=>$('library').open||$('help').open
const currentFit=()=>Math.min(1,4.22/Math.max(.001,Math.abs(Math.sin(yaw))*card.size.x+Math.abs(Math.cos(yaw))*card.size.z))
const halfFov=()=>Math.tan(camera.fov*Math.PI/360)
function resize(){
 const w=innerWidth,h=innerHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(3300000/(w*h))))
 renderer.setSize(w,h,false);camera.aspect=w/h
 camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
let lastWake=performance.now(),lastDraw=0
function wake(){lastWake=performance.now()}
for(const event of ['keydown','pointerdown','pointerup','click','wheel','resize','focus'])addEventListener(event,wake,true)
addEventListener('pointermove',()=>{if(placing||drag)wake()})
function hud(){
 wake()
 const has=!!card&&!placing
 $('hud').hidden=hide;$('shade').hidden=hide
 $('browse').hidden=inspect||placing;$('back').hidden=$('views').hidden=!inspect
 $('placement').hidden=!placing;$('empty').hidden=!!card||busy
 $('footer').hidden=$('hint').hidden=!has
 $('inspect').hidden=inspect;$('putdown').hidden=!inspect
 $('remove').hidden=inspect
 $('spin').disabled=!card?.fans.length
 $('spin').classList.toggle('active',spinning)
 $('spin').setAttribute('aria-pressed',String(spinning))
 $('spin').title=card?.fans.length?(spinning?'Stop fans (S)':'Spin fans (S)'):'No moving fans on this model'
 $('hint').textContent=inspect?'Drag to rotate   ·   Right drag to pan   ·   Scroll to zoom':'Drag to move   ·   Right drag to turn   ·   Scroll to zoom'
 if(card)identify(active())
}
function homeCamera(){cameraGoal.set(0,.136,.436);zoom=1;azimuth=.068;elev=.704}
function bound(){
 const s=card.size,scale=currentFit(),fit=Math.abs(Math.cos(yaw)),side=Math.abs(Math.sin(yaw))
 const maxX=Math.max(0,4.293-(s.x*fit+s.z*side)*.5*scale),maxZ=Math.max(0,2.126-(s.x*side+s.z*fit)*.5*scale)
 x=clamp(x,-maxX,maxX);z=clamp(z,MIDDLE-maxZ,MIDDLE+maxZ)
}
function preset(k){
 const poses={front:Q(pi/2),back:Q(-pi/2),ports:Q(0,pi/2,0),edge:Q(0,pi,0)}
 spinRot.copy(poses[k]||Q(1.143,-.19,.135,'ZXY'))
 detailGoal=1;pan.set(0,0)
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{preset(b.dataset.view);beep()}
async function choose(id,initial=null){
 if(busy)return
 busy=true;drag=null;spinning=false;speed=0
 if(!initial){beep(760);canvas.style.cursor='wait'}
 let next
 try{next=await loadCard(id)}catch(e){
  console.error(e);busy=false;canvas.style.cursor='default';toast('Could not open that model. Please try another.');hud();return
 }
 if(initial){card?.dispose()}else{
  backup={card,pose:previous()}
  card?.group.removeFromParent()
 }
 card=next;scene.add(card.group)
 x=initial?.x??0;z=initial?.z??MIDDLE;yaw=initial?.yaw??-.135;over=initial?.over??false
 inspect=false;placing=!initial;busy=false;homeCamera();bound()
 card.group.scale.setScalar(currentFit())
 card.group.position.set(x,HEIGHT+card.size.y*currentFit()*.5+(initial?.id?0:.5),z)
 card.group.quaternion.copy(Q(over?pi:0,yaw,0,'YXZ'))
 canvas.style.cursor=placing?'crosshair':'default';hud()
}
function place(){
 if(!placing||!card)return
 backup?.card?.dispose();backup=null;placing=false;canvas.style.cursor='default'
 beep(161,.14,.106);setTimeout(()=>beep(340,.07,.028),43);record();hud()
}
function cancel(){
 if(!placing)return
 card?.dispose()
 const p=backup.pose;card=backup.card;backup=null;placing=false
 if(card){scene.add(card.group);x=p.x;z=p.z;yaw=p.yaw;over=p.over}
 canvas.style.cursor='default';beep(338);hud()
}
function clearDesk(){
 if(!card||busy||placing||inspect)return
 card.dispose();card=null;spinning=false;beep(221);homeCamera();hud();record()
}
function toggleInspect(){
 if(!card||placing||busy)return
 drag=null;inspect=!inspect
 if(inspect){preset();viewRot.copy(spinRot);detailZoom=1;homeCamera();beep(540,.11)}
 else {beep(277);record()}
 hud()
}
function flip(){
 if(!card)return
 if(inspect)spinRot.premultiply(Q(0,pi,0))
 else {over=!over;record()}
 beep(390)
}
function reset(){
 if(inspect)preset()
 else {homeCamera();x=0;z=MIDDLE;over=false;yaw=-.135;record()}
 beep(490)
}
function fans(){
 if(!card||!card.fans.length||placing)return
 spinning=!spinning;hud();beep(spinning?870:440)
}
function zoomBy(delta,px=0,py=0){
 if(inspect){
  let before=detailGoal;detailGoal=clamp(detailGoal*Math.exp(delta),.46,6)
  const factor=detailGoal/before
  pan.x=px+(pan.x-px)*factor;pan.y=py+(pan.y-py)*factor
  limitPan()
 }else {
  zoom=clamp(zoom*Math.exp(delta),.552,card?Math.min(22,7.4/card.size.length()+2.8):1.4)
  if(zoom>1&&card){
   const a=clamp((zoom-1)*3,0,1)
   cameraGoal.set(x*a,.136+(card.size.y*.5-.024)*a,(1-a)*.436+z*a)
  }else cameraGoal.set(0,.136,.436)
 }
}
function limitPan(){
 pan.x=clamp(pan.x,-.84*detailGoal,.84*detailGoal);pan.y=clamp(pan.y,-.7*detailGoal,.7*detailGoal)
}
function mouse(e){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(pointer,camera)
}
function onCard(){
 if(!card)return false
 if(inspect)return true
 card.group.updateMatrixWorld()
 const ext=card.size.clone().multiplyScalar(.5);ext.y=Math.max(ext.y,.07)
 return ray.ray.clone().applyMatrix4(card.group.matrixWorld.clone().invert()).intersectsBox(new T.Box3(ext.clone().negate(),ext))
}
function surface(){return ray.ray.intersectPlane(plane,tmp)}
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('pointerdown',e=>{
 if(busy||modals())return
 canvas.focus();mouse(e)
 const right=e.button===2||e.shiftKey
 if(placing&&!right){
  const m=surface()
  if(m){x=m.x;z=m.z;bound();place()}
  return
 }
 const m=surface(),hit=card&&(onCard()||(!inspect&&m&&Math.hypot(x-m.x,z-m.z)<Math.max(.24,card.size.z*.51)))
 const mode=inspect?right?'pan':'tilt':placing?'turn':hit?right?'turn':'move':'look'
 drag={mode,id:e.pointerId,cx:e.clientX,cy:e.clientY,dx:x-(m?.x||0),dz:z-(m?.z||0)}
 canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
})
canvas.addEventListener('pointermove',e=>{
 if(busy||modals())return
 mouse(e)
 const m=surface()
 if(!drag){
  if(placing&&m){x=m.x;z=m.z;bound();canvas.style.cursor='crosshair'}
  else if(!placing)canvas.style.cursor=onCard()?'grab':'default'
  return
 }
 const a=e.clientX-drag.cx,b=e.clientY-drag.cy
 drag.cx=e.clientX;drag.cy=e.clientY
 if(drag.mode==='move'&&m){
  x=m.x+drag.dx;z=m.z+drag.dz;bound()
 }else if(drag.mode==='turn'){
  yaw+=a*.011+b*.003;bound()
 }else if(drag.mode==='look'){
  azimuth=clamp(azimuth-a*.005,-1.18,1.18);elev=clamp(elev+b*.0045,.176,1.48)
 }else if(drag.mode==='tilt'){
  spinRot.premultiply(Q(b*.008,a*.008,0)).normalize()
 }else if(drag.mode==='pan'){
  pan.x+=a*2/innerWidth;pan.y-=b*2/innerHeight;limitPan()
 }
})
function release(){if(drag){drag=null;record();canvas.style.cursor=placing?'crosshair':'default'}}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release)
canvas.addEventListener('dblclick',e=>{mouse(e);if(!placing&&onCard())toggleInspect()})
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 if(busy||modals())return
 mouse(e)
 if(placing){yaw+=Math.sign(e.deltaY)*pi/12;bound()}
 else zoomBy(-clamp(e.deltaY*(e.deltaMode?16:1),-260,260)*.0015,pointer.x,pointer.y)
},{passive:false})
$('browse').onclick=$('getCard').onclick=()=>{if(!busy)open()}
$('inspect').onclick=$('back').onclick=$('putdown').onclick=toggleInspect
$('spin').onclick=fans;$('flip').onclick=flip;$('reset').onclick=reset;$('remove').onclick=clearDesk
$('sound').onclick=()=>{sound=!sound;save('sound',sound);labels();beep()}
$('light').onclick=()=>{night=!night;save('night',night);labels();beep(800)}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use F11 for fullscreen')}}
$('guide').onclick=()=>{$('help').showModal();beep()}
window.addEventListener('keydown',e=>{
 if(modals()){
  if(e.key==='Escape'){e.preventDefault();($('library').open?$('library'):$('help')).close()}
  return
 }
 if(busy||e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if([' ','enter','arrowup','arrowdown','arrowleft','arrowright','+','-','='].includes(k))e.preventDefault()
 if(e.repeat&&!['+','-','=','arrowup','arrowdown','arrowleft','arrowright','q','e'].includes(k))return
 if(k==='escape'){if(hide){hide=false;hud()}else if(placing)cancel();else if(inspect)toggleInspect();else homeCamera();return}
 if(k==='h'){hide=!hide;hud();return}
 if(k==='l')$('light').click()
 if(k==='?'||k==='/'){e.preventDefault();$('guide').click()}
 if(k==='c'&&!placing){e.preventDefault();if(inspect)toggleInspect();open()}
 if(k==='r')reset()
 if(k==='-'||k==='='||k==='+')zoomBy(k==='-'?-.15:.15)
 if(!card)return
 if(placing&&(k==='enter'||k===' ')){x=0;z=MIDDLE;place();return}
 if(k===' ')toggleInspect()
 if(k==='s')fans()
 if(k==='f')flip()
 if(k==='q'||k==='e'||k.startsWith('arrow')){
  const hr=Number(k==='arrowright')-Number(k==='arrowleft'),vr=Number(k==='arrowdown')-Number(k==='arrowup'),rr=Number(k==='e')-Number(k==='q')
  if(inspect)spinRot.premultiply(Q(vr*.095,hr*.095,-rr*.095))
  else {yaw+=rr*.079;x+=hr*.083;z+=vr*.083;bound();record()}
 }
})
function draw(dt){
 const a=1-Math.exp(-14*dt),b=1-Math.exp(-20*dt)
 const extra=Math.max(0,1-zoom)
 const fit=Math.max(1,Math.min(1.88,1.41/camera.aspect))
 const d0=8.98*fit/zoom
 distance+=(d0-distance)*a
 curAngle+=(azimuth-curAngle)*a;curElev+=(Math.max(.22,elev-extra*.53)-curElev)*a
 cameraAt.lerp(cameraGoal,a)
 camera.position.set(Math.sin(curAngle)*Math.cos(curElev),Math.sin(curElev),Math.cos(curAngle)*Math.cos(curElev)).multiplyScalar(distance).add(cameraAt)
 camera.lookAt(cameraAt);camera.updateMatrixWorld()
 lift+=((inspect?1:0)-lift)*a
 scrim.visible=lift>.01;scrim.material.opacity=lift*.68
 scrim.quaternion.copy(camera.quaternion)
 scrim.position.set(0,0,-distance*.72).applyQuaternion(camera.quaternion).add(camera.position)
 marker.visible=placing;shadow.visible=contact.visible=!!card&&lift<.986
 if(card){
  const s=card.size,m=card.group
  const scale=currentFit(),roll=Math.abs(2*m.quaternion.w*m.quaternion.x-2*m.quaternion.y*m.quaternion.z)
  let p=V(x,HEIGHT+.006+s.y*scale*.5+(placing?.181:0)+roll*s.z*.53,z)
  let q=Q(over?pi:0,yaw,0,'YXZ'),targetScale=scale
  if(inspect){
   viewRot.slerp(spinRot,b)
   q=camera.quaternion.clone().multiply(viewRot)
   detailZoom+=(detailGoal-detailZoom)*a
   const ratio=s.z/Math.max(s.x,s.z)
   const w=2*halfFov()*distance*.32
   const major=Math.max(s.x,s.y,s.z)
   targetScale=w*Math.min(camera.aspect*.77,1.18,.69/(ratio+.045))*detailZoom/major
   // Keep the nearest surface in front of the lens when zooming on the edge.
   const e=new T.Matrix4().makeRotationFromQuaternion(viewRot).elements
   const halfDepth=(Math.abs(e[2])*s.x+Math.abs(e[6])*s.y+Math.abs(e[10])*s.z)*.5
   targetScale=Math.min(targetScale,distance*.287/Math.max(.002,halfDepth))
   p.set(pan.x*w*camera.aspect*.5,(pan.y+.03)*w*.5,-distance*.32).applyQuaternion(camera.quaternion).add(camera.position)
  }
  m.position.lerp(p,drag||placing?b:a)
  m.scale.setScalar(T.MathUtils.lerp(m.scale.x,targetScale,a))
  m.quaternion.slerp(q,inspect?b:1-Math.exp(-12*dt))
  m.visible=true
  speed+=((spinning?1:0)-speed)*(1-Math.exp(-3*dt))
  for(const fan of card.fans)fan.rotation.y+=speed*dt*11
  const w=s.x*scale,h=s.z*scale
  for(const obj of [shadow,contact,marker]){
   obj.position.x=m.position.x;obj.position.z=m.position.z
   obj.rotation.order='YXZ';obj.rotation.y=yaw
  }
  shadow.scale.set(w*1.55+.27,h*1.53+.28,1)
  contact.scale.set(w*1.31,h*1.27+.03,1)
  shadow.material.opacity=(1-lift)*.68;contact.material.opacity=(1-lift)*(placing?.33:.92)
  marker.position.y=HEIGHT+.008;marker.scale.set(w+.12,h+.12,1)
 }
 tick();renderer.render(scene,camera)
}
async function start(){
 const saved=read('desk',{id:1011})
 if(saved.id&&db.has(saved.id))await choose(saved.id,saved)
 hud()
 for(let i=0;i<3;i++)draw(.5)
 $('loading').style.opacity=0;setTimeout(()=>$('loading').hidden=true,450)
 let prev=performance.now()
 function frame(t){
  const dt=clamp((t-prev)/1000,0,.1);prev=t
  if(!modals()&&(t-lastWake<1900||t-lastDraw>1000||spinning||speed>.002||drag)){draw(dt);lastDraw=t}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
start().catch(e=>{$('loadingText').textContent='Unable to start. '+e.message;console.error(e)})
