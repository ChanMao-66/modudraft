(function (global) {
  "use strict";
  // 現有正式顯示名稱及儲存庫已提供的品牌資產。工程格式與 ID 不使用這份設定。
  const brand = Object.freeze({
    "chinese": "草圖魔方",
    "english": "ModuDraft",
    "display": "草圖魔方 ModuDraft",
    "filePrefix": "MODUDRAFT",
    "version": "v66-workshop.1",
    "logo": "icons/modudraft-logo-refined.png",
    "icon": "icons/modudraft-192-refined.png",
    "largeIcon": "icons/modudraft-512-refined.png"
  });
  global.MODUDRAFTBrand = brand;

  document.addEventListener("DOMContentLoaded", () => {
    document.title = document.title.replace("草圖魔方 ModuDraft", brand.display);
    document.querySelectorAll("[data-brand]").forEach((node) => {
      const text = brand[node.dataset.brand];
      if (typeof text === "string") node.textContent = text;
    });
    const prefix = location.pathname.includes("/system-cabinet-prototype/") ? "../" : "./";
    // 單檔版由發佈工具內嵌圖片，避免要求相鄰資料夾。
    document.querySelectorAll("img[src*='modudraft-logo-refined.png'], img[src*='modudraft-192-refined.png'], link[rel='icon'], link[rel='apple-touch-icon']").forEach((node) => {
      const attribute = node.tagName === "LINK" ? "href" : "src";
      const existing = node.getAttribute(attribute) || "";
      if (existing.startsWith("data:")) return;
      node.setAttribute(attribute, prefix + (existing.includes("logo-refined") ? brand.logo : brand.icon));
    });
  });
})(window);
