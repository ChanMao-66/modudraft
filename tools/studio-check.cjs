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

    // 左右互換、居中、重新進入及設備對齊。讀取實際生成的工程模型。
    for (const [w, practice, field, side, fridge, hood] of [
      [1440, true, "sink", "left", "left", "follow"],
      [390, true, "stove", "right", "none", "follow"],
      [1440, false, "sink", "middle", "none", "none"],
      [390, false, "stove", "middle", "none", "follow"],
    ]) {
      const p = await page(w, w === 390 ? 844 : 900);
      const click = (a) => p.click("[data-kw-action=" + a + "]");
      const select = (field) => p.locator("[data-kw-field=" + field + "]");
      await p.goto(url + (practice ? "?practice=1" : ""));
      if (!practice) {
        assert.equal(await p.innerText("#startTemplateBtn"), "新手教學");
        assert.equal(await p.innerText("#startBeginnerBtn strong"), "快速建立");
        await p.locator("[data-kitchen-demo]").evaluate((i) => i.decode());
        await p.click("#startBeginnerBtn");
        await click("next");
        await select("mainWallWidth").fill("3000");
      }
      await click("next");
      assert.equal(
        await p.innerText(".md-kw-head h2"),
        practice ? "新手教學" : "快速建立",
      );
      const original = await p.getAttribute(".run-preview img", "src");
      await select(field + "Position").selectOption(side);
      await p.locator(".run-preview img").evaluate((i) => i.decode());
      assert.notEqual(
        await p.getAttribute(".run-preview img", "src"),
        original,
      );
      assert.equal(await select("fridgePosition").count(),0);
      await select("hoodMode").selectOption(hood);
      await click("next");
      await click("back");
      assert.equal(await select(field + "Position").inputValue(), side);
      if (side !== "middle") {
        assert.equal(await select("sinkPosition").inputValue(), "left");
        assert.equal(await select("stovePosition").inputValue(), "right");
      }
      await click("next");
      await click("generate");
      const rows = await p.evaluate(() => kitchenProjectSnapshot().cabinets);
      const get = (name) => rows.find((c) => c.usage === name);
      assert(get("sink") && get("stove"));
      if (side === "middle") {
        const item = get(field);
        assert(rows.some((c) => c.usage === "drawer" && c.x < item.x));
        assert(rows.some((c) => c.usage === "drawer" && c.x > item.x));
      } else assert(get("sink").x < get("stove").x);
      if (hood === "follow") assert.equal(get("hood").x, get("stove").x);
      else assert(!get("hood"));
      assert.equal(get("dish-dryer").x, get("sink").x);
      console.log(
        "設備位置",
        w,
        field,
        side,
        "水槽、爐台起點",
        get("sink").x,
        get("stove").x,
      );
      await p.close();
    }
    {
      const p = await page();
      await p.goto(url);
      const cases = await p.evaluate(() => {
        let wf = MODUDRAFTKitchenWorkflow,
          n = 0;
        for (let sinkPosition of ["left", "middle", "right"])
          for (let stovePosition of ["left", "middle", "right"]) {
            if (sinkPosition === stovePosition) continue;
            for (let fridgePosition of ["none", "left", "right"])
              for (let layoutVariant of [0, 1, 2])
                for (let upperMode of ["full", "partial", "none"])
                  for (let hoodMode of ["follow", "none"]) {
                    const plan = wf.buildPlan({
                      ...wf.DEFAULT_CONFIG,
                      mainWallWidth: 3000,
                      stovePosition,
                      sinkPosition,
                      fridgePosition,
                      layoutVariant,
                      upperMode,
                      hoodMode,
                    });
                    const pos = {},
                      len = { lower: 0, upper: 0 },
                      rank = { left: 0, middle: 1, right: 2 };
                    if (plan.errors.length) throw Error(plan.errors[0]);
                    for (const c of plan.walls[0].cabinets) {
                      pos[c.purpose] = len[c.layer];
                      len[c.layer] += c.width;
                    }
                    if (
                      len.lower !== 3000 ||
                      len.upper !== (upperMode === "none" ? 0 : 3000)
                    )
                      throw Error("排長錯誤");
                    if (
                      pos.stove < pos.sink !==
                      rank[stovePosition] < rank[sinkPosition]
                    )
                      throw Error("方向錯誤");
                    if (
                      upperMode !== "none" &&
                      (pos["dish-dryer"] !== pos.sink ||
                        (hoodMode === "follow" && pos.hood !== pos.stove))
                    )
                      throw Error("上下錯位");
                    n++;
                  }
          }
        return n;
      });
      assert.equal(cases, 324);
      console.log("方向、變體、冰箱與吊櫃組合", cases);
      await p.click("#startBeginnerBtn");
      await p.click("[data-kw-action=next]");
      await p.fill("[data-kw-field=mainWallWidth]", "1800");
      await p.click("[data-kw-action=next]");
      await p.selectOption("[data-kw-field=sinkPosition]", "middle");
      assert.match(await p.innerText(".run-preview figcaption"), /牆寬不足/);
      await p.selectOption("[data-kw-field=sinkPosition]", "right");
      await p.click("[data-kw-action=next]");
      await p.waitForSelector("[data-kw-action=generate]");
      await p.close();
    }

    // 尺寸與設備衝突
    {
      const p = await page();
      await p.goto(url);
      let report = await p.evaluate(() => {
        const workflow = MODUDRAFTKitchenWorkflow,
          plan = (config) =>
            workflow.buildPlan({ ...workflow.DEFAULT_CONFIG, ...config }),
          issues = [],
          widths = new Set();
        let cases = 0,
          blocked = 0,
          narrow = 0;
        function check(input) {
          const x = plan(input);
          cases++;
          if (x.errors?.length) {
            blocked++;
            return;
          }
          for (const w of x.walls) {
            for (const layer of ["lower", "upper"]) {
              const row = w.cabinets.filter((c) => c.layer === layer);
              if (!row.length) continue;
              const len = row.reduce((a, c) => a + c.width, 0);
              if (len > w.width || row.some((c) => !(c.width > 0)))
                issues.push([input, w.role, layer, len, w.width]);
              for (let c of row.filter(
                (c) =>
                  c.width < 300 &&
                  ![
                    "filler",
                    "open",
                    "appliance",
                    "corner-reserve",
                    "layout-gap",
                  ].includes(c.purpose),
              )) {
                narrow++;
                widths.add(c.width);
                if (c.frontStyle !== "single-door")
                  issues.push([c.name, c.width, c.frontStyle]);
              }
              if (input.kitchenType === "L") {
                const depth =
                  layer === "upper" ? input.upperDepth : input.lowerDepth;
                const corner = row[0];
                if (
                  corner.width !==
                  depth + (input.cornerOwner === w.role ? 440 : 0)
                )
                  issues.push(["corner", depth, corner.width, w.role, input]);
                if (
                  input.lowerDepth === 560 &&
                  input.upperDepth === 350 &&
                  input.cornerOwner === "side" &&
                  w.role === "side" &&
                  row.map((c) => c.width).join() !=
                    (layer === "lower" ? "1000,780,20" : "790,210,780,20")
                )
                  issues.push(["row", row.map((c) => c.width)]);
              }
            }
          }
        }
        for (const turnDirection of ["left", "right"])
          for (const cornerOwner of ["main", "side"])
            for (const lowerDepth of [500, 560, 580, 620, 700])
              for (const upperDepth of [280, 350, 370, 450])
                check({
                  kitchenType: "L",
                  mainWallWidth: 2700,
                  sideWallWidth: 1800,
                  turnDirection,
                  cornerOwner,
                  lowerDepth,
                  upperDepth,
                });
        for (let mainWallWidth = 1200; mainWallWidth <= 4200; mainWallWidth++)
          check({ mainWallWidth });
        check({ mainWallWidth: 12000 });
        const conflict = plan({
          kitchenType: "L",
          lEquipmentPositions: {
            sink: { wall: "main", reference: "outer", centerMm: 400 },
            stove: { wall: "main", reference: "outer", centerMm: 400 },
          },
        });
        return {
          cases,
          blocked,
          narrow,
          widths: [...widths].sort((a, b) => a - b).slice(-3),
          conflict: conflict.errors,
          errors: issues.length,
          sample: issues.slice(0, 2),
        };
      });
      console.log(report);
      assert.equal(report.errors, 0);
      assert(report.conflict.length);
      // 在隔離的測試環境暴露內部建櫃函式以精確測 300 mm 界線，不改變工作台公開 API。
      const source = fs.readFileSync(
          dir + "shared/kitchen-workflow.js",
          "utf8",
        ),
        context = { window: {} };
      require("node:vm").runInNewContext(
        source.replace(
          "global.MODUDRAFTKitchenWorkflow =",
          "global.testCabinet=cabinet;global.MODUDRAFTKitchenWorkflow =",
        ),
        context,
      );
      for (let layer of ["upper", "lower"]) {
        for (let w of [298, 299, 300, 301])
          assert.equal(
            context.window.testCabinet(
              "驗收",
              w,
              layer,
              "general",
              "double-door",
            ).frontStyle,
            w < 300 ? "single-door" : "double-door",
          );
        for (let t of [
          "filler",
          "open",
          "appliance",
          "corner-reserve",
          "layout-gap",
        ])
          assert.equal(
            context.window.testCabinet("例外", 299, layer, t, "panel")
              .frontStyle,
            "panel",
          );
      }
      console.log("窄門 298/299/300/301 mm 及 5 類例外通過");
      await p.close();
    }

    // 尺寸列與清單
    {
      let p = await page();
      await p.goto(url);
      await p.click("#startBeginnerBtn");
      for (let a of [
        "next",
        "next",
        "next",
        "generate",
        "next",
        "next",
        "next",
      ])
        await p.click("[data-kw-action=" + a + "]");
      const lists = [];
      for (let a of ["csv-list", "json-list"]) {
        let [d] = await Promise.all([
          p.waitForEvent("download"),
          p.click("[data-kw-action=" + a + "]"),
        ]);
        lists.push(
          fs
            .readFileSync(await d.path(), "utf8")
            .replace(/^\uFEFF/, "")
            .trim(),
        );
      }
      let csv = lists[0].split(/\r?\n/),
        json = JSON.parse(lists[1]);
      console.log("CSV", csv.length, csv[1], json.cabinets.length);
      assert.equal(csv.length, json.cabinets.length + 1);
      await p.click("[data-kw-action=enter-pro]");
      await p.waitForTimeout(1200);
      for (let unit of ["cm", "m", "mm"]) {
        await p.selectOption("#lengthUnitSelect", unit);
        console.log(unit, await p.inputValue("#wallWidthInput"));
      }
      for (let w of [1440, 1181, 1051, 1050]) {
        await p.setViewportSize({ width: w, height: 855 });
        await p.waitForTimeout(320);
        for (let view of ["Floor", "Elevation", "Three", "Overview"]) {
          await p.click("#view" + view);
          if (view === "Three")
            await p.waitForSelector("#threeCanvasContainer canvas", {
              timeout: 12000,
            });
          if (view === "Floor" || view === "Elevation") {
            let id = "#" + view.toLowerCase() + "DimensionDetails";
            await p.check(id);
            assert(await p.isChecked(id));
            await p.uncheck(id);
          }
          assert.equal(
            await p.getAttribute("#view" + view, "aria-pressed"),
            "true",
          );
        }
        console.log(
          w,
          await p.evaluate(() =>
            [floorView, elevationView].map((x) => {
              let a = x.getBoundingClientRect();
              return [a.width, a.height, a.left, a.top];
            }),
          ),
        );
      }
      await p.close();
    }

    // 系統櫃重開
    {
      const exportFile = async (p) => {
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          p.click("[data-md-action=export]"),
        ]);
        return JSON.parse(
          fs.readFileSync(await d.path(), "utf8").replace(/^\uFEFF/, ""),
        );
      };

      let p = await page();
      const sysurl = local + "system-cabinet-prototype/index.html";
      await p.goto(sysurl);
      let click = (x) => p.click(x);
      await click("[data-panel=shelves]");
      await click("#autoShelvesBtn");
      console.log(await p.innerText("#shelfStatus"));
      await click("[data-panel=doors]");
      await click("#generateDoorsBtn");
      console.log(await p.innerText("#doorStatus"));
      assert.equal(await p.innerText("#shelfStatus"), "8 格");
      assert.equal(await p.innerText("#doorStatus"), "3 片");
      await click("#duplicateCabinetBtn");
      console.log("dup", await p.innerText("#usedWidthMetric"));
      await click("#moveItemLeftBtn");
      await click("#deleteCabinetBtn");
      console.log(await p.innerText("#usedWidthMetric"));
      await click("#dockAddFiller");
      console.log(await p.innerText("#usedWidthMetric"));
      for (let v of ["floor", "elevation", "configuration", "three"]) {
        await click(".bottom-dock [data-view=" + v + "]");
        await p.waitForTimeout(v === "three" ? 1850 : 350);
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          click("#dockExportHint"),
        ]);
        let buf = fs.readFileSync(await d.path());
        console.log(
          v,
          d.suggestedFilename(),
          buf.length,
          await p.evaluate(
            async (src) => {
              let i = new Image();
              i.src = src;
              await i.decode();
              if (i.width !== 1920 || i.height !== 1440)
                throw Error("圖片尺寸異常");
              return [i.width, i.height];
            },
            "data:image/jpeg;base64," + buf.toString("base64"),
          ),
        );
      }
      await click(".header-actions [data-help-id=project-center]");
      await p.fill("#mdProjectName", "測試衣櫃");
      await click("[data-md-action=save]");
      let obj = await exportFile(p);
      console.log(
        obj.name,
        obj.cabinets.map((c) => [c.width, c.shelves.length, c.doors.length]),
      );
      await p.close();
      p = await page();
      await p.goto(sysurl);
      await click(".header-actions [data-help-id=project-center]");
      await p.setInputFiles("#mdImportFile", {
        name: "sys.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(obj)),
      });
      await p.waitForTimeout(950);
      const after = await exportFile(p);
      assert.deepEqual(after.cabinets, obj.cabinets);
      console.log("system json pass");
    }

    // 手機系統櫃與分段門
    {
      let p = await page(390, 844);
      await p.goto(local + "system-cabinet-prototype/index.html");
      const press = (a) => p.click("[data-system-mobile-action=" + a + "]");
      await press("wall");
      console.log("wall", await p.isVisible("#wallWidth"));
      await p.fill("#wallWidth", "3600");
      await p.locator("#wallWidth").press("Tab");
      await press("wall");
      await press("more");
      console.log(
        "more",
        await p.locator(".bottom-dock button:visible").allInnerTexts(),
        await p.locator(".bottom-dock").boundingBox(),
      );
      await press("project");
      const [d] = await Promise.all([
        p.waitForEvent("download"),
        p.click("[data-md-action=export]"),
      ]);
      let v = JSON.parse(fs.readFileSync(await d.path()));
      console.log("width", v.walls[0].width);
      assert.equal(v.walls[0].width, 3600);
      await p.click(".md-suite-close");
      await press("edit");
      await p.fill("#cabinetWidth", "1202");
      await p.locator("#cabinetWidth").press("Tab");
      await p.click("[data-panel=doors]");
      await p.click("[data-door-layout=segmented]");
      await p.click("#generateDoorsBtn");
      await press("project");
      const [d2] = await Promise.all([
        p.waitForEvent("download"),
        p.click("[data-md-action=export]"),
      ]);
      let doors = JSON.parse(fs.readFileSync(await d2.path())).cabinets[0]
        .doors;
      console.log(
        doors.length,
        doors.slice(0, 3).map((a) => [a.x, a.width]),
      );
      for (let row of new Set(doors.map((a) => a.y))) {
        let x = 0;
        for (let a of doors.filter((a) => a.y === row)) {
          assert.equal(a.x, x);
          x += a.width;
        }
        assert.equal(x, 1202);
      }
      await p.click(".md-suite-close");
      await p.click("[data-system-view=three]");
      await p.waitForSelector("#threeStage canvas");
      await p.click("[data-system-view=floor]");
      await p.click("[data-system-view=elevation]");
      console.log("system mobile ok");
    }

    // 窄螢幕和操作提示
    {
      for (let [w, h] of [
        [1440, 900],
        [1181, 795],
        [1051, 740],
        [1050, 720],
        [390, 844],
        [844, 390],
        [320, 568],
      ]) {
        let p = await page(w, h);
        await p.goto(url);
        await p.keyboard.press("Tab");
        assert(await p.locator("#startOverlay :focus").count());
        await p.click("#startGuideBtn");
        await p.waitForTimeout(350);
        assert(
          await p.evaluate(
            () =>
              !!document
                .elementFromPoint(innerWidth / 2, innerHeight / 2)
                .closest(".md-help-backdrop"),
          ),
        );
        await p.keyboard.press("Escape");
        await p.click("#startBeginnerBtn");
        await p.keyboard.press("Escape");
        assert(await p.isVisible("#startOverlay"));
        await p.click("#startImportBtn");
        await p.setInputFiles("#mdImportFile", {
          name: "bad.json",
          mimeType: "application/json",
          buffer: Buffer.from("{bad"),
        });
        await p.waitForSelector("#startImportError");
        assert(await p.isVisible("#startOverlay"));
        assert.equal(
          await p.evaluate(() => localStorage.getItem("modudraft:projects:v1")),
          null,
        );
        await p.goto(url + "?practice=1");
        await p.waitForTimeout(320);
        console.log(
          w,
          await p.evaluate(() => {
            let a = practiceLesson.getBoundingClientRect(),
              w = document
                .querySelector(".md-kw-panel")
                .getBoundingClientRect(),
              n = document
                .querySelector("[data-kw-action=next]")
                .getBoundingClientRect();
            return [
              a.bottom,
              w.top,
              n.bottom,
              document.documentElement.scrollWidth,
              document.querySelector(".md-kw-body").clientHeight,
              document
                .elementFromPoint(a.left + 32, a.top + 22)
                .closest("aside")?.id,
            ];
          }),
        );
        assert(
          await p.evaluate(() => {
            let a = practiceLesson.getBoundingClientRect(),
              w = document
                .querySelector(".md-kw-panel")
                .getBoundingClientRect(),
              n = document
                .querySelector("[data-kw-action=next]")
                .getBoundingClientRect();
            return (
              a.bottom <= w.top &&
              n.bottom <= innerHeight + 1 &&
              document
                .elementFromPoint(a.left + 32, a.top + 22)
                ?.closest("aside") === practiceLesson
            );
          }),
        );
        let f = p.locator("[data-kw-field=mainWallWidth]");
        await f.fill("");
        await p.click("[data-kw-action=next]");
        assert.match(await p.innerText(".md-kw-errors"), /1200/);
        await f.fill("3000");
        await p.click("[data-kw-action=next]");
        await p.click("[data-kw-action=next]");
        await p.dblclick("[data-kw-action=generate]");
        await p.click("[data-kw-action=next]");
        await p.waitForTimeout(350);
        await p.click("#practiceLesson [data-action=primary]");
        await p.waitForSelector("#editName");
        console.log(
          "edit",
          await p.inputValue("#editName"),
          await p.isVisible("#practiceLesson"),
        );
        await p.close();
      }
    }

    // 離線資源
    {
      for (let t of [
        url,
        ...fs
          .readdirSync(dir)
          .filter((x) => /^MODUDRAFT-Kitchen-.*\.html$/.test(x))
          .map((x) => pathToFileURL(dir + x).href),
      ]) {
        const p = await page();
        await p.context().setOffline(true);
        const failures = [];
        p.on("requestfailed", (r) => {
          if (!r.url().startsWith("https:"))
            failures.push(r.url().slice(0, 90));
        });
        await p.goto(t);
        assert.equal(await p.locator("#startOverlay [data-k4]").count(), 3);
        for (let dest of ["atlas", "lab", "palette"]) {
          await p.click("#k4Start [data-k4=" + dest + "]");
          await p.waitForSelector("#k4Hub.ready");
          let f = p.frames()[1];
          await f.waitForSelector("#" + dest);
          if (dest === "atlas") {
            const images = new Set();
            for (let i = 0; i < 6; i++) {
              await f.locator("#equipment button").nth(i).click();
              for (let j = 0; j < 4; j++) {
                await f.locator("#views button").nth(j).click();
                images.add(
                  await f.locator("#photo").evaluate(async (im) => {
                    await im.decode();
                    return im.src;
                  }),
                );
              }
            }
            assert.equal(images.size, 24);
            await f.locator("#equipment button").first().click();
            await f.click("#hands");
            for (let i of [0, 1])
              for (let j of [0, 1]) {
                await f.locator("#hand button").nth(i).click();
                await f.locator("#angle button").nth(j).click();
                await f.locator("#pair").evaluate((im) => im.decode());
                assert.match(await f.innerText("#info"), i ? /624/ : /176/);
              }
            await f.click("#compare [data-x]");
            console.log("24 圖鑑、4 龍頭");
          }
          if (dest === "palette") {
            assert.equal(await f.locator("#grid article").count(), 100);
            await f.locator("#grid article").nth(2).click();
            assert.equal(await f.locator("#sampleContent>div").count(), 6);
            await f.click("#sample [data-x]");
            await f.selectOption("#mode", { index: 1 });
            await f.waitForSelector("#grid img");
            assert.equal(await f.locator("#grid img").count(), 130);
            await f.locator("#grid img").evaluateAll((ims) =>
              Promise.all(
                ims.map((im) => {
                  im.loading = "eager";
                  return im.decode();
                }),
              ),
            );
            await f.locator("#grid article").first().press("Enter");
            await f.locator("#sampleContent img").evaluate((im) => im.decode());
            await f.click("#sample [data-x]");
            let n = await f.locator("#filter option").count(),
              sum = 0;
            for (let i = 1; i < n; i++) {
              await f.selectOption("#filter", { index: i });
              sum += await f.locator("#grid article").count();
            }
            assert.equal(sum, 130);
            console.log("100 配色、130 材質解碼與分類");
          }
          if (dest === "lab") {
            await f.waitForSelector("#player iframe");
            let m = p.frames()[2];
            await m.waitForSelector("#stage canvas", { timeout: 12000 });
            await m.check("#skip");
            for (let i = 0; i < 6; i++) {
              await m.locator("#tabs button").nth(i).click();
              let key = m.locator("#keys button").first();
              await key.click();
              await m.waitForSelector("#keys [aria-pressed=true]");
              await m.click("#close");
              await m.waitForSelector("#keys [aria-pressed=true]", {
                state: "detached",
              });
            }
            console.log("6 場景開關");
          }
          await f.click("#back");
          await p.waitForSelector("#k4Hub", { state: "hidden" });
        }
        console.log("local errors", failures);
        assert.equal(failures.length, 0);
        await p.close();
      }
    }

    // 教學操作與練習隔離
    {
      let p = await page(390, 844);
      await p.goto(url);
      const [q] = await Promise.all([
        p.waitForEvent("popup"),
        p.click("#startTemplateBtn"),
      ]);
      q.on("dialog", (d) => d.accept());
      q.setDefaultTimeout(6000);
      const panel = q.locator("#practiceLesson"),
        action = (name) => panel.locator("[data-action=" + name + "]").click();
      await panel.waitFor();
      await action("collapse");
      assert(!(await panel.locator("[data-task]").isVisible()));
      await action("collapse");
      await action("back");
      await action("primary");
      await action("skip");
      assert.match(await panel.innerText(), /3 \/ 7/);
      const progress = () =>
        q.evaluate(() =>
          JSON.parse(
            sessionStorage.getItem("modudraft:practice:lesson-v2:straight"),
          ),
        );
      assert.equal((await progress()).results[1], "skipped");
      await action("restart");
      await q.waitForLoadState();
      await q.waitForFunction(() =>
        document.querySelector("#practiceLesson")?.innerText.includes("2 / 7"),
      );
      assert(!(await progress())?.results[1]);
      await Promise.all([q.waitForEvent("close"), action("exit")]);
      assert(await p.isVisible("#startOverlay"));
      console.log("收合、上一步、跳過、重新開始、退出成功");
    }

    // L 型動作與匯出
    {
      let p = await page();
      p.setDefaultTimeout(12500);
      await p.context().setOffline(true);
      await p.goto(url);
      await p.click("#startBeginnerBtn");
      await p.click("[data-kw-type=L]");
      for (let a of ["next", "next", "next", "generate", "enter-pro"])
        await p.click("[data-kw-action=" + a + "]");
      await p.click("#viewThree");
      await p.waitForSelector("#threeCanvasContainer canvas");
      await p.waitForTimeout(1250);
      await p.click("#k3Full");
      await p.keyboard.press("Escape");
      await p.click("#k2Inside");
      console.log("inside", await p.innerText("#k2Inside"));
      await p.click("#k2Inside");
      await p.click("#k2Break");
      console.log("pieces", await p.innerText("#k2Pieces"));
      await p.click("#k2X");
      await p.click("#k2Open");
      console.log(
        "options",
        await p.locator("#k2Sets button").count(),
        await p.locator("#k2Mats button").count(),
      );
      await p.locator("#k2Sets button").nth(1).click();
      await p.click("#k2Apply");
      await p.waitForTimeout(600);
      if (await p.isVisible("#k2X")) await p.click("#k2X");
      await p.click("#k2Diff");
      await p.waitForSelector("#k2After");
      await p.locator("#k2After").evaluate((i) => i.decode());
      await p.locator("#k2Before").evaluate((i) => i.decode());
      await p.click("#k2Quit");
      await p.click("#kToggle");
      for (let text of [
        "抽屜 1",
        "左爐旋鈕",
        "集煙板",
        "工作燈",
        "把手出水",
        "轉動彎管",
        "上掀門",
      ]) {
        await p
          .locator("#kOps button")
          .filter({ hasText: text })
          .first()
          .click();
        await p.waitForFunction(
          (label) =>
            kParts.some(({ ops }) =>
              ops.some((a) => a.label === label && a.t >= 0.95),
            ),
          text,
        );
        console.log(text, "完成");
      }
      await p.click("#kShut");
      await p.waitForFunction(() =>
        kParts.every(({ ops }) => ops.every((a) => a.t === 0 && a.goal === 0)),
      );
      console.log("closed");
      await p.click("#kHide");
      for (const v of ["floor", "elevation", "three", "all", "dae"]) {
        if (!(await p.isVisible("#exportModal")))
          await p.click(".rail-nav [data-help-id=export]");
        if (v === "dae") await p.selectOption("#exportFormat", "dae");
        else await p.selectOption("#exportView", v);
        let [d] = await Promise.all([
          p.waitForEvent("download", { timeout: 30000 }),
          p.click("#confirmExportBtn"),
        ]);
        let buf = fs.readFileSync(await d.path());
        if (v === "dae") {
          assert(
            await p.evaluate((src) => {
              const x = new DOMParser().parseFromString(src, "application/xml");
              return (
                !x.querySelector("parsererror") &&
                x.querySelector("unit").getAttribute("meter") === "0.001" &&
                x.querySelectorAll("instance_geometry").length > 5
              );
            }, buf.toString()),
          );
          console.log("DAE OK", buf.length);
        } else
          console.log(
            v,
            await p.evaluate(
              async (data) => {
                const im = new Image();
                im.src = data;
                await im.decode();
                const c = document.createElement("canvas");
                c.width = 64;
                c.height = 64;
                const ctx = c.getContext("2d");
                ctx.drawImage(im, 0, 0, 64, 64);
                const shades = new Set(ctx.getImageData(0, 0, 64, 64).data)
                  .size;
                if (
                  shades < 10 ||
                  im.width !== 1920 ||
                  ![1440, 4320].includes(im.height)
                )
                  throw Error("圖片內容異常");
                return [im.width, im.height, shades];
              },
              "data:image/jpeg;base64," + buf.toString("base64"),
            ),
          );
      }
    }

    // 缺檔復原
    {
      let p = await page();
      await p.route("**/three-r128.min.js*", (r) => r.abort());
      await p.goto(local + "system-cabinet-prototype/index.html");
      await p.click(".bottom-dock [data-view=three]");
      await p.click("[data-three-error] button");
      assert(
        await p
          .locator(".bottom-dock [data-view=elevation]")
          .evaluate((x) => x.classList.contains("active")),
      );
      await p.goto(url);
      await p.click("#startBeginnerBtn");
  for(let step=0;step<3;step++)await p.click("[data-kw-action=next]");
  await p.click("[data-kw-action=generate]");
  await p.click("[data-kw-action=enter-pro]");
      await p.click("#viewThree");
      await p.waitForSelector(".md-retry", { timeout: 12000 });
      console.log("3D 引擎缺檔，兩個工作台提供復原");
      await p.goto(url);
      await p.route("**/index.html?tools*", (r) => r.abort());
      await p.click("[data-k4=atlas]");
      await p.waitForSelector(".hub-status button", { timeout: 8500 });
      await p.unroute("**/index.html?tools*");
      await p.click(".hub-status button");
      await p.waitForSelector("#k4Hub.ready");
      console.log("資源缺檔重試成功");
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
