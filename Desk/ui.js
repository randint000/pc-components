export const $=id=>document.getElementById(id)
const paths={
 float:'M4 7l8-4 8 4-8 4zM4 7v7l8 4 8-4V7M12 11v7M4 18l8 4 8-4',
 wave:'M3 8c3-6 6-6 9 0s6 6 9 0M3 15c3-6 6-6 9 0s6 6 9 0',
 orbit:'M18 7c2.5 1 4 2.7 4 5 0 3.5-4.5 6-10 6S2 15.5 2 12s4.5-6 10-6h2m-3-3 3 3-3 3M12 12v9',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 close:'M5 5l14 14M19 5 5 19',left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 moon:'M21 14A9.5 9.5 0 0 1 10 3 9.4 9.4 0 1 0 21 14Z',
 star:'M12 2l3.13 6.41 7.05 1.04-5.1 4.97 1.2 7.03L12 18.14l-6.28 3.31 1.2-7.03-5.1-4.97 7.05-1.04Z',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4 2.82c-1 .5-1 1.16-1 2.14m0 3v.09',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 zoom:'M16.8 10.2a6.8 6.8 0 1 1-13.6 0 6.8 6.8 0 1 1 13.6 0M15 15l6 6M10 7v6m-3-3h6',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 reset:'M4 10a8.3 8.3 0 1 1 .67 6M4 4v6h6',
 flip:'M4 6h16v12H4zM3 12q-4 4 8 4t11-4M9 13l3 3-3 3',
 fan:'M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-3-2C8 5 12 1 16 3c4 3-4 3-3 7m1 1c5-3 9 1 7 5-3 4-3-4-7-3m-1 1c3 5-1 9-5 7-4-3 4-3 3-7m-1-1c-5 3-9-1-7-5 3-4 3 4 7 3',
 down:'M3 17v4h18v-4M12 3v13m-5-5 5 5 5-5',
 box:'M3 7l9-5 9 5v10l-9 5-9-5V7m0 0 9 5 9-5m-9 5v10M8 4l9 5'
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
for(const node of document.querySelectorAll('[data-icon]'))node.innerHTML=icon(node.dataset.icon)
export const data=window.inventory,db=new Map(data.map(x=>[x.id,x]))
export const shortName=x=>x.name.replace('GeForce ','').replace(' Gaming 10G-P5-3897','').replace(' Gaming 24G-P5-3987','').replace(/\s?\d\dG-P5-\d+.*/,'')
const info=x=>x.variant&&!x.name.toLowerCase().includes(x.variant.toLowerCase())?x.variant:x.family
export const read=(name,d)=>{try{return JSON.parse(localStorage.getItem('cardroom-'+name))??d}catch{return d}}
export function save(name,d){try{localStorage.setItem('cardroom-'+name,JSON.stringify(d))}catch{}}
let timer
export function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2100)}
const favourites=new Set(read('favourites',[]))
function setActive(b,v){b.classList.toggle('active',v);b.setAttribute('aria-pressed',String(v))}
function toggle(id){
 if(favourites.has(id))favourites.delete(id);else favourites.add(id)
 save('favourites',[...favourites])
}
const levels=x=>Object.keys(x.lods||{}).map(Number)
export function detail(x,selected){
 const available=levels(x)
 return available.includes(selected)?selected:available[0]??null
}
export function showDetail(x,selected,busy){
 const menu=$('lod'),link=$('blendLink')
 menu.hidden=!x.lods
 menu.disabled=busy
 if(x.lods){
  const names=['Full','Exterior','Light']
  if(menu.dataset.model!==String(x.id)){
   menu.dataset.model=x.id
   menu.replaceChildren(...levels(x).map(n=>new Option('LOD '+n+' · '+names[n]+' · '+x.lods[n].toLocaleString('en-US')+' tris',n)))
  }
  menu.value=String(selected)
 }
 const file=x.paths?.[selected]||x.path
 link.hidden=!file
 if(file)link.href='https://raw.githubusercontent.com/randint000/pc-components/main/'+file.split('/').map(encodeURIComponent).join('/')
 else link.removeAttribute('href')
}
export function identify(x){
 if(!x)return
 $('name').textContent=shortName(x)
 $('name').title=x.name
 $('code').textContent=String(x.id).padStart(4,'0')+'   /   '+info(x)
 $('spec').textContent=(x.group==='Motherboards'?'PCB':x.bus)+'     ·     '+x.dims.map(n=>Math.round(n*10)/10).join(' × ')+' mm'
 setActive($('star'),favourites.has(x.id))
}
export function catalogue(choose,current,beep){
 const lib=$('library'),index=[1,2036,1011,2044,1015,2055,2072,1019,1018,930,750,35,1014,399,1016,436,1013,1026,184,777,1012,1021,26,1000]
 const list=index.map(i=>db.get(i)).filter(Boolean).concat(data.filter(x=>!index.includes(x.id)))
 const clean=t=>t.normalize('NFD').replace(/[^a-z0-9+]/gi,'').toLowerCase()
 for(const x of list)x.words=clean([x.name,x.variant,x.bus,x.family,x.group,x.style,String(x.id).padStart(4,'0')].join(' '))
 for(const group of [...new Set(data.map(x=>x.group))].sort((a,b)=>a==='Partner editions'?-1:b==='Partner editions'?1:a.localeCompare(b)))
  $('section').add(new Option(group,group))
 let page=0,only=false
 const len=24
 const draw=(reset=true,keep=false)=>{
  const terms=$('query').value.split(/\s+/).map(clean)
  const sec=$('section').value,level=$('level').value,sort=$('sort').value
  const shown=list.filter(x=>(!sec||x.group===sec)&&(!only||favourites.has(x.id))&&
    (!level||(level==='original'?!x.lods:level in (x.lods||{})))&&terms.every(v=>x.words.includes(v)))
  // Rank by the most detailed or lightest available tier. Break ties by
  // triangle count within that tier, leaving ungraded models together last.
  if(sort==='full'||sort==='light'){
   const sign=sort==='full'?1:-1
   const tier=x=>!x.lods?null:level!==''?Number(level):levels(x).at(sign===1?0:-1)
   shown.sort((a,b)=>{
    const l=tier(a),r=tier(b)
    if(l===null||r===null)return Number(l===null)-Number(r===null)
    return sign*(l-r||b.lods[r]-a.lods[l])
   })
  }else if(sort==='name')shown.sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}))
  const num=Math.max(1,Math.ceil(shown.length/len))
  page=reset?0:Math.min(num-1,page)
  $('count').textContent=shown.length.toLocaleString('en-US')+(shown.length===1?' model':' models')
  $('pages').textContent=(page+1)+' / '+num
  $('prev').disabled=page===0;$('next').disabled=page+1===num
  const wrap=$('results'),scroll=wrap.scrollTop
  wrap.replaceChildren()
  if(shown.length===0)wrap.innerHTML='<div class="noresults">'+(only&&!favourites.size?'Star a model to save it here.':'No models match those filters.')+'</div>'
  for(const x of shown.slice(page*len,page*len+len)){
   const e=document.createElement('div');e.className='tile'
   const num=String(x.id).padStart(4,'0')
   e.innerHTML='<button class="pick"><img draggable="false" alt="" src="thumbs/'+x.id+'.jpg"><strong></strong><span class="catInfo"></span></button><span class="num">'+num+'</span><button class="fav" aria-label="Toggle favourite">'+icon('star')+'</button>'
   e.querySelector('strong').textContent=shortName(x)
   const note=x.basis==='Original approximation'?' · Approximation':x.basis==='Related or uncertain'?' · Related reference':''
   e.querySelector('.catInfo').textContent=info(x)+note
   if(x.lods){
    const badge=document.createElement('span')
    badge.className='lodBadge'
    badge.textContent='LOD '+levels(x).join(' / ')
    e.querySelector('.pick').append(badge)
   }
   const b=e.querySelector('.pick');b.title=x.name+' • '+x.basis
   b.onclick=()=>{
    lib.close()
    const preferred=level&&x.lods?Number(level):sort==='light'?levels(x).at(-1):undefined
    choose(x.id,null,preferred)
   }
   const f=e.querySelector('.fav');setActive(f,favourites.has(x.id))
   f.onclick=()=>{toggle(x.id);beep();identify(current());if(only)draw(false,true);else setActive(f,favourites.has(x.id))}
   wrap.append(e)
  }
  wrap.scrollTop=keep?scroll:0
 }
 $('query').oninput=()=>draw()
 for(const id of ['section','level','sort'])$(id).onchange=()=>draw()
 $('prev').onclick=()=>{page--;draw(false)};$('next').onclick=()=>{page++;draw(false)}
 $('clear').onclick=()=>{$('query').value='';$('section').value=$('level').value=$('sort').value='';only=false;setActive($('faves'),false);draw()}
 $('faves').onclick=()=>{only=!only;setActive($('faves'),only);draw()}
 $('star').onclick=()=>{const x=current();if(x){toggle(x.id);identify(x);beep();toast(favourites.has(x.id)?'Saved to favourites':'Removed from favourites')}}
 $('closeCat').onclick=()=>lib.close()
 $('closeHelp').onclick=()=>$('help').close()
 for(const d of [lib,$('help')])d.addEventListener('click',e=>{
  if(e.target!==d)return
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
 return ()=>{draw(false,true);lib.showModal();$('query').focus();$('query').select();beep()}
}
