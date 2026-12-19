// 示意圖按配置引擎的毫米排長繪製。上下櫃各自累計位置，預留段只推進起點。
// 高度和觀察角度固定，精確尺寸仍以工作台的工程圖為準。
(function (global) {
  function diagram(wall, colors={}) {
    const width = wall.width;
    const items = [];
    const offset = { lower: 0, upper: 0 };
    for (const cabinet of wall.cabinets) {
      const x = offset[cabinet.layer];
      offset[cabinet.layer] += cabinet.width;
      if (!cabinet.isLayoutGap) items.push({ ...cabinet, x });
    }
    const lower = items.filter((c) => c.layer === "lower");
    const upper = items.filter((c) => c.layer === "upper");
    const run = lower.filter((c) => c.applianceType !== "fridge");
    const fridge = lower.find((c) => c.applianceType === "fridge");
    const edge = run[0]?.x || 0;
    const end = edge + run.reduce((n, c) => n + c.width, 0);
    const draw = [];
    const skew = 0.115;
    const plane = (x, y, d = 0) => [x + d * 0.58, y + skew * x - d * 0.4];
    const at = (...a) => plane(...a).join(",");
    const polygon = (points, fill, stroke = "#404e49", line = 8) => {
      draw.push(
        '<polygon points="' +
          points.map((p) => at(...p)).join(" ") +
          '" fill="' +
          fill +
          '" stroke="' +
          stroke +
          '" stroke-width="' +
          line +
          '"/>',
      );
    };
    const face = (x, y, w, h, color, d = 0, stroke, line) =>
      polygon(
        [
          [x, y, d],
          [x + w, y, d],
          [x + w, y + h, d],
          [x, y + h, d],
        ],
        color,
        stroke,
        line,
      );
    const top = (x, y, w, d, depth, color, stroke, line) =>
      polygon(
        [
          [x, y, d],
          [x + w, y, d],
          [x + w, y, d + depth],
          [x, y, d + depth],
        ],
        color,
        stroke,
        line,
      );
    const side = (x, y, d, h, depth, color) =>
      polygon(
        [
          [x, y, d],
          [x, y, d + depth],
          [x, y + h, d + depth],
          [x, y + h, d],
        ],
        color,
      );
    const line = (points, stroke, weight) =>
      draw.push(
        '<polyline points="' +
          points.map((p) => at(...p)).join(" ") +
          '" fill="none" stroke="' +
          stroke +
          '" stroke-width="' +
          weight +
          '"/>',
      );
    function doors(c, y, h, d, color) {
      face(c.x, y, c.width, h, color, d);
      const middle = c.x + c.width / 2;
      if (c.frontStyle === "double-door") {
        line(
          [
            [middle, y, d],
            [middle, y + h, d],
          ],
          "#62665b",
          7,
        );
        for (const dx of [-30, 30])
          line(
            [
              [middle + dx, y + 52, d],
              [middle + dx, y + 158, d],
            ],
            "#494f49",
            13,
          );
      }
      if (c.kModel === "pull") {
        face(c.x, y, c.width, h, "#9fcfc3", d);
        line([[middle,y+75,d],[middle,y+215,d]],"#225b53",20);
      } else if (c.frontStyle === "single-door") {
        line([[c.x+40,y+55,d],[c.x+40,y+170,d]],"#494f49",13);
      }
      if (c.purpose === "drawer" || c.frontStyle?.includes("drawer")) {
        const cuts = c.frontStyle === "two-drawer" ? [0,.5] : c.frontStyle === "three-drawer" ? [0,1/3,2/3] : [0,.26,.52];
        for (const cut of cuts) {
          const yy = y + cut * h;
          if (cut)
            line(
              [
                [c.x, yy, d],
                [c.x + c.width, yy, d],
              ],
              "#60665e",
              8,
            );
          line(
            [
              [middle - c.width * 0.13, yy + 45, d],
              [middle + c.width * 0.13, yy + 45, d],
            ],
            "#505c56",
            13,
          );
        }
      }
    }
    // 同一投影基準上的牆面、連續檯面和踢腳，僅冰箱預留處中斷檯面。
    top(0, 2260, width, 0, 600, "#37595124", "none");
    face(edge, 0, end - edge, 1420, colors.wall || "#e2ece6", 600, "#9fb5a9");
    for (let y = 760; y < 1400; y += 150)
      line(
        [
          [edge, y, 600],
          [end, y, 600],
        ],
        "#baccc2",
        6,
      );
    function refrigerator(c) {
      side(c.x + c.width, 120, -50, 2100, 650, "#869b9a");
      top(c.x, 120, c.width, -50, 650, "#f0f5f2");
      face(c.x, 120, c.width, 2100, "#c7d6d5", -50);
      line(
        [
          [c.x, 1450, -50],
          [c.x + c.width, 1450, -50],
        ],
        "#425759",
        16,
      );
      line(
        [
          [c.x + 50, 1000, -50],
          [c.x + 50, 1340, -50],
        ],
        "#425759",
        25,
      );
    }
    if (fridge?.x > 0) refrigerator(fridge);
    face(edge, 2100, end - edge, 145, colors.body || "#3e514d", 55);
    side(end, 1420, 20, 795, 580, colors.body || "#c2baa4");
    for (const c of run)
      doors(c, 1440, 700, 20, colors.lowerDoor || (c.purpose === "drawer" ? "#fffaf0" : "#f5efde"));
    face(edge, 1400, end - edge, 40, colors.countertop || "#ddd9c9");
    side(end, 1400, 0, 40, 600, "#b9b6a9");
    top(edge, 1400, end - edge, 0, 600, colors.countertop || "#fffdf7");
    for (const c of run) {
      const x = c.x,
        w = c.width,
        center = x + w / 2;
      if (c.purpose === "stove") {
        top(x + 38, 1395, w - 76, 66, 450, "#233e40");
        for (const ratio of [0.29, 0.71]) {
          const [cx, cy] = plane(x + w * ratio, 1395, 310);
          draw.push(
            '<g transform="translate(' +
              cx +
              " " +
              cy +
              ') matrix(1 .115 .58 -.4 0 0)"><circle r="95" fill="none" stroke="#e7e6d3" stroke-width="13"/><circle r="45" fill="#79918b"/></g>',
          );
        }
        for (const dx of [-38, 38])
          top(center + dx - 15, 1390, 30, 100, 32, "#fff", "none");
      }
      if (c.purpose === "sink") {
        top(x + 52, 1396, w - 104, 68, 411, "#c1d5d3");
        top(x + 85, 1394, w - 170, 100, 346, "#577978");
        top(x + 110, 1393, w - 220, 116, 247, "#89acaa", "none");
        const [cx, cy] = plane(center, 1398, 516);
        draw.push(
          '<path d="M' +
            cx +
            " " +
            cy +
            'v-186c0-166-174-125-174 12v62" fill="none" stroke="#344e4d" stroke-width="29"/>',
        );
        line(
          [
            [center, 1330, 516],
            [center + 70, 1285, 516],
          ],
          "#344e4d",
          22,
        );
      }
    }
    // 抽油煙機置於爐台正上方，烘碗機只出現在配置實際包含的那一段。
    for (const c of upper) {
      const x = c.x,
        w = c.width,
        d = 230;
      side(x + w, 0, d, 700, 370, colors.body || "#b07b48");
      top(x, 0, w, d, 370, colors.upperDoor || "#ffe1af");
      const hood = c.purpose === "hood",
        dryer = c.purpose === "dish-dryer";
      doors(c, 0, dryer ? 395 : hood ? 600 : 700, d, colors.upperDoor || "#eab97c");
      if (hood) {
        top(x, 601, w, 85, 145, "#dee7e0");
        face(x, 601, w, 92, "#405755", 85);
        side(x + w, 601, 85, 92, 145, "#7c9694");
        line(
          [
            [x + 58, 646, 85],
            [x + 181, 646, 85],
          ],
          "#f9e4ad",
          15,
        );
      }
      if (dryer) {
        face(x, 395, w, 305, "#436261", d);
        face(x + 20, 425, w - 40, 210, "#759492", d, "none");
        line(
          [
            [x + 50, 668, d],
            [x + 148, 668, d],
          ],
          "#efe7d6",
          15,
        );
      }
    }
    if (fridge?.x === 0) refrigerator(fridge);
    return (
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-65 -310 ' +
          (width + 480) +
          " " +
          (2640 + skew * width) +
          '" stroke-linejoin="round" stroke-linecap="round">' +
          draw.join("") +
          "</svg>",
      )
    );
  }
  global.kitchenDiagram = diagram;
  const demo = document.querySelector("[data-kitchen-demo]");
  if (demo) {
    const workflow = global.MODUDRAFTKitchenWorkflow;
    demo.src = diagram(
      workflow.buildStraightPlan({
        ...workflow.DEFAULT_CONFIG,
        mainWallWidth: 3000,
        ceilingHeight: 2400,
      }).walls[0],
    );
  }
})(window);
