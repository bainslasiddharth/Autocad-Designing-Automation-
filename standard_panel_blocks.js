/**
 * Standard Shuttering Panel Material & View Block Generator (4-View Production Drawing)
 * ------------------------------------------------------------------------------------
 * Builds an AutoCAD R2010 (AC1024) DXF matching the I-Girder Standard Shuttering Panel
 * detail (ELEVATION, TOP VIEW, BOTTOM VIEW, SIDE VIEW), dynamically adapted to the active
 * I-Section profile using non-exploded BLOCK / INSERT definitions:
 *   1. STD_PANEL_ELEV_SHEET_4MM      (4 mm bent skin plate in Elevation)
 *   2. STD_PANEL_ELEV_STIFF_65X6     (65x6 outer frame, 250 c/c vertical & horizontal stiffeners)
 *   3. STD_PANEL_ELEV_TIE_PLATE      (PL-100x100x6 tie-rod stiffener box & Ø18 hole)
 *   4. STD_PANEL_TOP_VIEW            (Top flange projection + 65mm flat + 18x28 slots)
 *   5. STD_PANEL_BOTTOM_VIEW         (Bottom flange projection + 65mm flat + 18x28 slots)
 *   6. STD_PANEL_SIDE_SHEET_4MM      (Side view 4 mm continuous bent contact sheet)
 *   7. STD_PANEL_SIDE_OUTER_FLAT     (Side view 65mm contoured outer flats w/ 18x28 slots)
 *   8. STD_PANEL_SIDE_STIFF_FLAT     (Side view end caps, web horizontal stiffeners & PL-100x100x6)
 *
 * Works in Node.js CLI (`node standard_panel_blocks.js`) and Browser (`window.StandardPanelBlocks`).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StandardPanelBlocks = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_STANDARD_PANEL_SPEC = {
    // Default I-Section matching the uploaded Standard Shuttering Panel PDF (H=1300, TP=BP=225):
    // BT=750, BB=750, WT=300, TT=150, TH=100, VW=550, BH=150, TB=350
    girder: {
      BT: 750,
      BB: 750,
      WT: 300,
      TT: 150,
      TH: 100,
      VW: 550,
      BH: 150,
      TB: 350,
    },
    panelLength: 1250,
    ribSpacing: 250,
    sheetThickness: 4,
    flatDepth: 65,
    flatThickness: 6,
    slotLength: 28,
    slotWidth: 18,
    tieHoleDia: 18,
    tiePlateSize: 100,
    materialLayers: {
      sheet4mm: { name: 'SHUTTER_SHEET_4MM', color: 4, lw: 25 },
      stiffFlat: { name: 'SHUTTER_STIFF_65X6', color: 3, lw: 20 },
      outerFlat: { name: 'SHUTTER_OUTER_FLAT', color: 30, lw: 25 },
      tiePlate: { name: 'SHUTTER_TIE_PLATE', color: 6, lw: 25 },
    },
  };

  function fmt(v) {
    return Number(Number(v).toFixed(2)).toString();
  }

  function intersectLines(p1, d1, p2, d2) {
    const det = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(det) < 1e-9) return p2;
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
    const t = (dx * d2[1] - dy * d2[0]) / det;
    return [p1[0] + t * d1[0], p1[1] + t * d1[1]];
  }

  function offsetChainRight(pts, dist) {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = dy / len, ny = -dx / len; // Right-hand outward normal
      segs.push({
        a: [pts[i][0] + dist * nx, pts[i][1] + dist * ny],
        d: [dx / len, dy / len],
        p0: pts[i],
        p1: pts[i + 1],
      });
    }
    const out = [[pts[0][0] + dist, pts[0][1]]]; // Keep horizontal y=0 end cap
    for (let i = 0; i < segs.length - 1; i++) {
      out.push(intersectLines(segs[i].a, segs[i].d, segs[i + 1].a, segs[i + 1].d));
    }
    const last = pts[pts.length - 1];
    out.push([last[0] + dist, last[1]]); // Keep horizontal y=H end cap
    return out;
  }

  function trimSegmentEnds(p0, p1, trimStart, trimEnd) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    return [
      [p0[0] + (dx / len) * trimStart, p0[1] + (dy / len) * trimStart],
      [p1[0] - (dx / len) * trimEnd, p1[1] - (dy / len) * trimEnd],
    ];
  }

  function buildSlotEntity(cx, cy, tx, ty, slotL, slotW) {
    const nx = -ty, ny = tx;
    const hw = slotW / 2;
    const halfStraight = Math.max(0.5, (slotL - slotW) / 2);
    const p1 = [cx - tx * halfStraight - nx * hw, cy - ty * halfStraight - ny * hw];
    const p2 = [cx - tx * halfStraight + nx * hw, cy - ty * halfStraight + ny * hw];
    const p3 = [cx + tx * halfStraight + nx * hw, cy + ty * halfStraight + ny * hw];
    const p4 = [cx + tx * halfStraight - nx * hw, cy + ty * halfStraight - ny * hw];
    return {
      type: 'LWPOLYLINE',
      closed: true,
      vertices: [
        { x: p1[0], y: p1[1], bulge: -1.0 },
        { x: p2[0], y: p2[1], bulge: 0 },
        { x: p3[0], y: p3[1], bulge: -1.0 },
        { x: p4[0], y: p4[1], bulge: 0 },
      ],
    };
  }

  function buildSlotCrosshair(cx, cy, tx, ty, slotL, slotW) {
    const nx = -ty, ny = tx;
    const aL = slotL / 2 + 6, aW = slotW / 2 + 6;
    return [
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[cx - tx * aL, cy - ty * aL], [cx + tx * aL, cy + ty * aL]] },
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[cx - nx * aW, cy - ny * aW], [cx + nx * aW, cy + ny * aW]] },
    ];
  }

  function buildStandardPanelModel(customSpec) {
    const raw = customSpec || {};
    const spec = {
      ...DEFAULT_STANDARD_PANEL_SPEC,
      ...raw,
      girder: { ...DEFAULT_STANDARD_PANEL_SPEC.girder, ...(raw.girder || {}) },
      materialLayers: { ...DEFAULT_STANDARD_PANEL_SPEC.materialLayers, ...(raw.materialLayers || {}) },
    };
    const g = spec.girder;
    const LP = Math.max(400, Number(spec.panelLength) || 1250);
    const ribPitch = Math.max(100, Number(spec.ribSpacing) || 250);
    const tSheet = Math.max(1, Number(spec.sheetThickness) || 4);
    const dFlat = Math.max(20, Number(spec.flatDepth) || 65);
    const tFlat = Math.max(2, Number(spec.flatThickness) || 6);
    const slotL = Math.max(12, Number(spec.slotLength) || 28);
    const slotW = Math.max(8, Number(spec.slotWidth) || 18);
    const holeDia = Math.max(8, Number(spec.tieHoleDia) || 18);
    const plateSize = Math.max(50, Number(spec.tiePlateSize) || 100);

    const TP = Math.max(0, (g.BT - g.WT) / 2);
    const BP = Math.max(0, (g.BB - g.WT) / 2);
    const H = g.TT + g.TH + g.VW + g.BH + g.TB;
    const yBotHaunch = g.TB;
    const yWebBot = g.TB + g.BH;
    const yWebTop = yWebBot + g.VW;
    const yTopHaunch = H - g.TT;

    // Tie zone & horizontal stiffener bays inside web
    const yTie = Math.round(yWebBot + g.VW * 0.478); // 763 on 1300mm ref
    const webBayHalf = Math.min(125, Math.max(70, Math.floor(g.VW * 0.28)));
    const yWebStiffLo = g.VW >= 320 ? Math.max(yWebBot + 65, yTie - webBayHalf) : null;
    const yWebStiffHi = g.VW >= 320 ? Math.min(yWebTop - 65, yTie + webBayHalf) : null;
    const yTopFlangeMid = g.TT >= 120 ? H - Math.round(g.TT / 2) : null;

    // Vertical stiffener stations along LP (e.g. 0, 250, 500, 750, 1000, 1250)
    const nBays = Math.max(1, Math.round(LP / ribPitch));
    const actualPitch = LP / nBays;
    const xsRibs = Array.from({ length: nBays + 1 }, (_, i) => i * actualPitch);
    const xsSlotCenters = Array.from({ length: nBays }, (_, i) => (i + 0.5) * actualPitch);

    // View layout coordinates in Model Space:
    // Elevation bottom-left at (0, 0) -> (LP, H)
    // Side view left of Elevation (shifted so side right edge leaves 340mm dim gutter)
    const maxFlangeProj = Math.max(TP, BP);
    const sideRightClear = 780;
    const sideOriginX = -(sideRightClear + maxFlangeProj + tSheet + dFlat); // Web concrete face X
    const topViewOriginY = H + 460;
    const botViewGap = 420;
    const botDepth = BP + dFlat;
    const botViewOriginY = -(botViewGap + botDepth);

    const blocks = new Map();
    const inserts = [];
    const dimensions = [];
    const annotations = [];

    const addBlock = (name, entities, meta = {}) => blocks.set(name, { name, entities, ...meta });
    const place = (blockName, layerCfg, x, y, xscale = 1) => inserts.push({
      blockName,
      layer: layerCfg.name,
      color: layerCfg.color,
      x,
      y,
      rotation: 0,
      xscale,
      yscale: 1,
    });

    // =====================================================================
    // 1-3. ELEVATION BLOCKS (Local Origin (0,0) = bottom-left of Elevation)
    // =====================================================================
    // 1. Skin plate 4mm
    addBlock('STD_PANEL_ELEV_SHEET_4MM', [
      { type: 'LWPOLYLINE', closed: true, pts: [[0, 0], [LP, 0], [LP, H], [0, H]] },
      // Bend lines along flange/haunch intersections (dashed/detail contour)
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[tFlat, yTopHaunch], [LP - tFlat, yTopHaunch]] },
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[tFlat, yBotHaunch], [LP - tFlat, yBotHaunch]] },
    ], { category: 'elevation' });
    place('STD_PANEL_ELEV_SHEET_4MM', spec.materialLayers.sheet4mm, 0, 0);

    // 2. Elevation perimeter frame + 250 c/c vertical stiffeners + horizontal stiffeners (FLAT 65x6)
    const elevStiffEnts = [];
    const halfT = tFlat / 2;
    const addHBar = (yMid, x0 = tFlat, x1 = LP - tFlat) => {
      elevStiffEnts.push({
        type: 'LWPOLYLINE',
        closed: true,
        pts: [[x0, yMid - halfT], [x1, yMid - halfT], [x1, yMid + halfT], [x0, yMid + halfT]],
      });
    };
    const addVBar = (xMid, y0 = tFlat, y1 = H - tFlat) => {
      elevStiffEnts.push({
        type: 'LWPOLYLINE',
        closed: true,
        pts: [[xMid - halfT, y0], [xMid + halfT, y0], [xMid + halfT, y1], [xMid - halfT, y1]],
      });
    };

    // Perimeter 65x6 outer frame flats (bottom, top, left, right)
    elevStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[0, 0], [LP, 0], [LP, tFlat], [0, tFlat]] });
    elevStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[0, H - tFlat], [LP, H - tFlat], [LP, H], [0, H]] });
    elevStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[0, tFlat], [tFlat, tFlat], [tFlat, H - tFlat], [0, H - tFlat]] });
    elevStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[LP - tFlat, tFlat], [LP, tFlat], [LP, H - tFlat], [LP - tFlat, H - tFlat]] });

    // Horizontal stiffeners matching PDF Elevation lines
    if (yTopFlangeMid !== null) addHBar(yTopFlangeMid);
    addHBar(yWebTop);
    if (yWebStiffHi !== null) addHBar(yWebStiffHi);
    if (yWebStiffLo !== null) addHBar(yWebStiffLo);
    addHBar(yWebBot);
    if (g.TB >= 280 && g.BH > 0) {
      // PDF shows horizontal stiffener at yBotHaunch (350)
      addHBar(yBotHaunch);
    }

    // Interior vertical stiffeners every ribPitch
    for (let i = 1; i < xsRibs.length - 1; i++) {
      addVBar(xsRibs[i]);
    }
    // Centerline vertical axis across Elevation
    elevStiffEnts.push({ type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[LP / 2, -25], [LP / 2, H + 25]] });

    addBlock('STD_PANEL_ELEV_STIFF_65X6', elevStiffEnts, { category: 'elevation' });
    place('STD_PANEL_ELEV_STIFF_65X6', spec.materialLayers.stiffFlat, 0, 0);

    // Center tie-rod box & PL-100X100X6 / Ø18 Hole
    // With 100x100 plate clearance (94 clear between 6mm flats -> 75 | 94 | 75 inside 250 bay):
    const midBayIdx = Math.floor(nBays / 2);
    const xHole = LP / 2;
    const boxInHalf = Math.min(Math.max(20, (plateSize - tFlat) / 2), actualPitch * 0.38);
    const xBoxHalf = boxInHalf + tFlat;
    const yBoxHalf = yWebStiffLo !== null && yWebStiffHi !== null
      ? Math.min(100, (yWebStiffHi - yWebStiffLo) / 2 - tFlat)
      : Math.min(90, g.VW * 0.35);
    const tieEnts = [
      // Outer tie box frame & inner 94mm stiffener walls
      { type: 'LWPOLYLINE', closed: true, pts: [[xHole - xBoxHalf, yTie - yBoxHalf], [xHole + xBoxHalf, yTie - yBoxHalf], [xHole + xBoxHalf, yTie + yBoxHalf], [xHole - xBoxHalf, yTie + yBoxHalf]] },
      { type: 'LWPOLYLINE', closed: true, pts: [[xHole - boxInHalf, yTie - yBoxHalf + tFlat], [xHole + boxInHalf, yTie - yBoxHalf + tFlat], [xHole + boxInHalf, yTie + yBoxHalf - tFlat], [xHole - boxInHalf, yTie + yBoxHalf - tFlat]] },
      // Horizontal center stiffening rib across tie zone (split on hole)
      { type: 'LWPOLYLINE', closed: true, pts: [[xsRibs[midBayIdx] + halfT, yTie - halfT], [xHole - xBoxHalf, yTie - halfT], [xHole - xBoxHalf, yTie + halfT], [xsRibs[midBayIdx] + halfT, yTie + halfT]] },
      { type: 'LWPOLYLINE', closed: true, pts: [[xHole + xBoxHalf, yTie - halfT], [xsRibs[Math.min(nBays, midBayIdx + 1)] - halfT, yTie - halfT], [xsRibs[Math.min(nBays, midBayIdx + 1)] - halfT, yTie + halfT], [xHole + xBoxHalf, yTie + halfT]] },
      // Ø18 tie-rod hole + crosshair
      { type: 'CIRCLE', cx: xHole, cy: yTie, r: holeDia / 2 },
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[xHole - holeDia, yTie], [xHole + holeDia, yTie]] },
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[xHole, yTie - holeDia], [xHole, yTie + holeDia]] },
    ];
    addBlock('STD_PANEL_ELEV_TIE_PLATE', tieEnts, { category: 'elevation' });
    place('STD_PANEL_ELEV_TIE_PLATE', spec.materialLayers.tiePlate, 0, 0);

    // =====================================================================
    // 4. TOP VIEW BLOCK (Local Origin (0,0) = bottom-left of Top View)
    // =====================================================================
    const topReturn = TP + tSheet;
    const topTotalD = dFlat + topReturn;
    const topEnts = [
      { type: 'LWPOLYLINE', closed: true, pts: [[0, 0], [LP, 0], [LP, topTotalD], [0, topTotalD]] },
      { type: 'LWPOLYLINE', closed: true, pts: [[0, 0], [LP, 0], [LP, dFlat], [0, dFlat]] },
      // Slot centerline at 32.5mm from bottom edge
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[0, dFlat / 2], [LP, dFlat / 2]] },
    ];
    for (const xr of xsRibs) {
      const xl = Math.max(0, xr - halfT), xrr = Math.min(LP, xr + halfT);
      topEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[xl, dFlat], [xrr, dFlat], [xrr, topTotalD], [xl, topTotalD]] });
    }
    for (const xs of xsSlotCenters) {
      topEnts.push(buildSlotEntity(xs, dFlat / 2, 1, 0, slotL, slotW));
      for (const ch of buildSlotCrosshair(xs, dFlat / 2, 1, 0, slotL, slotW)) topEnts.push(ch);
    }
    addBlock('STD_PANEL_TOP_VIEW', topEnts, { category: 'top' });
    place('STD_PANEL_TOP_VIEW', spec.materialLayers.outerFlat, 0, topViewOriginY);

    // =====================================================================
    // 5. BOTTOM VIEW BLOCK (Local Origin (0,0) = bottom-left of Bottom View)
    // =====================================================================
    const botReturn = BP;
    const botTotalD = botReturn + dFlat;
    const botEnts = [
      { type: 'LWPOLYLINE', closed: true, pts: [[0, 0], [LP, 0], [LP, botTotalD], [0, botTotalD]] },
      { type: 'LWPOLYLINE', closed: true, pts: [[0, botReturn], [LP, botReturn], [LP, botTotalD], [0, botTotalD]] },
      { type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[0, botReturn + dFlat / 2], [LP, botReturn + dFlat / 2]] },
    ];
    for (const xr of xsRibs) {
      const xl = Math.max(0, xr - halfT), xrr = Math.min(LP, xr + halfT);
      botEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[xl, 0], [xrr, 0], [xrr, botReturn], [xl, botReturn]] });
    }
    for (const xs of xsSlotCenters) {
      botEnts.push(buildSlotEntity(xs, botReturn + dFlat / 2, 1, 0, slotL, slotW));
      for (const ch of buildSlotCrosshair(xs, botReturn + dFlat / 2, 1, 0, slotL, slotW)) botEnts.push(ch);
    }
    addBlock('STD_PANEL_BOTTOM_VIEW', botEnts, { category: 'bottom' });
    place('STD_PANEL_BOTTOM_VIEW', spec.materialLayers.outerFlat, 0, botViewOriginY);

    // =====================================================================
    // 6-8. SIDE VIEW BLOCKS (Local Origin (0,0) = concrete face at web base)
    //      Concrete is to the LEFT; Shutter wraps rightward (0 .. TP+69).
    // =====================================================================
    const innerChain = [
      [BP, 0],
      [BP, yBotHaunch],
      [0, yWebBot],
      [0, yWebTop],
      [TP, yTopHaunch],
      [TP, H],
    ];
    const sheetOutChain = offsetChainRight(innerChain, tSheet);
    const flatOutChain = offsetChainRight(sheetOutChain, dFlat);

    // 6. Side View 4mm sheet
    const sideSheetPoly = [...innerChain, ...sheetOutChain.slice().reverse()];
    addBlock('STD_PANEL_SIDE_SHEET_4MM', [
      { type: 'LWPOLYLINE', closed: true, pts: sideSheetPoly },
    ], { category: 'side' });
    place('STD_PANEL_SIDE_SHEET_4MM', spec.materialLayers.sheet4mm, sideOriginX, 0);

    // 7. Side View 65mm outer contoured flats w/ 18x28 slots
    const sideFlatTrimIn = [...sheetOutChain];
    const sideFlatTrimOut = [...flatOutChain];
    sideFlatTrimIn[0] = [sheetOutChain[0][0], tFlat];
    sideFlatTrimOut[0] = [flatOutChain[0][0], tFlat];
    sideFlatTrimIn[5] = [sheetOutChain[5][0], H - tFlat];
    sideFlatTrimOut[5] = [flatOutChain[5][0], H - tFlat];

    const sideOuterEnts = [];
    for (let i = 0; i < sideFlatTrimIn.length - 1; i++) {
      sideOuterEnts.push({
        type: 'LWPOLYLINE',
        closed: true,
        pts: [sideFlatTrimIn[i], sideFlatTrimIn[i + 1], sideFlatTrimOut[i + 1], sideFlatTrimOut[i]],
      });
    }

    const sideSlotCenters = [];
    // Bottom flange vertical slots (i=0)
    const botMidX = (sheetOutChain[0][0] + flatOutChain[0][0]) / 2;
    if (g.TB >= 220) {
      sideSlotCenters.push({ cx: botMidX, cy: 50, tx: 0, ty: 1 });
      sideSlotCenters.push({ cx: botMidX, cy: Math.min(g.TB - 50, 300), tx: 0, ty: 1 });
    } else {
      sideSlotCenters.push({ cx: botMidX, cy: g.TB / 2, tx: 0, ty: 1 });
    }

    // Bottom & top haunch slots
    for (const segIdx of [1, 3]) {
      const m0x = (sheetOutChain[segIdx][0] + flatOutChain[segIdx][0]) / 2;
      const m0y = (sheetOutChain[segIdx][1] + flatOutChain[segIdx][1]) / 2;
      const m1x = (sheetOutChain[segIdx + 1][0] + flatOutChain[segIdx + 1][0]) / 2;
      const m1y = (sheetOutChain[segIdx + 1][1] + flatOutChain[segIdx + 1][1]) / 2;
      const [ta, tb] = trimSegmentEnds([m0x, m0y], [m1x, m1y], 38, 38);
      const dx = tb[0] - ta[0], dy = tb[1] - ta[1];
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len, ty = dy / len;
      if (len >= 180) {
        sideSlotCenters.push({ cx: ta[0] + dx * 0.25, cy: ta[1] + dy * 0.25, tx, ty });
        sideSlotCenters.push({ cx: ta[0] + dx * 0.75, cy: ta[1] + dy * 0.75, tx, ty });
      } else {
        sideSlotCenters.push({ cx: (m0x + m1x) / 2, cy: (m0y + m1y) / 2, tx, ty });
      }
    }

    // Web slots (i=2)
    const webMidX = (sheetOutChain[2][0] + flatOutChain[2][0]) / 2;
    const webSlots = [];
    if (g.VW >= 420) {
      const nWebSlots = Math.max(2, Math.round(g.VW / 200));
      const pad = Math.min(87, g.VW * 0.16);
      const spanS = g.VW - pad - Math.min(63, g.VW * 0.13);
      for (let k = 0; k < nWebSlots; k++) {
        webSlots.push(yWebTop - pad - (k * spanS) / Math.max(1, nWebSlots - 1));
      }
    } else {
      webSlots.push((yWebBot + yWebTop) / 2);
    }
    for (const wy of webSlots) sideSlotCenters.push({ cx: webMidX, cy: wy, tx: 0, ty: 1 });

    // Top flange slot (i=4)
    const topMidX = (sheetOutChain[4][0] + flatOutChain[4][0]) / 2;
    sideSlotCenters.push({ cx: topMidX, cy: H - g.TT / 2, tx: 0, ty: 1 });

    for (const s of sideSlotCenters) {
      sideOuterEnts.push(buildSlotEntity(s.cx, s.cy, s.tx, s.ty, slotL, slotW));
      for (const ch of buildSlotCrosshair(s.cx, s.cy, s.tx, s.ty, slotL, slotW)) sideOuterEnts.push(ch);
    }
    addBlock('STD_PANEL_SIDE_OUTER_FLAT', sideOuterEnts, { category: 'side' });
    place('STD_PANEL_SIDE_OUTER_FLAT', spec.materialLayers.outerFlat, sideOriginX, 0);

    // 8. Side View end cap flats, web horizontal stiffeners, and PL-100x100x6
    const sideStiffEnts = [
      // Bottom end flat 65x6
      { type: 'LWPOLYLINE', closed: true, pts: [[sheetOutChain[0][0], 0], [flatOutChain[0][0], 0], [flatOutChain[0][0], tFlat], [sheetOutChain[0][0], tFlat]] },
      // Top end flat 65x6
      { type: 'LWPOLYLINE', closed: true, pts: [[sheetOutChain[5][0], H - tFlat], [flatOutChain[5][0], H - tFlat], [flatOutChain[5][0], H], [sheetOutChain[5][0], H]] },
    ];
    // Horizontal stiffener bars inside web
    const webBarL = sheetOutChain[2][0], webBarR = flatOutChain[2][0];
    if (yWebStiffHi !== null) {
      sideStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[webBarL, yWebStiffHi - halfT], [webBarR, yWebStiffHi - halfT], [webBarR, yWebStiffHi + halfT], [webBarL, yWebStiffHi + halfT]] });
    }
    if (yWebStiffLo !== null) {
      sideStiffEnts.push({ type: 'LWPOLYLINE', closed: true, pts: [[webBarL, yWebStiffLo - halfT], [webBarR, yWebStiffLo - halfT], [webBarR, yWebStiffLo + halfT], [webBarL, yWebStiffLo + halfT]] });
    }
    // PL-100x100x6 cleat/stiffener lug protruding inside web stiffener zone at yTie
    sideStiffEnts.push({
      type: 'LWPOLYLINE',
      closed: true,
      pts: [[webBarR, yTie - 4], [webBarR + 40, yTie - 4], [webBarR + 40, yTie + 4], [webBarR, yTie + 4]],
    });
    // Web flat 32.5 axis
    sideStiffEnts.push({ type: 'LWPOLYLINE', closed: false, auxLine: true, pts: [[webMidX, yWebBot], [webMidX, yWebTop]] });

    addBlock('STD_PANEL_SIDE_STIFF_FLAT', sideStiffEnts, { category: 'side' });
    place('STD_PANEL_SIDE_STIFF_FLAT', spec.materialLayers.stiffFlat, sideOriginX, 0);

    // =====================================================================
    // DIMENSIONS & ANNOTATIONS (Matching Uploaded Reference Image)
    // =====================================================================
    const xSideMin = sideOriginX;
    const xSideFlangeTip = sideOriginX + Math.max(TP, BP) + tSheet;
    const xSideMax = sideOriginX + Math.max(TP, BP) + tSheet + dFlat;

    // -- SIDE VIEW dimensions --
    dimensions.push({ a: [xSideMin, H], b: [xSideFlangeTip - tSheet, H], axis: H + 85, vertical: false }); // 225
    dimensions.push({ a: [xSideFlangeTip - tSheet, H], b: [xSideMax, H], axis: H + 85, vertical: false }); // 69
    dimensions.push({ a: [xSideMin, H], b: [xSideMax, H], axis: H + 175, vertical: false }); // 294

    dimensions.push({ a: [xSideMin, 0], b: [xSideFlangeTip - tSheet, 0], axis: -85, vertical: false }); // 225
    dimensions.push({ a: [xSideFlangeTip - tSheet, 0], b: [xSideMax, 0], axis: -85, vertical: false }); // 69
    dimensions.push({ a: [xSideMin, 0], b: [xSideMax, 0], axis: -175, vertical: false }); // 294

    // Left outer vertical chain (TT, TH, VW, BH, TB)
    dimensions.push({ a: [xSideMin, yTopHaunch], b: [xSideMin, H], axis: xSideMin - 165, vertical: true });
    dimensions.push({ a: [xSideMin, yWebTop], b: [xSideMin, yTopHaunch], axis: xSideMin - 165, vertical: true });
    dimensions.push({ a: [xSideMin, yWebBot], b: [xSideMin, yWebTop], axis: xSideMin - 165, vertical: true });
    dimensions.push({ a: [xSideMin, yBotHaunch], b: [xSideMin, yWebBot], axis: xSideMin - 165, vertical: true });
    dimensions.push({ a: [xSideMin, 0], b: [xSideMin, yBotHaunch], axis: xSideMin - 165, vertical: true });

    // Inner vertical web division chain (stiffener bays 162, 250, 138)
    if (yWebStiffHi !== null && yWebStiffLo !== null) {
      dimensions.push({ a: [xSideMin, yWebStiffHi], b: [xSideMin, yWebTop], axis: xSideMin - 85, vertical: true });
      dimensions.push({ a: [xSideMin, yWebStiffLo], b: [xSideMin, yWebStiffHi], axis: xSideMin - 85, vertical: true });
      dimensions.push({ a: [xSideMin, yWebBot], b: [xSideMin, yWebStiffLo], axis: xSideMin - 85, vertical: true });
    }

    // Right side vertical tie dimensions (537 / 763)
    const xSideRightAxis = xSideMax + 135;
    dimensions.push({ a: [xSideFlangeTip, yTie], b: [xSideFlangeTip, H], axis: xSideRightAxis, vertical: true });
    dimensions.push({ a: [xSideFlangeTip, 0], b: [xSideFlangeTip, yTie], axis: xSideRightAxis, vertical: true });

    // Top flange slot offset (75) and bottom flange slot spacings (50, 250)
    dimensions.push({ a: [xSideMax, H - g.TT / 2], b: [xSideMax, H], axis: xSideMax + 58, vertical: true });
    if (g.TB >= 220) {
      const botSlotTopY = Math.min(g.TB - 50, 300);
      dimensions.push({ a: [xSideMax, 0], b: [xSideMax, 50], axis: xSideMax + 58, vertical: true });
      dimensions.push({ a: [xSideMax, 50], b: [xSideMax, botSlotTopY], axis: xSideMax + 58, vertical: true });
    }

    // -- ELEVATION dimensions --
    for (let i = 0; i < xsRibs.length - 1; i++) {
      dimensions.push({ a: [xsRibs[i], H], b: [xsRibs[i + 1], H], axis: H + 75, vertical: false });
    }
    dimensions.push({ a: [0, H], b: [LP, H], axis: H + 165, vertical: false }); // 1250
    dimensions.push({ a: [0, 0], b: [LP / 2, 0], axis: -80, vertical: false }); // 625
    dimensions.push({ a: [LP / 2, 0], b: [LP, 0], axis: -80, vertical: false }); // 625

    // Left vertical chain on Elevation (75, 175, 550, 150, 350)
    if (yTopFlangeMid !== null) {
      dimensions.push({ a: [0, yTopFlangeMid], b: [0, H], axis: -82, vertical: true });
      dimensions.push({ a: [0, yWebTop], b: [0, yTopFlangeMid], axis: -82, vertical: true });
    } else {
      dimensions.push({ a: [0, yWebTop], b: [0, H], axis: -82, vertical: true });
    }
    dimensions.push({ a: [0, yWebBot], b: [0, yWebTop], axis: -82, vertical: true });
    dimensions.push({ a: [0, yBotHaunch], b: [0, yWebBot], axis: -82, vertical: true });
    dimensions.push({ a: [0, 0], b: [0, yBotHaunch], axis: -82, vertical: true });

    // Right vertical overall height (763, 1300)
    dimensions.push({ a: [LP, 0], b: [LP, yTie], axis: LP + 135, vertical: true });
    dimensions.push({ a: [LP, 0], b: [LP, H], axis: LP + 225, vertical: true });

    // Middle tie-plate local dimensions (75, 94, 75 & 100, 100)
    const xBayL = xsRibs[midBayIdx] + halfT;
    const xBayR = xsRibs[Math.min(nBays, midBayIdx + 1)] - halfT;
    const xPInL = xHole - boxInHalf;
    const xPInR = xHole + boxInHalf;
    const yBayDimAxis = Math.min(H - 60, yTie + yBoxHalf + 95);
    dimensions.push({ a: [xBayL, yTie + yBoxHalf], b: [xPInL, yTie + yBoxHalf], axis: yBayDimAxis, vertical: false });
    dimensions.push({ a: [xPInL, yTie + yBoxHalf], b: [xPInR, yTie + yBoxHalf], axis: yBayDimAxis, vertical: false });
    dimensions.push({ a: [xPInR, yTie + yBoxHalf], b: [xBayR, yTie + yBoxHalf], axis: yBayDimAxis, vertical: false });
    dimensions.push({ a: [xHole - xBoxHalf, yTie], b: [xHole - xBoxHalf, yTie + yBoxHalf], axis: xBayL + 38, vertical: true });
    dimensions.push({ a: [xHole - xBoxHalf, yTie - yBoxHalf], b: [xHole - xBoxHalf, yTie], axis: xBayL + 38, vertical: true });

    // -- TOP VIEW dimensions --
    const yTopEnd = topViewOriginY + topTotalD;
    dimensions.push({ a: [0, yTopEnd], b: [LP, yTopEnd], axis: yTopEnd + 85, vertical: false });
    dimensions.push({ a: [0, topViewOriginY], b: [xsSlotCenters[0], topViewOriginY], axis: topViewOriginY - 68, vertical: false });
    for (let i = 0; i < xsSlotCenters.length - 1; i++) {
      dimensions.push({ a: [xsSlotCenters[i], topViewOriginY], b: [xsSlotCenters[i + 1], topViewOriginY], axis: topViewOriginY - 68, vertical: false });
    }
    dimensions.push({ a: [xsSlotCenters[xsSlotCenters.length - 1], topViewOriginY], b: [LP, topViewOriginY], axis: topViewOriginY - 68, vertical: false });
    dimensions.push({ a: [0, topViewOriginY + dFlat], b: [0, yTopEnd], axis: -82, vertical: true });
    dimensions.push({ a: [0, topViewOriginY], b: [0, topViewOriginY + dFlat], axis: -82, vertical: true });
    dimensions.push({ a: [LP * 0.44, topViewOriginY], b: [LP * 0.44, topViewOriginY + dFlat / 2], axis: LP * 0.44 - 24, vertical: true, shiftAlong: 75 });

    // -- BOTTOM VIEW dimensions --
    const yBotEnd = botViewOriginY + botTotalD;
    dimensions.push({ a: [0, yBotEnd], b: [xsSlotCenters[0], yBotEnd], axis: yBotEnd + 65, vertical: false });
    for (let i = 0; i < xsSlotCenters.length - 1; i++) {
      dimensions.push({ a: [xsSlotCenters[i], yBotEnd], b: [xsSlotCenters[i + 1], yBotEnd], axis: yBotEnd + 65, vertical: false });
    }
    dimensions.push({ a: [xsSlotCenters[xsSlotCenters.length - 1], yBotEnd], b: [LP, yBotEnd], axis: yBotEnd + 65, vertical: false });
    dimensions.push({ a: [0, botViewOriginY], b: [LP, botViewOriginY], axis: botViewOriginY - 82, vertical: false });
    dimensions.push({ a: [0, botViewOriginY + botReturn], b: [0, yBotEnd], axis: -82, vertical: true });
    dimensions.push({ a: [0, botViewOriginY], b: [0, botViewOriginY + botReturn], axis: -82, vertical: true });
    dimensions.push({ a: [LP * 0.56, botViewOriginY + botReturn + dFlat / 2], b: [LP * 0.56, yBotEnd], axis: LP * 0.56 + 24, vertical: true, shiftAlong: -75 });

    // -- View Captions --
    annotations.push({ type: 'CAPTION', x: (xSideMin + xSideMax) / 2, y: -275, text: 'SIDE VIEW', height: 40 });
    annotations.push({ type: 'CAPTION', x: LP / 2, y: -175, text: 'ELEVATION', height: 42 });
    annotations.push({ type: 'CAPTION', x: LP / 2, y: topViewOriginY - 155, text: 'TOP VIEW', height: 40 });
    annotations.push({ type: 'CAPTION', x: LP / 2, y: botViewOriginY - 170, text: 'BOTTOM VIEW', height: 40 });

    // -- Angle callouts on Side View slopes (66.04° & 56.31°) --
    const topSlopeDeg = TP > 0 && g.TH > 0 ? (Math.atan2(TP, g.TH) * 180 / Math.PI).toFixed(2) : null;
    const botSlopeDeg = BP > 0 && g.BH > 0 ? (Math.atan2(BP, g.BH) * 180 / Math.PI).toFixed(2) : null;
    if (topSlopeDeg) {
      annotations.push({
        type: 'TEXT',
        x: sideOriginX + TP * 0.55,
        y: yWebTop + g.TH * 0.95 + 32,
        text: `${topSlopeDeg}°`,
        height: 26,
      });
    }
    if (botSlopeDeg) {
      annotations.push({
        type: 'TEXT',
        x: sideOriginX + BP * 0.55,
        y: yBotHaunch - g.BH * 0.35 - 30,
        text: `${botSlopeDeg}°`,
        height: 26,
      });
    }

    // -- Leaders (matching PDF callouts) --
    annotations.push({
      type: 'LEADER',
      pts: [[LP, H - tFlat / 2], [LP + 145, H + 85], [LP + 300, H + 85]],
      lines: [`FLAT ${fmt(dFlat)}x${fmt(tFlat)}`],
      height: 28,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[LP - 120, H - 140], [LP + 145, H - 70], [LP + 420, H - 70]],
      lines: [`SHEET ${fmt(tSheet)}mm THK.`],
      height: 28,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[LP - 160, yWebStiffHi !== null ? yWebStiffHi : (yWebBot + g.VW * 0.65)], [LP + 145, yTie + 95], [LP + 420, yTie + 95]],
      lines: ['STIFFENER', `FLAT ${fmt(dFlat)}x${fmt(tFlat)}`],
      height: 28,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[LP - 110, 140], [LP + 145, 70], [LP + 420, 70]],
      lines: [`SKIN PLATE ${fmt(tSheet)}MM`],
      height: 28,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[xHole + 6, yTie + 6], [xHole + 55, yTie + 75], [xHole + 88, yTie + 75]],
      lines: [`%%C${fmt(holeDia)}`],
      svgText: `Ø${fmt(holeDia)}`,
      height: 26,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[xsSlotCenters[nBays - 1] + 10, topViewOriginY + dFlat / 2], [LP + 95, topViewOriginY - 50], [LP + 430, topViewOriginY - 50]],
      lines: [`SLOT-${fmt(slotW)}X${fmt(slotL)} (TYP.)`],
      height: 26,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[xsSlotCenters[nBays - 1] + 10, botViewOriginY + botReturn + dFlat / 2], [LP + 95, botViewOriginY + botTotalD + 30], [LP + 430, botViewOriginY + botTotalD + 30]],
      lines: [`SLOT-${fmt(slotW)}X${fmt(slotL)} (TYP.)`],
      height: 26,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[sideOriginX + TP + tSheet + dFlat / 2, H - g.TT / 2], [xSideMax + 160, H - g.TT / 2 - 65], [xSideMax + 260, H - g.TT / 2 - 65]],
      lines: [`SLOT-${fmt(slotW)}X${fmt(slotL)} (TYP.)`],
      height: 26,
    });
    annotations.push({
      type: 'LEADER',
      pts: [[sideOriginX + tSheet + dFlat + 38, yTie], [xSideMax + 160, yTie + 125], [xSideMax + 260, yTie + 125]],
      lines: [`PL-${fmt(plateSize)}X${fmt(plateSize)}X${fmt(tFlat)}`],
      height: 26,
    });

    return {
      spec,
      H,
      LP,
      TP,
      BP,
      yTie,
      nBays,
      actualPitch,
      blocks,
      inserts,
      dimensions,
      annotations,
      bounds: {
        sideOriginX,
        xSideMax,
        topViewOriginY,
        yTopEnd,
        botViewOriginY,
        yBotEnd,
      },
    };
  }

  function generateStandardPanelDxf(customSpec, baseTemplateStr) {
    const model = buildStandardPanelModel(customSpec);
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

    const dimScale = 16;
    const dimStyle = [
      '  0', 'DIMSTYLE', '105', '5F', '330', '4', '100', 'AcDbSymbolTableRecord', '100', 'AcDbDimStyleTableRecord',
      '  2', 'STD_PANEL_DIM', ' 70', '0', '  3', '', '  4', '', ' 40', String(dimScale), ' 41', '2.0', ' 42', '0.8',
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
    const emit = (arr, ...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) {
        const val = pairs[i + 1];
        arr.push(String(pairs[i]).padStart(3), typeof val === 'number' ? num(val) : String(val));
      }
    };
    const entity = (out, owner, type, layer, subclass, ...data) => {
      emit(out, 0, type, 5, handle(), 330, owner, 100, 'AcDbEntity', 8, layer, 100, subclass, ...data);
    };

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
            62, 0, ...(e.auxLine ? [6, 'PHANTOMX2'] : []), 100, 'AcDbPolyline', 90, e.pts.length, 70, e.closed ? 1 : 0);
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

    const hTxt = 2.2 * dimScale, asz = 2.0 * dimScale, gap = 0.8 * dimScale, ext = 0.8 * dimScale;
    let dimCount = 0;
    for (const d of model.dimensions) {
      const { a, b, axis, vertical } = d;
      const u0 = vertical ? a[1] : a[0], u1 = vertical ? b[1] : b[0], span = Math.abs(u1 - u0);
      if (span < 1e-6) continue;
      const lo = Math.min(u0, u1), hi = Math.max(u0, u1), ptA = u0 <= u1 ? a : b, ptB = u0 <= u1 ? b : a;
      const angle = vertical ? 90 : 0, world = (al, cr = 0) => (vertical ? [axis - cr, al] : [al, axis + cr]);
      const base = world(hi), mid = (lo + hi) / 2 + (d.shiftAlong || 0), [tx, ty] = world(mid, gap + hTxt / 2 + (d.shiftCross || 0)), label = fmt(span);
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
      entity(entities, modelSpace, 'DIMENSION', 'DIMENSIONS', 'AcDbDimension', 2, name, 3, 'STD_PANEL_DIM',
        10, base[0], 20, base[1], 30, 0, 11, tx, 21, ty, 31, 0, 70, (d.shiftCross || d.shiftAlong) ? 160 : 32, 71, 5, 1, '<>',
        100, 'AcDbAlignedDimension', 13, ptA[0], 23, ptA[1], 33, 0, 14, ptB[0], 24, ptB[1], 34, 0, 50, angle, 100, 'AcDbRotatedDimension');
    }

    for (const ann of model.annotations) {
      if (ann.type === 'CAPTION') {
        entity(entities, modelSpace, 'MTEXT', 'ANNOTATIONS', 'AcDbMText',
          10, ann.x, 20, ann.y, 30, 0, 40, ann.height, 71, 5, 1, '{\\L' + ann.text + '}', 7, 'Arial');
      } else if (ann.type === 'TEXT') {
        entity(entities, modelSpace, 'MTEXT', 'DIMENSIONS', 'AcDbMText',
          62, 61, 10, ann.x, 20, ann.y, 30, 0, 40, ann.height, 71, 5, 1, ann.text.replace('°', '\\U+00B0'), 7, 'Arial');
      } else if (ann.type === 'LEADER') {
        entity(entities, modelSpace, 'LWPOLYLINE', 'ANNOTATIONS', 'AcDbPolyline', 90, ann.pts.length, 70, 0);
        for (const [px, py] of ann.pts) emit(entities, 10, px, 20, py);
        const [ax, ay] = ann.pts[0], [bx, by] = ann.pts[1];
        const ang = Math.atan2(by - ay, bx - ax), c = Math.cos(ang), s = Math.sin(ang);
        emit(entities, 0, 'SOLID', 5, handle(), 330, modelSpace, 100, 'AcDbEntity', 8, 'ANNOTATIONS', 100, 'AcDbTrace',
          10, ax, 20, ay, 30, 0, 11, ax + 34 * c - 8 * s, 21, ay + 34 * s + 8 * c, 31, 0,
          12, ax + 34 * c + 8 * s, 22, ay + 34 * s - 8 * c, 32, 0, 13, ax, 23, ay, 33, 0);
        const [lx, ly] = ann.pts[ann.pts.length - 1];
        const textRight = lx > ann.pts[1][0];
        entity(entities, modelSpace, 'MTEXT', 'ANNOTATIONS', 'AcDbMText',
          10, textRight ? lx + 12 : lx - 12, 20, ly, 30, 0, 40, ann.height,
          71, textRight ? 4 : 6, 1, ann.lines.join('\\P'), 7, 'Arial');
      }
    }

    function makeGuid() {
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
        return '{' + Array.from(b, (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0')).join('').toUpperCase() + '}';
      }
      return '{' + require('crypto').randomUUID().toUpperCase() + '}';
    }

    const xmin = model.bounds.sideOriginX - 320;
    const xmax = model.LP + 550;
    const ymin = model.bounds.botViewOriginY - 220;
    const ymax = model.bounds.yTopEnd + 160;
    const fields = {
      ACTIVE: 'STD_PANEL_DIM', SCALE: dimScale, EXT: 0.8,
      MINX: xmin, MINY: ymin, MAXX: xmax, MAXY: ymax,
      CX: (xmin + xmax) / 2, CY: (ymin + ymax) / 2, VIEW: 2800,
      COUNT: 3 + blockCount + dimCount, SEED: handle(),
      FINGERPRINTGUID: makeGuid(), VERSIONGUID: makeGuid(),
      RECORDS: records.join('\n'), BLOCKS: blocks.join('\n'), ENTITIES: entities.join('\n'),
    };
    const dxf = tpl.replace(/@([A-Z]+)@/g, (_, k) => (typeof fields[k] === 'number' ? num(fields[k]) : fields[k])).replace(/\n/g, '\r\n');
    return { dxf, model };
  }

  if (typeof require !== 'undefined' && typeof module === 'object' && require.main === module) {
    const fs = require('fs');
    const path = require('path');
    const outPath = process.argv[2] || path.join(__dirname, 'Standard_Shuttering_Panel.dxf');
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    const m = html.match(/const dxfTemplate = "(.*?)";/s);
    if (!m) throw new Error('Could not locate dxfTemplate in index.html');
    const tpl = m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
    const { dxf, model } = generateStandardPanelDxf(DEFAULT_STANDARD_PANEL_SPEC, tpl);
    fs.writeFileSync(outPath, dxf, 'utf8');
    console.log(JSON.stringify({
      outPath,
      bytes: Buffer.byteLength(dxf, 'utf8'),
      H: model.H,
      LP: model.LP,
      TP: model.TP,
      BP: model.BP,
      yTie: model.yTie,
      blocks: [...model.blocks.keys()],
      inserts: model.inserts.length,
    }, null, 2));
  }

  return { DEFAULT_STANDARD_PANEL_SPEC, buildStandardPanelModel, generateStandardPanelDxf };
}));
