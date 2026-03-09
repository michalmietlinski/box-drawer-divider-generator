function toFiniteNumber(raw, label) {
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function setStatus(message, isError = false) {
  const body = document.querySelector("#status .status-body");
  if (!body) return;
  body.textContent = String(message);
  body.style.color = isError ? "crimson" : "";
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Cuboid centered at (cx, cy, cz), size (w, d, h). Returns 12 triangles (2 per face). */
function cuboidTriangles(w, d, h, cx, cy, cz) {
  const hw = w / 2, hd = d / 2, hh = h / 2;
  const x0 = cx - hw, x1 = cx + hw, y0 = cy - hd, y1 = cy + hd, z0 = cz - hh, z1 = cz + hh;
  const v = {
    "000": [x0, y0, z0], "100": [x1, y0, z0], "010": [x0, y1, z0], "110": [x1, y1, z0],
    "001": [x0, y0, z1], "101": [x1, y0, z1], "011": [x0, y1, z1], "111": [x1, y1, z1]
  };
  const tri = (a, b, c) => [v[a], v[b], v[c]];
  return [
    tri("000", "100", "110"), tri("000", "110", "010"),
    tri("001", "011", "111"), tri("001", "111", "101"),
    tri("000", "010", "011"), tri("000", "011", "001"),
    tri("100", "101", "111"), tri("100", "111", "110"),
    tri("000", "001", "101"), tri("000", "101", "100"),
    tri("010", "110", "111"), tri("010", "111", "011")
  ];
}

function triNormal([a, b, c]) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function trianglesToAsciiStl(triangles, solidName) {
  let out = `solid ${solidName}\n`;
  for (const tri of triangles) {
    const n = triNormal(tri);
    out += `  facet normal ${n[0]} ${n[1]} ${n[2]}\n    outer loop\n`;
    for (const p of tri) out += `      vertex ${p[0]} ${p[1]} ${p[2]}\n`;
    out += `    endloop\n  endfacet\n`;
  }
  out += `endsolid ${solidName}\n`;
  return out;
}

function collectParamsFromForm(form) {
  const boxWidth = toFiniteNumber(form.boxWidth.value, "Box width");
  const boxDepth = toFiniteNumber(form.boxDepth.value, "Box depth");
  const boxHeight = toFiniteNumber(form.boxHeight.value, "Box height");
  const bottomThickness = toFiniteNumber(form.bottomThickness?.value ?? 3, "Bottom thickness");
  const outerWallThickness = toFiniteNumber(form.outerWallThickness?.value ?? 3, "Outer wall thickness");
  const dividerThickness = toFiniteNumber(form.dividerThickness?.value ?? 2, "Divider thickness");
  const dividerCountX = Math.max(0, Math.floor(toFiniteNumber(form.dividerCountX.value, "Dividers X")));
  const dividerCountY = Math.max(0, Math.floor(toFiniteNumber(form.dividerCountY.value, "Dividers Y")));
  const walls = {
    left: Boolean(form.wallLeft?.checked),
    right: Boolean(form.wallRight?.checked),
    front: Boolean(form.wallFront?.checked),
    back: Boolean(form.wallBack?.checked)
  };
  const bottom = Boolean(form.bottom?.checked);
  if (boxWidth <= 0 || boxDepth <= 0 || boxHeight <= 0) {
    throw new Error("Box dimensions must be greater than 0.");
  }
  if (bottomThickness <= 0 || outerWallThickness <= 0 || dividerThickness <= 0) {
    throw new Error("Bottom, outer wall, and divider thickness must be greater than 0.");
  }
  const innerWidth = boxWidth - (walls.left ? outerWallThickness : 0) - (walls.right ? outerWallThickness : 0);
  const innerDepth = boxDepth - (walls.front ? outerWallThickness : 0) - (walls.back ? outerWallThickness : 0);
  if (innerWidth <= 0 || innerDepth <= 0) {
    throw new Error("Inner space would be non-positive: reduce walls or increase dimensions.");
  }
  return {
    boxWidth, boxDepth, boxHeight,
    bottomThickness, outerWallThickness, dividerThickness,
    dividerCountX, dividerCountY, walls, bottom, innerWidth, innerDepth
  };
}

function buildBoxDrawerStl(params) {
  const all = [];
  const halfW = params.boxWidth / 2, halfD = params.boxDepth / 2;
  const cx = 0, cy = 0;
  const botT = params.bottomThickness;
  const outT = params.outerWallThickness;
  const divT = params.dividerThickness;
  const wallZ = botT + params.boxHeight / 2;

  if (params.bottom) {
    all.push(...cuboidTriangles(params.boxWidth, params.boxDepth, botT, cx, cy, botT / 2));
  }

  if (params.walls.left) {
    all.push(...cuboidTriangles(outT, params.boxDepth, params.boxHeight, -halfW + outT / 2, cy, wallZ));
  }
  if (params.walls.right) {
    all.push(...cuboidTriangles(outT, params.boxDepth, params.boxHeight, halfW - outT / 2, cy, wallZ));
  }
  if (params.walls.front) {
    all.push(...cuboidTriangles(params.boxWidth, outT, params.boxHeight, cx, halfD - outT / 2, wallZ));
  }
  if (params.walls.back) {
    all.push(...cuboidTriangles(params.boxWidth, outT, params.boxHeight, cx, -halfD + outT / 2, wallZ));
  }

  const innerLeft = -halfW + (params.walls.left ? outT : 0);
  const innerBack = -halfD + (params.walls.back ? outT : 0);
  const divZ = wallZ;

  for (let i = 1; i <= params.dividerCountX; i++) {
    const centerX = innerLeft + (params.innerWidth / (params.dividerCountX + 1)) * i;
    all.push(...cuboidTriangles(divT, params.innerDepth, params.boxHeight, centerX, cy, divZ));
  }
  for (let j = 1; j <= params.dividerCountY; j++) {
    const centerY = innerBack + (params.innerDepth / (params.dividerCountY + 1)) * j;
    all.push(...cuboidTriangles(params.innerWidth, divT, params.boxHeight, cx, centerY, divZ));
  }

  if (all.length === 0) {
    throw new Error("Enable at least one of: bottom (base plate), walls, or dividers.");
  }

  return trianglesToAsciiStl(all, "box_drawer_divider");
}

function handleSubmit(event) {
  event.preventDefault();
  try {
    const form = event.target;
    const params = collectParamsFromForm(form);
    const stl = buildBoxDrawerStl(params);
    const filename = `divider_${params.boxWidth}x${params.boxDepth}_${params.dividerCountX}x${params.dividerCountY}.stl`;
    downloadTextFile(filename, stl);
    setStatus(
      `Downloaded: ${filename}\n\n` +
      `Box: ${params.boxWidth}×${params.boxDepth}×${params.boxHeight} mm\n` +
      `Bottom: ${params.bottomThickness} mm, outer walls: ${params.outerWallThickness} mm, dividers: ${params.dividerThickness} mm\n` +
      `Dividers: ${params.dividerCountX}×${params.dividerCountY}, walls: L=${params.walls.left} R=${params.walls.right} F=${params.walls.front} B=${params.walls.back}, bottom=${params.bottom}`,
      false
    );
  } catch (error) {
    setStatus(error.message || String(error), true);
  }
}

function main() {
  const form = document.getElementById("generator-form");
  if (!form) return;
  form.addEventListener("submit", handleSubmit);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}
