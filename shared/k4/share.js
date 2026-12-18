// 同一份前端供兩個工作台使用。僅在使用者按下分享時取快照，整次操作共用同一個網址。
(function(){
const $=suffix=>document.getElementById('sc'+suffix),dlg=document.getElementById('mdSend')
const home='https://chanmao-66.github.io/modudraft/',web=/^https?:$/.test(location.protocol)
let data,url='',settings,busy=0
const note=t=>$('Msg').textContent=t
function download(href,name){const a=document.createElement('a');a.href=href;a.download=name;a.click()}
async function copy(s){
 try{await navigator.clipboard.writeText(s)}catch{
  const t=document.createElement('textarea');dlg.append(t);t.value=s;t.select()
  const ok=document.execCommand('copy');t.remove()
  if(!ok){$('Url').select();note('無法自動複製，請手動複製上方內容，或下載 JSON。');return}
 }
 note('已複製到剪貼簿。')
}
// QR 只在本機畫整數像素，每側四格留白。長內容不自動降糾錯率，避免誤當可掃的短碼。
function qr(){
 if(!$('QR').open)return
 const s=$('Target').value==='home'?home:url,canvas=$('Canvas')
 canvas.hidden=$('Png').disabled=true
 if(!s||s.length>1800){$('QRNote').textContent='沒有可分享的連結或已超過 1,800 字元，建議改傳 JSON。';return}
 try{
  const m=qrcode(0,'M');m.addData(s,'Byte');m.make()
  const n=m.getModuleCount(),z=6,ctx=canvas.getContext('2d')
  canvas.width=canvas.height=(n+8)*z;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#101a19'
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m.isDark(y,x))ctx.fillRect((x+4)*z,(y+4)*z,z,z)
  canvas.hidden=$('Png').disabled=false
  $('QRNote').textContent=(s.startsWith('#')?'掃出的是離線分享碼，請貼到同類 K3-v66 工作台。':'')+(s.length>700?'內容較密，請下載原圖掃描或改傳 JSON。':'')
 }catch{$('QRNote').textContent='無法建立 QR，請複製連結或傳 JSON。'}
}
async function refresh(){
 const turn=++busy,legacy=$('Mode').value==='g1'
 url='';$('Canvas').hidden=$('Png').disabled=true;$('Url').value='';$('Len').textContent='';$('Copy').disabled=$('Native').disabled=true
 $('Info').textContent=legacy?'舊版相容模式只含配置，估價或新材質等設定請用 g2 或 JSON。':web?'收件者須使用相同 K3-v66 工作台。':'目前從本機開啟。請將分享碼貼入同類 K3-v66 工作台。'
 $('Copy').textContent=web||legacy?'複製連結':'複製分享碼'
 try{
  if(!data.cabinets?.length)throw Error('請先新增櫃體，再分享專案。')
  const value=legacy?await settings.legacy():(web?location.origin+location.pathname:'')+'#mdk='+ShareCodec.encode(data)
  if(turn!==busy)return
  url=value;$('Url').value=url;$('Len').textContent=url.length.toLocaleString()+' 字元 · '+(legacy?'g1':'g2')
  $('Copy').disabled=$('Native').disabled=false
  note(url.length>1800?'連結較長，建議使用 JSON 備份。':'本機編碼完成，未上傳。')
 }catch(e){note(e.message||'無法產生連結，請下載 JSON。')}
 qr()
}
async function receive(text){
 const t=String(text).trim()
 let p
 if(t.startsWith('{')){let a=JSON.parse(t);p=a.project||a}
 else{
  const code=t.match(/(?:^|[?#&])mdk=([^&\s]+)/)?.[1]||t
  p=ShareCodec.decode(decodeURIComponent(code))
 }
 if(p.type!==settings.kind)throw Error(p.type==='cabinet'?'請改用 系統櫃工作台。':'請改用 K3-v66 廚具工作台。')
 if(p.schemaVersion>MODUDRAFTCore.SCHEMA_VERSION)throw Error('請使用更新版工作台。')
 settings.load(ShareCodec.fork(p))
 // 客戶模式只限制操作介面。以貼上方式開啟時同樣沿用展示設定。
 if(/(?:[?&]view=client|[&#]client=1)/.test(t)&&!t.startsWith('{'))settings.readOnly?.(true)
 $('Input').value='';dlg.close()
}
window.K3Share={
 mount(options){settings=options;$('Mode').hidden=!settings.legacy;$('Native').hidden=!navigator.share
  $('Kind').textContent='K3-v66　／　'+(settings.kind==='cabinet'?'系統櫃':'廚具')
 },
 open(){data=settings.snapshot();$('Mode').value='g2';$('QR').open=$('Load').open=false
  dlg.showModal();dlg.scrollTop=0;refresh()},
 receive
}
$('Close').onclick=()=>dlg.close();$('Mode').onchange=refresh
$('Copy').onclick=()=>copy(url);$('Home').onclick=()=>copy(home)
$('Json').onclick=()=>copy(JSON.stringify(data,null,2))
$('Save').onclick=()=>{const s=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));download(s,MODUDRAFTBrand.filePrefix+'-'+data.type+'.json');setTimeout(()=>URL.revokeObjectURL(s),10000)}
$('QR').ontoggle=()=>{if($('QR').open)qr();else $('Canvas').hidden=$('Png').disabled=true};$('Target').onchange=qr;$('Png').onclick=()=>download($('Canvas').toDataURL(),MODUDRAFTBrand.filePrefix+'-QR.png')
$('Native').onclick=async()=>{try{await navigator.share({title:MODUDRAFTBrand.display,...(url.startsWith('#')?{text:url}:{url})})}catch(e){if(e.name!=='AbortError')note('裝置不支援這種分享，請使用複製。')}}
$('Read').onclick=async()=>{try{await receive($('Input').value)}catch(e){note('沒有載入。'+e.message)}}
})()
