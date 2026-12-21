import * as T from 'three'
let expected=new Map()
window.receiveCard=(id,header,base64)=>{expected.get(id)?.({header,base64})}
async function read(id){
 const {header,base64}=await new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='cards/'+id+'.js'
  expected.set(id,resolve)
  s.onload=s.onerror=()=>{s.remove();expected.delete(id);reject(Error('Could not read card '+id))}
  document.head.appendChild(s)
 })
 const raw=atob(base64),arr=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++) arr[i]=raw.charCodeAt(i)
 const data=await new Response(new Blob([arr]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 if(data.byteLength!==header.size)throw Error('Incomplete mesh')
 return [header,data]
}
const shader=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:1,metalness:1,envMapIntensity:1.0})
shader.onBeforeCompile=s=>{
 s.vertexShader='attribute vec3 finish; varying vec3 prop;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n prop=finish;')
 s.fragmentShader='varying vec3 prop;\n'+s.fragmentShader
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=prop.y;')
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=prop.x;')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*prop.z*1.5;')
}
export async function loadCard(id){
 const [h,buf]=await read(id),tab=Object.values(h.m).sort((a,b)=>a[0]-b[0])
 const group=new T.Group(),fans=[]
 const center=new T.Vector3().fromArray(h.hi).add(new T.Vector3().fromArray(h.lo)).multiplyScalar(5)
 const size=new T.Vector3().fromArray(h.hi).sub(new T.Vector3().fromArray(h.lo)).multiplyScalar(10)
 let cursor=0
 for(const [count,p0,step,origin,rot] of h.p){
  const len=count*9,geometry=new T.BufferGeometry()
  const xyz=new Uint16Array(buf,cursor,len);cursor+=len*2
  const normals=new Int8Array(buf,cursor,len);cursor+=len
  const m=new Uint8Array(buf,cursor,count);cursor+=count
  const pos=new Float32Array(len),col=new Float32Array(len),props=new Float32Array(len)
  for(let i=0,k=0;i<count;i++){
   const mat=tab[m[i]]
   for(let j=0;j<3;j++)for(let n=0;n<3;n++,k++){
    pos[k]=(xyz[k]*step[n]+p0[n])*10
    col[k]=mat[n+1];props[k]=mat[n+4]
   }
  }
  for(const [name,data,norm] of [['position',pos],['color',col],['normal',normals,true],['finish',props]]){
   geometry.setAttribute(name,new T.BufferAttribute(data,3,norm))
  }
  const mesh=new T.Mesh(geometry,shader)
  mesh.position.fromArray(origin).multiplyScalar(10).sub(center)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.part=true
  if(rot)fans.push(mesh)
  group.add(mesh)
 }
 return {id,group,size,fans,dispose:()=>{group.removeFromParent();group.children.forEach(o=>o.geometry.dispose())}}
}
