(function (global) {
  "use strict";

  const STORAGE_KEY = "modudraft:kitchen-workflow:v1";
  const CONFIG_VERSION = 4;
  const START_DISMISSED_KEY = "modudraft:kitchen-start-dismissed";
  const START_MODE_KEY = "modudraft:kitchen-start-mode";
  const CORE_RULES = global.MODUDRAFTCore?.KITCHEN_RULES || {};
  const DIMENSIONS = CORE_RULES.dimensions || {
    lowerHeight: 860,
    lowerDepth: 560,
    upperHeight: 700,
    upperDepth: 350,
    counterDepth: 600
  };
  // 毫米。外伸從門片完成面另量，不能用門厚代替，也不能計入另一排的轉角預留。
  const COUNTER_OVERHANG = 20;
  function counterDepthFor(bodyDepth, doorThickness = DIMENSIONS.doorThickness || 20) {
    return Number(bodyDepth) + Number(doorThickness) + COUNTER_OVERHANG;
  }

  const STRAIGHT_RULES = CORE_RULES.straight || {
    minWallWidth: 1200,
    minimumSinkWidth: 600,
    preferredSinkWidth: 800,
    minimumCooktopWidth: 600,
    preferredCooktopWidth: 700,
    minimumMiddleWidth: 500,
    minimumStorageWidth: 250,
    preferredStorageWidth: 600,
    preferredStorageMaxWidth: 750,
    defaultEdgeFillerWidth: 20,
    minimumUsefulFillerWidth: 20
  };
  const L_RULES = CORE_RULES.lShape || { blindCornerWidth: 1000, minWallWidth: 1200 };
  const DISH_DRYER_WIDTHS = Object.freeze([800, 600]);

  const STANDARD_CABINETS = Object.freeze([
    { id: "base-300", name: "標準下櫃 300", layer: "lower", purpose: "general", width: 300, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "base-400", name: "標準下櫃 400", layer: "lower", purpose: "general", width: 400, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "base-450", name: "標準下櫃 450", layer: "lower", purpose: "general", width: 450, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "base-600", name: "標準下櫃 600", layer: "lower", purpose: "general", width: 600, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "base-800", name: "標準下櫃 800", layer: "lower", purpose: "general", width: 800, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "drawer-600", name: "抽屜下櫃 600", layer: "lower", purpose: "drawer", width: 600, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetMediumPerCm" },
    { id: "sink-600", name: "水槽下櫃 600", layer: "lower", purpose: "sink", width: 600, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "sink-800", name: "水槽下櫃 800", layer: "lower", purpose: "sink", width: 800, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "stove-600", name: "爐台下櫃 600", layer: "lower", purpose: "stove", width: 600, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "stove-700", name: "爐台下櫃 700", layer: "lower", purpose: "stove", width: 700, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, hasCountertop: true, hasToeKick: true, priceRuleId: "baseCabinetBasicPerCm" },
    { id: "blind-corner-1000", name: "盲角轉角下櫃 1000", layer: "lower", purpose: "blind-corner", width: L_RULES.blindCornerWidth, totalWidth: L_RULES.blindCornerWidth, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, cornerType: "blindCorner", cornerStandard: "finished-depth", cornerHanding: "left", adjacentCabinetDepthRef: 580, adjacentDoorReferencePanelWidth: 0, hingeMountPanelWidth: 20, frontDoorWidth: 400, hasCornerShelf: true, cornerShelfCount: 1, hasCornerHardware: false, cornerHardwareType: "none", showInternalStructure: true, hasCountertop: true, hasToeKick: true, frontStyle: "single-door", priceRuleId: "baseCabinetBasicPerCm", description: "580 mm 含門深度占位、20 mm 鉸鏈安裝板、400 mm 正面門片。" },
    { id: "wall-300", name: "標準吊櫃 300", layer: "upper", purpose: "general", width: 300, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "wall-400", name: "標準吊櫃 400", layer: "upper", purpose: "general", width: 400, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "wall-600", name: "標準吊櫃 600", layer: "upper", purpose: "general", width: 600, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "wall-800", name: "標準吊櫃 800", layer: "upper", purpose: "general", width: 800, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "hood-700", name: "排油煙機吊櫃 700", layer: "upper", purpose: "hood", width: 700, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "dish-dryer-800", name: "吊掛式烘碗機 800", layer: "upper", purpose: "dish-dryer", width: 800, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "dish-dryer-600", name: "吊掛式烘碗機 600", layer: "upper", purpose: "dish-dryer", width: 600, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "wall-open-600", name: "開放吊櫃 600", layer: "upper", purpose: "open", width: 600, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "upperCabinetBasicPerCm" },
    { id: "tall-600", name: "高櫃 600", layer: "tall", purpose: "general", width: 600, height: 2400, depth: 600, priceRuleId: "tallCabinetPerCm" },
    { id: "tall-appliance-600", name: "電器高櫃 600", layer: "tall", purpose: "appliance", width: 600, height: 2400, depth: 600, priceRuleId: "tallCabinetPerCm" },
    { id: "tall-fridge-600", name: "冰箱旁高櫃 600", layer: "tall", purpose: "appliance", width: 600, height: 2400, depth: 600, priceRuleId: "fridgeCabinetPerCm" },
    { id: "filler-left", name: "左補板", layer: "lower", purpose: "filler", width: STRAIGHT_RULES.defaultEdgeFillerWidth, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, priceRuleId: "fillerPanelPerPiece" },
    { id: "filler-right", name: "右補板", layer: "lower", purpose: "filler", width: STRAIGHT_RULES.defaultEdgeFillerWidth, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, priceRuleId: "fillerPanelPerPiece" },
    { id: "filler-top", name: "頂部補板", layer: "upper", purpose: "filler", width: 600, height: 300, depth: DIMENSIONS.upperDepth, priceRuleId: "fillerPanelPerPiece" },
    { id: "finished-end", name: "下櫃側落板", layer: "lower", purpose: "filler", width: 20, height: DIMENSIONS.lowerHeight, depth: DIMENSIONS.lowerDepth, priceRuleId: "sidePanelPerPiece" },
    { id: "finished-upper", name: "吊櫃側落板", layer: "upper", purpose: "filler", width: 20, height: DIMENSIONS.upperHeight, depth: DIMENSIONS.upperDepth, priceRuleId: "sidePanelPerPiece" }
  ]);

  const DEFAULT_CONFIG = Object.freeze({
    kitchenType: "straight",
    mainWallWidth: 2700,
    sideWallWidth: 1800,
    ceilingHeight: 2400,
    turnDirection: "left",
    cornerOwner: "main",
    lowerHeight: DIMENSIONS.lowerHeight,
    lowerDepth: DIMENSIONS.lowerDepth,
    upperHeight: DIMENSIONS.upperHeight,
    upperDepth: DIMENSIONS.upperDepth,
    counterDepth: DIMENSIONS.counterDepth,
    sinkPosition: "right",
    stovePosition: "left",
    fridgePosition: "none",
    upperMode: "full",
    hoodMode: "follow",
    priority: "prep",
    styleId: "modern",
    layoutVariant: 0,
    confirmedDefaultDimensions: false,
    workflowVersion: CONFIG_VERSION
  });

  function safeNumber(value, fallback, min, max) {
    const parsed = Number(value);
    const safe = Number.isFinite(parsed) ? parsed : fallback;
    return Math.min(max, Math.max(min, safe));
  }

  function unitApi() {
    return global.MODUDRAFTUnits || null;
  }

  function currentUnitLabel() {
    return unitApi()?.getUnit?.()?.label || "mm";
  }

  function displayLength(mm) {
    return unitApi()?.toDisplay ? unitApi().toDisplay(mm) : Math.round(Number(mm) || 0);
  }

  function inputLengthToMm(value) {
    return unitApi()?.toMm ? unitApi().toMm(value) : Math.round(Number(value) || 0);
  }

  function formatLength(mm, withHint = true) {
    return unitApi()?.format ? unitApi().format(mm, { withMmHint: withHint }) : `${Math.round(Number(mm) || 0)} mm`;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function safePosition(value, fallback) {
    return ["left", "middle", "right"].includes(value) ? value : fallback;
  }

  function sanitizeLEquipmentPositions(input) {
    const positions = {};
    for (const purpose of ["sink", "stove"]) {
      const source = input?.[purpose];
      if (!source || !["main", "side"].includes(source.wall)) continue;
      const center = source.centerMm == null || source.centerMm === "" ? null : Number(source.centerMm);
      positions[purpose] = {
        wall: source.wall,
        reference: source.reference === "outer" ? "outer" : "corner",
        centerMm: Number.isFinite(center) ? center : null
      };
    }
    return positions;
  }

  function invalidLEquipmentPositions(input) {
    return ["sink", "stove"].flatMap((purpose) => {
      const item = input?.[purpose];
      if (item == null) return [];
      const name = purpose === "sink" ? "水槽" : "爐台";
      if (!["main", "side"].includes(item.wall)) return [`${name}需指定主牆或側牆。`];
      const value = item.centerMm;
      if (value != null && value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        return [`${name}中心距離須為有效的非負數。`];
      }
      return [];
    });
  }

  function sanitizeConfig(input) {
    const raw = input || {};
    const next = Object.assign({}, DEFAULT_CONFIG, raw);
    const loadedVersion = Number(raw.workflowVersion) || 0;

    next.kitchenType = ["straight", "L"].includes(next.kitchenType) ? next.kitchenType : DEFAULT_CONFIG.kitchenType;
    next.turnDirection = ["left", "right"].includes(next.turnDirection) ? next.turnDirection : DEFAULT_CONFIG.turnDirection;
    next.cornerOwner = next.cornerOwner === "side" ? "side" : "main";
    next.lEquipmentPositions = sanitizeLEquipmentPositions(next.lEquipmentPositions);
    next.sinkPosition = safePosition(next.sinkPosition, DEFAULT_CONFIG.sinkPosition);
    next.stovePosition = safePosition(next.stovePosition, DEFAULT_CONFIG.stovePosition);
    next.fridgePosition = ["none", "left", "right"].includes(next.fridgePosition) ? next.fridgePosition : DEFAULT_CONFIG.fridgePosition;
    next.upperMode = ["full", "none", "partial"].includes(next.upperMode) ? next.upperMode : DEFAULT_CONFIG.upperMode;
    next.hoodMode = ["follow", "none"].includes(next.hoodMode) ? next.hoodMode : DEFAULT_CONFIG.hoodMode;
    next.priority = ["storage", "prep", "symmetry"].includes(next.priority) ? next.priority : DEFAULT_CONFIG.priority;
    next.styleId = next.styleId || DEFAULT_CONFIG.styleId;
    next.layoutVariant = Math.max(0, Math.floor(Number(next.layoutVariant) || 0));
    next.confirmedDefaultDimensions = next.confirmedDefaultDimensions === true;

    // v3 曾把「吊櫃含門 370」誤當成吊櫃桶身，並把檯面 580 當成獨立值；只遷移舊版資料，
    // 新版使用者若日後輸入特殊深度則保留其桶身值，再由公式推導檯面。
    if (loadedVersion < CONFIG_VERSION) {
      if (Number(raw.upperDepth) === 370) next.upperDepth = DIMENSIONS.upperDepth;
      if (Number(raw.lowerDepth) === 580) next.lowerDepth = DIMENSIONS.lowerDepth;
    }

    ["mainWallWidth", "sideWallWidth", "ceilingHeight", "lowerHeight", "lowerDepth", "upperHeight", "upperDepth", "counterDepth"].forEach((key) => {
      next[key] = safeNumber(next[key], DEFAULT_CONFIG[key], 1, 30000);
    });
    // 廚具尺寸規則：檯面不是獨立猜測值，而是下櫃桶身深度加門片厚度後再外加 20 mm。
    // 以標準下櫃 560 + 門片 20 = 580，再由檯面 580 + 20 = 600；避免匯入舊案時三者互相矛盾。
    next.counterDepth = counterDepthFor(next.lowerDepth);

    if (next.kitchenType === "straight") {
      const normalized = normalizedPositions(next);
      next.sinkPosition = normalized.sink;
      next.stovePosition = normalized.stove;
    }
    next.workflowVersion = CONFIG_VERSION;
    return next;
  }

  function cabinet(name, width, layer, purpose, frontStyle, extra) {
    const safeWidth = Math.max(purpose === "filler" ? 10 : 50, Math.round(Number(width) || 0));
    const narrowDoor = safeWidth < 300 && !["filler", "open", "appliance", "corner-reserve", "layout-gap"].includes(purpose);
    return Object.assign({
      name,
      width: safeWidth,
      layer,
      purpose,
      // 小於 300 mm 的實體櫃門片無法合理做對開，因此統一改單門；補板、開放格與設備不套用門片規則。
      frontStyle: narrowDoor ? "single-door" : (frontStyle || (purpose === "drawer" ? "two-small-one-large" : purpose === "filler" ? "panel" : purpose === "open" ? "open" : purpose === "appliance" ? "appliance" : "double-door")),
      handleStyle: ["hood", "dish-dryer", "filler", "open"].includes(purpose) ? "none" : null,
      includeInQuote: true
    }, purpose === "sink" ? sinkSpecForWidth(safeWidth) : {}, extra || {});
  }

  // 新案優先用含門深側落板。排長的畸零餘寬仍由正面補邊吸收，不能把大段空間畫成厚板。
  function edgePanel(side,width,layer) {
    const full=width<=(DIMENSIONS.sidePanelThickness||20)+4;
    return cabinet(side+(full?"側落板":"補板"),width,layer,"filler","panel",{
      sideTreatment:full?"finished-end":"wall-filler",
      priceRuleId:full?"sidePanelPerPiece":"fillerPanelPerPiece",
      outerEdge:side==="外端"
    });
  }

  function minimumStraightWidth(config, edgeFillerWidth) {
    const fridgeWidth = config.fridgePosition === "none" ? 0 : 600;
    return {
      fixedOnly: STRAIGHT_RULES.minimumSinkWidth + STRAIGHT_RULES.minimumCooktopWidth + fridgeWidth,
      withMiddle: STRAIGHT_RULES.minimumSinkWidth + STRAIGHT_RULES.minimumCooktopWidth + STRAIGHT_RULES.minimumMiddleWidth + fridgeWidth,
      withMiddleAndFillers: STRAIGHT_RULES.minimumSinkWidth + STRAIGHT_RULES.minimumCooktopWidth + STRAIGHT_RULES.minimumMiddleWidth + fridgeWidth + edgeFillerWidth * 2
    };
  }

  function edgeFillerWidthFor(config, width) {
    const configured = Number(config.edgeFillerWidth);
    if (Number.isFinite(configured) && configured >= 0) return Math.round(configured);
    return STRAIGHT_RULES.defaultEdgeFillerWidth;
  }

  function dishDryerWidthForSink(sinkWidth) {
    const width = Math.round(Number(sinkWidth) || 0);
    if (width >= DISH_DRYER_WIDTHS[0]) return DISH_DRYER_WIDTHS[0];
    if (width >= DISH_DRYER_WIDTHS[1]) return DISH_DRYER_WIDTHS[1];
    return 0;
  }

  function dishDryerUpperCabinetsForSink(item) {
    const sinkWidth = Math.max(0, Math.round(Number(item?.width) || 0));
    const machineWidth = dishDryerWidthForSink(sinkWidth);
    if (!machineWidth) return [];
    const group = [cabinet(`吊掛式烘碗機 ${machineWidth}`, machineWidth, "upper", "dish-dryer", "double-door", {
      notes: `水槽下櫃 ${sinkWidth} mm；烘碗機本體固定 ${machineWidth} mm，上方同段總寬補齊對齊。`
    })];
    const fillWidth = Math.max(0, sinkWidth - machineWidth);
    if (fillWidth >= STRAIGHT_RULES.minimumUsefulFillerWidth) {
      group.push(cabinet("烘碗機側收納吊櫃", fillWidth, "upper", "general", fillWidth >= 600 ? "double-door" : "single-door", {
        notes: `補齊水槽上方 ${sinkWidth} mm 總寬，避免吊櫃留空。`
      }));
    }
    return group;
  }

  function modularFloor(value, unit = 5) {
    const safe = Math.max(0, Math.round(Number(value) || 0));
    return Math.floor(safe / unit) * unit;
  }

  function cleanSplitWidths(available, count, unit = 5) {
    const safeAvailable = Math.max(0, Math.round(Number(available) || 0));
    const safeCount = Math.max(1, Math.round(Number(count) || 1));
    const baseWidth = modularFloor(safeAvailable / safeCount, unit);
    if (baseWidth < STRAIGHT_RULES.minimumStorageWidth) {
      return { widths: [], remainder: safeAvailable };
    }
    const widths = Array.from({ length: safeCount }, () => baseWidth);
    return { widths, remainder: safeAvailable - baseWidth * safeCount };
  }

  function sinkSpecForWidth(width) {
    const rules = CORE_RULES.sink || {};
    const cabinetWidth = Math.max(0, Math.round(Number(width) || STRAIGHT_RULES.minimumSinkWidth));
    const lengthMin = rules.outerLengthMin || 600;
    const lengthMax = rules.outerLengthMax || 750;
    const lengthPreferred = rules.outerLengthPreferred || 680;
    const depthMin = rules.outerDepthMin || 430;
    const depthMax = rules.outerDepthMax || 450;
    const depthPreferred = rules.outerDepthPreferred || 440;
    const bowlMin = rules.bowlDepthMin || 180;
    const bowlMax = rules.bowlDepthMax || 220;
    const bowlPreferred = rules.bowlDepthPreferred || 200;
    return {
      sinkOuterLength: Math.min(lengthMax, Math.max(lengthMin, Math.min(lengthPreferred, cabinetWidth))),
      sinkOuterDepth: Math.min(depthMax, Math.max(depthMin, depthPreferred)),
      sinkBowlDepth: Math.min(bowlMax, Math.max(bowlMin, bowlPreferred))
    };
  }

  function splitStorageWidth(total, label, layer, variant = 0) {
    const available = Math.max(0, Math.round(total));
    if (available < STRAIGHT_RULES.minimumStorageWidth) return { cabinets: [], remainder: available };
    let widths = [];
    let splitRemainder = 0;
    if (variant % 3 === 1 && available >= 900) {
      const count = Math.max(2, Math.ceil(available / STRAIGHT_RULES.preferredStorageMaxWidth));
      const reserveForRest = STRAIGHT_RULES.minimumStorageWidth * (count - 1);
      const first = Math.min(
        STRAIGHT_RULES.preferredStorageWidth,
        modularFloor(available - reserveForRest)
      );
      const rest = cleanSplitWidths(available - first, count - 1);
      if (first >= STRAIGHT_RULES.minimumStorageWidth && rest.widths.length) {
        widths = [first, ...rest.widths];
        splitRemainder = rest.remainder;
      } else {
        const fallback = cleanSplitWidths(available, count);
        widths = fallback.widths;
        splitRemainder = fallback.remainder;
      }
    } else {
      const maxWidth = variant % 3 === 2
        ? Math.max(650, STRAIGHT_RULES.preferredStorageMaxWidth - 100)
        : STRAIGHT_RULES.preferredStorageMaxWidth;
      const count = Math.max(1, Math.ceil(available / maxWidth));
      const split = cleanSplitWidths(available, count);
      widths = split.widths;
      splitRemainder = split.remainder;
    }
    if (widths.some((width) => width < STRAIGHT_RULES.minimumStorageWidth)) return { cabinets: [], remainder: available };
    return {
      cabinets: widths.map((width, index) => cabinet(`${label}${widths.length > 1 ? ` ${index + 1}` : ""}`, width, layer, layer === "lower" ? "drawer" : "general", layer === "lower" ? "two-small-one-large" : "double-door")),
      remainder: splitRemainder
    };
  }

  function layerWidth(items, layer) {
    return (items || [])
      .filter((item) => item.layer === layer)
      .reduce((sum, item) => sum + safeNumber(item.width, 0, 0, 30000), 0);
  }

  function settleLayerWithinWall(items, layer, width, warnings) {
    const layerItems = items.filter((item) => item.layer === layer);
    let total = layerWidth(items, layer);
    let over = total - width;
    if (over <= 0) return true;
    const fillers = layerItems.filter((item) => item.purpose === "filler").reverse();
    fillers.forEach((item) => {
      if (over <= 0) return;
      const reducible = Math.max(0, item.width);
      const cut = Math.min(reducible, over);
      item.width -= cut;
      over -= cut;
    });
    total = layerWidth(items, layer);
    over = total - width;
    if (over <= 0) {
      warnings.push(`${layer === "upper" ? "吊櫃" : "下櫃"}原本超出牆面，系統已優先縮減補板避免超出。`);
      return true;
    }
    const flexible = layerItems
      .filter((item) => !["sink", "stove", "hood", "dish-dryer"].includes(item.purpose))
      .sort((a, b) => b.width - a.width);
    flexible.forEach((item) => {
      if (over <= 0) return;
      const minimum = item.purpose === "filler" ? 0 : STRAIGHT_RULES.minimumStorageWidth;
      const reducible = Math.max(0, item.width - minimum);
      const cut = Math.min(reducible, over);
      item.width -= cut;
      over -= cut;
    });
    if (over > 0) return false;
    warnings.push(`${layer === "upper" ? "吊櫃" : "下櫃"}已依牆寬重新收斂，固定設備尺寸不變。`);
    return true;
  }

  function variantPositions(config, variant) {
    const base = normalizedPositions(config);
    if (variant % 3 === 2) {
      return { ...base, refinedStorage: true };
    }
    return base;
  }

  function normalizedPositions(config) {
    const sink = safePosition(config.sinkPosition, "right");
    let stove = safePosition(config.stovePosition, "left");
    const adjusted = sink === stove;
    // UI 在修改時交換位置。只有讀入兩欄同位的歷史設定才走這個後備規則。
    if (adjusted) stove = sink === "left" ? "right" : "left";
    return {sink, stove, adjusted};
  }

  function straightBase(input) {
    const config = sanitizeConfig(input || {});
    const width = safeNumber(config.mainWallWidth, DEFAULT_CONFIG.mainWallWidth, STRAIGHT_RULES.minWallWidth, 12000);
    const variant = Math.max(0, Math.floor(Number(config.layoutVariant) || 0));
    let leftFiller = edgeFillerWidthFor(config, width);
    let rightFiller = leftFiller;
    const minimum = minimumStraightWidth(config, leftFiller);
    const warnings = [];
    const errors = [];
    const assumptions = [
      `下櫃完成高採 ${DIMENSIONS.lowerHeight} mm（踢腳 ${global.MODUDRAFTCore?.KITCHEN_RULES?.dimensions?.toeKickHeight || 120} / 桶身 ${global.MODUDRAFTCore?.KITCHEN_RULES?.dimensions?.lowerBodyHeight || 700} / 檯面 ${global.MODUDRAFTCore?.KITCHEN_RULES?.dimensions?.counterThickness || 40}）。`,
      `下櫃桶身深度採 ${config.lowerDepth} mm，檯面深度採 ${config.counterDepth} mm。`
    ];

    let fridgeWidth = config.fridgePosition === "none" ? 0 : 600;
    if (fridgeWidth && width < minimum.withMiddle) {
      warnings.push("牆面寬度不足以同時放入冰箱預留與基本廚具，系統先移除冰箱預留，請於專業模式另行確認。");
      fridgeWidth = 0;
    }

    let sinkWidth = STRAIGHT_RULES.minimumSinkWidth;
    let stoveWidth = STRAIGHT_RULES.minimumCooktopWidth;
    let storageWidth = width - fridgeWidth - sinkWidth - stoveWidth - leftFiller - rightFiller;

    if (storageWidth < 0 && (leftFiller || rightFiller)) {
      warnings.push("牆面較短，系統先取消左右預設側落板，保留水槽櫃與爐台櫃固定尺寸。");
      leftFiller = 0;
      rightFiller = 0;
      storageWidth = width - fridgeWidth - sinkWidth - stoveWidth;
    }

    if (
      storageWidth < STRAIGHT_RULES.minimumMiddleWidth
      && (leftFiller || rightFiller)
      && width - fridgeWidth - sinkWidth - stoveWidth >= STRAIGHT_RULES.minimumMiddleWidth
    ) {
      warnings.push(`牆面寬度剛好不足以保留 ${STRAIGHT_RULES.minimumMiddleWidth} mm 中間櫃，系統先取消左右預設側落板，避免把中間櫃壓縮成不合理尺寸。`);
      leftFiller = 0;
      rightFiller = 0;
      storageWidth = width - fridgeWidth - sinkWidth - stoveWidth;
    }

    if (storageWidth < 0) {
      errors.push(`牆面寬度 ${width} mm 不足，至少需要 ${minimum.fixedOnly} mm 才能放入 ${STRAIGHT_RULES.minimumSinkWidth} mm 水槽櫃與 ${STRAIGHT_RULES.minimumCooktopWidth} mm 爐台櫃。`);
      return {
        type: "straight",
        walls: [{ width, alignment: "left", cabinets: [] }],
        warnings,
        errors,
        assumptions,
        summary: summarizePlan([{ cabinets: [] }])
      };
    }

    const sinkUpgrade = Math.max(0, STRAIGHT_RULES.preferredSinkWidth - STRAIGHT_RULES.minimumSinkWidth);
    const stoveUpgrade = Math.max(0, STRAIGHT_RULES.preferredCooktopWidth - STRAIGHT_RULES.minimumCooktopWidth);
    const positions = variantPositions(config, variant);
    const centered = positions.sink === "middle" || positions.stove === "middle";
    // 中間設備兩邊都要有可用的檯面。優先保留兩設備間的備餐區和外側收納模組。
    const minimumPrepWidth = STRAIGHT_RULES.minimumMiddleWidth + (centered ? STRAIGHT_RULES.minimumStorageWidth : 0);
    if (storageWidth - minimumPrepWidth >= sinkUpgrade + stoveUpgrade) {
      sinkWidth = STRAIGHT_RULES.preferredSinkWidth;
      stoveWidth = STRAIGHT_RULES.preferredCooktopWidth;
      storageWidth -= sinkUpgrade + stoveUpgrade;
    } else if (storageWidth - minimumPrepWidth >= sinkUpgrade) {
      sinkWidth = STRAIGHT_RULES.preferredSinkWidth;
      storageWidth -= sinkUpgrade;
    } else if (storageWidth - minimumPrepWidth >= stoveUpgrade) {
      stoveWidth = STRAIGHT_RULES.preferredCooktopWidth;
      storageWidth -= stoveUpgrade;
    }

    const rank = { left: 10, middle: 50, right: 90 };
    const core = [
      { rank: rank[positions.sink], item: cabinet("水槽下櫃", sinkWidth, "lower", "sink", "double-door") },
      { rank: rank[positions.stove], item: cabinet("爐台下櫃", stoveWidth, "lower", "stove", "double-door") }
    ];
    const storage = { cabinets: [], remainder: 0 };
    function addStorage(amount, order, name) {
      const group = splitStorageWidth(amount, name, "lower", variant);
      storage.cabinets.push(...group.cabinets);
      storage.remainder += group.remainder;
      group.cabinets.forEach(item => core.push({rank:order, item}));
    }
    if (!centered) {
      addStorage(storageWidth, 50, "備餐抽屜櫃");
    } else if (storageWidth < minimumPrepWidth) {
      errors.push("目前牆寬不足以同時保留中間設備、備餐區及外側收納。請將水槽和爐台分設左右兩側，或調整牆寬。");
      return {type:"straight", walls:[{width,alignment:"left",cabinets:[]}], warnings, errors, assumptions, summary:summarizePlan([])};
    } else {
      // 沿可用檯面取最接近中心的 5 mm 模數。避免為了居中壓縮固定設備與必要備餐區。
      const otherWidth = positions.sink === "middle" ? stoveWidth : sinkWidth;
      const otherOnLeft = positions.sink === "left" || positions.stove === "left";
      const outer = modularFloor(Math.min(storageWidth - STRAIGHT_RULES.minimumMiddleWidth, (storageWidth + otherWidth) / 2));
      addStorage(storageWidth - outer, otherOnLeft ? 30 : 70, "備餐抽屜櫃");
      addStorage(outer, otherOnLeft ? 80 : 20, "側邊抽屜櫃");
    }
    rightFiller += storage.remainder;
    if (fridgeWidth) core.push({ rank: config.fridgePosition === "left" ? 0 : 100, priority: 0, item: cabinet("冰箱預留", fridgeWidth, "lower", "appliance", "appliance", { applianceType: "fridge", hasCountertop: false }) });
    core.sort((a, b) => a.rank - b.rank);

    const lower = [];
    if (leftFiller >= 10) lower.push(edgePanel("左",leftFiller,"lower"));
    lower.push(...core.map((entry) => entry.item));
    if (rightFiller >= 10) lower.push(edgePanel("右",rightFiller,"lower"));

    const upper = [];
    if (config.upperMode !== "none") {
      lower.forEach((item) => {
        if (item.purpose === "filler") {
          if (config.upperMode === "full") upper.push({...item,layer:"upper",hasCountertop:false,hasToeKick:false});
          else upper.push(lLayoutGap("收邊預留", item.width, "upper"));
          return;
        }
        if (item.applianceType === "fridge") {
          upper.push(lLayoutGap("冰箱上方預留", item.width, "upper"));
          return;
        }
        if (item.purpose === "stove") {
          if (config.hoodMode === "follow") upper.push(cabinet("排油煙機吊櫃", item.width, "upper", "hood", "double-door"));
          else upper.push(lLayoutGap("爐台上方預留", item.width, "upper"));
          return;
        }
        if (item.purpose === "sink") {
          const dishDryerGroup = dishDryerUpperCabinetsForSink(item);
          if (dishDryerGroup.length) {
            upper.push(...dishDryerGroup);
          } else if (config.upperMode === "full") {
            upper.push(cabinet("水槽上方收納吊櫃", item.width, "upper", "general", "double-door"));
          } else upper.push(lLayoutGap("水槽上方預留", item.width, "upper"));
          return;
        }
        if (config.upperMode === "partial" && !["sink", "drawer"].includes(item.purpose)) return;
        upper.push(cabinet("標準收納吊櫃", item.width, "upper", "general", "double-door"));
      });
    }

    if (!storage.cabinets.length && storage.remainder > 0) warnings.push(`剩餘 ${storage.remainder} mm 不足以形成標準中間櫃，已併入右側收邊。`);
    if (storage.cabinets.length && storage.remainder > 0) warnings.push(`備餐櫃已依 5 mm 模數等分，剩餘 ${storage.remainder} mm 併入右側收邊。`);
    if (storageWidth < STRAIGHT_RULES.minimumMiddleWidth) warnings.push("牆面空間不足以加入 500 mm 中間櫃，系統保留水槽與爐台固定尺寸並以補板收尾。");
    if (positions.adjusted) warnings.push("兩個設備原本選在同一區，已將爐台移到另一側。");
    if (positions.refinedStorage) warnings.push("已保留設備順序，調整備餐收納的分割方式。");
    const activeMinimum = minimumStraightWidth(Object.assign({}, config, { fridgePosition: fridgeWidth ? config.fridgePosition : "none" }), leftFiller);
    if (width < activeMinimum.withMiddleAndFillers) warnings.push(`牆面短於完整基本配置 ${activeMinimum.withMiddleAndFillers} mm，部分補板或中間櫃會被調整。`);
    const allCabinets = lower.concat(upper);
    const lowerOk = settleLayerWithinWall(allCabinets, "lower", width, warnings);
    const upperOk = settleLayerWithinWall(allCabinets, "upper", width, warnings);
    if (!lowerOk || !upperOk) errors.push(`配置總寬仍超出牆面 ${width} mm，系統已阻止輸出錯誤尺寸，請減少櫃體或調整牆寬。`);
    return {
      type: "straight",
      walls: [{ width, alignment: "left", cabinets: allCabinets }],
      warnings,
      errors,
      assumptions,
      summary: summarizePlan([{ cabinets: allCabinets }])
    };
  }

  function lCornerItem(config, wall, layer) {
    const upper = layer === "upper";
    const depth = upper ? config.upperDepth : config.lowerDepth;
    const finishedDepth = depth + (DIMENSIONS.doorThickness || 20);
    const height = upper
      ? Math.min(config.upperHeight, config.ceilingHeight - config.lowerHeight - (DIMENSIONS.middleGap || 700))
      : config.lowerHeight;
    const common = { depth, height, hasCountertop: !upper, hasToeKick: false };
    // 另一排從桶身邊開始排櫃。盲角櫃本身的門片仍需避開相鄰門厚，兩者分開計算。
    if (wall.role !== config.cornerOwner) {
      return cabinet(upper ? "吊櫃（轉角空櫃）" : "轉角空櫃", depth, layer, "corner-reserve", "open", {
        ...common, isCornerReserve: true, includeInQuote: false, canResize: false, canMove: false
      });
    }
    const doorWidth = 400;
    const hingeWidth = 20;
    const totalWidth = finishedDepth + hingeWidth + doorWidth;
    return cabinet(upper ? "盲角轉角吊櫃" : "盲角轉角下櫃", totalWidth, layer, "blind-corner", "single-door", {
      ...common,
      cornerType: "blindCorner", cornerStandard: "finished-depth", cornerHanding: wall.cornerSide,
      totalWidth, adjacentCabinetDepthRef: finishedDepth, adjacentDoorReferencePanelWidth: 0,
      hingeMountPanelWidth: hingeWidth, frontDoorWidth: doorWidth, hasToeKick: !upper,
      hasCornerShelf: true, cornerShelfCount: 1, showInternalStructure: true,
      priceRuleId: upper ? "upperCabinetBasicPerCm" : "baseCabinetBasicPerCm"
    });
  }

  function lRowBudget(wall, corner, filler, required = 0) {
    const start = corner.lower.width;
    const open = wall.width - start;
    const allowance = Math.min(filler, Math.max(0, open - required));
    const edge = allowance >= 10 ? allowance : 0;
    return { start, end: wall.width - edge, edge };
  }

  function lLayoutGap(name, width, layer, layoutGapKind = "unallocated") {
    return {
      ...cabinet(name, width, layer, "layout-gap", "open"),
      width, layoutGapKind, isLayoutGap: true, includeInQuote: false, hasCountertop: false, hasToeKick: false
    };
  }

  function lStorageModules(width, label, layer, variant) {
    // 常用 L 型模組先排一座標準 600 mm，再按剩餘長度分櫃。其他配置變體仍可選。
    const order = [1, 0, 2];
    const split = splitStorageWidth(Math.floor(width + 1e-6), label, layer, order[variant % order.length]);
    if (split.remainder < 0) split.cabinets[split.cabinets.length - 1].width += split.remainder;
    const rest = width - layerWidth(split.cabinets, layer);
    if (rest > 1e-6) split.cabinets.push(lLayoutGap("未配置區間", rest, layer));
    return split.cabinets;
  }

  function lOpenIntervals(placed, start, end) {
    const intervals = [];
    let cursor = start;
    for (const item of placed.slice().sort((a, b) => a.start - b.start)) {
      if (item.start > cursor) intervals.push({ start: cursor, end: item.start });
      cursor = Math.max(cursor, item.end);
    }
    if (end > cursor) intervals.push({ start: cursor, end });
    return intervals;
  }

  function placeLEquipment(devices, budget, wallWidth) {
    // 沿兩牆都從完成內角向外量 d（mm）。先保護明確指定中心的最小占位，再依可用區間放大設備櫃。
    const placed = [];
    for (const device of devices.filter((item) => item.centerMm != null)) {
      const center = device.reference === "outer" ? wallWidth - device.centerMm : device.centerMm;
      const half = device.minimum / 2;
      const start = center - half;
      const end = center + half;
      if (start < budget.start || end > budget.end) return { error: `${device.label}中心超出可安裝區間` };
      const overlap = placed.find((item) => start < item.end && end > item.start);
      if (overlap) return { error: `${device.label}與${overlap.label}的指定中心造成櫃體重疊` };
      placed.push({ ...device, center, start, end, anchor: "center" });
    }
    for (const device of devices.filter((item) => item.centerMm == null)) {
      const options = lOpenIntervals(placed, budget.start, budget.end)
        .filter((interval) => interval.end - interval.start >= device.minimum);
      // 單獨一面時靠外端。同牆自動排兩件時，將水槽放在內側可用區間，留出中間備餐空間。
      const outer = device.purpose === "stove" || devices.length === 1 || device.wallExplicit;
      const interval = outer ? options[options.length - 1] : options[0];
      if (!interval) return { error: `剩餘空間不足以配置${device.label}` };
      const start = outer ? interval.end - device.minimum : interval.start;
      placed.push({ ...device, start, end: start + device.minimum, anchor: outer ? "outer" : "inner" });
    }
    for (const purpose of ["stove", "sink"]) {
      const item = placed.find((entry) => entry.purpose === purpose);
      if (!item) continue;
      const others = placed.filter((entry) => entry !== item);
      const before = Math.max(budget.start, ...others.filter((entry) => entry.end <= item.start).map((entry) => entry.end));
      const after = Math.min(budget.end, ...others.filter((entry) => entry.start >= item.end).map((entry) => entry.start));
      if (item.anchor === "center") {
        const width = Math.min(item.preferred, Math.floor(2 * Math.min(item.center - before, after - item.center)));
        item.start = item.center - width / 2;
        item.end = item.center + width / 2;
      } else if (item.anchor === "outer") {
        item.start = item.end - Math.min(item.preferred, Math.floor(item.end - before));
      } else {
        item.end = item.start + Math.min(item.preferred, Math.floor(after - item.start));
      }
    }
    return { placed: placed.sort((a, b) => a.start - b.start) };
  }

  function lDeviceRow(wall, corner, config, placed, budget, fridgeWidth, useCornerTransition) {
    // buildLPlan 的設備座標本來就是「從轉角往外」的邏輯座標；只有最後繪圖時
    // 才依 cornerSide 鏡像到牆面 x。這裡不可再次反轉，否則側牆會與轉角重疊。
    const fromCorner = (item) => item.start;
    const toOuter = (item) => item.end;
    const ordered = placed.slice().sort((a, b) => fromCorner(a) - fromCorner(b));
    const lower = [corner.lower];
    const label = wall.role === "main" ? "備餐抽屜櫃" : "側牆收納櫃";
    let start = corner.lower.width;
    for (const item of ordered) {
      const itemStart = fromCorner(item);
      lower.push(...lStorageModules(itemStart - start, label, "lower", config.layoutVariant));
      lower.push(cabinet(`${item.label}下櫃`, item.end - item.start, "lower", item.purpose, "double-door"));
      start = toOuter(item);
    }
    lower.push(...lStorageModules(budget.end - start, label, "lower", config.layoutVariant));
    if (fridgeWidth) lower.push(cabinet("冰箱預留", fridgeWidth, "lower", "appliance", "appliance", { applianceType: "fridge", hasCountertop: false }));
    if (budget.edge) lower.push(edgePanel("外端",budget.edge,"lower"));
    if (!corner.upper) return lower;

    const upper = [corner.upper];
    const devices = ordered.filter((item) => item.purpose === "sink" || config.hoodMode === "follow");
    if (!devices.length && config.upperMode === "partial") return lower.concat(upper);
    const upperLabel = wall.role === "main" ? "主牆收納吊櫃" : "側牆收納吊櫃";
    start = corner.upper.width;
    for (const item of devices) {
      const itemStart = fromCorner(item);
      upper.push(...lStorageModules(itemStart - start, upperLabel, "upper", config.layoutVariant));
      const sink = item.purpose === "sink";
      upper.push(cabinet(sink ? "吊掛式烘碗機" : "排油煙機吊櫃", item.end - item.start, "upper", sink ? "dish-dryer" : "hood", "double-door"));
      start = toOuter(item);
    }
    if (config.upperMode === "full") {
      upper.push(...lStorageModules(budget.end - start, upperLabel, "upper", config.layoutVariant));
      if (!fridgeWidth && budget.edge) upper.push(edgePanel("外端",budget.edge,"upper"));
    }
    return lower.concat(upper);
  }

  function lEquipmentByWall(requested) {
    // 有指定牆面就保留。其餘優先分開兩件設備，再嘗試在同牆的可用空間內配置。
    const stoveWalls = requested.stove ? [requested.stove.wall] : [requested.sink?.wall === "main" ? "side" : "main", requested.sink?.wall === "main" ? "main" : "side"];
    const sinkWalls = requested.sink ? [requested.sink.wall] : [requested.stove?.wall === "side" ? "main" : "side", requested.stove?.wall === "side" ? "side" : "main"];
    return stoveWalls.flatMap((stoveWall) => sinkWalls.map((sinkWall) => ([
      { purpose: "stove", label: "爐台", minimum: STRAIGHT_RULES.minimumCooktopWidth, preferred: STRAIGHT_RULES.preferredCooktopWidth, ...requested.stove, wall: stoveWall, wallExplicit: Boolean(requested.stove) },
      { purpose: "sink", label: "水槽", minimum: STRAIGHT_RULES.minimumSinkWidth, preferred: STRAIGHT_RULES.preferredSinkWidth, ...requested.sink, wall: sinkWall, wallExplicit: Boolean(requested.sink) }
    ])));
  }

  function lBase(input) {
    const config = sanitizeConfig({ ...input, kitchenType: "L" });
    config.ceilingHeight = Math.round(safeNumber(config.ceilingHeight, DEFAULT_CONFIG.ceilingHeight, 2000, 4200));
    config.lowerHeight = Math.round(safeNumber(config.lowerHeight, DIMENSIONS.lowerHeight, 720, 1000));
    config.lowerDepth = Math.round(safeNumber(config.lowerDepth, DIMENSIONS.lowerDepth, 500, 700));
    config.upperHeight = Math.round(safeNumber(config.upperHeight, DIMENSIONS.upperHeight, 400, 1000));
    config.upperDepth = Math.round(safeNumber(config.upperDepth, DIMENSIONS.upperDepth, 280, 450));
    // 以完成尺寸規則重新推導檯面深度，確保 L 型兩面與直線型共用同一個 560/20/580/20/600 邏輯。
    config.counterDepth = counterDepthFor(config.lowerDepth);
    const walls = [
      { role: "main", width: Math.round(safeNumber(config.mainWallWidth, DEFAULT_CONFIG.mainWallWidth, L_RULES.minWallWidth, 12000)), cornerSide: config.turnDirection },
      { role: "side", width: Math.round(safeNumber(config.sideWallWidth, DEFAULT_CONFIG.sideWallWidth, L_RULES.minWallWidth, 8000)), cornerSide: config.turnDirection === "right" ? "left" : "right" }
    ];
    walls.forEach((wall) => { wall.alignment = wall.cornerSide; wall.layoutIndependent = true; wall.cabinets = []; });
    const corners = walls.map((wall) => ({
      lower: lCornerItem(config, wall, "lower"), upper: config.upperMode === "none" ? null : lCornerItem(config, wall, "upper")
    }));
    const requested = config.lEquipmentPositions;
    const errors = invalidLEquipmentPositions(input?.lEquipmentPositions);
    const warnings = [];
    const assumptions = [`盲角櫃設在${config.cornerOwner === "main" ? "主牆" : "側牆"}。兩排從完成內角起算，另一排按桶身深度預留，下櫃 ${config.lowerDepth} mm${config.upperMode === 'none' ? '' : `、吊櫃 ${config.upperDepth} mm`}。`];
    const layout = { type: "L", layoutIndependent: true, turnDirection: config.turnDirection, cornerOwner: config.cornerOwner, walls, warnings, errors, assumptions };
    const fridgeWidths = config.fridgePosition === "none" ? [0] : [600, 0];
    let accepted = null;
    let reason = "";
    if (!errors.length) {
      for (const devices of lEquipmentByWall(requested)) {
        for (const fridgeWidth of fridgeWidths) {
          const candidates = walls.map((wall, index) => {
            const onWall = devices.filter((item) => item.wall === wall.role);
            const requestedWidth = onWall.reduce((sum, item) => sum + item.minimum, 0);
            const refrigerator = wall.role === "main" ? fridgeWidth : 0;
            const filler = edgeFillerWidthFor(config, wall.width);
            // 主牆的極限預設案保留原有的收邊彈性。明確指定中心、側牆預設及冰箱不能侵入保留段。
            const canReduceFiller = wall.role === "main" && !onWall.some((item) => item.wallExplicit);
            const budget = lRowBudget(wall, corners[index], filler, canReduceFiller ? requestedWidth + refrigerator : 0);
            budget.end -= refrigerator;
            const result = placeLEquipment(onWall, budget, wall.width);
            return { ...result, budget, refrigerator, wall };
          });
          const invalid = candidates.find((item) => item.error || item.budget.end < item.budget.start);
          if (!invalid) { accepted = candidates; break; }
          if (!reason) reason = `${invalid.wall.role === "main" ? "主牆" : "側牆"}${invalid.error || "無法容納轉角與必要保留段"}。`;
        }
        if (accepted) break;
      }
      if (!accepted) errors.push(`${reason}請調整牆寬、盲角櫃所在面或設備位置。`);
    }
    const equipmentPlacements = {};
    if (accepted) {
      const useCornerTransition = !requested.sink && !requested.stove && accepted.every(({ placed }) => placed.length === 1);
      accepted.forEach(({ wall, budget, placed, refrigerator }, index) => {
        wall.cabinets = lDeviceRow(wall, corners[index], config, placed, budget, refrigerator, useCornerTransition);
        for (const item of placed) {
          equipmentPlacements[item.purpose] = { wall: wall.role, centerMm: (item.start + item.end) / 2, width: item.end - item.start };
        }
      });
      if (!requested.sink && equipmentPlacements.sink.wall === "main" && equipmentPlacements.stove.wall === "main") {
        warnings.push("側牆扣除轉角及端板後無法容納水槽櫃，已改配置於主牆。");
      }
      if (config.fridgePosition !== "none") {
        if (!accepted[0].refrigerator) warnings.push("主牆在轉角及必要設備之間無法再安排冰箱預留。");
        else if (config.fridgePosition === walls[0].cornerSide) warnings.push("冰箱預留已移至主牆外端，以保留轉角及設備的定位空間。");
      }
    }
    return { ...layout, sinkWall: equipmentPlacements.sink?.wall || requested.sink?.wall || "side", equipmentPlacements, summary: summarizePlan(walls) };
  }

  // 0、1、2 沿用舊版。新方案把種子寫入 layoutVariant，重開或重算同一個方案時不再抽籤。
  // 只切分連續的收納下櫃，總寬、轉角、設備中心與補板都保持原值。
  function varyStorage(plan, seed) {
    if (plan.errors?.length) return plan;
    let state = seed >>> 0;
    const pick = count => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(state / 4294967296 * count);
    };
    let wantPull = seed % 2 === 1;
    let serial = 0;
    const min = STRAIGHT_RULES.minimumStorageWidth;
    const max = STRAIGHT_RULES.preferredStorageMaxWidth;
    function section(total) {
      const result = [];
      // 側拉籃沿用既有模型與窄櫃建議。保留至少一座一般收納櫃，餘數不吞掉。
      const widths = [150, 200, 250].filter(w => total - w >= min);
      const pull = wantPull && widths.length ? widths[pick(widths.length)] : 0;
      let remaining = total - pull;
      const least = Math.ceil(remaining / max);
      const most = Math.max(least, Math.min(least + 1, Math.floor(remaining / 350)));
      const count = seed===100 ? least : least + pick(most - least + 1);
      for (let i = count; i > 0; i--) {
        const low = Math.max(min, remaining - (i-1) * max);
        const high = Math.min(max, remaining - (i-1) * min);
        const width = i === 1 ? remaining : low + pick(1 + Math.floor((high-low)/25)) * 25;
        remaining -= width;
        const style = width < 300 ? "single-door" : seed===100 ? "double-door" : ["two-drawer","three-drawer","two-small-one-large",width >= 500 ? "double-door" : "single-door"][pick(4)];
        const drawer = style.includes("drawer") || style === "two-small-one-large";
        const title = drawer ? "備餐抽屜櫃" : "備餐收納櫃";
        result.push(cabinet(title + " " + (++serial), width, "lower", drawer ? "drawer" : "general", style));
      }
      if (pull) {
        wantPull = false;
        const basket = cabinet("調味品側拉籃",pull,"lower","appliance","single-door",{kModel:"pull"});
        result.splice(pick(result.length+1),0,basket);
      }
      return result;
    }
    for (const wall of plan.walls) {
      const output = [];
      let total = 0;
      function flush() {
        if (total) output.push(...section(total));
        total = 0;
      }
      for (const item of wall.cabinets) {
        // 水槽下方保留管線空間。爐具與櫃面分開處理，變更五金不改水電中心。
        if (item.layer==="lower" && item.purpose==="sink") item.frontStyle="double-door";
        if (item.layer==="lower" && item.purpose==="stove") {
          const kind=seed===100?0:seed===101?1:seed===102?2:pick(3);
          item.frontStyle=["double-door","two-drawer","three-drawer"][kind];
          if(kind===1)item.kModel="twin";
        }
        if (item.layer === "lower" && item.purpose === "drawer") total += item.width;
        else { flush(); output.push(item); }
      }
      flush();
      wall.cabinets = output;
    }
    plan.summary = summarizePlan(plan.walls);
    return plan;
  }

  function buildVariant(builder, input) {
    const variant = Number(input?.layoutVariant);
    if (!Number.isSafeInteger(variant) || variant < 100) return builder(input);
    return varyStorage(builder({...input,layoutVariant:0}),variant);
  }
  function buildStraightPlan(input) { return buildVariant(straightBase,input); }
  function buildLPlan(input) { return buildVariant(lBase,input); }

  function buildPlan(config) {
    return config?.kitchenType === "L" ? buildLPlan(config) : buildStraightPlan(config);
  }

  function summarizePlan(walls) {
    const all = (walls || []).flatMap((wall) => wall.cabinets || []);
    const physical = all.filter((item) => !item.isCornerReserve && !item.isLayoutGap);
    const lower = physical.filter((item) => item.layer === "lower");
    const upper = physical.filter((item) => item.layer === "upper");
    const fillers = all.filter((item) => item.purpose === "filler");
    // 轉角交疊的檯面由實櫃那一排計入一次。
    const countertop = lower.filter((item) => item.purpose !== "filler" && item.applianceType !== "fridge" && item.hasCountertop !== false).reduce((sum, item) => sum + item.width, 0);
    return {
      lowerCount: lower.filter((item) => item.purpose !== "filler").length,
      upperCount: upper.filter((item) => item.purpose !== "filler").length,
      sinkCount: all.filter((item) => item.purpose === "sink").length,
      stoveCount: all.filter((item) => item.purpose === "stove").length,
      fillerCount: fillers.length,
      countertopLength: countertop
    };
  }

  function cabinetList(project) {
    const cabinets = Array.isArray(project?.cabinets) ? project.cabinets.filter((item) => (
      !item.isCornerReserve && !item.isLayoutGap && !["corner-reserve", "layout-gap"].includes(item.usage)
    )) : [];
    return cabinets.map((item, index) => ({
      no: index + 1,
      id: item.id,
      name: item.name || "未命名櫃體",
      type: item.sidePanel==="finished-end" ? "側落板" : item.category || item.type || "cabinet",
      width: safeNumber(item.width, 0, 0, 30000),
      height: safeNumber(item.height, 0, 0, 10000),
      depth: safeNumber(item.depth, 0, 0, 3000),
      quantity: 1,
      material: item.materialId || project?.materialAssignments?.door || "未指定",
      door: item.kModel==="twin"?"雙拉籃":item.kModel==="pull"?"側拉籃":item.sidePanel==="finished-end"?"見光側落板":item.doorStyle || "未指定",
      handle: item.handleStyle || "無把手",
      note: [item.notes,item.innerShelfCount?`櫃內活動層板 ${item.innerShelfCount} 片`:"",item.sidePanel==="finished-end"?
        `側落含門深 ${item.depth+DIMENSIONS.doorThickness} × ${item.runLayer==="upper"?item.height:item.height-DIMENSIONS.counterThickness} mm${item.runLayer==="upper"?"":"（另留 20 mm 修邊）"}`:""].filter(Boolean).join(" · ")
    }));
  }

  // 清單顯示與文字/CSV 匯出共用譯名，原始 JSON 仍保存既有識別碼。
  const doorLabels = {"double-door":"對開門","single-door":"單門","two-drawer":"雙抽屜","three-drawer":"三抽屜","two-small-one-large":"兩小一大抽屜","appliance":"電器面板","open":"開放式","panel":"素面補板"};
  const handleLabels = {"none":"無把手","bevel":"45°斜切把手","c-channel":"內嵌 C 型把手","bar":"G 型／明把手"};
  const label = (labels, value) => labels[value] || value;

  function listToText(list) {
    return [global.MODUDRAFTBrand.display + " 櫃體清單", "", ...list.map((item) => `${item.no}. ${item.name}，${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm，${item.quantity} 座，門片：${label(doorLabels,item.door)}，把手：${label(handleLabels,item.handle)}${item.note ? `，備註：${item.note}` : ""}`)].join("\n");
  }

  const typeLabels = {baseCabinet:"下櫃",wallCabinet:"吊櫃",tallCabinet:"高櫃",filler:"補板",cabinet:"櫃體",wall:"吊櫃",base:"下櫃"};
  function listToCsv(list) {
    const quote = (value) => `"${String(value == null ? "" : value).replace(/"/g, '""')}"`;
    return [
      ["編號", "櫃體名稱", "類型", "寬度 mm", "高度 mm", "深度 mm", "數量", "材質", "門片", "把手", "備註"],
      ...list.map((item) => [item.no, item.name, label(typeLabels,item.type), item.width, item.height, item.depth, item.quantity, global.MODUDRAFTCore.materialById(item.material)?.name || item.material, label(doorLabels,item.door), label(handleLabels,item.handle), item.note])
    ].map((row) => row.map(quote).join(",")).join("\r\n");
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }

  // 兩個入口用同一份角色色號與廚具縮圖，外層各自決定即時套用或確認後套用。
  function mountStylePicker(body,styles,selected,onSelect,wall){
      wall=wall||buildStraightPlan({mainWallWidth:3000}).walls[0];
      body.innerHTML=`
        <div class="style-tools"><strong data-current-style></strong><label>色系 <select data-style-family>
        <option value="">全部（${styles.length}）</option>${Array.from(new Set(styles.map(x=>x.family))).map(f=>`<option>${escapeHtml(f)}</option>`).join("")}</select></label></div>
        <div class="md-kw-style-grid">${styles.map(item=>`<button type="button" class="md-kw-style" data-family="${escapeHtml(item.family)}" data-kw-style="${escapeHtml(item.id)}" data-help-id="style-presets"><img loading="lazy" alt="" src="${global.kitchenDiagram(wall,item.colors)}"><strong>${escapeHtml(item.name)}</strong></button>`).join("")}</div>`;
      body.querySelector("[data-style-family]").onchange=e=>{
        for(const btn of body.querySelectorAll("[data-kw-style]"))btn.hidden=!!e.target.value&&btn.dataset.family!==e.target.value;
      };
      function refresh(){
        for(const btn of body.querySelectorAll("[data-kw-style]")){
          const on=btn.dataset.kwStyle===selected;
          btn.classList.toggle("active",on);
          btn.setAttribute("aria-pressed",on);
          if(on)body.querySelector("[data-current-style]").textContent="已選　"+btn.textContent;
        }
      }
      body.onclick=event=>{
        const id=event.target.closest("[data-kw-style]")?.dataset.kwStyle;
        if(!id)return;
        selected=id;refresh();onSelect(id);
      };
      refresh();
  }

  function mount(options) {
    const adapter = Object.assign({
      enterProfessional: () => {},
      generate: () => {},
      validate: () => [],
      getProject: () => null,
      getPrompt: () => "",
      applyStyle: () => {},
      openProjectCenter: () => {},
      openImport: () => {},
      openExport: () => {},
      openEstimate: () => {},
      openGuide: () => {},
      addPreset: () => false,
      showToast: () => {},
      styles: []
    }, options || {});
    let step = 1;
    let generated = false;
    let latestPlan = null;
    let choices = [], choiceIndex = 0;
    const practice = new URLSearchParams(location.search).get("practice") === "1";
    const lesson = new URLSearchParams(location.search).get("lesson");
    const workflowStorage = () => practice ? sessionStorage : localStorage;
    let config = sanitizeConfig();
    try {
      config = sanitizeConfig(JSON.parse(workflowStorage().getItem(STORAGE_KEY) || "{}"));
      // 快速建立不帶入舊版的冰箱預留或上次抽到的方案。已存工程仍由原始資料還原。
      config.fridgePosition = "none";
      config.styleId = "modern";
      config.layoutVariant = 0;
      workflowStorage().setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (_error) {
      config = sanitizeConfig();
    }

    const overlay = document.createElement("div");
    overlay.className = "md-kw-overlay";
    const flowTitle = practice ? "新手教學" : "快速建立";
    overlay.innerHTML = `<section class="md-kw-panel" role="dialog" aria-modal="true" aria-label="廚具${flowTitle}" data-help-id="beginner-workflow">
      <header class="md-kw-head"><div><h2>${flowTitle}</h2></div><button type="button" data-kw-action="close" aria-label="關閉">×</button></header>
      <nav class="md-kw-progress" aria-label="新手步驟"></nav>
      <main class="md-kw-body"></main>
      <footer class="md-kw-foot"><button type="button" data-kw-action="back">上一步</button><span class="md-kw-save">設定儲存於此瀏覽器</span><button type="button" class="primary" data-kw-action="next">下一步</button></footer>
    </section>`;
    document.body.appendChild(overlay);
    const body = overlay.querySelector(".md-kw-body");
    const progress = overlay.querySelector(".md-kw-progress");
    const backButton = overlay.querySelector('[data-kw-action="back"]');
    const nextButton = overlay.querySelector('[data-kw-action="next"]');

    const libraryOverlay = document.createElement("div");
    libraryOverlay.className = "md-kw-overlay md-kw-library-overlay";
    libraryOverlay.innerHTML = `<section class="md-kw-panel md-kw-library-panel" role="dialog" aria-modal="true" aria-label="標準櫃體庫">
      <header class="md-kw-head"><div><small>MODUDRAFT CABINET LIBRARY</small><h2>標準櫃體庫</h2></div><button type="button" data-kw-library-close aria-label="關閉">×</button></header>
      <main class="md-kw-library-body"></main>
    </section>`;
    document.body.appendChild(libraryOverlay);
    const libraryBody = libraryOverlay.querySelector(".md-kw-library-body");

    function renderLibrary() {
      const groups = [
        { id: "lower", title: "下櫃", note: "含標準收納、抽屜、水槽與爐台櫃。" },
        { id: "upper", title: "吊櫃", note: "含標準吊櫃、排油煙機櫃與開放櫃。" },
        { id: "filler", title: "補板與側封", note: "用於牆邊收尾與見光側處理。" }
      ];
      libraryBody.innerHTML = `${groups.map((group) => {
        const items = STANDARD_CABINETS.filter((item) => group.id === "filler" ? item.purpose === "filler" && item.id !== "filler-top" : item.layer === group.id && item.purpose !== "filler");
        return `<section class="md-kw-library-group"><header><div><b>${group.title}</b><span>${group.note}</span></div><em>${items.length} 種</em></header><div class="md-kw-library-grid">${items.map((item) => `<button type="button" data-kw-preset="${item.id}" data-help-id="${item.purpose === "blind-corner" ? "blind-corner" : "standard-cabinet-library"}"><span>${item.layer === "upper" ? "吊" : item.purpose === "filler" ? "補" : "下"}</span><b>${item.name}</b><small>${item.description ? escapeHtml(item.description) : `寬 ${item.width} × 高 ${item.height} × 深 ${item.depth} mm`}</small><em>加入目前牆面</em></button>`).join("")}</div></section>`;
      }).join("")}<aside class="md-kw-library-note"><b>高櫃提示</b><span>目前高櫃仍可從一般櫃體進階尺寸調整建立；待高櫃檯面與踢腳規則完成後，會再開放一鍵標準高櫃。</span></aside>`;
    }

    function openLibrary() {
      renderLibrary();
      libraryOverlay.classList.add("open");
      document.body.classList.add("md-kw-open");
    }

    function closeLibrary() {
      libraryOverlay.classList.remove("open");
      if (!overlay.classList.contains("open")) document.body.classList.remove("md-kw-open");
    }

    function persist() {
      config = sanitizeConfig(config);
      try { workflowStorage().setItem(STORAGE_KEY, JSON.stringify(config)); } catch (_error) {}
    }

    function fieldValue(name, value) {
      const equipment = /^l(Sink|Stove)(Wall|Reference|Center)$/.exec(name);
      if (equipment) {
        generated = false;
        latestPlan = null;
        const purpose = equipment[1].toLowerCase();
        const field = equipment[2];
        const selected = { ...config.lEquipmentPositions };
        if (field === "Wall" && value === "auto") {
          delete selected[purpose];
        } else if (field === "Wall") {
          selected[purpose] = { reference: "corner", centerMm: null, ...selected[purpose], wall: value };
        } else if (selected[purpose]) {
          const key = field === "Reference" ? "reference" : "centerMm";
          const number = value === "" ? null : inputLengthToMm(value);
          selected[purpose] = { ...selected[purpose], [key]: field === "Reference" ? value : number };
        }
        config.lEquipmentPositions = selected;
        persist();
        return;
      }
      // 瀏覽器先發 input 再發 change。第一次事件就完成交換，再次收到相同值時不重複交換。
      if (config.kitchenType === "straight" && ["sinkPosition","stovePosition"].includes(name)) {
        const other = name === "sinkPosition" ? "stovePosition" : "sinkPosition";
        if (value === config[other] && value !== config[name]) config[other] = config[name];
      }
      const numericFields = new Set(["mainWallWidth", "sideWallWidth", "ceilingHeight", "lowerHeight", "lowerDepth", "upperHeight", "upperDepth", "counterDepth"]);
      const nextValue = numericFields.has(name) ? inputLengthToMm(value) : value;
      if (config[name] !== nextValue) { generated = false; latestPlan = null; }
      config[name] = nextValue;
      if (numericFields.has(name)) config.confirmedDefaultDimensions = false;
      if (["sinkPosition", "stovePosition", "cornerOwner", "turnDirection"].includes(name)) config.layoutVariant = 0;
      persist();
    }

    function validateDimensions() {
      const errors = [];
      if (!Number.isFinite(config.mainWallWidth) || config.mainWallWidth < 1200 || config.mainWallWidth > 12000) errors.push("牆面寬度請輸入 1200–12000 mm。");
      if (config.kitchenType === "L" && (!Number.isFinite(config.sideWallWidth) || config.sideWallWidth < 1200 || config.sideWallWidth > 8000)) errors.push("側牆寬度請輸入 1200–8000 mm。");
      if (!Number.isFinite(config.ceilingHeight) || config.ceilingHeight < 2000 || config.ceilingHeight > 4200) errors.push("天花高度請輸入 2000–4200 mm。");
      // 與工作台套用配置時既有的尺寸上下限一致，避免生成後才默默被截斷。
      for (const [field, label, min, max] of [
        ["lowerHeight", "下櫃高度", 720, 1000],
        ["lowerDepth", "下櫃桶身深度", 500, 700],
        ["upperHeight", "吊櫃高度", 400, 1000],
        ["upperDepth", "吊櫃桶身深度", 280, 450]
      ]) {
        if (!Number.isFinite(config[field]) || config[field] < min || config[field] > max) errors.push(`${label}請輸入 ${min}–${max} mm。`);
      }
      return errors;
    }

    function defaultDimensionFields() {
      const fields = ["mainWallWidth", "ceilingHeight", "lowerHeight", "lowerDepth", "upperHeight", "upperDepth", "counterDepth"];
      if (config.kitchenType === "L") fields.push("sideWallWidth");
      return fields;
    }

    function isUsingDefaultDimensions() {
      return defaultDimensionFields().every((key) => Math.round(Number(config[key]) || 0) === Math.round(Number(DEFAULT_CONFIG[key]) || 0));
    }

    function confirmDefaultDimensionsIfNeeded() {
      if (!isUsingDefaultDimensions() || config.confirmedDefaultDimensions) return true;
      const message = "目前仍使用系統預設尺寸。\n\n若只是先試玩，可以直接使用預設尺寸；若要做你家的廚具，建議先改成現場丈量尺寸。\n\n要先使用預設尺寸繼續嗎？";
      const accepted = window.confirm(message);
      if (accepted) {
        config.confirmedDefaultDimensions = true;
        persist();
      }
      return accepted;
    }

    function renderBeginnerChecks() {
      if (!latestPlan) {
        return [{ level: "warning", message: "尚未產生配置。請回到「生成」步驟，按下「產生基礎配置」。" }];
      }
      const issues = [];
      if (latestPlan.errors?.length) {
        latestPlan.errors.forEach((message) => issues.push({ level: "error", message }));
      } else {
        latestPlan.walls.forEach((wall, index) => {
          const used = Math.round(Math.max(layerWidth(wall.cabinets, "lower"), layerWidth(wall.cabinets, "upper")));
          const name = latestPlan.type === "L" ? `牆 ${index + 1}` : "牆面";
          if (used > wall.width) {
            issues.push({ level: "error", message: `${name}配置 ${used} mm，超出 ${used - wall.width} mm。` });
          } else {
            issues.push({ level: "success", message: `${name}配置 ${used} mm，牆寬 ${wall.width} mm。` });
            if (used < wall.width) issues.push({ level: "success", message: `${name}剩餘 ${wall.width - used} mm。` });
          }
        });
        const lower = (latestPlan.walls?.[0]?.cabinets || []).filter((item) => item.layer === "lower" && !item.isCornerReserve);
        const sinkIndex = lower.findIndex((item) => item.purpose === "sink");
        const stoveIndex = lower.findIndex((item) => item.purpose === "stove");
        if (sinkIndex >= 0 && stoveIndex >= 0) {
          if (Math.abs(sinkIndex - stoveIndex) <= 1) {
            issues.push({ level: "warning", message: "水槽與爐台仍偏近。建議回到設備步驟，保持一左一右，讓中間留下備餐區。" });
          } else {
            issues.push({ level: "success", message: "水槽與爐台已分在左右兩端，中間保留備餐與收納區。" });
          }
        }
      }
      (latestPlan.warnings || []).slice(0, 2).forEach((message) => issues.push({ level: "warning", message }));
      return issues;
    }

    function stepHeader(kicker, title, text) {
      return `<header class="md-kw-step-head"><span>${escapeHtml(kicker)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></header>`;
    }

    function renderStep1() {
      body.innerHTML = `${stepHeader("步驟 1 / 7", "選擇廚房型態", "先選擇最接近現場的型態；目前支援一字型與 L 型廚房。")}
        <div class="md-kw-type-grid">
          <button class="md-kw-choice ${config.kitchenType === "straight" ? "active" : ""}" data-kw-type="straight" data-help-id="kitchen-template"><b>一字型廚房</b><span>單面牆、套房與常見住宅廚房。</span></button>
          <button class="md-kw-choice ${config.kitchenType === "L" ? "active" : ""}" data-kw-type="L" data-help-id="kitchen-template"><b>L 型廚房</b><span>兩面牆轉角配置，增加收納與備餐空間。</span><em>含上下轉角櫃</em></button>
        </div>`;
    }

    function renderStep2() {
      body.innerHTML = `${stepHeader("步驟 2 / 7", "輸入空間尺寸", "請先輸入現場牆寬與天花高度。欄位內有預設值，下一步會再次確認是否要直接沿用。")}
        <div class="md-kw-form-grid">
          <label data-help-id="wall-width">${config.kitchenType === "L" ? "主牆寬度" : "牆面寬度"}<span><input data-kw-field="mainWallWidth" type="number" inputmode="decimal" min="${displayLength(1200)}" max="${displayLength(12000)}" value="${displayLength(config.mainWallWidth)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.mainWallWidth)}</small></label>
          ${config.kitchenType === "L" ? `<label>側牆寬度<span><input data-kw-field="sideWallWidth" type="number" inputmode="decimal" min="${displayLength(1200)}" max="${displayLength(8000)}" value="${displayLength(config.sideWallWidth)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.sideWallWidth)}</small></label><label>側牆接在主牆哪一端<select data-kw-field="turnDirection"><option value="left" ${config.turnDirection === "left" ? "selected" : ""}>面向主牆的左端</option><option value="right" ${config.turnDirection === "right" ? "selected" : ""}>面向主牆的右端</option></select></label><label>盲角櫃所在面<select data-kw-field="cornerOwner"><option value="main" ${config.cornerOwner === "main" ? "selected" : ""}>主牆（牆 1）</option><option value="side" ${config.cornerOwner === "side" ? "selected" : ""}>側牆（牆 2）</option></select></label>` : ""}
          <label>天花高度<span><input data-kw-field="ceilingHeight" type="number" inputmode="decimal" min="${displayLength(2000)}" max="${displayLength(4200)}" value="${displayLength(config.ceilingHeight)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.ceilingHeight)}</small></label>
        </div>
        <details class="md-kw-advanced"><summary>進階尺寸</summary><div class="md-kw-form-grid">
          <label>下櫃高度<span><input data-kw-field="lowerHeight" type="number" inputmode="decimal" value="${displayLength(config.lowerHeight)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.lowerHeight)}</small></label>
          <label>下櫃桶身深度<span><input data-kw-field="lowerDepth" type="number" inputmode="decimal" value="${displayLength(config.lowerDepth)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.lowerDepth)}</small></label>
          <label>吊櫃高度<span><input data-kw-field="upperHeight" type="number" inputmode="decimal" value="${displayLength(config.upperHeight)}"><b>${currentUnitLabel()}</b></span><small>${formatLength(config.upperHeight)}</small></label>
          <label>吊櫃桶身深度<span><input data-kw-field="upperDepth" type="number" inputmode="decimal" value="${displayLength(config.upperDepth)}"><b>${currentUnitLabel()}</b></span><small>桶身 ${formatLength(config.upperDepth)}；含門 ${formatLength(config.upperDepth + (DIMENSIONS.doorThickness || 20))}</small></label>
          <label>檯面深度（自動）<span><input data-kw-field="counterDepth" type="number" inputmode="decimal" value="${displayLength(config.counterDepth)}" disabled><b>${currentUnitLabel()}</b></span><small>下櫃含門 ${formatLength(config.lowerDepth + (DIMENSIONS.doorThickness || 20))} ＋ 外伸 ${formatLength(COUNTER_OVERHANG)} = ${formatLength(config.counterDepth)}</small></label>
        </div></details><p class="md-kw-note">預設尺寸只適合快速試用；實際案件請輸入丈量後的牆寬與天花高度。</p><div class="md-kw-errors" aria-live="polite"></div>`;
    }

    function lEquipmentFields(purpose, advanced = false) {
      const sink = purpose === "sink";
      const label = sink ? "水槽" : "爐台";
      const prefix = sink ? "lSink" : "lStove";
      const position = config.lEquipmentPositions[purpose];
      if (!advanced) {
        return `<label>${label}所在牆<select data-kw-field="${prefix}Wall">
          <option value="auto" ${!position ? "selected" : ""}>自動（優先${sink ? "側牆" : "主牆"}外端）</option>
          <option value="main" ${position?.wall === "main" ? "selected" : ""}>主牆（牆 1）</option>
          <option value="side" ${position?.wall === "side" ? "selected" : ""}>側牆（牆 2）</option>
        </select></label>`;
      }
      const disabled = position ? "" : "disabled";
      return `<label>${label}中心起算端<select data-kw-field="${prefix}Reference" ${disabled}>
        <option value="corner" ${position?.reference !== "outer" ? "selected" : ""}>完成牆內角</option>
        <option value="outer" ${position?.reference === "outer" ? "selected" : ""}>完成牆外端</option>
      </select></label><label>${label}中心距離<span><input data-kw-field="${prefix}Center" type="number" inputmode="decimal"
        min="0" value="${position?.centerMm == null ? "" : displayLength(position.centerMm)}" ${disabled}><b>${currentUnitLabel()}</b></span></label>`;
    }

    function renderStep3() {
      const helpByField = { sinkPosition: "sink-cabinet", stovePosition: "stove-cabinet", upperMode: "wall-cabinet", hoodMode: "wall-cabinet", priority: "auto-layout" };
      const select = (field, label, values) => `<label data-help-id="${helpByField[field] || "beginner-workflow"}">${label}<select data-kw-field="${field}">${values.map(([value, text]) => `<option value="${value}" ${config[field] === value ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
      body.innerHTML = `${stepHeader("步驟 3 / 7", "設定設備與配置重點", "這裡先用預設條件快速建立。若不清楚現場水電位置，可以直接使用預設，之後仍可細修。")}
        <div class="md-kw-form-grid">
          ${config.kitchenType === "L" ? lEquipmentFields("sink") : select("sinkPosition", "水槽位置", [["left","左側"],["middle","中間"],["right","右側"]])}
          ${config.kitchenType === "L" ? lEquipmentFields("stove") : select("stovePosition", "爐台位置", [["left","左側"],["middle","中間"],["right","右側"]])}
          ${select("upperMode", "是否需要吊櫃", [["full","需要"],["none","不需要"],["partial","只在部分區域"]])}
          ${select("hoodMode", "抽油煙機", [["follow","跟隨爐台自動配置"],["none","不配置"]])}
          ${select("priority", "優先方向", [["storage","收納優先"],["prep","備餐空間優先"],["symmetry","外觀對稱優先"]])}
        </div>${config.kitchenType === "L" ? `<details class="md-kw-advanced" ${Object.values(config.lEquipmentPositions).some((item) => item.centerMm != null) ? "open" : ""}>
          <summary>指定設備中心</summary><div class="md-kw-form-grid">${lEquipmentFields("sink", true)}${lEquipmentFields("stove", true)}</div>
          <p class="md-kw-note">先選所在牆。中心距離留空時，自動靠所選牆的外端配置。</p></details>` : ""}
        <p class="md-kw-note">${config.kitchenType === "L" ? "自動配置優先將爐台和水槽分在兩面牆的外端，側牆不足時會改排。上方設備依中心對齊。" : "面向牆面選擇左右。選到另一設備的位置時，兩者會互換。中間位置會依備餐空間調整。"}</p>`;
    }

    function refreshRunPreview() {
      const preview = body.querySelector(".run-preview");
      if (!preview) return;
      const plan = buildStraightPlan(config);
      const line = preview.querySelector("figcaption");
      const image = preview.querySelector("img");
      const problem = plan.errors[0];
      image.hidden = Boolean(problem);
      if (problem) {
        line.textContent = problem;
        return;
      }
      const labels = {sink:"水槽",stove:"爐台",drawer:"備餐區",appliance:"冰箱"};
      const sequence = plan.walls[0].cabinets.filter(c=>c.layer === "lower" && labels[c.purpose])
        .map(c=>c.name.startsWith("側邊") ? "收納" : labels[c.purpose]).filter((v,i,a)=>v!==a[i-1]);
      line.textContent = "由左至右　" + sequence.join(" → ");
      image.src = global.kitchenDiagram(plan.walls[0]);
    }

    function renderSummary(plan) {
      const summary = plan.summary;
      return `<div class="md-kw-summary"><article><b>${summary.lowerCount}</b><span>下櫃</span></article><article><b>${summary.upperCount}</b><span>吊櫃</span></article><article><b>${summary.sinkCount}</b><span>水槽櫃</span></article><article><b>${summary.stoveCount}</b><span>爐台櫃</span></article><article><b>${summary.fillerCount}</b><span>側落與補邊</span></article><article><b>${summary.countertopLength}</b><span>檯面 mm</span></article></div>`;
    }

    function stoveFace(c) {
      return c?.kModel==="twin"?"雙拉籃":label(doorLabels,c?.frontStyle||"double-door");
    }
    function comparison({plan},i) {
      const rows=plan.walls.map(w=>w.cabinets.filter(c=>c.layer==="lower"));
      const items=rows.flat(), stove=items.find(c=>c.purpose==="stove");
      const widths=rows.map(row=>row.filter(c=>["drawer","general","appliance"].includes(c.purpose)).map(c=>c.width).join(" + ")||"—");
      const pull=items.find(c=>c.kModel==="pull");
      const storage=items.some(c=>c.purpose==="drawer")?"含抽屜":items.some(c=>c.purpose==="general"&&c.frontStyle==="double-door")?"對開空櫃":"無抽屜";
      return `<li><button type="button" data-kw-action="choose-plan" data-plan-index="${i}" aria-pressed="${choiceIndex===i}">
        <b>方案${"一二三四五六七八"[i]}</b><span>爐下${stoveFace(stove)} · ${storage}</span>
        <span>${pull?pull.width+" 側拉籃":"無側拉籃"}</span><small>${widths.join(" ／ ")} mm</small></button></li>`;
    }
    function previewLowerRow(wall) {
      const labels = {sink:"水槽",stove:"爐台",general:"收納櫃",drawer:"抽屜櫃","blind-corner":"盲角櫃","corner-reserve":"轉角預留",filler:"補板","layout-gap":"空位"};
      const row = wall.cabinets.filter(c=>c.layer==="lower");
      if (wall.cornerSide==="right") row.reverse();
      const modules = row.map(c=>{
        const name = c.sideTreatment==="finished-end" ? "側落板" : c.purpose==="stove" ? "爐下"+stoveFace(c) : c.kModel==="pull" ? "側拉籃" :
          c.purpose==="drawer" || c.purpose==="general" ? label(doorLabels,c.frontStyle) :
          labels[c.purpose] || c.name;
        const kind = c.kModel==="pull" ? "pull" : c.purpose;
        return `<li data-module="${escapeHtml(kind)}"><span>${escapeHtml(name)}</span><b>${c.width}</b></li>`;
      });
      const heading = wall.role==="main" ? "主牆" : wall.role==="side" ? "側牆" : "下櫃";
      return `<section class="run-modules"><strong>${heading}　${wall.width} mm</strong><ol>${modules.join("")}</ol></section>`;
    }

    function renderStep4() {
      const valid = generated && latestPlan && !latestPlan.errors?.length;
      const messages = arr=>arr?.length ? `<ul>${arr.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "";
      const create = `<button class="md-kw-generate" type="button" data-kw-action="generate" data-help-id="auto-layout">${valid ? "換一種配置" : "產生基礎配置"}</button>`;
      if (!valid) {
        body.innerHTML = `${stepHeader("步驟 4 / 7", "產生廚具配置", "先建立第一個方案，再比較不同櫃寬與收納方式。")}
          ${create}<div class="md-kw-generation">${latestPlan?.errors?.length ? `<h4>目前條件無法配置</h4>${messages(latestPlan.errors)}<button data-kw-action="back-conditions">返回修改條件</button>` : "<p>平面圖、立面圖與 3D 會使用同一份配置。</p>"}</div>`;
        return;
      }
      const hasPull = latestPlan.walls.some(w=>w.cabinets.some(c=>c.kModel==="pull"));
      const badge = hasPull ? "含側拉籃" : "無側拉籃";
      const preview = latestPlan.type==="straight" ? `<img class="option-art" src="${global.kitchenDiagram(latestPlan.walls[0],adapter.styles.find(x=>x.id===config.styleId)?.colors)}" alt="目前一字型配置">` : "";
      body.innerHTML = `<div class="option-review">
        <div class="option-controls">
          <strong aria-live="polite">方案 ${choiceIndex+1} / ${choices.length}　${badge}</strong>
          ${choices.length>1 ? `<div><button type="button" data-kw-action="previous-plan">上一個方案</button>${create}</div>` : ""}
        </div>
        ${choices.length===1 ? "<p>目前沒有其他可用的收納組合。可返回修改尺寸或設備位置。</p>" : ""}
        <div class="option-preview">${preview}<div><small>面向牆面，由左至右，單位 mm</small>
          ${latestPlan.walls.map(previewLowerRow).join("")}</div></div>
        <div class="compare-title">比較方案 <small>選取即可套用 · 右欄為收納櫃寬度${latestPlan.type==="L"?"（主牆／側牆）":""}</small></div>
        <ol class="plan-options" aria-label="比較配置">${choices.map(comparison).join("")}</ol>
        <div class="md-kw-generation">${renderSummary(latestPlan)}
          <div class="md-kw-inline-actions"><button data-kw-action="back-conditions">返回修改條件</button><button data-kw-action="enter-pro">進入專業編輯</button></div>
          ${messages(latestPlan.warnings)}
          <details class="md-kw-advanced"><summary>尺寸與配置依據</summary>${messages(latestPlan.assumptions)}</details>
        </div>
      </div>`;
    }

    function renderStep5() {
      const issues = renderBeginnerChecks();
      const errors = issues.filter((item) => item.level === "error").length;
      const warnings = issues.filter((item) => item.level === "warning").length;
      const rows = issues.length ? issues.map((item) => `<li class="${item.level}"><b>${item.level === "error" ? "需要修正" : item.level === "warning" ? "建議注意" : "正常"}</b><span>${escapeHtml(item.message)}</span></li>`).join("") : `<li class="success"><b>正常</b><span>目前沒有發現尺寸或配置衝突。</span></li>`;
      body.innerHTML = `${stepHeader("步驟 5 / 7", "配置重點檢查", "這裡只列出新手需要先理解的重點；完整工程檢查可進入專業模式查看。")}
        <div class="md-kw-check-summary"><span><b>${errors}</b> 錯誤</span><span><b>${warnings}</b> 警告</span><span><b>${issues.length}</b> 全部</span></div><ul class="md-kw-checks">${rows}</ul>
        <button type="button" class="md-kw-secondary" data-kw-action="open-checks" data-help-id="design-check">開啟完整設計檢查</button>`;
    }

    function renderStep6() {
      body.innerHTML=`${stepHeader("步驟 6 / 7","選擇外觀風格","選取後套用到 3D。縮圖呈現吊櫃、檯面與下櫃，顏色為示意。")}<div data-style-picker></div>`;
      const wall=latestPlan?.type==="straight"?latestPlan.walls[0]:null;
      mountStylePicker(body.querySelector("[data-style-picker]"),adapter.styles,config.styleId,async id=>{
        config.styleId=id;persist();await adapter.applyStyle(id);
      },wall);
    }

    function renderStep7() {
      const project = adapter.getProject();
      const list = cabinetList(project);
      const prompt = adapter.getPrompt(project) || "尚未產生 AI 提示詞。";
      body.innerHTML = `${stepHeader("步驟 7 / 7", "輸出、清單與 AI 提案", "請以工程尺寸與清單為準，AI 提案圖僅供參考。")}
        <div class="md-kw-output-grid">
          <button data-kw-export="floor" data-help-id="export"><b>匯出平面圖</b><span>檢查深度與左右位置</span></button><button data-kw-export="elevation" data-help-id="export"><b>匯出立面圖</b><span>檢查高度與門片</span></button><button data-kw-export="three" data-help-id="export"><b>匯出 3D 圖</b><span>目前相機視角</span></button>
          <button data-kw-action="estimate" data-help-id="estimate"><b>查看粗估價</b><span>櫃身、檯面、設備與人工</span></button><button data-kw-action="project" data-help-id="project-center"><b>專案與材質</b><span>JSON 備份與完整檢查</span></button><button data-kw-action="enter-pro" data-help-id="pro-mode"><b>先進入查看</b><span>打開工作台看平面、立面與 3D</span></button>
        </div>
        <section class="md-kw-list" data-help-id="cabinet-list"><header><div><span>櫃體清單</span><b>${list.length} 項</b></div><div><button data-kw-action="copy-list">複製文字</button><button data-kw-action="csv-list">CSV</button><button data-kw-action="json-list">JSON</button></div></header><div>${list.length ? list.map((item) => `<article><span>${item.no}</span><div><b>${escapeHtml(item.name)}</b><small>${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm</small></div><em>${escapeHtml(label(doorLabels,item.door))}</em></article>`).join("") : "尚未建立櫃體"}</div></section>
        <section class="md-kw-prompt" data-help-id="ai-proposal"><header><b>AI 提案助手</b><button data-kw-action="copy-prompt">複製提示詞</button></header><textarea readonly>${escapeHtml(prompt)}</textarea><p>請將下載的白模或普通材質圖與提示詞一起上傳到 ChatGPT、Gemini 或其他 AI 工具。AI 圖不可取代工程尺寸。</p></section>`;
    }

    function render(preservePosition = false) {
      const scrollTop = preservePosition ? body.scrollTop : 0;
      const expanded = preservePosition ? Array.from(body.querySelectorAll("details"), (details) => details.open) : [];
      progress.innerHTML = Array.from({ length: 7 }, (_, index) => `<button type="button" data-kw-step="${index + 1}" class="${step === index + 1 ? "active" : step > index + 1 ? "done" : ""}"><span>${index + 1}</span><b>${["型態","尺寸","設備","生成","檢查","風格","輸出"][index]}</b></button>`).join("");
      for (const button of progress.children) {
        button.disabled = !generated && Number(button.dataset.kwStep) > step;
        if (button.disabled) button.title = "請先完成目前步驟";
        if (Number(button.dataset.kwStep) === step) button.setAttribute("aria-current", "step");
      }
      if (step === 1) renderStep1();
      if (step === 2) renderStep2();
      if (step === 3) {
        renderStep3();
        if (config.kitchenType === "straight") {
          body.insertAdjacentHTML("beforeend", '<figure class="run-preview"><img alt="一字型設備配置預覽"><figcaption aria-live="polite"></figcaption></figure>');
          refreshRunPreview();
        }
      }
      if (step === 4) renderStep4();
      if (step === 5) renderStep5();
      if (step === 6) renderStep6();
      if (step === 7) renderStep7();
      backButton.disabled = step === 1;
      nextButton.textContent = step === 7 ? "先進入查看" : "下一步";
      nextButton.disabled = step === 4 && !generated;
      if (practice) {
        backButton.textContent = "返回修改";
        overlay.querySelector(".md-kw-save").textContent = "獨立練習案";
      }
      if (practice && step === 4 && generated) {
        nextButton.textContent = "進入專業編輯";
        body.querySelector('[data-kw-action="enter-pro"]')?.remove();
      }
      if (preservePosition) body.querySelectorAll("details").forEach((details, index) => { if (expanded[index]) details.open = true; });
      body.scrollTop = scrollTop;
      overlay.dataset.step = String(step);
      overlay.dataset.generated = String(generated);
      if (practice) {
        const valid = config.kitchenType === "straight" && config.mainWallWidth === 3000 && config.ceilingHeight === 2400;
        overlay.dataset.example = String(valid);
        overlay.dispatchEvent(new CustomEvent("lessonchange"));
      }
    }

    function open(startStep) {
      step = Math.max(1, Math.min(7, Number(startStep) || 1));
      const current=adapter.getStyle?.();
      if(generated&&adapter.styles.some(x=>x.id===current))config.styleId=current;
      overlay.classList.add("open");
      document.documentElement.style.overflow = "hidden";
      render();
      overlay.querySelector("[data-kw-action=close]").focus({preventScroll:true});
    }

    function close() {
      overlay.classList.remove("open");
      if (practice) overlay.dispatchEvent(new CustomEvent("lessonchange"));
      document.documentElement.style.overflow = "";
    }

    function planChoices() {
      const base = buildPlan({...config,layoutVariant:0});
      const result = [{seed:0,plan:base}];
      if (base.errors?.length) return result;
      // 寬度、面板與五金相同就算同一案，不能僅靠名稱或編號當成新配置。
      const signature = plan => JSON.stringify(plan.walls.map(w=>w.cabinets.filter(c=>c.layer==="lower").map(c=>[c.width,c.frontStyle,c.kModel,c.purpose])));
      const seen = new Set([signature(base)]);
      // 首頁固定保留三種有代表性的比較基準，其餘依可用空間變化。
      for(const seed of [100,101,102]){
        const plan=varyStorage(clone(base),seed), key=signature(plan);
        if(!seen.has(key)){seen.add(key);result.push({seed,plan});}
      }
      const pools = [[],[]];
      for (let n=0; n<64 && (pools[0].length<7 || pools[1].length<4); n++) {
        const seed = 104 + 2*Math.floor(Math.random()*1000000000) + (n%2===0?1:0);
        const plan = varyStorage(clone(base),seed);
        const key = signature(plan);
        if (seen.has(key)) continue;
        seen.add(key);
        const pull = plan.walls.some(w=>w.cabinets.some(c=>c.kModel==="pull"));
        pools[Number(pull)].push({seed,plan});
      }
      while (result.length<8 && (pools[0].length || pools[1].length)) {
        const next = 1-result.length%2;
        result.push(pools[next].shift() || pools[1-next].shift());
      }
      return result;
    }

    async function generate(direction = 1) {
      const errors = validateDimensions();
      if (errors.length) {
        adapter.showToast(errors[0], "error");
        step = 2;
        render();
        const box = body.querySelector(".md-kw-errors");
        if (box) box.innerHTML = errors.map((message) => `<p>${escapeHtml(message)}</p>`).join("");
        return;
      }
      if (!generated) choices = planChoices();
      const next = generated ? (choiceIndex + direction + choices.length) % choices.length : 0;
      const candidate = choices[next];
      latestPlan = candidate.plan;
      if (latestPlan.errors?.length) {
        generated = false;
        render();
        adapter.showToast(latestPlan.errors[0], "error");
        return;
      }
      const proposed = {...config, layoutVariant:candidate.seed};
      await adapter.generate(proposed, clone(latestPlan));
      config = proposed;
      choiceIndex = next;
      generated = true;
      persist();
      render();
      const list=body.querySelector(".plan-options"), current=list?.querySelector('[aria-pressed=true]');
      if(current) list.scrollTop=current.offsetTop-(list.clientHeight-current.offsetHeight)/2;
      body.querySelector(direction<0 ? "[data-kw-action=previous-plan]" : "[data-kw-action=generate]")?.focus({preventScroll:true});

    }

    // 鍵盤只能在當前對話框和它的浮動教學間循環，避免聚焦背後的編輯工具。
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Tab" || document.querySelector("dialog[open],.md-help-backdrop.open,.md-suite-backdrop.open,.md-kw-library-overlay.open,.modal.open")) return;
      const start = document.getElementById("startOverlay");
      const root = overlay.classList.contains("open") ? overlay : start?.offsetWidth ? start : null;
      if (!root) return;
      const controls = [...root.querySelectorAll("button,input,select,textarea,summary,a[href]"), ...document.querySelectorAll("#practiceLesson button,#practiceLesson a")].filter(x => !x.disabled && x.getClientRects().length);
      if (!controls.length) return;
      const current = controls.indexOf(document.activeElement);
      if (current < 0 || current === (event.shiftKey ? 0 : controls.length - 1)) {
        event.preventDefault();
        controls[event.shiftKey ? controls.length - 1 : 0].focus();
      }
    });
    overlay.addEventListener("input", (event) => {
      const field = event.target.dataset.kwField;
      if (field) fieldValue(field, event.target.value);
    });
    overlay.addEventListener("change", (event) => {
      const field = event.target.dataset.kwField;
      if (field) {
        fieldValue(field, event.target.value);
        if (field === "sinkPosition" || field === "stovePosition") {
          for (const key of ["sinkPosition","stovePosition"]) body.querySelector('[data-kw-field="'+key+'"]').value = config[key];
          refreshRunPreview();
        } else render(true);
      }
    });
    overlay.addEventListener("click", async (event) => {
      const type = event.target.closest("[data-kw-type]")?.dataset.kwType;
      if (type) { config.kitchenType = type; generated = false; latestPlan = null; persist(); render(); return; }
      const targetStep = event.target.closest("[data-kw-step]")?.dataset.kwStep;
      if (targetStep && (Number(targetStep) <= step || generated)) { step = Number(targetStep); render(); return; }
      const exportView = event.target.closest("[data-kw-export]")?.dataset.kwExport;
      if (exportView) { close(); adapter.openExport(exportView); return; }
      const action = event.target.closest("[data-kw-action]")?.dataset.kwAction;
      if (!action) return;
      if (action === "close") {
        close();
        if (!adapter.getProject()?.walls?.length && !practice) {
          const start = document.getElementById("startOverlay");
          start.style.display = "";
          start.removeAttribute("aria-hidden");
          start.querySelector("#startBeginnerBtn").focus();
        }
      }
      if (action === "back") { step = Math.max(1, step - 1); render(); }
      if (action === "next") {
        if (step === 3 && config.kitchenType === "straight" && buildStraightPlan(config).errors.length) {
          body.querySelector(".run-preview")?.scrollIntoView({block:"nearest"});
          return;
        }
        if (step === 2) {
          const errors = validateDimensions();
          const box = body.querySelector(".md-kw-errors");
          if (errors.length) { if (box) box.innerHTML = errors.map((message) => `<p>${escapeHtml(message)}</p>`).join(""); return; }
          if (!confirmDefaultDimensionsIfNeeded()) return;
        }
        if ((practice && generated && step === 4) || step === 7) { close(); adapter.enterProfessional({ preserve: true }); return; }
        step = Math.min(7, step + 1); render();
      }
      if (["generate","previous-plan","choose-plan"].includes(action) && !overlay.hasAttribute("aria-busy")) {
        overlay.setAttribute("aria-busy", "true");
        try { await generate(action==="choose-plan" ? Number(event.target.closest("[data-plan-index]").dataset.planIndex)-choiceIndex : action === "previous-plan" ? -1 : 1); }
        catch (error) {
          const box = body.querySelector(".md-kw-generation");
          if (box) box.textContent = "建立失敗，請返回檢查尺寸後重試。" + error.message;
        } finally { overlay.removeAttribute("aria-busy"); }
      }
      if (action === "back-conditions") { step = 2; render(); }
      if (action === "enter-pro") { close(); adapter.enterProfessional({ preserve: true }); }
      if (action === "open-checks") { close(); adapter.openProjectCenter("checks"); }
      if (action === "estimate") { close(); adapter.openEstimate(); }
      if (action === "project") { close(); adapter.openProjectCenter("project"); }
      const project = adapter.getProject();
      const list = cabinetList(project);
      if (action === "copy-list") { await copyText(listToText(list)); adapter.showToast("櫃體清單已複製"); }
      if (action === "csv-list") download(global.MODUDRAFTBrand.filePrefix + "-櫃體清單.csv", `\ufeff${listToCsv(list)}`, "text/csv;charset=utf-8");
      if (action === "json-list") download(global.MODUDRAFTBrand.filePrefix + "-櫃體清單.json", JSON.stringify({ projectId: project?.id || "", cabinets: list }, null, 2), "application/json;charset=utf-8");
      if (action === "copy-prompt") { await copyText(adapter.getPrompt(project)); adapter.showToast("AI 提案提示詞已複製"); }
    });

    libraryOverlay.addEventListener("click", (event) => {
      if (event.target === libraryOverlay || event.target.closest("[data-kw-library-close]")) {
        closeLibrary();
        return;
      }
      const presetId = event.target.closest("[data-kw-preset]")?.dataset.kwPreset;
      if (!presetId) return;
      const preset = STANDARD_CABINETS.find((item) => item.id === presetId);
      if (!preset) return;
      const added = adapter.addPreset(clone(preset));
      if (added !== false) {
        adapter.showToast(`已加入${preset.name}`);
        renderLibrary();
      }
    });

    function bindStartScreen() {
      const start = document.getElementById("startOverlay");
      if (!start) return;
      const hideStartScreen = () => {
        start.style.display = "none";
        start.setAttribute("aria-hidden", "true");
      };
      start.querySelector("#startBeginnerBtn")?.addEventListener("click", () => {
        const dismiss = start.querySelector("#dismissStartChoice")?.checked;
        try { workflowStorage().setItem(START_MODE_KEY, "beginner"); workflowStorage().setItem(START_DISMISSED_KEY, String(Boolean(dismiss))); } catch (_error) {}
        hideStartScreen();
        open(1);
      });
      start.querySelector("#startTemplateBtn")?.addEventListener("click", () => {
        const url = new URL(location.href);
        url.search = "?practice=1";
        url.hash = "";
        window.open(url.href, "_blank", "noopener");
      });
      start.querySelector("#startImportBtn")?.addEventListener("click", () => adapter.openImport());
      start.querySelector("#startGuideBtn")?.addEventListener("click", () => adapter.openGuide());
      let dismissed = false;
      let lastMode = "pro";
      try { dismissed = workflowStorage().getItem(START_DISMISSED_KEY) === "true"; lastMode = workflowStorage().getItem(START_MODE_KEY) || "pro"; } catch (_error) {}
      if (!practice && dismissed && lastMode === "beginner" && start.style.display !== "none" && !new URLSearchParams(location.search).get("project") && !location.hash.includes("project=")) {
        hideStartScreen();
        open(1);
      }
    }

    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        overlay.querySelector('[data-kw-action="close"]').click();
      }
    });
    bindStartScreen();
    if (practice && document.getElementById("startOverlay").style.display !== "none") {
      config = sanitizeConfig({ kitchenType: lesson === "l" ? "L" : "straight", mainWallWidth: lesson === "l" ? 2700 : 3000, ceilingHeight: 2400 });
      const start = document.getElementById("startOverlay");
      start.style.display = "none";
      start.setAttribute("aria-hidden", "true");
      open(2);
    }
    return {
      open,
      close,
      openLibrary,
      closeLibrary,
      buildPlan,
      getConfig: () => clone(config),
      cabinetList: () => cabinetList(adapter.getProject()),
      standardCabinets: STANDARD_CABINETS,
      refresh: () => {
        if (overlay.classList.contains("open")) render();
      }
    };
  }

  global.MODUDRAFTKitchenWorkflow = Object.freeze({ mount, mountStylePicker, counterDepthFor, buildPlan, buildStraightPlan, buildLPlan, sanitizeLEquipmentPositions, summarizePlan, cabinetList, listToText, listToCsv, STANDARD_CABINETS, DEFAULT_CONFIG, KITCHEN_RULES: CORE_RULES });
})(window);
