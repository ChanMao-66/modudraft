(function (global) {
  "use strict";

  const DEFAULT_COLOR = "#46514d";
  const WITNESS_COLOR = "#909b95";
  const CLEARANCE = 4;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(value, Math.max(min, max)));
  }

  function intersects(a, b) {
    return a.x < b.x + b.width + CLEARANCE && a.x + a.width + CLEARANCE > b.x
      && a.y < b.y + b.height + CLEARANCE && a.y + a.height + CLEARANCE > b.y;
  }

  // 呼叫者提供 CSS 像素範圍，已將毫米乘上圖面比例。每次重繪都重新計算，讓縮放後的引線和點擊區回到同一組座標。
  function createLayout(context, { x = 0, y = 0, width, height }) {
    const occupied = [];
    const viewport = { x, y, width, height };

    // 先試標籤的正中，再沿尺寸線移位或換一列。遇到鄰近的短補板時保留實際端點，只移動文字。
    function choosePosition(horizontal, center, axis, boxWidth, boxHeight, direction) {
      const halfAxis = (horizontal ? boxHeight : boxWidth) / 2;
      const step = halfAxis * 2 + CLEARANCE;
      const parallel = (horizontal ? boxWidth : boxHeight) + CLEARANCE;
      for (let row = 0; row < 9; row += 1) {
        const offset = direction * (halfAxis + 5 + row * step);
        for (const shift of [0, -parallel / 2, parallel / 2, -parallel, parallel]) {
          const expectedX = horizontal ? center + shift : axis + offset;
          const expectedY = horizontal ? axis + offset : center + shift;
          const box = {
            x: clamp(expectedX - boxWidth / 2, viewport.x, viewport.x + viewport.width - boxWidth),
            y: clamp(expectedY - boxHeight / 2, viewport.y, viewport.y + viewport.height - boxHeight),
            width: boxWidth,
            height: boxHeight
          };
          if (!occupied.some((other) => intersects(box, other))) return box;
        }
      }
      return null; // 極密的尺寸仍保留線與端點，避免讓無處可排的文字覆蓋其他可讀尺寸。
    }

    function strokeSegment(x1, y1, x2, y2) {
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    }

    function drawDimension(horizontal, start, end, axis, fromStart, fromEnd, options) {
      if (![start, end, axis].every(Number.isFinite) || Math.abs(end - start) < 0.01) return null;
      const { color = DEFAULT_COLOR, label, highlighted = false, fontSize = 12, textSide } = options;
      const text = String(label ?? "");
      const line = horizontal
        ? { x: Math.min(start, end) - 4, y: axis - 4, width: Math.abs(end - start) + 8, height: 8 }
        : { x: axis - 4, y: Math.min(start, end) - 4, width: 8, height: Math.abs(end - start) + 8 };
      const point = (p, q) => horizontal ? [p, q] : [q, p];
      const direction = horizontal ? (textSide === "below" ? 1 : -1) : (textSide === "right" ? 1 : -1);
      context.save();
      context.setLineDash([]);
      context.lineWidth = 0.8;
      context.strokeStyle = WITNESS_COLOR;
      [[start, fromStart], [end, fromEnd]].forEach(([along, from]) => {
        if (!Number.isFinite(from) || from === axis) return;
        const sign = Math.sign(axis - from);
        const origin = from + sign * Math.min(2, Math.abs(axis - from) / 2);
        strokeSegment(...point(along, origin), ...point(along, axis + sign * 3));
      });

      context.strokeStyle = color;
      context.lineWidth = highlighted ? 1.5 : 1;
      strokeSegment(...point(start, axis), ...point(end, axis));
      [start, end].forEach((p) => {
        const [tickX, tickY] = point(p, axis);
        strokeSegment(tickX - 3, tickY + 3, tickX + 3, tickY - 3);
      });

      context.font = `${highlighted ? 750 : 600} ${fontSize}px Noto Sans TC, sans-serif`;
      const textLength = Math.ceil(context.measureText(text).width) + 7;
      const textHeight = fontSize + 5;
      const alongCenter = (start + end) / 2;
      const box = text && choosePosition(
        horizontal, alongCenter, axis, horizontal ? textLength : textHeight,
        horizontal ? textHeight : textLength, direction
      );
      if (!box) {
        context.restore();
        return null;
      }
      occupied.push(box);
      const labelX = box.x + box.width / 2;
      const labelY = box.y + box.height / 2;
      if (Math.abs(end - start) < textLength || Math.abs((horizontal ? labelX : labelY) - alongCenter) > 3
        || Math.abs((horizontal ? labelY : labelX) - axis) > textHeight / 2 + 6) {
        const leadX = horizontal ? labelX : labelX - direction * box.width / 2;
        const leadY = horizontal ? labelY - direction * box.height / 2 : labelY;
        context.strokeStyle = color;
        context.lineWidth = 0.65;
        strokeSegment(...point(alongCenter, axis), leadX, leadY);
      }

      context.fillStyle = highlighted ? "#fff5df" : "#fbf8f0";
      context.fillRect(box.x, box.y, box.width, box.height);
      context.translate(labelX, labelY);
      if (!horizontal) context.rotate(-Math.PI / 2);
      context.fillStyle = color;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, 0, 0);
      context.restore();

      const hitX = Math.min(line.x, box.x);
      const hitY = Math.min(line.y, box.y);
      return {
        x: hitX, y: hitY,
        width: Math.max(line.x + line.width, box.x + box.width) - hitX,
        height: Math.max(line.y + line.height, box.y + box.height) - hitY,
        labelX: box.x, labelY: box.y, labelWidth: box.width, labelHeight: box.height
      };
    }

    return {
      horizontal(options) {
        const { x1, x2, y, fromY1, fromY2 } = options;
        return drawDimension(true, x1, x2, y, fromY1, fromY2, options);
      },
      vertical(options) {
        const { x, y1, y2, fromX1, fromX2 } = options;
        return drawDimension(false, y1, y2, x, fromX1, fromX2, options);
      }
    };
  }

  global.MODUDRAFTDimensions = Object.freeze({ createLayout });
})(window);
