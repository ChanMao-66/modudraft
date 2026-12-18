(function (global) {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function assignmentsFor(preset) {
    return { door: preset.door, body: preset.body, countertop: preset.countertop, handle: preset.handle, wall: preset.wall, floor: preset.floor };
  }

  // 型錄沿用公開首頁的色票與配方。等使用者進入材質工具才取圖，避免首次 3D 載入等待整份圖庫。
  const root=new URL("./k4/",document.currentScript?.src||document.baseURI);
  const scripts=new Map();
  function loadPart(name){
    if(scripts.has(name))return scripts.get(name);
    const pending=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=new URL(name+".js?v=k4-20261218",root).href;
      script.onload=resolve;
      script.onerror=()=>{scripts.delete(name);script.remove();reject(new Error("無法讀取材質資源"));};
      document.head.append(script);
    });
    scripts.set(name,pending);
    return pending;
  }
  async function load(){
    await Promise.all(["resources","swatch0","swatch1","swatch2","swatch3","swatch4"].map(loadPart));
    // resources.js 以傳統 script 的全域常數提供兩組資料，不需執行任何外來字串。
    if(typeof data==="undefined"||!data.catalog||!data.recipes)throw Error("缺少型錄資料");
    return data;
  }
  global.MDStudioCatalog=Object.freeze({load});

  function createLibrary(parent,selectRecipe){
    const fields=[["upperDoor","吊櫃門"],["lowerDoor","下櫃門"],["body","桶身"],["countertop","檯面"],["wall","牆面"],["floor","地板"],["handle","把手"],["faucet","水龍頭"]];
    const box=document.createElement("section");
    box.className="md-library";
    box.innerHTML='<div class="md-lib-head"><b>材質型錄</b><span role="status">正在載入色票…</span></div><div class="md-lib-row"><select aria-label="選擇配色或部位"></select><select aria-label="篩選色系"></select></div><div class="md-lib-grid"></div>';
    parent.prepend(box);
    const [part,filter]=box.querySelectorAll("select"),grid=box.querySelector(".md-lib-grid"),status=box.querySelector('[role="status"]');
    let catalog,recipes,mats,chosen=null,active=false;
    part.add(new Option("整套配色","recipe"));
    for(const [key,title] of fields)part.add(new Option(title,key));
    function paint(){
      if(!mats)return;
      grid.replaceChildren();
      const whole=part.value==="recipe",list=whole?recipes:catalog;
      status.textContent=active?chosen.name:recipes.length+" 套配色 · "+catalog.length+" 款材質";
      for(const row of list){
        if(filter.value&&filter.value!==row.family)continue;
        const button=document.createElement("button"),strips=document.createElement("div");
        button.type="button";button.className="md-lib-card";
        const code=whole?row.name:row.code;
        button.dataset.code=code;
        button.setAttribute("aria-pressed",String(active&&code===(whole?chosen.name:chosen[part.value])));
        for(const item of whole?[row.upperDoor,row.wall,row.countertop,row.lowerDoor,row.floor]:[row.code]){
          const chip=document.createElement("i"),sample=mats.get(item);
          chip.style.backgroundColor=sample.baseColor;
          if(!whole&&global.k4Samples?.[item])chip.style.backgroundImage='url('+global.k4Samples[item]+')';
          strips.append(chip);
        }
        button.append(strips,document.createTextNode(whole?row.name:row.code+" "+row.name));
        button.onclick=()=>{
          chosen=whole?{...row}:{...chosen,[part.value]:row.code,name:"自訂 · "+row.name};
          active=true;
          selectRecipe();
          for(const sibling of grid.children)sibling.setAttribute("aria-pressed",String(sibling===button));
          status.textContent=chosen.name;
        };
        grid.append(button);
      }
      grid.scrollTop=0;
    }
    function resetFilters(){
      if(!mats)return;
      filter.replaceChildren(new Option("全部色系",""));
      for(const family of new Set((part.value==="recipe"?recipes:catalog).map(m=>m.family)))filter.add(new Option(family,family));
      paint();
    }
    part.onchange=resetFilters;filter.onchange=paint;
    async function open(){
      if(!mats){
        try{
          ({catalog,recipes}=await load());
          mats=new Map(catalog.map(m=>[m.code,m]));
        }catch{
          status.textContent="型錄未載入，請重開面板重試。快速配色仍可使用。";
          return;
        }
      }
      const current=state.renderMode==="material"&&state.materialPalette?.studioFinishes;
      active=!!current;
      chosen=current?{...current}:{...recipes.find(r=>r.family==="木紋")||recipes[0]};
      part.value="recipe";resetFilters();
      if(active)selectRecipe();
    }
    return {open,clear(){active=false;paint();},selection(){return active?chosen:null;}};
  }

  function mount(options) {
    const core = global.MODUDRAFTCore;
    if (!core) return null;
    const adapter = Object.assign({ getStyle: () => "nordic", applyStyle: null, setMode: null, preview: null, exportImage: null }, options || {});
    let selectedStyle = adapter.getStyle() || "nordic";
    let toastTimer = 0;

    const backdrop = document.createElement("div");
    backdrop.className = "md-render-backdrop";
    backdrop.innerHTML = `<section class="md-render-dialog" role="dialog" aria-modal="true" aria-label="普通材質渲染">
      <header class="md-render-head"><div><small>LOCAL MATERIAL RENDER</small><h2>普通材質渲染</h2></div><button type="button" class="md-render-close" aria-label="關閉">×</button></header>
      <div class="md-render-body">
        <div class="md-render-intro"><section><span class="md-render-eyebrow">快速提案</span><h3>直接套用材質並產圖</h3><p>使用內建板材、牆面、地板與五金顏色，即時產生可交付的 3D 提案圖，不需連接 AI。</p></section><section><span class="md-render-eyebrow">白模保留</span><h3>尺寸檢查仍可使用白模</h3><p>白模適合確認比例，也能直接截圖交給 AI；普通渲染只改變顯示，不會修改櫃體尺寸與位置。</p></section></div>
        <div class="md-render-style-title"><h3>選擇快速材質</h3><span>六組低飽和商用提案</span></div>
        <div class="md-render-style-grid">${core.STYLE_PRESETS.map((preset) => {
          const swatches = [preset.door, preset.body, preset.countertop, preset.handle].map(core.materialById).filter(Boolean);
          return `<button type="button" class="md-render-style" data-render-style="${preset.id}"><span class="md-render-swatches">${swatches.map((material) => `<i style="background:${material.color}"></i>`).join("")}</span><span><b>${escapeHtml(preset.name)}</b><small>${escapeHtml(preset.description)}</small></span></button>`;
        }).join("")}</div>
        <div class="md-render-actions"><button type="button" data-render-action="white">返回白模</button><button type="button" data-render-action="preview">套用並預覽 3D</button><button type="button" class="primary" data-render-action="export">匯出普通渲染</button></div>
        <p class="md-render-note">普通渲染固定使用目前 3D 視角；先旋轉到希望的角度，再按「匯出普通渲染」。</p>
      </div></section>`;
    const toast = document.createElement("div");
    toast.className = "md-render-toast";
    document.body.append(backdrop, toast);

    // 沿用現有套用與匯出流程，只有按下套用才將色號寫入專案。
    const library=adapter.mode==="kitchen" ? createLibrary(backdrop.querySelector(".md-render-body"),()=>{
      backdrop.querySelectorAll("[data-render-style]").forEach(b=>b.classList.remove("active"));
    }):null;
    function showToast(message) {
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.classList.add("show");
      toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
    }

    function refreshSelection() {
      backdrop.querySelectorAll("[data-render-style]").forEach((button) => button.classList.toggle("active", button.dataset.renderStyle === selectedStyle));
    }

    async function applyMaterial() {
      const preset = core.STYLE_PRESETS.find((item) => item.id === selectedStyle) || core.STYLE_PRESETS[0];
      const selected=library?.selection();
      global.MODUDRAFTWhiteView=false;
      const assignments=assignmentsFor(preset);
      if(selected)assignments.studioFinishes={...selected};
      if (adapter.applyStyle) await adapter.applyStyle(preset,assignments);
      if (adapter.setMode) await adapter.setMode("material", preset.id);
      return selected||preset;
    }

    async function openMaterial() {
      selectedStyle = adapter.getStyle() || selectedStyle;
      refreshSelection();
      backdrop.classList.add("open");
      backdrop.querySelector(".md-render-dialog").scrollTop=0;
      library?.open();
      document.documentElement.style.overflow = "hidden";
    }

    function close() {
      backdrop.classList.remove("open");
      document.documentElement.style.overflow = "";
    }

    backdrop.querySelector(".md-render-close").onclick = close;
    backdrop.onclick = (event) => { if (event.target === backdrop) close(); };
    backdrop.querySelectorAll("[data-render-style]").forEach((button) => { button.onclick = () => { library?.clear();selectedStyle = button.dataset.renderStyle; refreshSelection(); }; });
    backdrop.querySelector('[data-render-action="white"]').onclick = async () => {
      global.MODUDRAFTWhiteView=true;
      // 預覽沒有改動原案的白模模式，需清除場景簽章，讓按鈕確實重畫。
      if(adapter.mode==="kitchen"&&typeof three!=="undefined")three.sceneKey=null;
      if (adapter.setMode) await adapter.setMode("white", selectedStyle);
      if (adapter.preview) await adapter.preview("white");
      close();
      showToast("已切回白模檢查模式");
    };
    backdrop.querySelector('[data-render-action="preview"]').onclick = async () => {
      const preset = await applyMaterial();
      if (adapter.preview) await adapter.preview("material");
      close();
      showToast(`已套用「${preset.name}」普通材質`);
    };
    backdrop.querySelector('[data-render-action="export"]').onclick = async () => {
      const button = backdrop.querySelector('[data-render-action="export"]');
      button.disabled = true;
      button.textContent = "正在產生...";
      try {
        const preset = await applyMaterial();
        if (adapter.preview) await adapter.preview("material");
        if (adapter.exportImage) await adapter.exportImage();
        close();
        showToast(`已匯出「${preset.name}」普通渲染`);
      } catch (error) { showToast(error.message || "普通渲染匯出失敗"); }
      finally { button.disabled = false; button.textContent = "匯出普通渲染"; }
    };
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && backdrop.classList.contains("open")) close(); });

    return { openMaterial, close, showToast, assignmentsFor };
  }

  global.MODUDRAFTRender = Object.freeze({ mount });
})(window);
