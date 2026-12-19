(function (global) {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  function assignmentsFor(preset) {
    return { door: preset.door, body: preset.body, countertop: preset.countertop, handle: preset.handle, wall: preset.wall, floor: preset.floor };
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
      <header class="md-render-head"><div><h2>選擇外觀風格</h2></div><button type="button" class="md-render-close" aria-label="關閉">×</button></header>
      <div class="md-render-body">
        <div data-style-picker></div>
        <div class="md-render-actions"><button type="button" data-render-action="white">返回白模</button><button type="button" data-render-action="preview">套用並預覽 3D</button><button type="button" class="primary" data-render-action="export">匯出普通渲染</button></div>
      </div></section>`;
    const toast = document.createElement("div");
    toast.className = "md-render-toast";
    document.body.append(backdrop, toast);

    function showToast(message) {
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.classList.add("show");
      toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
    }

    const host=backdrop.querySelector("[data-style-picker]");
    let choices=[], opener=null;
    async function applyMaterial(){
      const preset=choices.find(item=>item.id===selectedStyle);
      if(!preset)throw Error("請重新選擇配色");
      await adapter.applyStyle(preset,preset.palette);
      return preset;
    }
    function openMaterial(){
      opener=document.activeElement;
      choices=adapter.getStyles();
      selectedStyle=adapter.getStyle();
      if(!choices.some(x=>x.id===selectedStyle))selectedStyle=choices[0].id;
      global.MODUDRAFTKitchenWorkflow.mountStylePicker(host,choices,selectedStyle,id=>{selectedStyle=id},adapter.previewWall());
      backdrop.classList.add("open");
      document.documentElement.style.overflow="hidden";
      backdrop.querySelector(".md-render-close").focus({preventScroll:true});
      const card=host.querySelector('[aria-pressed="true"]');
      if(card) host.scrollTop=Math.max(0,card.offsetTop-host.clientHeight/2);
    }

    function close() {
      backdrop.classList.remove("open");
      host.replaceChildren();host.onclick=null;
      opener?.focus({preventScroll:true});
      document.documentElement.style.overflow = "";
    }

    backdrop.querySelector(".md-render-close").onclick = close;
    backdrop.onclick = (event) => { if (event.target === backdrop) close(); };
    backdrop.querySelector('[data-render-action="white"]').onclick = async () => {
      if (adapter.setMode) await adapter.setMode("white", adapter.getStyle());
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
    document.addEventListener("keydown",event=>{
      if(!backdrop.classList.contains("open"))return;
      if(event.key==="Escape")close();
      if(event.key==="Tab"){
        const buttons=backdrop.querySelectorAll("button:not([hidden]):not(:disabled),select");
        const first=buttons[0],last=buttons[buttons.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
      }
    });

    return { openMaterial, close, showToast, assignmentsFor };
  }

  global.MODUDRAFTRender = Object.freeze({ mount });
})(window);
