import * as T from 'three'

// Bake large softboxes into a filtered environment map. Rough surfaces see
// broad gradients, while smooth metal picks up recognizable strips of light.
export function createPartEnvironment(renderer){
 const studio=new T.Scene()
 studio.background=new T.Color().setRGB(.092,.116,.155)
 function panel(width,height,position,color,power,falloff=.6){
  // Grade each diffuser across its face before filtering the reflections.
  // The falloff is baked once, including for moving fans and glossy metal.
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const geometry=new T.PlaneGeometry(width,height)
  const rgb=new T.Color(color).multiplyScalar(power)
  const colors=[]
  for(const amount of [1,.87,falloff,falloff*.57]){
   colors.push(rgb.r*amount,rgb.g*amount,rgb.b*amount)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(...position)
  mesh.lookAt(0,0,0)
  studio.add(mesh)
 }
 panel(5.4,3.2,[-2.8,4.2,2.25],0xfff1df,3.1,.23)
 panel(5.5,.68,[-2.1,1.2,-4.3],0xffdeb1,5.1)
 panel(.85,4.1,[4,2.1,-1.8],0xcbdfff,4.85)
 panel(3.7,2.25,[.85,1.32,4.7],0xe8f3ff,1.46,.14)
 panel(.42,4.25,[4.3,-.15,1.98],0xcfe7ff,2.5)
 panel(4.6,2.9,[.1,-3.8,-2],0xbac9cf,.78)
 const generator=new T.PMREMGenerator(renderer)
 const environment=generator.fromScene(studio,.025,.1,16)
 generator.dispose()
 for(const panel of studio.children){
  panel.geometry.dispose()
  panel.material.dispose()
 }
 return environment
}
