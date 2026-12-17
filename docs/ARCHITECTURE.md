# 程式地圖與資料邊界

MODUDRAFT 是靜態 HTML、CSS 和 JavaScript。開發時以 HTTP 本機伺服器提供檔案即可。本儲存庫未設定套件建置或應用伺服器。瀏覽器透過 Canvas 2D 繪製工程圖，3D 使用 Three.js r128。

## 從需求找到入口

| 檔案 | 主要責任與搜尋起點 |
| --- | --- |
| `index.html` | 專案首頁、模式入口、最近專案和 JSON 匯入，從 `projectHref`、`softwareShareUrl` 和匯入控制開始。 |
| `modudraft_fixed.html` | 廚具主要 DOM、工作台狀態、單位轉換、手動配置與繪圖。`startKitchenWorkbench` 負責就緒；`calculatePositions` 與 `renderAll` 負責配置與重新繪製；`kitchenProjectSnapshot`／`importKitchenProject` 負責資料往返。 |
| `shared/kitchen-workflow.js`／同名 CSS | 新手精靈、標準櫃庫、自動一字型／L 型、配置清單與提案提示詞。`buildStraightPlan`、`buildLPlan` 是自動配置入口。 |
| `shared/kitchen-assist.js`／同名 CSS | 剩餘區段、櫃體建議與相鄰櫃等分。包含本機配置邏輯。 |
| `system-cabinet-prototype/index.html`、`app.js`、`styles.css` | 系統櫃獨立工作台。從 `calculateLayout`、`projectValidation`、`switchView`、`drawSystemDrawing`、`render3D`、`importSystemProject` 找配置、繪圖與匯入。 |
| `shared/drafting-dimensions.js` | 平面、立面共用水平／垂直尺寸繪製。`createLayout` 接 Canvas context 與可用範圍，在同一張圖安置標籤、避讓與引線，回傳可點擊區。呼叫端決定牆面、單位、可編輯目標及毫米數值。 |
| `shared/modudraft-core.js` | Project Schema v3、驗證、轉角欄位正規化、材質與尺寸常數、JSON、索引與儲存。找 `KITCHEN_RULES`、`normalizeBlindCorner`、`createProject`、`migrateProject`、`validateProject`。 |
| `shared/product-suite.js`、`shared/estimate.js` | 以工作台適配器接入專案中心、材質、檢查、分享、AI 提示詞與估價。估價的來源簽章、手動明細與計價狀態由估價模組管理。 |
| `shared/mobile-workbench.js`、`shared/kitchen-mobile.js`、`system-cabinet-prototype/mobile.js` | 手機手勢、安全畫布區、底部抽屜及兩工作台適配器。 |
| `shared/render-workflow.js`、`shared/help-system.js` | 材質渲染工具、情境說明與操作教學。說明依 DOM 綁定與 `data-help-id`。 |
| `shared/design-system.css`、`shared/modudraft-ui-v2.css`、各機能 CSS | 共用視覺規則、工作台覆寫與各功能面板。核對桌面、手機及邊界寬度。 |
| `manifest.webmanifest`、`service-worker.js` | 安裝型 PWA、啟動路徑、快取清單、離線路徑與快取版本。 |

## 狀態與工程圖

- **尺寸資料**以 mm 統一儲存。廚具的 `LENGTH_UNITS` 在輸入／顯示邊界換算；例如 150 cm 存 1,500 mm。計算、驗證、JSON 和 3D 幾何應使用模型毫米，避免顯示單位造成重複換算。
- **兩份工作台狀態**各自管理牆、櫃、配件、編輯狀態及渲染。共用 `Project` 用 `walls`、`cabinets`、`materials` 等欄位提供查詢、估價和交換，`sourceState.kitchen` 或 `sourceState.system` 保存相應工作台的詳細可編輯資料。若改動結構，同步核對匯入、快照、驗證、分享、估價與舊案遷移。
- **瀏覽器儲存**中，`modudraft:projects:v1` 存索引，`modudraft:project:v1:<id>` 存專案，`modudraft:kitchen:active-project`、`modudraft:system:active-project` 指向最近使用的專案。下標 `v1` 是 key 命名。資料中的 `schemaVersion` 由 core 定義，目前為 3。系統櫃保留 `modudraft-system-cabinet-v4` 及舊版讀取路徑，廚具的長度單位及開始畫面偏好另存。
- **工程圖與點選**共用模型位置和視圖座標換算。調整圖面縮放、標註布局、畫布大小時，同時檢查尺寸命中區、櫃體命中區及匯出圖。JPG 有獨立的輸出尺寸和目的參數，匯出需保護互動中的選取和原畫布狀態。
- **廚具 3D**使用 `wallPlacements`、`render3D` 和 `addCabinet3D`／`addBlindCornerCabinet3D`。DAE 由 `buildSketchUpDae` 從同一份模型資料建立 COLLADA 毫米幾何。兩條路徑都需要驗算相同的牆與櫃座標。系統櫃 3D 及門片、家具結構有自己的生成路徑。
- **分享與 AI**。專案 JSON 可在瀏覽器處理，廚具分享可把專案編碼放在網址片段。建立 QR Code 時會向外部 QR 服務請求圖片。AI 渲染工具產出圖片與提示詞，再引導到所選外部服務。請根據專案資料敏感度選擇交付方式。

### L 型轉角資料

`buildLPlan` 用 `cornerOwner` 決定盲角櫃所在牆。兩面牆各有 `cornerSide`，記錄與另一面牆相接的端點。`wallPlacements` 從同一組端點求平面、3D 與 DAE 的左右轉向。匯入資料有兩個相接端點才使用這組座標，讓既有專案仍可讀取原有的牆位。

`cornerStandard: "finished-depth"` 標記新增的盲角規格。`isCornerReserve` 項目計入排長，2D 繪成占位，3D 與估價略過其櫃身。`joinedCornerCountertop` 處理共用檯面。編輯後，`syncKitchenCornerReserves` 分層核對相鄰櫃的含門深，更新兩邊的轉角資料及 `isCornerAlignment` 銜接段。改動各種深度、門片或占位欄位時，需一起核對排長、設備位置、圖面和輸出。

## 廚具視圖切換

桌面預設「總覽」，平面與立面在 1051 px 以上並排，較窄桌面堆疊；總覽自動配適時使用同一 px/mm。平面、立面、3D 都可以單獨切換。手機維持單圖。視圖切換是呈現狀態，應由 `requestAnimationFrame` 合併布局更新，不當成配置變更或存檔。3D 在選取後才載入，在模型相同時延用場景及相機，隱藏時暫停繪圖。

這項工作的原因是舊桌面在同時選擇平面及立面時，會一併帶出第三個 3D 區塊。加上圖面固定最小尺寸與外框邊距，小視窗的可視面積會被侵蝕。視圖切換、容器布局、毫米到像素的縮放、3D 是否可見和渲染資源生命週期要分別追蹤。驗收狀態見 [測試與發佈](TEST_RELEASE.md)。

### 2D 的縮放與點選

`kitchenDraftSpace` 先取得每張畫布的 CSS 像素大小，計算扣掉控制列、尺寸列、側視和邊緣留白後的寬與高。模型寬度含左、右超出櫃體。平面使用實際出現的櫃深與牆厚，立面使用會出現在圖中的高度及必要的側視深度。每個面板的比例取 `min(可用寬 ÷ 模型寬, 可用高 ÷ 模型高)`。同時顯示時，`scaleFor2DDrawings` 在兩個可用值中再取小的，單圖則取自己的比例。匯出的畫布各自配適。

比例單位是 CSS px/mm。DPR 只決定 Canvas 內部像素密度。長寬用同一比例，畫布上的點擊則從顯示座標反算平移與縮放，再用同一幾何配置找出櫃體或尺寸。改留白或側視條件時，核對繪圖、點擊與 JPG 三條路徑。

### 3D 的載入與生命週期

`selectKitchenView` 先切換可見面板，`scheduleKitchenViewRedraw` 合併同一幀的要求。3D 由 `render3D` 在需要時啟動引擎，載入過程離開視圖時，完成後會先確認視圖仍然可見。場景簽章由牆面、櫃體、尺寸及材質組成。關閉預覽或切換回同一個模型可重用原本的場景、鏡頭和畫布。模型有變時釋放舊幾何及材質，通常沿用現有 WebGL context。低耗電模式改變抗鋸齒條件時才需重建 WebGL renderer。

`requestThreePaint` 在旋轉、縮放、平移、調整可見性或重繪後要求一幀，靜止時可休息。工作台使用 CSS 尺寸調整 WebGL 畫布及鏡頭比例。JPG 匯出暫時指定輸出像素及鏡頭比例，之後恢復互動圖面與預覽。引擎或 WebGL 不可用時，`drawFallback3D` 提供簡化畫布。單檔版內嵌 r128，仍待切入 3D 才執行。
