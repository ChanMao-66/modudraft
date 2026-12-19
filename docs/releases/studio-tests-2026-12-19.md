# Studio.1 解壓驗收紀錄

2026-12-19 用全新瀏覽器環境測試。以下兩套測試結束碼均為 0。設備起點為面向牆面自左端起算的毫米數。視窗檢查依序列出提示下緣、表單上緣、下一步下緣、文件寬度、可捲動內容區高度及浮層識別碼。

## review-smoke.cjs

```text
Chrome 159.0.8154.112
download MODUDRAFT-floor-1920px-20261219-1254.jpg 98350
PASS 1440px 一字型
download MODUDRAFT-floor-1920px-20261219-1254.jpg 98350
PASS 390px 一字型
download MODUDRAFT-floor-1920px-20261219-1254.jpg 95245
PASS 1440px L型/精確中心
download 一字型練習案.json 34889
download MODUDRAFT-floor-1920px-20261219-1254.jpg 92889
PASS 1440px 七步練習、新建案、隔離及重新載入
download 一字型練習案.json 34884
download MODUDRAFT-floor-1920px-20261219-1254.jpg 92893
PASS 390px 七步練習、新建案、隔離及重新載入
PASS l 短任務
PASS door 短任務
```

## studio-check.cjs

```text
159.0.8154.112
設備位置 1440 sink left 水槽、爐台起點 620 2280
設備位置 390 stove right 水槽、爐台起點 20 2280
設備位置 1440 sink middle 水槽、爐台起點 1220 20
設備位置 390 stove middle 水槽、爐台起點 2180 980
方向、變體、冰箱與吊櫃組合 324
{
  cases: 3082,
  blocked: 0,
  narrow: 118,
  widths: [ 285, 290, 295 ],
  conflict: [ '主牆水槽與爐台的指定中心造成櫃體重疊。請調整牆寬、盲角櫃所在面或設備位置。' ],
  errors: 0,
  sample: []
}
窄門 298/299/300/301 mm 及 5 類例外通過
CSV 13 "1","左補板","補板","20","860","560","1","霧面暖白","素面補板","無把手","" 12
cm 270
m 2.7
mm 2700
1440 [ [ 569, 467, 282, 300 ], [ 569, 467, 863, 300 ] ]
1181 [ [ 439.5, 467, 282, 300 ], [ 439.5, 467, 733.5, 300 ] ]
1051 [ [ 390.5, 363, 250, 393 ], [ 390.5, 363, 652.5, 393 ] ]
1050 [ [ 792, 444.59375, 250, 366 ], [ 792, 444.59375, 250, 822.59375 ] ]
8 格
3 片
dup 2,400
1,200
1,220
floor MODUDRAFT-A 牆-floor-1920x1440.jpg 173008 [ 1920, 1440 ]
elevation MODUDRAFT-A 牆-elevation-1920x1440.jpg 174926 [ 1920, 1440 ]
configuration MODUDRAFT-A 牆-configuration-1920x1440.jpg 155776 [ 1920, 1440 ]
three MODUDRAFT-A 牆-three-1920x1440.jpg 174574 [ 1920, 1440 ]
測試衣櫃 [ [ 1200, 8, 3 ], [ 20, 0, 0 ] ]
system json pass
wall true
more [ '新增補板', '普通渲染', 'AI 進階', '估價', '匯出方案' ] { x: 8, y: 625, width: 374, height: 145 }
width 3600
24 [ [ 0, 401 ], [ 401, 401 ], [ 802, 400 ] ]
system mobile ok
1440 [ 129.1875, 139, 866, 1440, 622, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
1181 [ 129.1875, 139, 761, 1181, 517, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
1051 [ 129.1875, 139, 706, 1051, 462, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
1050 [ 129.1875, 139, 686, 1050, 442, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
390 [ 121.59375, 129, 831, 390, 597, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
844 [ 84, 91, 364, 844, 173, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
320 [ 141.1875, 148, 555, 320, 302, 'practiceLesson' ]
edit 備餐抽屜櫃 1 true
24 圖鑑、4 龍頭
6 場景開關
100 配色、130 材質解碼與分類
local errors []
24 圖鑑、4 龍頭
6 場景開關
100 配色、130 材質解碼與分類
local errors []
收合、上一步、跳過、重新開始、退出成功
inside 恢復門片
pieces 底板 × 1　側板 × 2　背板 × 1　橫桿 × 2　補板 × 1　盲角門 × 1　層板 × 1
options 100 130
抽屜 1 完成
左爐旋鈕 完成
集煙板 完成
工作燈 完成
把手出水 完成
轉動彎管 完成
上掀門 完成
closed
floor [ 1920, 1440, 121 ]
elevation [ 1920, 1440, 182 ]
three [ 1920, 1440, 157 ]
all [ 1920, 4320, 179 ]
DAE OK 24127
3D 引擎缺檔，兩個工作台提供復原
資源缺檔重試成功
```
