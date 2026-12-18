(function mobileWorkbenchCore(global) {
  "use strict";

  const TAP_DISTANCE = 6;
  const CLICK_SUPPRESSION_MS = 520;

  function finite(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, finite(value, minimum)));
  }

  function getDeviceMode(snapshot = {}) {
    const viewport = global.visualViewport;
    const width = Math.max(1, finite(snapshot.width, viewport?.width || global.innerWidth || 1));
    const height = Math.max(1, finite(snapshot.height, viewport?.height || global.innerHeight || 1));
    const dpr = clamp(snapshot.dpr ?? global.devicePixelRatio ?? 1, 1, 4);
    const isTouchDevice = snapshot.isTouchDevice ?? (
      (global.navigator?.maxTouchPoints || 0) > 0 ||
      global.matchMedia?.("(pointer: coarse)")?.matches === true
    );
    const orientation = width > height ? "landscape" : "portrait";
    let mode = "tabletDesktop";
    if (orientation === "portrait" && width < 768) mode = "mobilePortrait";
    else if (orientation === "landscape" && width < 932) mode = "mobileLandscape";
    return Object.freeze({ mode, width, height, dpr, isTouchDevice, orientation });
  }

  function detectLowEndMobile(snapshot = {}) {
    const device = getDeviceMode(snapshot);
    if (device.mode === "tabletDesktop") return false;
    const cores = finite(snapshot.cores, global.navigator?.hardwareConcurrency || 4);
    const memory = finite(snapshot.memory, global.navigator?.deviceMemory || 4);
    const reducedMotion = snapshot.reducedMotion ?? global.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    return cores <= 4 || memory <= 4 || reducedMotion || device.dpr > 2.5;
  }

  // 手機螢幕密度代表可顯示的細節。高 DPR、減少動態效果偏好都無法判斷 GPU 性能。
  // 只有硬體資訊明確偏低才縮減陰影。Safari 未提供記憶體時不猜測容量。
  // 預覽只使用既有網格。排除背景地板和系統櫃的攝影棚，否則相機會為了容納整片地板退得太遠。
  function modelPoints(group) {
    group.updateMatrixWorld(true);
    const points=[];
    group.traverse(mesh=>{
      if(!mesh.isMesh || mesh.userData.floorVisual || mesh.userData.type==="room")return;
      const g=mesh.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      for(const x of [min.x,max.x]) for(const y of [min.y,max.y]) for(const z of [min.z,max.z])
        points.push(new THREE.Vector3(x,y,z).applyMatrix4(mesh.matrixWorld));
    });
    return points;
  }

  // 把各櫃的角點投影到相機座標，取水平、垂直都可容納的最近距離。左右 L 型沿用現有觀察方向。
  function frameModel(camera,group,target) {

    const points=modelPoints(group);
    if(!points.length)return;
    const dir=camera.position.clone().sub(target).normalize();
    camera.lookAt(target);
    const inverse=camera.quaternion.clone().invert();
    const v=Math.tan(camera.fov*Math.PI/360);
    const h=v*camera.aspect;
    const local=points.map(p=>p.sub(target).applyQuaternion(inverse));
    // 依視野角留出工具與呼吸空間，避免透視讓靠近鏡頭的櫃角被裁掉。
    let radius=300;
    for(const p of local)radius=Math.max(radius,p.z+Math.abs(p.x)/(.91*h),p.z+Math.abs(p.y)/(.86*v));
    camera.position.copy(target).addScaledVector(dir,radius);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  // 用六面小型明暗板產生金屬反光。只給金屬材質，保留使用者選定的門板、檯面和地板顏色。
  function studioReflection(){
    const faces=Array.from({length:6},(_,i)=>{
      const c=document.createElement("canvas"); c.width=c.height=64;
      const ctx=c.getContext("2d"),g=ctx.createLinearGradient(0,0,0,64);
      g.addColorStop(0,"#f5f7ff");g.addColorStop(.47,"#7c8a99");g.addColorStop(.52,"#221f21");g.addColorStop(1,"#c2b5a1");
      ctx.fillStyle=i===2?"#ffffff":i===3?"#49413a":g;ctx.fillRect(0,0,64,64);
      if(i!==3){ctx.fillStyle="#ffffff";ctx.fillRect(7,2,13,45);ctx.fillRect(23,2,4,45);}
      return c;
    });
    const texture=new THREE.CubeTexture(faces);
    texture.needsUpdate=true;
    return texture;
  }

  // 相同方案重建後保留紋路。每個場景按材質共用小圖，避免為每扇門下載貼圖。
  function surfaceMap(id,role,renderer){
    const c=document.createElement("canvas");c.width=c.height=256;
    const ctx=c.getContext("2d"),wood=/oak|walnut/.test(id);
    let seed=17;
    function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    ctx.fillStyle="#fafafa";ctx.fillRect(0,0,256,256);
    if(wood){
      // 木紋沿門板高度延伸，地板依空間比例平鋪。紋理只影響著色。
      for(let i=0;i<550;i++){
        const x=noise()*256,phase=noise()*6.28;
        ctx.beginPath();
        for(let y=0;y<=256;y+=4)ctx.lineTo(x+2*Math.sin(y/57+x*.07)+Math.cos(y/35+phase),y);
        ctx.strokeStyle="rgba(84,55,32,"+(.025+noise()*.22)+")";
        ctx.lineWidth=.3+noise()*1.45;ctx.stroke();
      }
      if(role==="floor"){ctx.fillStyle="#867e76";ctx.fillRect(0,0,1,256);ctx.fillRect(128,0,1,256);ctx.fillRect(0,82,128,1);ctx.fillRect(128,208,128,1);}
    }else{
      for(let i=0;i<8500;i++){
        ctx.fillStyle="rgba(70,65,60,"+noise()*.24+")";
        ctx.fillRect(noise()*256,noise()*256,noise()*2,noise()*1.5);
      }
    }
    const t=new THREE.CanvasTexture(c);
    t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    if(role==="floor"){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(36,12);}
    return t;
  }

  let studioOn=true;
  function mountStudio({paletteData,renderer,scene,group,camera,key,fill,hemi,ambient,reset,paint,resize}) {
    // 所有螢幕都用同一個場景。裝置尺寸只影響解析度與工具位置。
    const canvas=renderer.domElement, host=canvas.parentElement;
    // 毫米模型拉遠後，近裁切面過小會讓水槽與檯面爭用深度值。
    camera.near=15;camera.updateProjectionMatrix();
    const root=host.closest("#workspace,.app-shell") || host;
    const points=modelPoints(group);
    const bounds=new THREE.Box3().setFromPoints(points);
    const center=bounds.getCenter(new THREE.Vector3());
    const span=Math.max(1200,bounds.getSize(new THREE.Vector3()).length()*.58);
    // 原先陰影相機的預設遠端僅 500，毫米場景內會漏掉整排櫃。依模型半徑涵蓋地板與背牆。
    const direction=camera.position.clone().sub(center).setY(0).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),-.48);
    key.position.copy(center).addScaledVector(direction,span*1.8); key.position.y+=span*2.05;
    key.target.position.copy(center);scene.add(key.target);
    Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:span*6});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.00018;key.shadow.normalBias=2.5;
    const size=Math.min(renderer.capabilities.maxTextureSize,compactGraphics()?1024:2048);
    key.shadow.mapSize.set(size,size);
    renderer.shadowMap.enabled=true;key.castShadow=true;
    const metals=new Set(),lines=new Set();
    group.traverse(o=>{
      if(o.isLineSegments)lines.add(o.material);
      if(!o.isMesh)return;
      o.receiveShadow=true;
      o.castShadow=!(o.userData.floorVisual||o.userData.type==="room"||o.userData.wallVisual);
      if(o.material?.metalness>.3)metals.add(o.material);
    });
    // 初次看圖使用暖白配淺橡木，僅著色現有網格，保留原專案設定。已選白模仍可返回白模。
    const sample=!paletteData && !global.MODUDRAFTWhiteView;
    if(sample)paletteData={door:"body-oak",upperDoor:"door-mist-white",body:"door-mist-white",countertop:"counter-quartz",floor:"floor-oak"};
    const finishKeys=paletteData?.studioFinishes;
    const elements=[];
    const isKitchen=host.id==="threeCanvasContainer";
    // L 型連續檯面是合併網格，需補上平面 UV，材質才會沿兩面牆連續顯示。
    if(isKitchen)group.traverse(o=>{
      if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
      const m=o.material, u=o.userData;
      let role=m.name;
      if(u.doorPanel && m.metalness<.1)role=u.layer==="upper"||(!u.layer && o.position.y>sizes.lowerHeight)?"upperDoor":"lowerDoor";
      else if(u.equipment==="faucet")role="faucet";
      else if(u.floorVisual)role="floor";
      else if(u.wallVisual)role="wall";
      else if(u.countertopVisual)role="countertop";
      else if(u.topFillerVisual)role="upperDoor";
      else if(m.metalness===.62)role="handle";
      else if(m.roughness===.74 && m.metalness===.02)role="body";
      if(!role)return;
      if(role==="countertop"&&!o.geometry.attributes.uv){
        const pos=o.geometry.attributes.position,uv=new Float32Array(pos.count*2);
        for(let i=0;i<pos.count;i++){uv[2*i]=pos.getX(i)/1200;uv[2*i+1]=pos.getZ(i)/1200;}
        o.geometry.setAttribute("uv",new THREE.BufferAttribute(uv,2));
      }
      m.name=role;
    });
    const mapsByCode=new Map();let disposed=false;
    const maps=new Map(),treated=new Set();
    if(paletteData)group.traverse(o=>{
      const mat=o.material;
      if(!o.isMesh || !mat?.isMeshStandardMaterial || treated.has(mat))return;
      treated.add(mat);
      const role=mat.name, id=paletteData[role] || (["lowerDoor","upperDoor"].includes(role)?paletteData.door:null);
      if(role)elements.push(mat);
      if(!["body","door","lowerDoor","upperDoor","countertop","floor"].includes(role) || !id)return;
      const def=global.MODUDRAFTCore?.materialById(id);
      if(!def)return;
      mat.roughness=def.roughness;
      if(sample)mat.color.set(def.color);
      mat.color.convertSRGBToLinear();
      if(!/oak|walnut|quartz|charcoal/.test(id))return;
      if(!maps.has(id))maps.set(id,surfaceMap(id,role,renderer));
      mat.map=maps.get(id);
      if(role==="countertop")mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
    });
    // 只載入公開色票。用色號連結專案與貼圖，避免把圖片塞入 JSON 或分享網址。
    if(finishKeys && global.MDStudioCatalog)global.MDStudioCatalog.load().then(catalog=>{
      if(disposed)return;
      for(const mat of elements){
        const def=catalog.catalog.find(x=>x.code===finishKeys[mat.name]);
        if(!def)continue;
        mat.color.set(def.baseColor).convertSRGBToLinear();mat.roughness=def.roughness;mat.metalness=def.metalness;
        mat.map=null;mat.needsUpdate=true;
        const url=global.k4Samples?.[def.code];
        if(!url||def.pattern==="plain"||mat.metalness>.3)continue;
        const key=mat.name+def.code;
        if(!mapsByCode.has(key)){
          const texture=new THREE.TextureLoader().load(url,()=>{if(!disposed)paint()});
          texture.encoding=THREE.sRGBEncoding;
          texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
          if(mat.name==="floor")texture.repeat.set(16,16);
          mapsByCode.set(key,texture);
        }
        mat.color.set(0xffffff);mat.map=mapsByCode.get(key);
      }
      paint();
    }).catch(()=>{if(!disposed)tools.title="材質型錄載入失敗，請重新連線";});
    const reflection=metals.size?studioReflection():null;
    const tools=document.createElement("div");
    tools.className="md-studio";tools.dataset.version="65";
    tools.setAttribute("role","group");tools.setAttribute("aria-label","3D 看圖工具");
    function control(name,icon,click){
      const b=document.createElement("button");b.type="button";
      b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">'+icon+'</svg><span>'+name+'</span>';
      b.onclick=click;tools.appendChild(b);return b;
    }
    const lighting=control("光影",'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',()=>{studioOn=!studioOn;illuminate();paint()});
    function illuminate(){
      lighting.setAttribute("aria-pressed",String(studioOn));
      lighting.title=studioOn?"切換為簡易預覽":"開啟光影渲染";
      key.castShadow=studioOn;
      key.color.set(0xfff3e1); key.intensity=studioOn?1.19:.8;
      fill.color.set(0xe3efff);fill.intensity=studioOn?.23:.34;
      hemi.color.set(0xf3f7ff);hemi.groundColor.set(0x817566);hemi.intensity=studioOn?.63:1;
      if(ambient)ambient.intensity=studioOn?.09:.22;
      renderer.toneMappingExposure=studioOn?.78:.86;
      scene.background=new THREE.Color(0xdedcd6);
      if(scene.fog)scene.fog.color.copy(scene.background);
      for(const mat of metals){mat.envMap=studioOn?reflection:null;mat.envMapIntensity=.48;mat.needsUpdate=true;}
      // 邊線與門板共面時會閃爍，略向後偏移填色的深度值，保留模型的實際位置。
      group.traverse(o=>{
        if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
        o.material.polygonOffset=true;o.material.polygonOffsetFactor=1;o.material.polygonOffsetUnits=1;
      });
      for(const line of lines)line.opacity=studioOn?.64:.8;
    }
    illuminate();
    const palette=document.querySelector("#materialRenderBtn,#normalRenderBtn");
    if(palette)control("材質",'<path d="M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',()=>{expand(false);palette.click()});
    control("全景",'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/>',()=>{reset();paint()});
    const focus=control("全螢幕",'<path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6M4 4l5 5m6 6 5 5"/>',()=>expand(!root.classList.contains("md-expanded")));
    function expand(on){
      root.classList.toggle("md-expanded",on);
      focus.lastChild.textContent=on?"退出":"全螢幕";
      focus.setAttribute("aria-pressed",String(on));
    }
    function escape(e){if(e.key==="Escape")expand(false);}
    global.addEventListener("keydown",escape);
    host.append(tools);
    let last=0;
    // 只在容器比例真的改變時重取景，避免手指拖曳或調整解析度導致鏡頭跳動。
    const observer=new ResizeObserver(()=>{
      const {clientWidth:w,clientHeight:h}=host;
      if(!w||!h||!host.isConnected)return;
      const ratio=w/h;
      if(last && Math.abs(ratio-last)>.02){
        resize();reset();paint();
      }
      last=ratio;
    });
    observer.observe(host);
    return {dispose(){
      disposed=true;mapsByCode.forEach(t=>t.dispose());observer.disconnect();global.removeEventListener("keydown",escape);
      expand(false);tools.remove();maps.forEach(t=>t.dispose());reflection?.dispose();key.shadow.map?.dispose();
    }};
  }

  function compactGraphics(snapshot = {}) {
    const cores = Number(snapshot.cores ?? global.navigator?.hardwareConcurrency);
    const ram = Number(snapshot.memory ?? global.navigator?.deviceMemory);
    return (cores > 0 && cores <= 2) || (ram > 0 && ram <= 2) ||
      (ram > 0 && ram <= 4 && cores > 0 && cores <= 4);
  }

  // 螢幕預覽的像素預算跟著畫布走，工程尺寸、相機比例及匯出像素保持獨立。
  // 只有實際拖曳時才減少取樣。放開後高密度手機最多使用三倍解析度。
  function previewRatio(width, height, moving = false) {
    const dpr = global.devicePixelRatio || 1;
    const touch = global.navigator?.maxTouchPoints > 0 || getDeviceMode().mode !== "tabletDesktop";
    if (!touch) return Math.min(2, dpr);
    const compact = compactGraphics();
    const pixels = moving ? (compact ? 600000 : 1100000) : (compact ? 1150000 : 2800000);
    const limit = moving ? (compact ? 1.5 : 2) : (compact ? 2 : 3);
    return Math.min(dpr, limit, Math.max(1, Math.sqrt(pixels / Math.max(1, width * height))));
  }

  // 不在每次位移重建 WebGL 緩衝。手勢取消、失焦或捲輪暫停都必須回到靜態清晰度。
  function watchPreview(canvas, update) {
    let moving = false, timer;
    function change(next) {
      if (moving === next) return;
      moving = next;
      if (canvas.isConnected) update(next);
    }
    function settle() {
      clearTimeout(timer);
      change(false);
    }
    function move(e) {
      if (e.type !== "wheel" && !e.buttons) return;
      change(true);
      clearTimeout(timer);
      timer = setTimeout(settle, 190);
    }
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("wheel", move, { passive: true });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      canvas.addEventListener(event, settle, { passive: true });
    }
    return { get moving() { return moving; }, settle };
  }


  function rectValue(rect, key, fallback = 0) {
    return finite(rect?.[key], fallback);
  }

  function normalizeRect(rect) {
    const x = rectValue(rect, "x", rectValue(rect, "left"));
    const y = rectValue(rect, "y", rectValue(rect, "top"));
    const width = Math.max(0, rectValue(rect, "width"));
    const height = Math.max(0, rectValue(rect, "height"));
    return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
  }

  function calculateCanvasSafeRect(layout = {}) {
    const viewportWidth = Math.max(1, finite(layout.viewportWidth, global.innerWidth || 1));
    const viewportHeight = Math.max(1, finite(layout.viewportHeight, global.innerHeight || 1));
    const safe = layout.safeArea || {};
    const x = Math.max(0, finite(safe.left));
    const y = Math.max(0, finite(safe.top));
    const right = Math.min(viewportWidth, viewportWidth - Math.max(0, finite(safe.right)));
    const bottom = Math.min(viewportHeight, viewportHeight - Math.max(0, finite(safe.bottom)));
    const panelWidth = Math.max(0, finite(layout.activePanelWidth));
    const panelHeight = Math.max(0, finite(layout.activePanelHeight ?? layout.activeSheetHeight));
    const mode = layout.mode || "tabletDesktop";
    const width = Math.max(1, right - x - (mode === "mobileLandscape" ? panelWidth : 0));
    const height = Math.max(1, bottom - y - (mode === "mobilePortrait" ? panelHeight : 0));
    return Object.freeze({
      x,
      y,
      width,
      height,
      right: x + width,
      bottom: y + height,
      avoidRects: (layout.avoidRects || []).map(normalizeRect)
    });
  }

  function createGestureManager(options = {}) {
    const state = {
      activePointers: new Map(),
      gestureType: "none",
      startDistance: 0,
      currentDistance: 0,
      startCenter: null,
      currentCenter: null,
      movedDistance: 0,
      isTeachingModeActive: false,
      isEditingInput: false,
      isBottomSheetDragging: false,
      hadMultiplePointers: false,
      suppressClicksUntil: 0
    };
    let frame = 0;
    let pendingMove = null;

    function now() {
      return global.performance?.now?.() ?? Date.now();
    }

    function point(event) {
      return { id: event.pointerId ?? 1, x: finite(event.clientX), y: finite(event.clientY) };
    }

    function pointers() {
      return Array.from(state.activePointers.values());
    }

    function metrics() {
      const list = pointers();
      if (list.length < 2) return { distance: 0, center: list[0] || null };
      const [a, b] = list;
      return {
        distance: Math.hypot(b.x - a.x, b.y - a.y),
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      };
    }

    function scheduleMove(payload) {
      pendingMove = payload;
      if (frame) return;
      frame = global.requestAnimationFrame?.(() => {
        frame = 0;
        const next = pendingMove;
        pendingMove = null;
        if (next) options.onMove?.(next, getState());
      }) || 0;
      if (!global.requestAnimationFrame) options.onMove?.(payload, getState());
    }

    function pointerDown(event) {
      const next = point(event);
      state.activePointers.set(next.id, { ...next, startX: next.x, startY: next.y });
      if (state.activePointers.size >= 2) {
        state.hadMultiplePointers = true;
        state.gestureType = "pinch";
        const current = metrics();
        state.startDistance = current.distance;
        state.currentDistance = current.distance;
        state.startCenter = current.center;
        state.currentCenter = current.center;
        state.suppressClicksUntil = now() + CLICK_SUPPRESSION_MS;
      } else if (!state.isEditingInput && !state.isBottomSheetDragging) {
        state.gestureType = "tap";
        state.movedDistance = 0;
      }
      options.onStart?.(event, getState());
      return getState();
    }

    function pointerMove(event) {
      const previous = state.activePointers.get(event.pointerId ?? 1);
      if (!previous) return getState();
      const next = point(event);
      state.activePointers.set(next.id, { ...previous, x: next.x, y: next.y });
      if (state.activePointers.size >= 2 || state.hadMultiplePointers) {
        state.gestureType = "pinch";
        const current = metrics();
        state.currentDistance = current.distance;
        state.currentCenter = current.center;
        state.suppressClicksUntil = now() + CLICK_SUPPRESSION_MS;
      } else {
        state.movedDistance = Math.hypot(next.x - previous.startX, next.y - previous.startY);
        if (state.movedDistance > TAP_DISTANCE) state.gestureType = "pan";
      }
      scheduleMove({ event, type: state.gestureType });
      return getState();
    }

    function finishPointer(event, cancelled = false) {
      const id = event.pointerId ?? 1;
      const previousType = state.gestureType;
      state.activePointers.delete(id);
      const suppressTap = cancelled || state.hadMultiplePointers || previousType === "pinch" || previousType === "pan" || state.movedDistance > TAP_DISTANCE;
      if (suppressTap) state.suppressClicksUntil = now() + CLICK_SUPPRESSION_MS;
      const result = Object.freeze({
        type: suppressTap ? previousType : "tap",
        tap: !suppressTap && previousType === "tap",
        suppressTap
      });
      if (state.activePointers.size === 0) {
        state.gestureType = "none";
        state.startDistance = 0;
        state.currentDistance = 0;
        state.startCenter = null;
        state.currentCenter = null;
        state.movedDistance = 0;
        state.hadMultiplePointers = false;
      } else {
        state.gestureType = "pinch";
      }
      options.onEnd?.(event, result, getState());
      return result;
    }

    function shouldSuppressTap() {
      return state.activePointers.size > 1 || state.hadMultiplePointers || state.gestureType === "pinch" || state.gestureType === "pan" || now() < state.suppressClicksUntil;
    }

    function setTeachingMode(active) {
      state.isTeachingModeActive = Boolean(active);
    }

    function setEditingInput(active) {
      state.isEditingInput = Boolean(active);
    }

    function setBottomSheetDragging(active) {
      state.isBottomSheetDragging = Boolean(active);
    }

    function reset() {
      state.activePointers.clear();
      state.gestureType = "none";
      state.hadMultiplePointers = false;
      state.movedDistance = 0;
      state.suppressClicksUntil = now() + 80;
    }

    function getState() {
      return Object.freeze({ ...state, activePointers: new Map(state.activePointers) });
    }

    function register(target, callbacks = {}) {
      if (!target?.addEventListener) return () => {};
      const down = (event) => { pointerDown(event); callbacks.pointerDown?.(event, getState()); };
      const move = (event) => { pointerMove(event); callbacks.pointerMove?.(event, getState()); };
      const up = (event) => { const result = finishPointer(event, false); callbacks.pointerUp?.(event, result, getState()); };
      const cancel = (event) => { const result = finishPointer(event, true); callbacks.pointerCancel?.(event, result, getState()); };
      target.addEventListener("pointerdown", down);
      target.addEventListener("pointermove", move);
      target.addEventListener("pointerup", up);
      target.addEventListener("pointercancel", cancel);
      return () => {
        target.removeEventListener("pointerdown", down);
        target.removeEventListener("pointermove", move);
        target.removeEventListener("pointerup", up);
        target.removeEventListener("pointercancel", cancel);
      };
    }

    return Object.freeze({
      pointerDown,
      pointerMove,
      pointerUp: (event) => finishPointer(event, false),
      pointerCancel: (event) => finishPointer(event, true),
      shouldSuppressTap,
      setTeachingMode,
      setEditingInput,
      setBottomSheetDragging,
      register,
      reset,
      getState
    });
  }

  global.MODUDRAFTMobileCore = Object.freeze({
    TAP_DISTANCE,
    getDeviceMode,
    detectLowEndMobile,
    mountStudio, frameModel, compactGraphics, previewRatio, watchPreview,
    calculateCanvasSafeRect,
    createGestureManager,
    normalizeRect,
    clamp
  });
})(window);

// 兩個公開工作台共用導覽。設計資源只讀取公開首頁，不接收目前專案。
(function resourceLinks(){
  const nav = document.querySelector(".brand-rail .rail-nav");
  const home = nav?.querySelector("a[href]");
  if (!home) return;
  const root = new URL(home.href);
  function view(name = "home"){
    const url = new URL(root);
    url.search = "tools";
    url.hash = name;
    if (location.protocol === "file:" && url.protocol === "https:") {
      window.open(root.href + "#" + name, "_blank", "noopener");
      return;
    }
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label", "設計資源");
    dialog.style.cssText="margin:auto;width:min(1440px,98vw);height:96dvh;max-width:100vw;max-height:100dvh;padding:0;border:0;border-radius:10px;background:#f6f5f0";
    const frame = document.createElement("iframe");
    frame.title = "工作台與設計資源";
    frame.style.cssText="border:none;display:block;width:100%;height:100%";
    frame.src = url.href;
    const close = document.createElement("button");
    close.textContent = "關閉 ×";
    close.style.cssText="position:absolute;right:14px;top:12px";
    close.onclick = () => dialog.close();
    dialog.append(frame,close);
    function listen(e){
      if(e.source!==frame.contentWindow || e.origin!==url.origin)return;
      if(e.data?.type==="ready")close.remove();
      if(e.data?.type==="return")dialog.close();
    }
    window.addEventListener("message",listen);
    dialog.onclose=()=>{
      window.removeEventListener("message",listen);
      dialog.remove();
    };
    document.body.append(dialog);
    dialog.showModal();
  }
  window.openDesignResources = view;
  const tab = document.createElement("button");
  tab.id="openDesignResources";
  tab.type="button";
  tab.title="設備圖鑑、櫃門與設備動作實驗室、材質配色";
  tab.innerHTML='<span class="rail-symbol">▧</span><b>資源</b>';
  tab.onclick=()=>view();
  home.after(tab);
  const start=document.getElementById("startTitle");
  if(!start)return;
  const links=document.createElement("div");
  links.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 13px";
  for(const [name,label] of [["atlas","設備圖鑑"],["lab","櫃門與設備動作實驗室"],["palette","材質配色"]]){
    const button=document.createElement("button");
    button.type="button";
    button.style.cssText="flex:auto;color:#18554e;background:#e9f3ef;border:1px solid #b6d1c9;border-radius:7px;padding:9px 12px;font:600 14px system-ui";
    button.textContent=label;
    button.onclick=()=>view(name);
    links.append(button);
  }
  start.before(links);
})();

