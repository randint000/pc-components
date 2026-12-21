// Scale the drawing buffer only while in motion. Leave the interface at
// native resolution and always restore full detail for a still close-up.
export function resolution(renderer){
 let width,height,full,last=0,elapsed=0,frames=0,previous=-1,quietUntil=0
 const scales=[1,1]
 function resize(w,h){
  width=w;height=h
  full=Math.min(devicePixelRatio,1.5,Math.sqrt(3300000/(w*h)))
  renderer.setDrawingBufferSize(w,h,full)
  scales.fill(1)
  previous=-1
 }
 function adjust(t,held,moving){
  const kind=Number(held)
  if(moving)quietUntil=t+320
  const interval=t-last
  last=t
  if(!moving||previous!==kind||interval>100){
   elapsed=frames=0
  }else{
   elapsed+=interval;frames++
   const average=elapsed/frames
   // Short window for dropped frames, long window before trying higher
   // detail. Ignore stalls such as compiling a shader or reopening a tab.
   if(elapsed>=440&&frames>=8&&(average>20||elapsed>=2400)){
    const factor=average>20?Math.max(.76,Math.sqrt(17/average)):average<17.5?1.12:1
    scales[kind]=Math.max(.66,Math.min(1,scales[kind]*factor))
    elapsed=frames=0
   }
  }
  previous=kind
  const ratio=full*(t<quietUntil?scales[kind]:1)
  if(ratio!==renderer.getPixelRatio())renderer.setDrawingBufferSize(width,height,ratio)
 }
 return {resize,adjust}
}
