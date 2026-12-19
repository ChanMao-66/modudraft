const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
const dir = process.cwd() + "/",
  local = pathToFileURL(dir).href,
  k = "modudraft_fixed.html",
  url = local + k;
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  async function page(w = 1440, h = 900) {
    let p = await b.newPage({
      viewport: { width: w, height: h },
      hasTouch: w < 800,
      isMobile: w < 800,
    });
    p.setDefaultTimeout(8200);
    p.on("pageerror", (e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
    p.on("dialog", (d) => d.accept());
    return p;
  }
  try {
    console.log(b.version());
// 以原案為基準逐列核對排長、設備錨點與轉角。保留 L 型兩種轉向和兩種盲角歸屬。
{const p=await page();await p.goto(url);const matrix=await p.evaluate(()=>{const make=MODUDRAFTKitchenWorkflow.buildPlan;let plans=0,blocked=0,issues=0,sample;
function check(config){
 const ref=make(config);if(ref.errors?.length){blocked++;return}
 const fixed=plan=>JSON.stringify(plan.walls.map(w=>['lower','upper'].map(layer=>{let start=0;const marks=[];for(const c of w.cabinets.filter(c=>c.layer===layer)){if(["stove","sink","hood","dish-dryer","blind-corner","corner-reserve"].includes(c.purpose))marks.push([c.purpose,start,c.width]);start+=c.width}return [...marks,start]})));
 const key=fixed(ref);
 for(const layoutVariant of [100,101,102,9957,14238,273657]){
   const plan=make({...config,layoutVariant});plans++;
   if(plan.errors?.length||fixed(plan)!==key||plan.walls.some(w=>w.cabinets.some(c=>c.width<=0||c.purpose==="sink"&&c.frontStyle!=="double-door"))){issues++;sample??=[config,layoutVariant,key,fixed(plan)]}
 }
}
for(let mainWallWidth=1200;mainWallWidth<=4250;mainWallWidth++)check({mainWallWidth});
for(let turnDirection of ["left","right"])for(let cornerOwner of ["main","side"])for(let mainWallWidth=2100;mainWallWidth<=4500;mainWallWidth+=50) check({kitchenType:"L",turnDirection,cornerOwner,mainWallWidth,sideWallWidth:2700,lEquipmentPositions:{sink:{wall:"side",reference:"corner",centerMm:1650},stove:{wall:"main",reference:"outer",centerMm:630}}})
return {plans,blocked,issues,sample}
});assert.equal(matrix.issues,0,JSON.stringify(matrix.sample));assert.equal(matrix.blocked,0);console.log('變體位置檢查',matrix);await p.close();}
async function boxes(p){
 return p.evaluate(()=>{
 const canvas=el.elevationCanvas,wall=activeWall(),name="elevation",rect=canvas.getBoundingClientRect(),options=draftViewOptions(wall,name,null);
 const space=kitchenDraftSpace(wall,name,rect,options),scale=scaleFor2DDrawings(wall,name,space,options),layout=elevationDrawingLayout(space,scale),z=state.zoom.elevation;
 return wall.cabinets.map((c,i)=>{let a=cabinetBox(c,i,wall,layout,scale);return {id:c.id,kind:c.purpose,type:c.type,x:rect.left+z.panX+(a.x+.5*a.width)*z.scale,y:rect.top+z.panY+(a.y+.5*a.height)*z.scale}})
 })
}
async function dragCab(p,a,b){


 await p.mouse.move(a.x,a.y);await p.mouse.down();await p.waitForTimeout(720);
 assert(await p.locator(".cab-move-tip").isVisible());
 await p.mouse.move(b.x,a.y,{steps:6});await p.mouse.up();await p.waitForTimeout(200)
}
async function touchDrag(p,a,b){
 const session=await p.context().newCDPSession(p);
 const send=(type,x)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:a.y}]:[]});
 await send("touchStart",a.x);await p.waitForTimeout(700);
 assert(await p.isVisible(".cab-move-tip"));
 await send("touchMove",b.x);await send("touchEnd");await p.waitForTimeout(300);await session.detach()
}
async function generate(p,kind="straight",path=url){
 await p.goto(path);
 assert.equal(await p.locator("#startProBtn").count(),0);
 await p.click("#startBeginnerBtn");
 if(kind==="L")await p.click("[data-kw-type=L]");
 await p.click("[data-kw-action=next]");
 await p.click("[data-kw-action=next]");
 assert.equal(await p.locator("[data-kw-field=fridgePosition]").count(),0);
 await p.click("[data-kw-action=next]");await p.click("[data-kw-action=generate]");
}
const choose=(p,n)=>p.click('[data-plan-index="'+n+'"]');
const enter=async p=>{await p.click("[data-kw-action=enter-pro]");await p.waitForTimeout(400)};
const model=p=>p.evaluate(()=>state.walls.map(w=>w.cabinets.map(c=>[c.type,c.x,c.width,c.purpose,c.kModel||"",c.frontStyle])));
const openMaterials=async p=>{await p.click(".design-dock [data-help-id=render-basic]");await p.waitForSelector(".md-render-body [data-kw-style]")};
const wait3D=p=>p.waitForFunction(()=>S2.list.length>10,null,{timeout:18000});
for(const type of ["straight","L"]){
 const p=await page();await generate(p,type);
 let layouts=new Set(),base=await model(p);
 assert.deepEqual(await p.evaluate(()=>state.walls.flatMap(w=>w.cabinets.filter(c=>c.purpose==="filler").map(c=>c.sideTreatment))),Array(4).fill("finished-end"));
 const fixed=m=>m.map(row=>row.filter(c=>["sink","stove","hood","dish-dryer","blind-corner","corner-reserve"].includes(c[3])).map(c=>c.slice(0,4)));
 const amounts=m=>m.map(row=>row.reduce((sum,c)=>sum+c[2],0));
 assert.equal(await p.locator("[data-plan-index]").count(),8);
 assert(!base.flat().some(c=>c[4]==="pull"));
 for(let i=0;i<8;i++){
   if(i)await p.click('[data-kw-action=generate]');
   let m=await model(p);
   assert.deepEqual(fixed(m),fixed(base));
   assert.deepEqual(amounts(m),amounts(base));
   assert.equal(m.flat().find(c=>c[3]==="sink")[5],"double-door");
   if(i===1)assert(!m.flat().some(c=>c[5].includes("drawer")||c[5]==="two-small-one-large"));
   if(i===2)assert(["pull","twin"].every(x=>m.flat().some(c=>c[4]===x)));
   layouts.add(JSON.stringify(m));
 }
 assert.equal(layouts.size,8);
 await choose(p,0);assert.deepEqual(await model(p),base);
 await enter(p);let list=await boxes(p);
 if(type==="straight"){
   let [a,b]=list.filter(e=>e.kind==="drawer");
   await dragCab(p,a,b);
   assert.equal((await boxes(p)).filter(e=>e.kind==="drawer")[1].id,a.id);
   await p.evaluate(()=>undoKitchenAction());assert.equal((await boxes(p)).filter(e=>e.kind==="drawer")[0].id,a.id);
   await p.evaluate(()=>redoKitchenAction());assert.equal((await boxes(p)).filter(e=>e.kind==="drawer")[1].id,a.id);
 }else{
   const a=list.find(e=>e.kind==="blind-corner"&&e.type==="lower"),b=list.find(e=>e.kind==="drawer");
   await dragCab(p,a,b);assert.deepEqual(await model(p),base);
   await dragCab(p,b,a);assert.deepEqual(await model(p),base);
 }
 console.log(type,"8 案回選、設備／角櫃、長按檢查通過");await p.close();
}
{
 const p=await page(390,844);await generate(p);await enter(p);
 await p.click("[data-guide-action=start]");await p.click('[data-mobile-view=elevation]');await p.waitForTimeout(450);
 let [a,d]=(await boxes(p)).filter(x=>x.kind==="drawer");await touchDrag(p,a,d);
 assert.equal((await boxes(p)).filter(x=>x.kind==="drawer")[1].id,a.id);
 await p.click('[data-mobile-action=more]');await p.click('[data-sheet-action=material-render]');
 const target=p.locator('.md-render-body [data-kw-style]').nth(104),scheme=await target.innerText();
 await target.click();await p.click('[data-render-action=preview]');await wait3D(p);
 assert.equal(await p.evaluate(()=>studioPalette().scheme),scheme);
 console.log("手機觸控換位與選色通過",scheme);await p.close()
}
{
 const p=await page();p.setDefaultTimeout(16500);
 await generate(p);await choose(p,2);
 assert.equal(await p.evaluate(()=>studioPalette().scheme),"現代白灰");
 await p.click('[data-kw-step="6"]');
 let cards=p.locator('.md-kw-overlay [data-kw-style]');
 const names=await cards.allTextContents();
 assert.equal(names.length,106);
 await cards.nth(45).click();
 await p.click('[data-kw-step="4"]');await enter(p);
 await p.selectOption('#globalHandleStyle','bevel');
 const lower=(await boxes(p)).find(c=>c.kind==="filler");
 await p.mouse.click(lower.x,lower.y);
 assert.equal(await p.inputValue("#editSideTreatment"),"finished-end");
 assert.match(await p.innerText("#panelMeasure"),/580 × 820/);
 await p.selectOption("#editSideTreatment","wall-filler");
 await p.click('#saveCabinetBtn');
 await openMaterials(p);
 const grid=p.locator('.md-render-body [data-kw-style]');
 assert.deepEqual(names,await grid.allTextContents());
 assert.equal(await p.innerText('.md-render-body [aria-pressed=true]'),names[45]);
 await grid.nth(65).click();await p.click(".md-render-close");assert.equal(await p.evaluate(()=>studioPalette().scheme),names[45]);
 await openMaterials(p);
 await grid.nth(77).click();
 await p.click('[data-render-action=preview]');await wait3D(p);
 await p.click("#kEnds");await p.locator("#endChoices select").nth(2).selectOption("wall-filler");await p.click("#endPanels [value=apply]");
 await p.waitForFunction(()=>S2.list.filter(r=>r.o.userData.sideTreatment==="finished-end").length===2);
 const result=await p.evaluate(()=>{
   const snap=kitchenProjectSnapshot(),wf=MODUDRAFTKitchenWorkflow,e=MODUDRAFTEstimate,group=kParts.find(x=>x.c.kModel==="twin"),sink=S2.units.find(x=>x.c.purpose==="sink");
   const boards=[];
   sink.group.traverse(o=>{if(o.geometry&&o.userData.s2Move){let {width,height,depth}=o.geometry.parameters;boards.push([o.userData.s2Move[0],width,height,depth].join("/"))}});
   return {
     list:wf.cabinetList(snap).filter(c=>c.note.includes("側落")).map(c=>c.note),
     quote:e.estimateToText(e.generateEstimate(snap)),
     boards,actions:group.ops.map(a=>a.label),
     strips:boards.filter(name=>/^指縫擋板[/][^/]+[/]60[/]8$/.test(name)).length,
     panels:S2.list.filter(r=>r.o.userData.sideTreatment==="finished-end").map(r=>[r.o.geometry.parameters.depth,r.o.geometry.parameters.height]),
     scheme:studioPalette().scheme,
     colors:["lowerDoor","upperDoor","countertop"].map(role=>S2.list.filter(x=>x.role===role).every(x=>x.current===studioLookup.get(studioPalette()[role]).code)),
     sizes:[sizes.counterDepth,sizes.counterThickness,sizes.backsplashHeight,sizes.backsplashThickness]
   }
 });
 assert.equal(result.scheme,names[77]);assert(result.colors.every(Boolean));
 assert.deepEqual(result.sizes,[600,40,40,12]);
 assert.deepEqual(result.panels,[[580,820],[370,700]]);
 assert.equal(result.list.length,2);
 assert.match(result.quote,/見光側封板.*片，2/);assert.match(result.quote,/爐下拉籃.*組，2.*待報價/);
 assert.equal(result.actions.filter(a=>a?.startsWith("拉籃")).length,2);assert.equal(result.strips,2);
 for(let [name,count] of [["側板/17.5/700/560",2],["橫桿/765/80/17.5",2],["底板/765/17.5/560",1],["背板/780/600/8",1]])assert.equal(result.boards.filter(x=>x===name).length,count,name);
 console.log("配色同步、側落、拆板、擋板、雙籃與估價通過",result.scheme,result.list);
 await openMaterials(p);await p.click('[data-render-action=white]');await p.waitForFunction(()=>state.renderMode==="white");
 await openMaterials(p);await grid.nth(15).click();
 const [download]=await Promise.all([p.waitForEvent("download"),p.click('[data-render-action=export]')]);
 const data=fs.readFileSync(await download.path()).toString("base64");
 const size=await p.evaluate(async s=>{let img=new Image;img.src="data:image/jpeg;base64,"+s;await img.decode();return [img.width,img.height]},data);
 assert.equal(Math.max(...size),1920);
 const backup=await p.evaluate(()=>JSON.stringify(kitchenProjectSnapshot()));
 let q=await page();await q.goto(url);await q.evaluate(s=>importKitchenProject(JSON.parse(s)),backup);
 assert.deepEqual(await model(q),await model(p));
 assert.equal(await q.evaluate(()=>studioPalette().scheme),names[15]);
 assert.equal(await q.evaluate(()=>activeWall().cabinets.filter(c=>c.sideTreatment==="finished-end").length),2);
 console.log("白模、普通渲染匯出與乾淨環境 JSON 還原通過",size,names[15]);
 await p.close();await q.close();
}
async function frontPoint(p, kind='drawer',wi=0, actionName=''){
 await p.waitForFunction(()=>S2.list.length>10,null,{timeout:18000});
 await p.waitForTimeout(430);
 return p.evaluate(({kind,wi,actionName})=>{
 const canvas=three.renderer.domElement,rect=canvas.getBoundingClientRect();
 three.group.updateMatrixWorld(true);three.camera.updateMatrixWorld(true);
 const pts=[];
 for(let u of S2.units.filter(u=>u.wi===wi&&u.c.purpose===kind)){
 u.group.traverse(o=>{
 if(!o.isMesh||!o.userData.doorPanel||!kShown(o))return;
 o.geometry.computeBoundingBox();
 let pos=o.localToWorld(o.geometry.boundingBox.getCenter(new THREE.Vector3())).project(three.camera);
 let x=rect.left+(1+pos.x)*rect.width/2,y=rect.top+(1-pos.y)*rect.height/2;
 if(document.elementFromPoint(x,y)!==canvas)return;
 const {cabinet,action}=kitchenHit3D({clientX:x,clientY:y},canvas);
 // 相同幾何允許重用 3D 場景，備份重開後工程實體依 ID 對應。
 if(cabinet?.id===u.c.id&&action&&(!actionName||action.label===actionName))pts.push({x,y,id:u.c.id,label:action.label,goal:action.goal,name:u.c.name});
 })}return pts[0]
 },{kind,wi,actionName})
}
const goals=(p,pt)=>p.evaluate(pt=>kParts.find(o=>o.c.id===pt.id)?.ops.find(o=>o.label===pt.label)?.goal,pt);
async function hold3D(p,a,touch=false){
 if(touch){
 const s=await p.context().newCDPSession(p);
 await s.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:a.x,y:a.y}]});await p.waitForTimeout(885);
 await s.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await s.detach()
 }else{
 await p.mouse.move(a.x,a.y);await p.mouse.down();await p.waitForTimeout(885);await p.mouse.up();
 }
 await p.waitForTimeout(280)
}

// 單擊開關、長按編輯和拖曳旋轉必須各自獨立。直接點畫布上投影後的門片中心。
for(const mobile of [false,true]){
 const p=await page(mobile?390:1440,mobile?844:900);
 await p.goto(local+"index.html");
 const lock=p.locator(".apps .app-locked");
 assert(await lock.locator("img").evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0}));
 assert.match(await lock.innerText(),/暫未開放・製作中/);
 assert.equal(await p.locator(".apps a").count(),1);
 await lock.click();assert(p.url().endsWith("index.html"));
 await generate(p);await enter(p);
 if(mobile){await p.click("[data-guide-action=start]");await p.click("[data-mobile-view=three]")}
 else await p.click("#viewThree");
 const tap=a=>mobile?p.touchscreen.tap(a.x,a.y):p.mouse.click(a.x,a.y);
 const a=await frontPoint(p);
 await tap(a);await p.waitForTimeout(750);assert.equal(await goals(p,a),1);
 const opened=await frontPoint(p,"drawer",0,a.label);
 await tap(opened);await p.waitForTimeout(750);assert.equal(await goals(p,a),0);
 if(mobile){
   const sink=await frontPoint(p,"sink");
   await hold3D(p,sink,true);
   assert.equal(await p.inputValue("#editName"),sink.name);
   assert.equal(await goals(p,sink),0);
   assert(!await p.isVisible("#editShelves"));
   await p.fill("#editName","手機編輯");await p.click("#saveCabinetBtn");
   assert(await p.evaluate(()=>activeWall().cabinets.some(c=>c.name==="手機編輯")));
 }else{
   const door=await frontPoint(p,"general");
   await hold3D(p,door);assert.equal(await goals(p,door),0);
   assert.equal(await p.inputValue("#editName"),door.name);
   await p.selectOption("#editShelves","2");await p.click("#saveCabinetBtn");
   await p.waitForFunction(()=>{let n=0;three.group.traverse(o=>{if(o.userData.s2Move?.[0]==="活動層板")n++});return n===2});
   const backup=await p.evaluate(()=>JSON.stringify(kitchenProjectSnapshot()));
   await p.evaluate(s=>importKitchenProject(JSON.parse(s)),backup);
   assert.equal(await p.evaluate(()=>activeWall().cabinets.find(c=>c.innerShelfCount)?.innerShelfCount),2);
   await p.click("#viewThree");const d=await frontPoint(p);
   assert(d,"重開後須能命中櫃體");
   await hold3D(p,d);assert.equal(await p.inputValue("#editName"),d.name);
   await p.click("#saveCabinetBtn");await p.waitForTimeout(560);
   await p.mouse.move(d.x,d.y);await p.mouse.down();await p.mouse.move(d.x+38,d.y,{steps:6});await p.waitForTimeout(650);await p.mouse.up();
   assert(!await p.isVisible("#editName"));assert.equal(await goals(p,d),0);
 }
 console.log(mobile?"手機":"桌機","封面鎖定、單擊抽屜開闔、長按編輯與儲存通過");
 await p.close()
}
{
 const p=await page();await generate(p,"L");await enter(p);await p.click("#viewThree");await wait3D(p);await p.click("#k3Full");
 const sink=await frontPoint(p,"sink",1);await hold3D(p,sink);
 assert.equal(await p.evaluate(()=>state.activeWallIndex),1);assert.equal(await p.inputValue("#editName"),sink.name);
 await p.fill("#editName","第二牆水槽");await p.click("#saveCabinetBtn");
 assert.equal(await p.evaluate(()=>state.walls[1].cabinets.find(c=>c.purpose==="sink").name),"第二牆水槽");
 console.log("L 型跨牆全螢幕長按及儲存通過");await p.close();
}
for(const file of fs.readdirSync(dir).filter(f=>/^MODUDRAFT-Kitchen-.*\.html$/.test(f))){
 const p=await page();await p.context().setOffline(true);await generate(p,"straight",local+file);await enter(p);await openMaterials(p);
 const grid=p.locator('.md-render-body [data-kw-style]');assert.equal(await grid.count(),106);
 await grid.nth(91).click();await p.click('[data-render-action=preview]');await wait3D(p);
 console.log("離線單檔通過",file,await p.evaluate(()=>studioPalette().scheme));await p.close()
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
