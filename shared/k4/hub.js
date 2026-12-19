'use strict'
const el=id=>document.getElementById(id), embedded=window!==parent&&(window.offlinePack||new URLSearchParams(location.search).has('tools'))
const notify=type=>{if(embedded)parent.postMessage({type},'*')}
// 離線檔案沒有共同網域。只傳固定的導覽事件，絕不跨視窗傳遞專案內容。
if(embedded){
 el('back').hidden=false;el('back').onclick=()=>notify('return')
 document.querySelectorAll('.app,a[href="projects.html"]').forEach(a=>{a.target='_blank';a.rel='noopener';if(a.classList.contains('app'))a.querySelector('b').textContent='另開工作台　↗'})
}
for(let b of document.querySelectorAll('[data-x]'))b.onclick=()=>b.closest('dialog').close()

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))notify('return')})
// 龍頭與水槽共用一個動作場景。回到圖鑑時保留使用者剛選的視角。
let item=0,view=0,hand=1,angle=0,scene=0
const pairs=[4,4,5,1,2,3]
const photoUrl=key=>window.offlinePack?.images[key]||'assets/k4/'+key+'.jpg'
for(let [id,a] of items.entries()){
 const button=document.createElement('button');button.innerHTML='<img alt="" src="'+photoUrl(id+"0")+'">'+a[0]
 el('equipment').append(button)
}
function choose(id,n,change){
 Array.from(el(id).children).forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===n));b.onclick=()=>{change(i);show()}})
}
function show(){
 choose('equipment',item,n=>item=n);choose('views',view,n=>view=n)
 choose('hand',hand,n=>hand=n);choose('angle',angle,n=>angle=n)
 const name=items[item][1],label=el('views').children[view].textContent
 el('photo').src=el('save').href=photoUrl(String(item)+view);el('photo').alt=name+'・'+label;el('save').download=MODUDRAFTBrand.filePrefix+'-'+name+'-'+label+'.jpg'
 el('code').textContent='0'+(item+1)+'　/　06'
 ;['name','desc','part','metal','check'].forEach((k,i)=>el(k).textContent=items[item][i+1])
 el('hands').hidden=item>1
 el('pair').src=photoUrl(64+hand+2*angle);el('pair').alt='龍頭靠'+(hand?'右':'左')+(angle?'俯視':'斜視')
 el('info').textContent='距櫃左端 '+(hand?624:176)+' mm　·　出水朝'+(hand?'左':'右')+'前方'
}
el('hands').onclick=()=>el('compare').showModal()
el('try').onclick=()=>{scene=pairs[item];location.hash='lab'}
el('toAtlas').onclick=()=>{if(scene&&pairs[item]!==scene){item=pairs.indexOf(scene);view=0}location.hash='atlas'}
// 首頁只顯示入口。切到配色後才建立色票，避免一次載入全部的貼圖。
const mats=new Map(data.catalog.map(m=>[m.code,m])),filter=el('filter'),mode=el('mode')
function reset(){
 const single=mode.selectedIndex
 filter.replaceChildren(new Option(single?'全部材質':'全部色系',''))
 for(const g of new Set(single?data.catalog.map(x=>x.group):data.recipes.map(x=>x.family)))filter.add(new Option(g,g))
 el('note').textContent=single?'色樣僅供比較，訂料前請核對實體色板。':'由上至下為吊櫃、牆、檯面、下櫃和地板。本頁展示配色，實際顏色請以色板為準。'
 render()
}
function render(){
 if(mode.selectedIndex&&Object.keys(window.k4Samples||{}).length<data.catalog.length)return
 const grid=el('grid'),single=mode.selectedIndex;grid.replaceChildren()
 for(let r of (single?data.catalog:data.recipes)){
  if(filter.value&&filter.value!==(single?r.group:r.family))continue
  const a=document.createElement('article'),f=document.createElement('div');f.className='front'
  if(single){
   f.classList.add('single');const img=new Image();img.alt=r.name;img.loading='lazy';img.src=window.k4Samples[r.code];f.append(img)
  }else for(let key of ['upperDoor','upperDoor','upperDoor','wall','countertop','lowerDoor','lowerDoor','lowerDoor','floor']){
   const x=document.createElement('i'),m=mats.get(r[key]);if(key.endsWith('Door'))x.className='d';x.style.background=m.baseColor;x.title=m.name;f.append(x)}
  const b=document.createElement('b'),s=document.createElement('small');b.textContent=r.name;s.textContent=single?r.code+' · '+r.group:'龍頭 · '+mats.get(r.faucet).name
  a.tabIndex=0;a.setAttribute('role','button');a.setAttribute('aria-haspopup','dialog')
  a.onclick=()=>{
   el('sampleName').textContent=r.name
   const content=el('sampleContent');content.replaceChildren()
   if(single){
    const picture=new Image();picture.src=window.k4Samples[r.code];picture.alt=r.name
    content.append(picture,s.cloneNode(true))
   }else for(const [key,label] of Object.entries({upperDoor:'吊櫃',wall:'牆面',countertop:'檯面',lowerDoor:'下櫃',floor:'地板',faucet:'龍頭'})){
    const m=mats.get(r[key]),line=document.createElement('div'),chip=document.createElement('i')
    chip.style.background=m.baseColor;line.append(chip,label+'　'+m.name+' · '+m.code);content.append(line)
   }
   el('sample').showModal()
  }
  a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();a.click()}}
  a.append(f,b,s);grid.append(a)
 }
}
// 圖鑑不依賴色票，只有切到材質才下載貼圖。下載時仍可回到配色。
let pending
mode.onchange=async()=>{
 if(!mode.selectedIndex||window.offlinePack){reset();return}
 el('note').textContent='正在載入材質…'
 try{
  pending??=Promise.all(["./shared/k4/swatch0.js?v=k4-20261218", "./shared/k4/swatch1.js?v=k4-20261218", "./shared/k4/swatch2.js?v=k4-20261218", "./shared/k4/swatch3.js?v=k4-20261218", "./shared/k4/swatch4.js?v=k4-20261218"].map(src=>new Promise((ok,fail)=>{
    const tag=document.createElement('script');tag.src=src;tag.onload=ok;tag.onerror=fail;document.head.append(tag)
  })))
  await pending
  if(mode.selectedIndex)reset()
 }catch{
  pending=null;mode.selectedIndex=0;reset();el('note').textContent='材質未載入，請確認連線後重試。'
 }
};filter.onchange=render
// 只掛載正在查看的展示頁，離開就卸載 WebGL。模型狀態與設計案完全隔離。
function frame(id,src,title){
 const f=document.createElement('iframe');f.title=title
 if(window.offlinePack)f.srcdoc=window.offlinePack.motion.replace('data-scene="0"','data-scene="'+scene+'"')
 else f.src=src
 el(id).append(f)
}
addEventListener('message',e=>{
 const f=el('player').firstElementChild
 if(f&&e.source===f.contentWindow){
  if(e.data?.type==='height'&&Number.isFinite(e.data.h))f.style.height=Math.min(1800,Math.max(400,e.data.h))+'px'
  if(e.data?.type==='scene'&&Number.isInteger(e.data.id)&&e.data.id>=0&&e.data.id<6)scene=e.data.id
  if(e.data?.type==='escape')embedded?notify('return'):location.hash='home'
 }
})
function route(){
 let k=location.hash.slice(1)||'home'
 // 保留既有廚具 g1 分享網址，只將已知格式送往固定的公開入口。
 if(/^mdk=g1\.[\w-]+(?:&client=1)?$/.test(k)){location.replace('modudraft_fixed.html#'+k);return}
 if(!['home','atlas','lab','palette'].includes(k))k='home'
 if(window.offlinePack&&k==='home')k='atlas'
 for(const s of document.querySelectorAll('main>section'))s.hidden=s.id!==k
 for(const a of document.querySelectorAll('nav a'))if(a.hash==='#'+k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 el('player').replaceChildren()
 if(k==='atlas')show()
 if(k==='lab')frame('player','motion.html?item='+scene,'櫃門與設備動作實驗室')
 if(k==='palette'&&!filter.options.length)reset()
 window.scrollTo(0,0)
}
addEventListener('hashchange',route)
route()
if(window.offlinePack){
 el('nav').querySelector('a[href="#home"]').remove()
 document.querySelectorAll('a[href="projects.html"]').forEach(a=>a.remove())
 document.querySelector('.brand').href='#atlas'
}
notify('ready')
if("serviceWorker" in navigator && location.protocol!=="file:")navigator.serviceWorker.register("./service-worker.js").catch(()=>{})
