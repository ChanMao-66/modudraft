/* 使用者可見的廚具流程。先啟動本機 HTTP，設定 PLAYWRIGHT_MODULE 或安裝 Playwright。 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const origin = process.env.MODUDRAFT_TEST_URL || "http://127.0.0.1:8765";
const url = origin + "/modudraft_fixed.html";

async function openPage(browser, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile
  });
  page.on("dialog", (dialog) => dialog.accept());
  page.on("pageerror", (error) => console.error("PAGE ERROR", error));
  return page;
}

const wizard = (page) => page.getByRole("dialog", { name: /^廚具(快速建立|新手教學)$/ });
const next = (dialog) => dialog.getByRole("button", { name: "下一步", exact: true }).click();
const projectIndex = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("modudraft:projects:v1") || "[]"));

async function readDownload(page, action) {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), action()]);
  const buffer = fs.readFileSync(await download.path());
  assert(buffer.length > 100);
  console.log("download", download.suggestedFilename(), buffer.length);
  return buffer;
}

async function configuration(browser, mobile, lShape) {
  const page = await openPage(browser, mobile);
  await page.goto(url);
  await page.locator("#startOverlay").getByRole("button", { name: /快速建立/ }).click();
  const dialog = wizard(page);
  if (lShape) await dialog.getByRole("button", { name: /^L 型廚房/ }).click();
  await next(dialog);
  if (lShape) {
    await dialog.locator("[data-kw-field=mainWallWidth]").fill("13000");
    await next(dialog);
    assert.match(await dialog.locator(".md-kw-errors").innerText(), /12000/);
    await dialog.locator("[data-kw-field=mainWallWidth]").fill("2700");
    await dialog.locator("[data-kw-field=turnDirection]").selectOption("right");
    await dialog.locator("[data-kw-field=cornerOwner]").selectOption("side");
  }
  await next(dialog);
  if (lShape) {
    await dialog.locator("[data-kw-field=lSinkWall]").selectOption("side");
    await dialog.locator("[data-kw-field=lStoveWall]").selectOption("main");
    await dialog.getByText("指定設備中心", { exact: true }).click();
    await dialog.locator("[data-kw-field=lSinkReference]").selectOption("outer");
    await dialog.locator("[data-kw-field=lSinkCenter]").fill("400");
  }
  await next(dialog);
  await dialog.getByRole("button", { name: "產生基礎配置" }).click();
  await next(dialog);
  assert.match(await dialog.innerText(), /0 錯誤/);
  await next(dialog);
  await next(dialog);
  assert.doesNotMatch(await dialog.innerText(), /double-door|two-small-one-large/);
  await dialog.getByRole("button", { name: /匯出平面圖/ }).click();
  const jpg = await readDownload(page, () => page.locator("#confirmExportBtn").click());
  assert.deepEqual([...jpg.subarray(0, 2)], [255, 216]);
  await page.waitForTimeout(1300);
  const stored = await page.evaluate(() => {
    const index = JSON.parse(localStorage.getItem("modudraft:projects:v1"));
    return JSON.parse(localStorage.getItem("modudraft:project:v1:" + index[0].id));
  });
  assert.equal(stored.walls.length, lShape ? 2 : 1);
  assert.equal(stored.walls[0].width, 2700);
  if (lShape) {
    const sink = stored.cabinets.find((cabinet) => cabinet.isSinkCabinet);
    const wall = stored.walls[1];
    assert.equal(sink.wallId, wall.id);
    assert.equal(wall.width - sink.x - sink.width / 2, 400);
  }
  console.log("PASS", mobile ? "390px" : "1440px", lShape ? "L型/精確中心" : "一字型");
  await page.close();
}

async function practice(browser, mobile) {
  const page = await openPage(browser, mobile);
  // 先有正常專案，練習後應留下完全相同的正常索引。
  await page.goto(url);
  await page.click("#startBeginnerBtn");
  for(let step=0;step<3;step++)await page.click("[data-kw-action=next]");
  await page.click("[data-kw-action=generate]");
  await page.click("[data-kw-action=enter-pro]");
  await page.waitForTimeout(1300);
  const first = await projectIndex(page);
  assert.equal(first.length, 1);
  await page.goto(url);
  await page.click("#startBeginnerBtn");
  for(let step=0;step<3;step++)await page.click("[data-kw-action=next]");
  await page.click("[data-kw-action=generate]");
  await page.click("[data-kw-action=enter-pro]");
  await page.waitForTimeout(1300);
  const before = await projectIndex(page);
  assert.equal(before.length, 2);
  assert(before.some((entry) => entry.id === first[0].id));
  await page.goto(url + "?practice=1");
  const dialog = wizard(page);
  await next(dialog);
  await next(dialog);
  await dialog.getByRole("button", { name: "產生基礎配置" }).click();
  await dialog.getByRole("button", { name: "進入專業編輯" }).click();
  const intro = page.getByRole("button", { name: "開始使用", exact: true });
  if (await intro.isVisible()) await intro.click();
  await page.waitForTimeout(1300);
  const panel = page.locator("#practiceLesson");
  assert.match(await panel.innerText(), /任務 4 \/ 7/);
  // 固定尺寸的平面圖上，選取第一個備餐抽屜櫃。此為瀏覽器測試操作，教學本身不依固定座標。
  if (mobile) await page.touchscreen.tap(130, 410);
  else await page.mouse.click(505, 585);
  const editName = page.locator("#editName");
  await editName.waitFor({ state: "visible" });
  assert.match(await editName.inputValue(), /備餐抽屜櫃/);
  await editName.fill("練習收納櫃");
  await page.locator("#saveCabinetBtn").click();
  await panel.getByRole("button", { name: "查看 3D" }).waitFor({ timeout: 10000 });
  await panel.getByRole("button", { name: "查看 3D" }).click();
  await panel.getByRole("button", { name: "下載 JSON" }).waitFor({ timeout: 30000 });
  const json = JSON.parse(await readDownload(page, () => panel.getByRole("button", { name: "下載 JSON" }).click()));
  assert.equal(json.walls[0].width, 3000);
  assert(json.cabinets.some((cabinet) => cabinet.name === "練習收納櫃"));
  await panel.getByRole("button", { name: "已收到檔案" }).click();
  const jpg = await readDownload(page, () => panel.getByRole("button", { name: "匯出 JPG" }).click());
  assert.deepEqual([...jpg.subarray(0, 2)], [255, 216]);
  await panel.getByRole("button", { name: "已收到檔案" }).click();
  assert.match(await panel.innerText(), /7 \/ 7 已完成/);
  assert.deepEqual(await projectIndex(page), before);
  await page.reload();
  await panel.waitFor();
  assert.match(await panel.innerText(), /7 \/ 7 已完成/);
  console.log("PASS", mobile ? "390px" : "1440px", "七步練習、新建案、隔離及重新載入");
  await page.close();
}

async function shortLesson(browser, lesson) {
  const page = await openPage(browser);
  await page.goto(url + "?practice=1&lesson=" + lesson);
  const dialog = wizard(page);
  if (lesson === "l") {
    await dialog.locator("[data-kw-field=turnDirection]").selectOption("right");
    await dialog.locator("[data-kw-field=cornerOwner]").selectOption("side");
  }
  await next(dialog);
  if (lesson === "l") {
    await dialog.locator("[data-kw-field=lSinkWall]").selectOption("side");
    await dialog.locator("[data-kw-field=lStoveWall]").selectOption("main");
    await dialog.getByText("指定設備中心", { exact: true }).click();
    await dialog.locator("[data-kw-field=lSinkReference]").selectOption("outer");
    await dialog.locator("[data-kw-field=lSinkCenter]").fill("400");
  }
  await next(dialog);
  await dialog.getByRole("button", { name: "產生基礎配置" }).click();
  await dialog.getByRole("button", { name: "進入專業編輯" }).click();
  const panel = page.locator("#practiceLesson");
  await panel.getByRole("button", { name: "查看 3D" }).click();
  if (lesson === "door") {
    await panel.getByRole("button", { name: "檢查門片" }).waitFor({ timeout: 30000 });
    await page.locator("#kToggle").click();
    await page.locator("#kOps b").filter({ hasText: /標準收納吊櫃/ }).first().locator("xpath=following-sibling::button[1]").click();
    await panel.getByRole("button", { name: "檢查收合" }).waitFor({ timeout: 10000 });
    await page.locator("#kShut").click();
  }
  await page.waitForFunction(() => document.querySelector("#practiceLesson")?.innerText.includes("已完成"), null, { timeout: 15000 });
  assert.match(await panel.innerText(), lesson === "l" ? /4 \/ 4 已完成/ : /5 \/ 5 已完成/);
  console.log("PASS", lesson, "短任務");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"]
  });
  try {
    console.log("Chrome", browser.version());
    await configuration(browser, false, false);
    await configuration(browser, true, false);
    await configuration(browser, false, true);
    await practice(browser, false);
    await practice(browser, true);
    await shortLesson(browser, "l");
    await shortLesson(browser, "door");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
