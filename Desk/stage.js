import * as T from 'three'
import {updatePartLighting} from './cards'

// The workbench is static behind a held part. Capture it at soft focus once
// per lighting, clock or viewport change. Float doesn't need the room at all.
function backdrop(){
 const uniforms={
  desk:{value:null},floating:{value:false},night:{value:false},
  spot:{value:new T.Vector4()},aspect:{value:1}
 }
 const surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 vUv;
   void main(){vUv=uv; gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`
   uniform sampler2D desk;
   uniform bool floating, night;
   uniform float aspect;
   uniform vec4 spot;
   varying vec2 vUv;
   float falloff(vec2 d){return exp2(-dot(d,d));}
   void main(){
    vec2 p=vUv-.5;
    vec3 color;
    if(floating){
     // Seamless studio sweep, with a pool of reflected light under the part.
     vec2 q=p*vec2(min(aspect,1.9),1.);
     float glow=falloff((q-vec2(-.11,.12))*vec2(1.55,2.4));
     float floorLight=falloff((q+vec2(0.,.31))*vec2(1.8,8.));
     color=night ? vec3(.038,.052,.085)+glow*vec3(.16,.23,.33)+floorLight*vec3(.16,.14,.16)
                 : vec3(.058,.096,.108)+glow*vec3(.32,.37,.37)+floorLight*vec3(.29,.32,.29);
     vec2 d=(vUv-spot.xy)/vec2(spot.z,.028);
     color*=1.-spot.w*(.47*falloff(d)+.28*falloff(d*.51));
    }else{
     vec3 c=textureLod(desk,vUv,1.75).rgb;
     color=sqrt(c/(.43+c))*vec3(.32,.35,.36)+vec3(.018,.037,.04);
    }
    // Keep dark gradients smooth on 8-bit displays.
    color+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
    gl_FragColor=vec4(color,1.);
   }`
 }))
 surface.frustumCulled=false
 surface.renderOrder=100
 return surface
}

export function createStage(renderer,desk,deskCamera){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,3,7)
 camera.position.z=5
 const screen=backdrop(),u=screen.material.uniforms
 scene.add(screen)
 const photo=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 let snapshot='',lastRotation=new T.Quaternion(),lastAngle=NaN
 const key=new T.DirectionalLight(),fill=new T.DirectionalLight(),rim=new T.DirectionalLight()
 const bounce=new T.HemisphereLight(0xe6f3ff,0xffdfc8,.55)
 scene.add(key,fill,rim,bounce)
 fill.position.set(3,1,4)
 rim.position.set(1,2,-3)
 key.castShadow=true
 key.shadow.mapSize.setScalar(1024)
 Object.assign(key.shadow.camera,{left:-1,right:1,bottom:-1,top:1,near:2,far:8})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00012
 key.shadow.normalBias=.0024
 const extent=new T.Vector3(),corner=new T.Vector3()
 let intro=1,phase=0,drift=0,center=0

 function enter(card,swap=false){
  const m=card.group
  scene.add(m)
  m.position.set(0,0,0)
  // Normalize to a unit bounding sphere. Camera zoom never changes the
  // shadow frustum and even the end of a long board cannot cross the lens.
  m.scale.setScalar(2/card.size.length())
  extent.copy(card.size).multiplyScalar(.5*m.scale.x)
  if(!swap){intro=.55;phase=drift=center=0}
  snapshot='';lastAngle=NaN
 }
 function capture(night){
  const stamp=[innerWidth,innerHeight,night,Math.floor(Date.now()/60000)].join()
  if(snapshot===stamp)return
  const factor=Math.min(.4,640/innerWidth)
  photo.setSize(Math.max(1,Math.round(innerWidth*factor)),Math.max(1,Math.round(innerHeight*factor)))
  renderer.setRenderTarget(photo)
  renderer.shadowMap.needsUpdate=true
  renderer.render(desk,deskCamera)
  renderer.setRenderTarget(null)
  u.desk.value=photo.texture
  snapshot=stamp
 }
 function light(night,angle,rotation,rotorsChanged){
  key.position.setFromSphericalCoords(5,1.03,angle-.32)
  key.color.set(night?0xffdbad:0xfff5e9)
  key.intensity=night?2.32:2.68
  fill.color.set(night?0x93baff:0xd1e7ff)
  fill.intensity=night?1.08:1.19
  rim.color.set(night?0x82ccff:0xffe4bf)
  rim.intensity=night?3.6:3.25
  bounce.intensity=night?.31:.56
  updatePartLighting(night,1,angle)
  if(lastAngle!==angle||!lastRotation.equals(rotation)||rotorsChanged){
   renderer.shadowMap.needsUpdate=true
   lastRotation.copy(rotation)
   lastAngle=angle
  }
 }
 function draw(dt,card,{floating,hover,night,angle,rotation,zoom,pan,rotorsChanged,hidden,turntable}){
  if(!floating)capture(night)
  u.floating.value=floating;u.night.value=night
  light(night,angle,rotation,rotorsChanged)
  card.group.quaternion.copy(rotation)
  const aspect=u.aspect.value=deskCamera.aspect
  // Fit the projected corners, including depth, before applying the user's
  // zoom. Leave space for controls on short screens and tall models.
  let left=0,right=0,top=0,bottom=0,sweep=0
  for(let i=0;i<8;i++){
   corner.set(i&1?extent.x:-extent.x,i&2?extent.y:-extent.y,i&4?extent.z:-extent.z)
   corner.applyQuaternion(rotation)
   const k=5/(5-corner.z)
   left=Math.min(left,corner.x*k);right=Math.max(right,corner.x*k)
   top=Math.max(top,corner.y*k);bottom=Math.min(bottom,corner.y*k)
   if(turntable)sweep=Math.max(sweep,Math.abs(corner.y)*5/(5-Math.hypot(corner.x,corner.z)))
  }
  const header=innerWidth<=750?115:60
  const safeTop=hidden?.9:Math.max(.36,.9-2*(header+(floating?47:0))/innerHeight)
  const safeBottom=hidden?.9:Math.max(.35,.91-(innerWidth<=750?275:192)/innerHeight)
  center=(safeTop-safeBottom)*.5
  const fit=Math.min(aspect*.82,1.28,(safeTop+safeBottom)*.5/Math.max(top,-bottom,sweep))
  intro+=(1-intro)*(1-Math.exp(-11*dt))
  if(hover)phase+=dt*1.54
  drift+=((hover?Math.sin(phase)*.024:0)-drift)*(1-Math.exp(-8*dt))
  const scale=fit*zoom*intro
  camera.zoom=scale*5*Math.tan(camera.fov*Math.PI/360)
  camera.setViewOffset(aspect,1,-pan.x*aspect*.5,(pan.y+center+drift)*.5,aspect,1)
  const shadowWidth=Math.max(.06,(right-left)*.18*scale/aspect)
  u.spot.value.set(.5+pan.x*.5,.5+(center+pan.y+bottom*scale)*.5-.073,shadowWidth,.91-4*drift)
  renderer.render(scene,camera)
 }
 return {enter,draw,get centerY(){return center+drift}}
}
