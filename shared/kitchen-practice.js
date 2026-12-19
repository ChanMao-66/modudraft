(function (global) {
  "use strict";
  const lesson = new URLSearchParams(location.search).get("lesson");
  const KEY = "modudraft:practice:lesson-v2:" + (lesson || "straight");
  function mount(adapter) {
    const firstLesson = [
      "你已進入獨立練習案。",
      "在新手流程設定牆寬 3000 mm、天花高 2400 mm。",
      "產生一字型配置，辨認水槽與爐台。",
      "在圖面點一座收納櫃，把名稱改成「練習收納櫃」並按儲存。",
      "切到 3D 檢查配置。",
      "下載專案 JSON 備份，確認已收到檔案。",
      "匯出平面 JPG，確認已收到圖片。",
    ];
    const tasks =
      lesson === "l"
        ? [
            "你已進入獨立 L 型練習案。",
            "設定主牆 2700、側牆 1800 mm，側牆接右端，盲角放側牆，生成配置。",
            "水槽選側牆、中心從外端量 400 mm，爐台選主牆。生成後核對。",
            "切到 3D，查看轉角與設備位置。",
          ]
        : lesson === "door"
          ? [
              "你已進入獨立門片動作練習案。",
              "依預設 3000 mm 牆寬生成一字型配置。",
              "切到 3D。",
              "按「3D 動作」，找到有門片的收納櫃，開啟其中一片門。",
              "按「全部收合」，等待門片回到原位。",
            ]
          : firstLesson;
    const title =
      lesson === "l"
        ? "短任務 · L 型與設備定位"
        : lesson === "door"
          ? "短任務 · 門片動作"
          : "第一堂 · 一字型廚具";
    // 進度只存在練習分頁，並依版本分開記錄。重新開始會清除本練習分頁的練習資料。
    let progress = { step: 1, results: { 0: "done" } };
    try {
      progress = JSON.parse(sessionStorage.getItem(KEY)) || progress;
    } catch (_) {}
    const panel = document.createElement("aside");
    panel.id = "practiceLesson";
    panel.setAttribute("aria-label", title);
    panel.innerHTML =
      '<header><strong></strong><span data-progress></span><button type="button" data-action="collapse" aria-label="收合提示">−</button></header><div data-content><p data-task></p><p role="status" data-status></p><div data-actions><button data-action="primary"></button><button data-action="confirm" hidden>已收到檔案</button><button data-action="back">上一步</button><button data-action="skip">跳過</button><button data-action="restart">重新開始</button><button data-action="exit">退出</button><div data-action="extra" hidden><a href="?practice=1&amp;lesson=l" target="_blank" rel="noopener">練習 L 型定位</a><br><a href="?practice=1&amp;lesson=door" target="_blank" rel="noopener">練習門片動作</a></div></div></div>';
    // 使用瀏覽器頂層顯示，並為下方的尺寸表單保留提示高度。
    if (panel.showPopover) panel.popover = "manual";
    document.body.appendChild(panel);
    panel.showPopover?.();
    const wizard = document.querySelector(".md-kw-overlay");
    const editor = document.getElementById("editModal");
    const reserve = () =>
      document.documentElement.style.setProperty(
        "--lesson-space",
        panel.offsetHeight + 16 + "px",
      );
    new ResizeObserver(reserve).observe(panel);
    const find = (selector) => panel.querySelector(selector);
    find("strong").textContent = title;
    let pendingFile = false;
    let message = "";
    let busy = false;
    let reviewing = Boolean(progress.reviewing);
    function persist() {
      progress.reviewing = reviewing;
      try {
        sessionStorage.setItem(KEY, JSON.stringify(progress));
      } catch (_) {}
    }
    function finish(result) {
      progress.results[progress.step] = result;
      progress.step = Math.min(tasks.length, progress.step + 1);
      pendingFile = false;
      reviewing = false;
      message = "";
      persist();
      render();
    }
    function render() {
      const step = progress.step;
      const stage = wizard.classList.contains("open")
        ? Number(wizard.dataset.step)
        : 0;
      const editing = editor.classList.contains("open");
      panel.dataset.place = stage || editing ? "form" : "work";
      panel.style.setProperty(
        "--progress",
        (100 * Math.min(tasks.length, step + 1)) / tasks.length + "%",
      );
      find("[data-progress]").textContent =
        step === tasks.length
          ? "練習結束 · " +
            Object.values(progress.results).filter((x) => x === "done").length +
            " / " +
            tasks.length +
            " 已完成"
          : "任務 " + (step + 1) + " / " + tasks.length;
      find("[data-task]").textContent =
        tasks[step] || "可重新練習，或退出回到原工程。";
      let hint = "";
      if (stage && !reviewing && step < tasks.length) {
        if (stage === 2)
          hint =
            lesson === "l"
              ? "主牆 2700、側牆 1800 mm。側牆接右端，盲角放側牆，再按「下一步」。"
              : "牆寬 3000、天花高 2400 mm，按「下一步」。";
        if (stage === 3)
          hint =
            lesson === "l"
              ? tasks[2]
              : "確認水槽和爐台都已選取，按「下一步」。";
        if (stage === 4)
          hint =
            wizard.dataset.generated === "true"
              ? "核對水槽與爐台，按「進入專業編輯」。"
              : "按「產生基礎配置」，核對下方的設備清單。";
        if (stage > 2 && lesson !== "l" && wizard.dataset.example !== "true")
          hint = "請回到尺寸步驟，改用一字型 3000 × 2400 mm。";
        if (hint) find("[data-task]").textContent = hint;
      }
      if (editing && !lesson && step === 3)
        find("[data-task]").textContent =
          "把收納櫃名稱改成「練習收納櫃」，再按「儲存」。";
      find("[data-status]").textContent = message;
      const primary = find("[data-action=primary]");
      const labels =
        lesson === "l"
          ? ["繼續", "設定轉角", "指定設備", "查看 3D"]
          : lesson === "door"
            ? ["繼續", "生成配置", "查看 3D", "檢查門片", "檢查收合"]
            : [
                "繼續",
                "設定尺寸",
                "生成配置",
                "幫我選收納櫃",
                "查看 3D",
                "下載 JSON",
                "匯出 JPG",
              ];
      primary.textContent = reviewing
        ? "返回目前進度"
        : labels[step] || "重新練習";
      primary.disabled = busy;
      primary.hidden =
        !reviewing && (stage > 0 || editing) && step < tasks.length;
      find("[data-action=restart]").hidden = step === tasks.length;
      find("[data-action=confirm]").hidden = !pendingFile;
      find("[data-action=back]").disabled = step === 0;
      find("[data-action=skip]").hidden = reviewing || step >= tasks.length;
      find("[data-action=extra]").hidden = step < tasks.length;
    }
    function validDimensions(project) {
      return (
        project?.walls?.length === 1 &&
        project.walls[0].width === 3000 &&
        project.walls[0].height === 2400
      );
    }
    function validPlan(project) {
      return (
        validDimensions(project) &&
        project.cabinets.some((c) => c.isSinkCabinet) &&
        project.cabinets.some((c) => c.isCooktopCabinet)
      );
    }
    function check() {
      if (
        busy ||
        reviewing ||
        progress.step >= tasks.length ||
        (!lesson && progress.step > 4)
      )
        return;
      const project = adapter.snapshot();
      if (lesson === "l") {
        const [main, side] = project?.walls || [];
        const validCorner =
          main?.width === 2700 &&
          main.cornerSide === "right" &&
          side?.width === 1800 &&
          project.cabinets.some(
            (c) => c.wallId === side.id && c.usage === "blind-corner",
          );
        if (progress.step === 1 && validCorner) finish("done");
        if (progress.step === 2 && validCorner) {
          const sink = project.cabinets.find((c) => c.isSinkCabinet);
          const stove = project.cabinets.find((c) => c.isCooktopCabinet);
          if (
            sink?.wallId === side.id &&
            stove?.wallId === main.id &&
            Math.abs(side.width - sink.x - sink.width / 2 - 400) < 1
          )
            finish("done");
        }
        if (progress.step === 3 && adapter.has3D()) finish("done");
        return;
      }
      if (lesson === "door") {
        if (progress.step === 1 && validPlan(project)) finish("done");
        if (progress.step === 2 && adapter.has3D()) finish("done");
        if (progress.step === 3 && adapter.hasOpenDoor()) finish("done");
        if (progress.step === 4 && adapter.hasClosedDoors()) finish("done");
        return;
      }
      if (progress.step === 1 && validDimensions(project)) finish("done");
      if (progress.step === 2 && validPlan(project)) finish("done");
      if (
        progress.step === 3 &&
        project?.cabinets?.some(
          (c) =>
            c.name === "練習收納櫃" && ["general", "drawer"].includes(c.usage),
        )
      ) {
        const saved = adapter.saved(project.id);
        if (saved?.cabinets?.some((c) => c.name === "練習收納櫃"))
          finish("done");
      }
      if (progress.step === 4 && adapter.has3D()) finish("done");
    }
    panel.addEventListener("click", async (e) => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (!action || busy) return;
      if (action === "collapse") {
        const content = find("[data-content]");
        content.hidden = !content.hidden;
        e.target.textContent = content.hidden ? "+" : "−";
        e.target.setAttribute(
          "aria-label",
          content.hidden ? "展開提示" : "收合提示",
        );
        return;
      }
      if (action === "exit") {
        window.close();
        if (!window.closed)
          location.href =
            location.protocol === "file:"
              ? location.href.split("?")[0]
              : "index.html";
        return;
      }
      if (
        action === "restart" ||
        (action === "primary" && progress.step === tasks.length)
      ) {
        // 新分頁避免殘留現有練習資料，也不改變原本工作台。
        for (const key of Object.keys(sessionStorage)) {
          if (
            key === KEY ||
            key === "modudraft:kitchen-workflow:v1" ||
            key === "modudraft:kitchen:active-project" ||
            key === "modudraft:projects:v1" ||
            key.startsWith("modudraft:project:v1:")
          )
            sessionStorage.removeItem(key);
        }
        location.reload();
        return;
      }
      if (action === "back") {
        progress.step = Math.max(0, progress.step - 1);
        reviewing = true;
        pendingFile = false;
        persist();
        render();
        return;
      }
      if (action === "skip" && !reviewing) {
        finish("skipped");
        return;
      }
      if (action === "confirm" && pendingFile) {
        finish("done");
        return;
      }
      if (action !== "primary") return;
      if (reviewing) {
        reviewing = false;
        progress.step = tasks.findIndex((_, index) => !progress.results[index]);
        if (progress.step < 0) progress.step = tasks.length;
        persist();
        render();
        return;
      }
      if (progress.step === 0) {
        finish("done");
        return;
      }
      if (lesson === "l") {
        if (progress.step <= 2) adapter.reopenWorkflow();
        else adapter.show3D();
        return;
      }
      if (lesson === "door") {
        if (progress.step === 1) adapter.reopenWorkflow();
        else if (progress.step === 2) adapter.show3D();
        else {
          if (progress.step === 3 && document.getElementById("kPanel")?.hidden)
            document.getElementById("kToggle").click();
          check();
          if (progress.step === 4 && !adapter.hasClosedDoors())
            message = "請按「全部收合」，讓所有門片回到原位。";
          render();
        }
        return;
      }
      if (progress.step <= 2) {
        adapter.reopenWorkflow();
        return;
      }
      if (progress.step === 3) {
        if (!adapter.editStorage()) {
          message = "尚未找到收納櫃，請先產生含收納櫃的配置。";
          adapter.reopenWorkflow();
        }
        render();
        return;
      }
      if (progress.step === 4) {
        if (!adapter.snapshot()?.cabinets?.length) {
          message = "還沒有可查看的櫃體，請先產生配置。";
          adapter.reopenWorkflow();
        } else adapter.show3D();
        return;
      }
      busy = true;
      try {
        const project = adapter.snapshot();
        if (!project?.walls?.length || !project.cabinets?.length)
          throw new Error("請先建立廚具配置。");
        if (progress.step === 5) adapter.backup(project);
        if (progress.step === 6) {
          const image = await adapter.exportImage();
          if (!image?.startsWith("data:image/jpeg;base64,"))
            throw new Error("圖片尚未成功產生，請重試。");
        }
        // 網頁無法取得瀏覽器另存對話框的取消狀態，因此由學員確認實際收檔。
        pendingFile = true;
        message = "已產生下載。請確認檔案已儲存；若取消，可再次下載。";
      } catch (error) {
        message = error.message;
      } finally {
        busy = false;
        render();
      }
    });
    wizard.addEventListener("lessonchange", () => {
      message = "";
      if (
        !lesson &&
        !reviewing &&
        progress.step === 1 &&
        wizard.dataset.step === "3" &&
        wizard.dataset.example === "true"
      )
        finish("done");
      check();
      render();
    });
    new MutationObserver(render).observe(editor, {
      attributes: true,
      attributeFilter: ["class"],
    });
    setInterval(check, 700);
    render();
  }
  global.MODUDRAFTPractice = Object.freeze({ mount });
})(window);
