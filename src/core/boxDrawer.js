/**
 * Box drawer divider generator (core).
 * Produces STL from parametric input: box with optional external walls and dividers in X/Y.
 */

import modeling from "@jscad/modeling";
import { serialize } from "@jscad/stl-serializer";

const { primitives, booleans, transforms } = modeling;

const { cuboid } = primitives;
const { union } = booleans;
const { translate } = transforms;

function toFiniteNumber(value, label) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error(`${label} must be a finite number.`);
  }
  return num;
}

function toBool(value) {
  return Boolean(value);
}

/**
 * @param {object} params - Divider parameters from JSON or form
 * @param {{ name?: string }} [options]
 * @returns {{ stl: string, meta: object }}
 */
export function generate(params, options = {}) {
  const name = options.name || "box_drawer_divider";

  const boxWidth = toFiniteNumber(params.boxWidth ?? 200, "boxWidth");
  const boxDepth = toFiniteNumber(params.boxDepth ?? 100, "boxDepth");
  const boxHeight = toFiniteNumber(params.boxHeight ?? 50, "boxHeight");
  const fallbackT = Number(params.wallThickness);
  const bottomThickness = toFiniteNumber(
    params.bottomThickness ?? (Number.isFinite(fallbackT) ? fallbackT : 3),
    "bottomThickness"
  );
  const outerWallThickness = toFiniteNumber(
    params.outerWallThickness ?? (Number.isFinite(fallbackT) ? fallbackT : 3),
    "outerWallThickness"
  );
  const dividerThickness = toFiniteNumber(
    params.dividerThickness ?? (Number.isFinite(fallbackT) ? fallbackT : 3),
    "dividerThickness"
  );
  const dividerCountX = Math.max(0, Math.floor(Number(params.dividerCountX) ?? 0));
  const dividerCountY = Math.max(0, Math.floor(Number(params.dividerCountY) ?? 0));

  const walls = {
    left: toBool(params.walls?.left ?? false),
    right: toBool(params.walls?.right ?? false),
    front: toBool(params.walls?.front ?? false),
    back: toBool(params.walls?.back ?? false)
  };

  const bottom = toBool(params.bottom !== false);

  if (boxWidth <= 0 || boxDepth <= 0 || boxHeight <= 0) {
    throw new Error("boxWidth, boxDepth, and boxHeight must be greater than 0.");
  }
  if (bottomThickness <= 0 || outerWallThickness <= 0 || dividerThickness <= 0) {
    throw new Error("bottomThickness, outerWallThickness, and dividerThickness must be greater than 0.");
  }

  const innerWidth = boxWidth - (walls.left ? outerWallThickness : 0) - (walls.right ? outerWallThickness : 0);
  const innerDepth = boxDepth - (walls.front ? outerWallThickness : 0) - (walls.back ? outerWallThickness : 0);

  if (innerWidth <= 0 || innerDepth <= 0) {
    throw new Error("Inner space would be non-positive: too many walls or dimensions too small.");
  }

  const parts = [];

  const cx = 0;
  const cy = 0;
  const halfW = boxWidth / 2;
  const halfD = boxDepth / 2;

  if (bottom) {
    parts.push(
      translate(
        [cx, cy, bottomThickness / 2],
        cuboid({ size: [boxWidth, boxDepth, bottomThickness] })
      )
    );
  }

  const wallZ = bottomThickness + boxHeight / 2;

  if (walls.left) {
    parts.push(
      translate(
        [-halfW + outerWallThickness / 2, cy, wallZ],
        cuboid({ size: [outerWallThickness, boxDepth, boxHeight] })
      )
    );
  }
  if (walls.right) {
    parts.push(
      translate(
        [halfW - outerWallThickness / 2, cy, wallZ],
        cuboid({ size: [outerWallThickness, boxDepth, boxHeight] })
      )
    );
  }
  if (walls.front) {
    parts.push(
      translate(
        [cx, halfD - outerWallThickness / 2, wallZ],
        cuboid({ size: [boxWidth, outerWallThickness, boxHeight] })
      )
    );
  }
  if (walls.back) {
    parts.push(
      translate(
        [cx, -halfD + outerWallThickness / 2, wallZ],
        cuboid({ size: [boxWidth, outerWallThickness, boxHeight] })
      )
    );
  }

  const innerLeft = -halfW + (walls.left ? outerWallThickness : 0);
  const innerBack = -halfD + (walls.back ? outerWallThickness : 0);
  const divZ = bottomThickness + boxHeight / 2;

  for (let i = 1; i <= dividerCountX; i++) {
    const centerX = innerLeft + (innerWidth / (dividerCountX + 1)) * i;
    parts.push(
      translate(
        [centerX, cy, divZ],
        cuboid({
          size: [dividerThickness, innerDepth, boxHeight]
        })
      )
    );
  }

  for (let j = 1; j <= dividerCountY; j++) {
    const centerY = innerBack + (innerDepth / (dividerCountY + 1)) * j;
    parts.push(
      translate(
        [cx, centerY, divZ],
        cuboid({
          size: [innerWidth, dividerThickness, boxHeight]
        })
      )
    );
  }

  const geometry = parts.length === 1 ? parts[0] : union(...parts);
  if (parts.length === 0) {
    throw new Error("Enable at least one of: bottom (base plate), walls, or dividers.");
  }
  const rawData = serialize({ binary: false }, geometry);
  // Serializer returns [string] for ASCII; binary returns array of bytes
  const stl =
    typeof rawData === "string"
      ? rawData
      : Array.isArray(rawData) && rawData.length > 0 && typeof rawData[0] === "string"
        ? rawData[0]
        : Buffer.from(rawData).toString("utf8");

  return {
    stl,
    meta: {
      boxWidth,
      boxDepth,
      boxHeight,
      bottomThickness,
      outerWallThickness,
      dividerThickness,
      dividerCountX,
      dividerCountY,
      walls,
      innerWidth,
      innerDepth,
      bottom,
      name
    }
  };
}
