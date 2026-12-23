import * as T from 'three'
const expected=new Map()
window.receiveCard=(id,header,base64)=>{expected.get(id)?.({header,base64})}
function decode(base64){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(base64)
 const raw=atob(base64),arr=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i)
 return arr
}
// Restore each independent 16-bit axis stream before constructing geometry.
// Legacy files already contain interleaved positions.
function restorePositions(header,data){
 if(!header.deltaXYZ)return
 const n=header.p[0][0]
 if(header.deltaXYZ!==1||header.p.length!==1||28*n!==data.byteLength)throw Error('Invalid board mesh')
 const positions=new Uint16Array(data,0,9*n)
 const axes=positions.slice()
 for(let axis=0;axis<3;axis++){
  let value=0,src=axis*3*n
  for(let dst=axis;dst<positions.length;dst+=3){
   value=(value+axes[src++])&65535
   positions[dst]=value
  }
 }
}
async function read(id,level){
 const {header,base64}=await new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='cards/'+id+(level?'-lod'+level:'')+'.js'
  expected.set(id,resolve)
  s.onload=s.onerror=()=>{s.remove();expected.delete(id);reject(Error('Could not read card '+id))}
  document.head.appendChild(s)
 })
 const stream=new Blob([decode(base64)]).stream().pipeThrough(new DecompressionStream('deflate'))
 const data=await new Response(stream).arrayBuffer()
 if(data.byteLength!==header.size)throw Error('Incomplete mesh')
 restorePositions(header,data)
 return [header,data]
}
const shader=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:1,metalness:1,envMapIntensity:1.0})
export function setPartEnvironment(texture){
 shader.envMap=texture
 shader.needsUpdate=true
}
export function updatePartLighting(night,lift,angle=0){
 shader.envMapRotation.y=angle
 shader.envMapIntensity=T.MathUtils.lerp(night?.78:.98,night?.91:1.12,lift)
}
shader.onBeforeCompile=s=>{
 s.vertexShader='attribute vec3 finish; varying vec3 prop;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n prop=finish;')
 s.fragmentShader='varying vec3 prop;\n'+s.fragmentShader
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(prop.y,.16,1.0);')
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(prop.x,0.0,1.0);')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*prop.z*1.5;')
 // Direct lights are idealized points. Roll off their narrow highlights
 // without flattening the large softbox reflections or the LED lettering.
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   vec3 glint = reflectedLight.directSpecular;
   reflectedLight.directSpecular *= .78 / (1.0 + .74 * max(glint.r, max(glint.g, glint.b)));`)
}
// The archive stores three unshared corners per triangle. Match nearby corners
// in a bounded cache before expanding their attributes. Compare the original
// values, including split normals and material seams, so a cache collision can
// only cost us a duplicate vertex. Each part has its own quantization grid.
function buildGeometry(parts,tab){
 const corners=parts.reduce((n,p)=>n+p.xyz.length/3,0)
 const cache=new Int32Array(4096),source=new Uint32Array(corners),index=new Uint32Array(corners)
 const bounds=new T.Box3()
 let vertices=0,offset=0
 for(const part of parts){
  const {xyz,normals,m,p0,step}=part
  const low=new T.Vector3().fromArray(p0).multiplyScalar(10)
  bounds.expandByPoint(low)
  bounds.expandByPoint(new T.Vector3().fromArray(step).multiplyScalar(65535*10).add(low))
  cache.fill(-1)
  for(let i=0;i<xyz.length;i+=3){
   const x=xyz[i],y=xyz[i+1],z=xyz[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2]
   const slot=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)^(nx<<8)^(ny<<4)^nz)&(cache.length-1)
   const previous=cache[slot]
   if(previous>=0&&x===xyz[previous]&&y===xyz[previous+1]&&z===xyz[previous+2]&&
      nx===normals[previous]&&ny===normals[previous+1]&&nz===normals[previous+2]&&m[i/9|0]===m[previous/9|0]){
    index[offset+i/3]=index[offset+previous/3]
   }else{
    cache[slot]=i
    source[vertices]=i
    index[offset+i/3]=vertices++
   }
  }
  offset+=xyz.length/3
  part.end=vertices
 }
 const len=vertices*3,pos=new Float32Array(len),col=new Float32Array(len),props=new Float32Array(len),norm=new Int8Array(len)
 let vertex=0
 for(const {xyz,normals,m,p0,step,end} of parts){
  for(;vertex<end;vertex++){
   const i=source[vertex],mat=tab[m[i/9|0]],k=vertex*3
   for(let n=0;n<3;n++){
    pos[k+n]=(xyz[i+n]*step[n]+p0[n])*10
    norm[k+n]=normals[i+n]
    col[k+n]=mat[n+1];props[k+n]=mat[n+4]
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(new T.BufferAttribute(vertices<=65535?new Uint16Array(index):index,1))
 for(const [name,data,normalized] of [['position',pos],['color',col],['normal',norm,true],['finish',props]]){
  geometry.setAttribute(name,new T.BufferAttribute(data,3,normalized))
 }
 // Use the exporter bounds (plus float rounding) to avoid two first-frame vertex scans.
 geometry.boundingSphere=bounds.expandByScalar(.00001).getBoundingSphere(new T.Sphere())
 return geometry
}
export async function loadCard(id,level=null){
 const [h,buf]=await read(id,level),tab=Object.values(h.m).sort((a,b)=>a[0]-b[0])
 const group=new T.Group(),fans=[]
 const center=new T.Vector3().fromArray(h.hi).add(new T.Vector3().fromArray(h.lo)).multiplyScalar(5)
 const size=new T.Vector3().fromArray(h.hi).sub(new T.Vector3().fromArray(h.lo)).multiplyScalar(10)
 // The converter bakes fixed parts into card space. Batch them into one draw
 // and keep a separate local transform for each fan.
 const fixed=[],batches=[fixed]
 let cursor=0
 for(const [count,p0,step,origin,rot] of h.p){
  const len=count*9
  const xyz=new Uint16Array(buf,cursor,len);cursor+=len*2
  const normals=new Int8Array(buf,cursor,len);cursor+=len
  const m=new Uint8Array(buf,cursor,count);cursor+=count
  const part={xyz,normals,m,p0,step,origin,rot}
  if(rot||origin.some(Boolean))batches.push([part])
  else fixed.push(part)
 }
 for(const parts of batches){
  if(!parts.length)continue
  const {origin,rot}=parts[0]
  const mesh=new T.Mesh(buildGeometry(parts,tab),shader)
  mesh.position.fromArray(origin).multiplyScalar(10).sub(center)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.part=true
  if(rot)fans.push(mesh)
  group.add(mesh)
 }
 return {id,level,group,size,fans,dispose:()=>{group.removeFromParent();group.children.forEach(o=>o.geometry.dispose())}}
}
