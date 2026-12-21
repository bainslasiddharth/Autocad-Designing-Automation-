/**
 * Side Shutter Material-Separated DXF Block Generator
 * ---------------------------------------------------------------------------
 * Builds an AutoCAD R2010 (AC1024) DXF where every physical material of the
 * I-Girder Side Shutter is authored in its own reusable native BLOCK:
 *   1. SHUTTER_4MM_SHEET             (4 mm bent contact face sheet, 2 INSERTs)
 *   2. SHUTTER_OUTER_FLAT_65X8       (65x8 contoured outer flat w/ 28x18 mm slots, 2 INSERTs)
 *   3. SHUTTER_TOP_BOTTOM_FLAT_65X8  (65x8 top & bottom end cap flats, 4 INSERTs)
 *   4. SHUTTER_HORIZ_STIFF_FLAT_65X6 (65x6 horizontal stiffener flats, 8 INSERTs)
 *   5. SHUTTER_CLEAT_ANGLE_65X65X6   (65x65x6 tie-zone angle cleats, 4 INSERTs)
 *
 * Works in Node.js CLI (`node side_shutter_blocks.js`) and Browser (`window.SideShutterBlocks`).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SideShutterBlocks = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_SIDE_SHUTTER_SPEC = {
    // Reference girder profile measured from the uploaded side shutter drawing:
    // BT=900, WT=275, BB=650, TT=150, TH=100, VW=1150, BH=150, TB=250 => H=1800
    girder: {
      BT: 900,
      BB: 650,
      WT: 275,
      TT: 150,
      TH: 100,
      VW: 1150,
      BH: 150,
      TB: 250,
    },
    sheetThickness: 4,
    flatDepth: 65,
    outerFlatThickness: 8,
    endFlatThickness: 8,
    stiffFlatThickness: 6,
    slotLength: 28,
    slotWidth: 18,
    // Tie-zone elevations from soffit (539 / 750 / 511 = 1800)
    tieElevations: [539, 1289],
    webBaySubdivisions: 3, // 3 bays of 250 mm between 539 and 1289
    materialLayers: {
      sheet4mm: { name: 'SHUTTER_SHEET_4MM', color: 4, lw: 25 },
      outerFlat: { name: 'SHUTTER_OUTER_FLAT_65X8', color: 30, lw: 25 },
      topBotFlats: { name: 'SHUTTER_TOP_BOT_FLATS', color: 2, lw: 25 },
      horizStiff: { name: 'SHUTTER_HORIZ_STIFF_65X6', color: 3, lw: 20 },
      cleatAngles: { name: 'SHUTTER_CLEAT_ANGLES', color: 6, lw: 20 },
    },
  };

  function fmt(v) {
    return Number(Number(v).toFixed(2)).toString();
  }

  function intersectLines(p1, d1, p2, d2) {
    const det = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(det) < 1e-9) return null;
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    const t = (dx * d2[1] - dy * d2[0]) / det;
    return [p1[0] + t * d1[0], p1[1] + t * d1[1]];
  }

  function offsetRightChain(pts, dist) {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-9) continue;
      const nx = dy / len, ny = -dx / len;
      segs.push({
        a: [a[0] + nx * dist, a[1] + ny * dist],
        b: [b[0] + nx * dist, b[1] + ny * dist],
        dir: [dx / len, dy / len],
      });
    }
    const out = [segs[0].a];
    for (let i = 0; i < segs.length - 1; i++) {
      out.push(intersectLines(segs[i].a, segs[i].dir, segs[i + 1].a, segs[i + 1].dir) || segs[i].b);
    }
    out.push(segs[segs.length - 1].b);
    return out;
  }

  function rectPts(x1, y1, x2, y2) {
    return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  }

  /**
   * Builds a closed LWPOLYLINE stadium/obround slot (length x width) centered at (cx, cy)
   * rotated along unit tangent vector (tx, ty), using exact DXF semicircle bulges (1.0).
   */
  function buildSlotEntity(cx, cy, tx, ty, length, width) {
    const r = width / 2;
    const halfStraight = Math.max(0.5, length / 2 - r);
    // Perpendicular unit normal
    const nx = -ty, ny = tx;
    const pt = (along, perp) => [cx + tx * along + nx * perp, cy + ty * along + ny * perp];
    // CCW loop with bulge = 1.0 on the two semicircular ends
    return {
      type: 'LWPOLYLINE',
      closed: true,
      vertices: [
        { x: pt(halfStraight, -r)[0], y: pt(halfStraight, -r)[1], bulge: 1.0 },
        { x: pt(halfStraight, r)[0], y: pt(halfStraight, r)[1], bulge: 0 },
        { x: pt(-halfStraight, r)[0], y: pt(-halfStraight, r)[1], bulge: 1.0 },
        { x: pt(-halfStraight, -r)[0], y: pt(-halfStraight, -r)[1], bulge: 0 },
      ],
    };
  }

  /**
   * Generates crosshair axis polylines inside a slot for fabrication readability.
   */
  function buildSlotCrosshair(cx, cy, tx, ty, length, width) {
    const nx = -ty, ny = tx;
    const aL = length / 2 + 8, aW = width / 2 + 8;
    const p = (al, pr) => [cx + tx * al + nx * pr, cy + ty * al + ny * pr];
    return [
      { type: 'LWPOLYLINE', closed: false, pts: [p(-aL, 0), p(aL, 0)] },
      { type: 'LWPOLYLINE', closed: false, pts: [p(0, -aW), p(0, aW)] },
    ];
  }

  function buildSideShutterModel(customSpec) {
    const spec = {
      ...DEFAULT_SIDE_SHUTTER_SPEC,
      ...(customSpec || {}),
      girder: { ...DEFAULT_SIDE_SHUTTER_SPEC.girder, ...((customSpec && customSpec.girder) || {}) },
    };
    const g = spec.girder;
    const H = g.TT + g.TH + g.VW + g.BH + g.TB;
    const tSheet = spec.sheetThickness;
    const dFlat = spec.flatDepth;
    const tEnd = spec.endFlatThickness;
    const tStiff = spec.stiffFlatThickness;
    const slotL = spec.slotLength;
    const slotW = spec.slotWidth;

    const rightChain = [
      [g.BB / 2, 0],
      [g.BB / 2, g.TB],
      [g.WT / 2, g.TB + g.BH],
      [g.WT / 2, H - g.TT - g.TH],
      [g.BT / 2, H - g.TT],
      [g.BT / 2, H],
    ];
    const sheetOut = offsetRightChain(rightChain, tSheet);
    rightChain[0][1] = 0; rightChain[rightChain.length - 1][1] = H;
    sheetOut[0][1] = 0; sheetOut[sheetOut.length - 1][1] = H;

    const flatOut = offsetRightChain(rightChain, tSheet + dFlat);
    flatOut[0][1] = 0; flatOut[flatOut.length - 1][1] = H;

    // Trim outer flat vertical ends by tEnd (8 mm) so top & bottom end flats sit cleanly at y=0..tEnd and (H-tEnd)..H
    const flatInTrim = sheetOut.map(([x, y]) => [x, y]);
    const flatOutTrim = flatOut.map(([x, y]) => [x, y]);
    flatInTrim[0][1] = tEnd; flatOutTrim[0][1] = tEnd;
    flatInTrim[flatInTrim.length - 1][1] = H - tEnd;
    flatOutTrim[flatOutTrim.length - 1][1] = H - tEnd;

    const mirrorPts = (pts, sign) => (sign > 0 ? pts : pts.map(([x, y]) => [-x, y]));
    const mirrorVerts = (verts, sign) => (sign > 0 ? verts : verts.map(v => ({ x: -v.x, y: v.y, bulge: -v.bulge })));

    const blocks = new Map();
    const inserts = [];
    const dimensions = [];
    const annotations = [];

    function addBlock(name, material, description, entities) {
      if (!blocks.has(name)) blocks.set(name, { name, material, description, entities });
      return name;
    }
    function place(blockName, layerObj, x, y, xscale = 1, meta = {}) {
      inserts.push({ blockName, layer: layerObj.name, color: layerObj.color, x, y, rotation: 0, xscale, yscale: 1, meta });
    }

    // ------------------------------------------------------------------
    // MATERIAL 1: 4 mm Thick Bent Steel Sheet (1 Reusable Block, 2 INSERTs)
    // ------------------------------------------------------------------
    const sheetPoly = [...rightChain, ...sheetOut.slice().reverse()];
    addBlock(
      'SHUTTER_4MM_SHEET',
      'SHEET ' + fmt(tSheet) + 'mm THK.',
      'Contoured ' + fmt(tSheet) + ' mm concrete-contact face sheet (mirrored left/right via INSERT)',
      [{ type: 'LWPOLYLINE', closed: true, pts: sheetPoly }]
    );
    place('SHUTTER_4MM_SHEET', spec.materialLayers.sheet4mm, 0, 0, 1, { side: 'RIGHT' });
    place('SHUTTER_4MM_SHEET', spec.materialLayers.sheet4mm, 0, 0, -1, { side: 'LEFT' });

    // ------------------------------------------------------------------
    // MATERIAL 2: Side Outer Flat 65x8 with 28x18 mm Slots (1 Block, 2 INSERTs)
    // ------------------------------------------------------------------
    const tieLo = spec.tieElevations[0] || (g.TB + g.BH + 139);
    const tieHi = spec.tieElevations[1] || (H - g.TT - g.TH - 261);
    const midWebBay = (tieHi - tieLo) / spec.webBaySubdivisions;

    const slotCenters = [];
    for (let i = 0; i < flatInTrim.length - 1; i++) {
      const aIn = flatInTrim[i], bIn = flatInTrim[i + 1];
      const aOut = flatOutTrim[i], bOut = flatOutTrim[i + 1];
      const mx0 = (aIn[0] + aOut[0]) / 2, my0 = (aIn[1] + aOut[1]) / 2;
      const mx1 = (bIn[0] + bOut[0]) / 2, my1 = (bIn[1] + bOut[1]) / 2;
      const dx = mx1 - mx0, dy = my1 - my0;
      const segLen = Math.hypot(dx, dy);
      const tx = dx / segLen, ty = dy / segLen;

      if (i === 0 || i === 4) {
        slotCenters.push({ cx: (mx0 + mx1) / 2, cy: (my0 + my1) / 2, tx, ty });
      } else if (i === 1) {
        slotCenters.push({ cx: (mx0 + mx1) / 2, cy: (my0 + my1) / 2, tx, ty });
      } else if (i === 3) {
        for (const frac of [0.28, 0.72]) {
          slotCenters.push({ cx: mx0 + dx * frac, cy: my0 + dy * frac, tx, ty });
        }
      } else if (i === 2) {
        const yBotHaunch = rightChain[2][1];
        const yTopHaunch = rightChain[3][1];
        const ys = [
          (yBotHaunch + tieLo) / 2,
          ...Array.from({ length: spec.webBaySubdivisions }, (_, k) => tieLo + (k + 0.5) * midWebBay),
          (tieHi + yTopHaunch) / 2,
        ];
        for (const sy of ys) {
          slotCenters.push({ cx: mx0, cy: sy, tx: 0, ty: 1 });
        }
      }
    }

    const dimSlot =
      slotCenters.find(s => Math.abs(s.tx) < 1e-6 && s.cy > tieLo + midWebBay && s.cy < tieHi) ||
      slotCenters.find(s => Math.abs(s.tx) < 1e-6 && s.cy > tieLo && s.cy < tieHi) ||
      slotCenters.find(s => Math.abs(s.tx) < 1e-6);

    const outerFlatEnts = [];
    for (let i = 0; i < flatInTrim.length - 1; i++) {
      outerFlatEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [flatInTrim[i], flatInTrim[i + 1], flatOutTrim[i + 1], flatOutTrim[i]] });
    }
    for (const s of slotCenters) {
      outerFlatEnts.push(buildSlotEntity(s.cx, s.cy, s.tx, s.ty, slotL, slotW));
      for (const ch of buildSlotCrosshair(s.cx, s.cy, s.tx, s.ty, slotL, slotW)) {
        outerFlatEnts.push(ch);
      }
    }
    addBlock(
      'SHUTTER_OUTER_FLAT_65X8',
      'OUTER FLAT ' + fmt(dFlat) + 'x' + fmt(spec.outerFlatThickness) + ' WITH ' + fmt(slotL) + 'x' + fmt(slotW) + ' SLOTS',
      'Contoured ' + fmt(dFlat) + ' mm outer flat with 10 slotted holes (' + fmt(slotL) + 'x' + fmt(slotW) + ' mm)',
      outerFlatEnts
    );
    place('SHUTTER_OUTER_FLAT_65X8', spec.materialLayers.outerFlat, 0, 0, 1, { side: 'RIGHT', slotCount: slotCenters.length });
    place('SHUTTER_OUTER_FLAT_65X8', spec.materialLayers.outerFlat, 0, 0, -1, { side: 'LEFT', slotCount: slotCenters.length });

    // ------------------------------------------------------------------
    // MATERIAL 3: Top & Bottom End Flats (65 x 8 mm) — 1 Block, 4 INSERTs
    // ------------------------------------------------------------------
    addBlock(
      'SHUTTER_TOP_BOTTOM_FLAT_65X8',
      'TOP & BOTTOM FLATS ' + fmt(dFlat) + 'x' + fmt(tEnd),
      'Reusable ' + fmt(dFlat) + 'x' + fmt(tEnd) + ' mm end cap flat placed at all 4 top & bottom shutter ends',
      [
        { type: 'LWPOLYLINE', closed: true, pts: rectPts(0, 0, dFlat, tEnd) },
        { type: 'CIRCLE', cx: dFlat / 2, cy: tEnd / 2, r: 2.5 },
      ]
    );
    place('SHUTTER_TOP_BOTTOM_FLAT_65X8', spec.materialLayers.topBotFlats, -g.BT / 2 - tSheet - dFlat, H - tEnd, 1, { pos: 'TOP_LEFT' });
    place('SHUTTER_TOP_BOTTOM_FLAT_65X8', spec.materialLayers.topBotFlats, g.BT / 2 + tSheet, H - tEnd, 1, { pos: 'TOP_RIGHT' });
    place('SHUTTER_TOP_BOTTOM_FLAT_65X8', spec.materialLayers.topBotFlats, -g.BB / 2 - tSheet - dFlat, 0, 1, { pos: 'BOTTOM_LEFT' });
    place('SHUTTER_TOP_BOTTOM_FLAT_65X8', spec.materialLayers.topBotFlats, g.BB / 2 + tSheet, 0, 1, { pos: 'BOTTOM_RIGHT' });

    // ------------------------------------------------------------------
    // MATERIAL 4: Horizontal Stiffener Flats (65 x 6 mm) — 1 Block, 8 INSERTs
    // ------------------------------------------------------------------
    addBlock(
      'SHUTTER_HORIZ_STIFF_FLAT_65X6',
      'HORIZONTAL STIFF FLAT ' + fmt(dFlat) + 'x' + fmt(tStiff),
      'Reusable ' + fmt(dFlat) + 'x' + fmt(tStiff) + ' mm horizontal web stiffener flat (8 instances)',
      [{ type: 'LWPOLYLINE', closed: true, pts: rectPts(0, -tStiff / 2, dFlat, tStiff / 2) }]
    );
    const webSheetOutX = g.WT / 2 + tSheet;
    for (let k = 0; k <= spec.webBaySubdivisions; k++) {
      const yStiff = Number((tieLo + k * midWebBay).toFixed(2));
      place('SHUTTER_HORIZ_STIFF_FLAT_65X6', spec.materialLayers.horizStiff, -webSheetOutX - dFlat, yStiff, 1, { side: 'LEFT', y: yStiff });
      place('SHUTTER_HORIZ_STIFF_FLAT_65X6', spec.materialLayers.horizStiff, webSheetOutX, yStiff, 1, { side: 'RIGHT', y: yStiff });
    }

    // ------------------------------------------------------------------
    // MATERIAL 5: Vertical Stiffener / Cleat Angle 65x65x6 (1 Block, 4 INSERTs)
    // ------------------------------------------------------------------
    const cleatLeg = 55;
    const anglePts = [
      [0, tStiff / 2],
      [dFlat, tStiff / 2],
      [dFlat, cleatLeg],
      [dFlat - tStiff, cleatLeg],
      [dFlat - tStiff, tStiff / 2 + tStiff],
      [0, tStiff / 2 + tStiff],
    ];
    addBlock(
      'SHUTTER_CLEAT_ANGLE_65X65X6',
      'VERTICAL STIFF / CLEAT ANGLE 65x6',
      'Tie-zone vertical stiffener cleat angle (4 instances)',
      [{ type: 'LWPOLYLINE', closed: true, pts: anglePts }]
    );
    for (const ty of [tieLo, tieHi]) {
      place('SHUTTER_CLEAT_ANGLE_65X65X6', spec.materialLayers.cleatAngles, -webSheetOutX, ty, -1, { side: 'LEFT', y: ty });
      place('SHUTTER_CLEAT_ANGLE_65X65X6', spec.materialLayers.cleatAngles, webSheetOutX, ty, 1, { side: 'RIGHT', y: ty });
    }

    // ------------------------------------------------------------------
    // Reference Dimensions & Callout Leader (matching uploaded image)
    // ------------------------------------------------------------------
    dimensions.push({ a: [-g.BT / 2, H], b: [g.BT / 2, H], axis: H + 210, vertical: false });
    dimensions.push({ a: [-g.WT / 2, H * 0.48], b: [g.WT / 2, H * 0.48], axis: H * 0.48, vertical: false });
    dimensions.push({ a: [-g.BB / 2, 0], b: [g.BB / 2, 0], axis: 110, vertical: false });
    dimensions.push({ a: [-g.BT / 2 - tSheet - dFlat, H], b: [-g.BT / 2 - tSheet, H], axis: H + 115, vertical: false });
    dimensions.push({ a: [-g.BT / 2 - tSheet, H], b: [-g.BT / 2, H], axis: H + 235, vertical: false, shiftText: -45 });
    dimensions.push({ a: [-g.BT / 2, 0], b: [-g.BT / 2, H], axis: -g.BT / 2 - tSheet - dFlat - 210, vertical: true });
    if (dimSlot) {
      const sx = -dimSlot.cx, sy = dimSlot.cy;
      dimensions.push({ a: [sx - slotW / 2, sy], b: [sx + slotW / 2, sy], axis: sy + 72, vertical: false, shiftText: -52 });
      dimensions.push({ a: [sx, sy - slotL / 2], b: [sx, sy + slotL / 2], axis: sx - dFlat / 2 - 58, vertical: true });
    }

    annotations.push({
      type: 'LEADER',
      pts: [[g.BT / 2 + tSheet + dFlat, H - g.TT - 30], [g.BT / 2 + 240, H - 110], [g.BT / 2 + 300, H - 110]],
      lines: [
        'SIDE PANEL (5 SEPARATE MATERIAL BLOCKS)',
        '1. SHEET ' + fmt(tSheet) + 'mm THK. [SHUTTER_4MM_SHEET]',
        '2. OUTER FLAT ' + fmt(dFlat) + 'x' + fmt(spec.outerFlatThickness) + ' W/ ' + fmt(slotL) + 'x' + fmt(slotW) + ' SLOTS [SHUTTER_OUTER_FLAT_65X8]',
        '3. TOP & BOTTOM FLATS ' + fmt(dFlat) + 'x' + fmt(tEnd) + ' [SHUTTER_TOP_BOTTOM_FLAT_65X8]',
        '4. HORIZONTAL STIFF FLAT ' + fmt(dFlat) + 'x' + fmt(tStiff) + ' [SHUTTER_HORIZ_STIFF_FLAT_65X6]',
        '5. VERTICAL STIFF / CLEAT ANGLES [SHUTTER_CLEAT_ANGLE_65X65X6]',
      ],
      height: 30,
    });

    return { spec, H, blocks, inserts, dimensions, annotations, slotCountPerSide: slotCenters.length };
  }

  function generateSideShutterDxf(customSpec, baseTemplateStr) {
    const model = buildSideShutterModel(customSpec);
    const layersCfg = model.spec.materialLayers;
    let tpl = baseTemplateStr;
    if (!tpl) throw new Error('Base DXF template is required.');

    tpl = tpl
      .replace('  9\n$ACADVER\n  1\nAC1015', '  9\n$ACADVER\n  1\nAC1024')
      .replace('  9\n$CLAYER\n  8\n0', '  9\n$CLAYER\n  8\n' + layersCfg.outerFlat.name)
      .replace('  9\n$LTSCALE\n 40\n10.0', '  9\n$LTSCALE\n 40\n20.0')
      .replace('  9\n$DIMCLRD\n 70\n256\n  9\n$DIMCLRE\n 70\n4\n  9\n$DIMCLRT\n 70\n61',
        '  9\n$DIMCLRD\n 70\n30\n  9\n$DIMCLRE\n 70\n4\n  9\n$DIMCLRT\n 70\n61')
      .replace('  2\nArial\n 70\n0\n 40\n200.0', '  2\nArial\n 70\n0\n 40\n0.0')
      .replace(/ 90\n(\d+)\n280\n/g, ' 90\n$1\n 91\n0\n280\n')
      .replace(/390\n13\n/g, '390\n13\n347\n21\n');

    const matLayers = Object.values(layersCfg);
    const layerLines = matLayers.map((ly, idx) => [
      '  0', 'LAYER', '  5', (0x4A + idx).toString(16).toUpperCase(), '330', '1',
      '100', 'AcDbSymbolTableRecord', '100', 'AcDbLayerTableRecord',
      '  2', ly.name, ' 70', '0', ' 62', String(ly.color), '  6', 'Continuous',
      '370', String(ly.lw), '390', '13', '347', '21',
    ].join('\n')).join('\n');

    tpl = tpl.replace(
      '  0\nTABLE\n  2\nLAYER\n  5\n1\n330\n0\n100\nAcDbSymbolTable\n 70\n11',
      '  0\nTABLE\n  2\nLAYER\n  5\n1\n330\n0\n100\nAcDbSymbolTable\n 70\n' + (11 + matLayers.length)
    ).replace('  0\nENDTAB\n  0\nTABLE\n  2\nSTYLE', layerLines + '\n  0\nENDTAB\n  0\nTABLE\n  2\nSTYLE');

    const dimScale = 22;
    const dimStyle = [
      '  0', 'DIMSTYLE', '105', '5F', '330', '4', '100', 'AcDbSymbolTableRecord', '100', 'AcDbDimStyleTableRecord',
      '  2', 'SIDE_SHUTTER_DIM', ' 70', '0', '  3', '', '  4', '', ' 40', String(dimScale), ' 41', '2.0', ' 42', '0.8',
      ' 43', '6.0', ' 44', '0.8', ' 45', '0.0', ' 46', '0.0', ' 47', '0.0', ' 48', '0.0', '140', '2.2', '141', '0.0',
      '142', '0.0', '143', '0.0393701', '144', '1.0', '145', '0.0', '146', '1.0', '147', '0.8', '148', '0.0',
      ' 71', '0', ' 72', '0', ' 73', '0', ' 74', '0', ' 75', '0', ' 76', '0', ' 77', '1', ' 78', '8', ' 79', '0',
      '170', '0', '171', '2', '172', '1', '173', '0', '174', '0', '175', '0', '176', '30', '177', '4', '178', '61',
      '179', '2', '271', '2', '272', '2', '273', '2', '274', '2', '275', '0', '276', '0', '277', '2', '278', '46',
      '279', '0', '280', '0', '281', '0', '282', '0', '283', '0', '284', '8', '285', '0', '286', '0', '288', '0',
      '289', '3', '340', '37', '371', '-1', '372', '-1',
    ].join('\n');
    tpl = tpl.replace(
      '  0\nTABLE\n  2\nDIMSTYLE\n  5\n4\n330\n0\n100\nAcDbSymbolTable\n 70\n7',
      '  0\nTABLE\n  2\nDIMSTYLE\n  5\n4\n330\n0\n100\nAcDbSymbolTable\n 70\n8'
    ).replace('  0\nENDTAB\n  0\nTABLE\n  2\nBLOCK_RECORD', dimStyle + '\n  0\nENDTAB\n  0\nTABLE\n  2\nBLOCK_RECORD');

    const records = [], blocks = [], entities = [];
    const modelSpace = '17', blockTable = '9';
    let nextHandle = 0x100;
    const handle = () => (nextHandle++).toString(16).toUpperCase();
    const num = v => Number(v.toPrecision(15)).toString();
    const emit = (out, ...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) {
        const val = pairs[i + 1];
        out.push(String(pairs[i]).padStart(3), typeof val === 'number' ? num(val) : val);
      }
    };
    const entity = (out, owner, type, layer, subclass, ...data) => {
      emit(out, 0, type, 5, handle(), 330, owner, 100, 'AcDbEntity', 8, layer, 100, subclass, ...data);
    };

    let xmin = -800, ymin = -200, xmax = 1600, ymax = 2150;
    let blockCount = 0;
    for (const [bName, blk] of model.blocks) {
      blockCount++;
      const owner = handle();
      emit(records, 0, 'BLOCK_RECORD', 5, owner, 330, blockTable,
        100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, bName, 340, '0');
      entity(blocks, owner, 'BLOCK', '0', 'AcDbBlockBegin', 2, bName, 70, 0, 10, 0, 20, 0, 30, 0, 3, bName, 1, '');
      for (const e of blk.entities) {
        if (e.type === 'LWPOLYLINE' && e.vertices) {
          emit(blocks, 0, 'LWPOLYLINE', 5, handle(), 330, owner, 100, 'AcDbEntity', 8, '0',
            62, 0, 100, 'AcDbPolyline', 90, e.vertices.length, 70, e.closed ? 1 : 0);
          for (const v of e.vertices) {
            emit(blocks, 10, v.x, 20, v.y);
            if (v.bulge) emit(blocks, 42, v.bulge);
          }
        } else if (e.type === 'LWPOLYLINE') {
          emit(blocks, 0, 'LWPOLYLINE', 5, handle(), 330, owner, 100, 'AcDbEntity', 8, '0',
            62, 0, 100, 'AcDbPolyline', 90, e.pts.length, 70, e.closed ? 1 : 0);
          for (const [px, py] of e.pts) emit(blocks, 10, px, 20, py);
        } else if (e.type === 'CIRCLE') {
          emit(blocks, 0, 'CIRCLE', 5, handle(), 330, owner, 100, 'AcDbEntity', 8, '0',
            62, 0, 100, 'AcDbCircle', 10, e.cx, 20, e.cy, 30, 0, 40, e.r);
        }
      }
      entity(blocks, owner, 'ENDBLK', '0', 'AcDbBlockEnd');
    }

    for (const ins of model.inserts) {
      emit(entities, 0, 'INSERT', 5, handle(), 330, modelSpace, 100, 'AcDbEntity', 8, ins.layer,
        100, 'AcDbBlockReference', 2, ins.blockName, 10, ins.x, 20, ins.y, 30, 0,
        41, ins.xscale || 1, 42, 1, 43, 1, 50, ins.rotation || 0);
    }

    // Dimensions
    const hTxt = 2.2 * dimScale, asz = 2.0 * dimScale, gap = 0.8 * dimScale, ext = 0.8 * dimScale;
    let dimCount = 0;
    for (const d of model.dimensions) {
      const { a, b, axis, vertical } = d;
      const u0 = vertical ? a[1] : a[0], u1 = vertical ? b[1] : b[0], span = Math.abs(u1 - u0);
      if (span < 1e-6) continue;
      const lo = Math.min(u0, u1), hi = Math.max(u0, u1), ptA = u0 <= u1 ? a : b, ptB = u0 <= u1 ? b : a;
      const angle = vertical ? 90 : 0, world = (al, cr = 0) => (vertical ? [axis - cr, al] : [al, axis + cr]);
      const base = world(hi), mid = (lo + hi) / 2 + (d.shiftText || 0), [tx, ty] = world(mid, gap + hTxt / 2), label = fmt(span);
      const name = '*D' + (++dimCount), owner = handle();
      emit(records, 0, 'BLOCK_RECORD', 5, owner, 330, blockTable, 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, name, 340, '0');
      entity(blocks, owner, 'BLOCK', '0', 'AcDbBlockBegin', 2, name, 70, 1, 10, 0, 20, 0, 30, 0, 3, name, 1, '');
      const part = (type, subclass, color, ...tags) => emit(blocks, 0, type, 5, handle(), 330, owner,
        100, 'AcDbEntity', 8, 'DIMENSIONS', ...(color ? [62, color] : []), 100, subclass, ...tags);
      for (const [pt, u] of [[ptA, lo], [ptB, hi]]) {
        const from = vertical ? axis - pt[0] : pt[1] - axis, sign = Math.sign(from);
        if (Math.abs(from) > ext) {
          const s = world(u, from - sign * ext), e = world(u, -sign * ext);
          part('LINE', 'AcDbLine', 4, 10, s[0], 20, s[1], 30, 0, 11, e[0], 21, e[1], 31, 0);
        }
      }
      const outside = span < 2 * asz;
      const trim = outside ? 0 : asz;
      const sLine = world(lo + trim), eLine = world(hi - trim);
      part('LINE', 'AcDbLine', 30, 10, sLine[0], 20, sLine[1], 30, 0, 11, eLine[0], 21, eLine[1], 31, 0);
      for (const [u, dir] of [[lo, 1], [hi, -1]]) {
        const inward = outside ? -dir : dir;
        const tip = world(u), p1 = world(u + inward * asz, asz * 0.18), p2 = world(u + inward * asz, -asz * 0.18);
        part('SOLID', 'AcDbTrace', 30, 10, p1[0], 20, p1[1], 30, 0, 11, p2[0], 21, p2[1], 31, 0, 12, tip[0], 22, tip[1], 32, 0, 13, tip[0], 23, tip[1], 33, 0);
      }
      part('MTEXT', 'AcDbMText', 61, 10, tx, 20, ty, 30, 0, 40, hTxt, 71, 5, 1, label, 7, 'Arial', 11, angle ? 0 : 1, 21, angle ? 1 : 0, 31, 0);
      for (const [x, y] of [base, ptA, ptB]) emit(blocks, 0, 'POINT', 5, handle(), 330, owner, 100, 'AcDbEntity', 8, 'Defpoints', 100, 'AcDbPoint', 10, x, 20, y, 30, 0);
      entity(blocks, owner, 'ENDBLK', '0', 'AcDbBlockEnd');
      entity(entities, modelSpace, 'DIMENSION', 'DIMENSIONS', 'AcDbDimension', 2, name, 3, 'SIDE_SHUTTER_DIM',
        10, base[0], 20, base[1], 30, 0, 11, tx, 21, ty, 31, 0, 70, d.shiftText ? 160 : 32, 71, 5, 1, '<>',
        100, 'AcDbAlignedDimension', 13, ptA[0], 23, ptA[1], 33, 0, 14, ptB[0], 24, ptB[1], 34, 0, 50, angle, 100, 'AcDbRotatedDimension');
    }

    // Leader Callouts
    for (const ann of model.annotations) {
      entity(entities, modelSpace, 'LWPOLYLINE', 'ANNOTATIONS', 'AcDbPolyline', 90, ann.pts.length, 70, 0);
      for (const [px, py] of ann.pts) emit(entities, 10, px, 20, py);
      const ex = ann.pts[ann.pts.length - 1][0] + 15, ey = ann.pts[ann.pts.length - 1][1];
      entity(entities, modelSpace, 'MTEXT', 'ANNOTATIONS', 'AcDbMText', 10, ex, 20, ey, 30, 0, 40, ann.height, 71, 1, 1, ann.lines.join('\\P'), 7, 'Arial');
    }

    function makeGuid() {
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
        return '{' + Array.from(b, (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0')).join('').toUpperCase() + '}';
      }
      return '{' + require('crypto').randomUUID().toUpperCase() + '}';
    }

    const fields = {
      ACTIVE: 'SIDE_SHUTTER_DIM', SCALE: dimScale, EXT: 0.8,
      MINX: xmin, MINY: ymin, MAXX: xmax, MAXY: ymax,
      CX: (xmin + xmax) / 2, CY: (ymin + ymax) / 2, VIEW: 2500,
      COUNT: 3 + blockCount + dimCount, SEED: handle(),
      FINGERPRINTGUID: makeGuid(), VERSIONGUID: makeGuid(),
      RECORDS: records.join('\n'), BLOCKS: blocks.join('\n'), ENTITIES: entities.join('\n'),
    };
    const dxf = tpl.replace(/@([A-Z]+)@/g, (_, k) => (typeof fields[k] === 'number' ? num(fields[k]) : fields[k])).replace(/\n/g, '\r\n');
    return { dxf, model };
  }

  if (typeof require === 'function' && typeof module === 'object' && require.main === module) {
    const fs = require('fs');
    const path = require('path');
    const outPath = process.argv[2] || path.join(__dirname, 'Side_Shutter_Blocks.dxf');
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    const m = html.match(/const dxfTemplate = "(.*?)";/s);
    if (!m) throw new Error('Could not find dxfTemplate in index.html');
    const tpl = m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
    const { dxf, model } = generateSideShutterDxf(null, tpl);
    fs.writeFileSync(outPath, dxf, 'utf8');
    const summary = Array.from(model.blocks.values()).map(b => ({
      block: b.name,
      material: b.material,
      inserts: model.inserts.filter(i => i.blockName === b.name).length,
      layer: model.inserts.find(i => i.blockName === b.name)?.layer,
    }));
    console.log(JSON.stringify({ outPath, bytes: dxf.length, slotsPerSide: model.slotCountPerSide, blocks: summary }, null, 2));
  }

  return {
    DEFAULT_SIDE_SHUTTER_SPEC,
    buildSideShutterModel,
    generateSideShutterDxf,
  };
}));
