# MODUDRAFT 產品與測試交接

## 本次範圍
草圖魔方 ModuDraft 的廚具工作台、共用專案/估價、首頁與設計資源、系統櫃入口。重點為第一次完成配置、資料安全、操作一致性及可重跑的驗收。底稿為 GitHub main 1a12b9567cdae673d1dde6599fd23de451998bce（2026-12-19 v66），工作分支 product-review。Studio 接續 3dbf8c2，納入系統櫃編輯、離線設計資源與手機工具。

## 維護原則
- 實際長度使用毫米模型，顯示單位依使用者選擇。工程規則以 docs/PRODUCT_RULES.md 為準。
- 既有 Project Schema v3、工程格式識別碼、正式案 storage key、分享路徑繼續相容。
- 專案清單屬瀏覽器及網址範圍。新工程使用新 ID，從最近專案重開時使用原 ID。從檔案匯入遇到同案號會保留原案，另建副本。
- 練習從首頁或廚具開始畫面另開分頁。工程與流程設定使用該分頁 sessionStorage；退出前請下載練習 JSON，關閉分頁後練習暫存會消失。原有工程及正式案索引維持原狀。
- 教學判定讀取實際牆面、櫃體、儲存資料與 3D 動作，下載由程式產生檔案，再由使用者確認是否收到。
- 發佈來源為 GitHub main。入口為 index.html，封面系統櫃插圖在 assets/k4/closet.svg。

## 建置與啟動
從根目錄執行 `python -m http.server --bind 127.0.0.1 8765`，Chrome 開啟 http://127.0.0.1:8765/。完整 ZIP 解壓後也可從該日期資料夾的 index.html 啟動。單檔 HTML 為廚具工作台。
正式發佈前按 docs/TEST_RELEASE.md 完成尚未驗收的案例。完整發佈包由 tools/build_release.py 產生。

## 重新執行測試
安裝 Playwright 並配置 Chromium；有既定 Chrome 可用環境變數 CHROME_PATH 指定可執行檔。執行 `node tools/review-smoke.cjs`。若 Playwright 位於外部模組路徑，用 PLAYWRIGHT_MODULE 指定套件路徑。測試預設本機 8765；用 MODUDRAFT_TEST_URL 指定不同的測試根網址。所有測試使用可丟棄案與獨立的瀏覽器 context。

## 品牌
shared/brand.js 是品牌顯示名稱、中英文名稱、圖示、Logo、版本與檔名前綴的設定入口。首頁、工作台、專案頁、實驗室及主要輸出使用此設定。tools/build_release.py 在打包時由品牌設定更新 manifest 的名稱及圖示。現有 refined 圖示及 Logo 為來源庫的既有資產，待業主確認正式原檔。版本代號保留於原始碼及交接紀錄。

## Studio 追加驗收
解壓後在日期資料夾執行 node tools/studio-check.cjs。需可用 Playwright 與 Chromium，可用 PLAYWRIGHT_MODULE 和 CHROME_PATH 指定安裝位置。此測試用 file URL 開啟目前目錄的 HTML 及單檔，涵蓋配置、廚具、系統櫃、教學、匯出與資源降級。review-smoke.cjs 可另設 MODUDRAFT_TEST_URL 為本機伺服器或日期資料夾的 file URL，不含結尾斜線。

Studio.1 接續 e011088。示意圖來源為 shared/kitchen-diagram.js，使用快速建立的排櫃資料。設備互換與對齊回歸納入 tools/studio-check.cjs。

## Workshop.2

接續 242614e，工程格式與歷史儲存鍵不變。執行 python tools/build_release.py --date 2026-12-19 --label workshop-2 --output release。解壓後以日期資料夾為工作目錄，依序執行 node tools/review-smoke.cjs、node tools/studio-check.cjs、node tools/workshop-check.cjs，環境變數同上。開啟方式見修改紀錄.md。最新驗收見 AUDIT.md 末段，下次任務可直接使用 CONTINUE.md。

shared/kitchen-workflow.js 管理方案與共用縮圖選色器，shared/kitchen-diagram.js 畫配置小圖。廚具入口實際載入 shared/k3/render-workflow.js 與 shared/k3/modudraft-core.js。modudraft_fixed.html 內的 kitchenStyles 和 studioRecipe 統一材質 ID，3D 依照各部位及例外覆寫取色。shared/estimate.js 管理側板與五金計價。正式品牌確認前繼續沿用 shared/brand.js 內的 refined 圖樣。
