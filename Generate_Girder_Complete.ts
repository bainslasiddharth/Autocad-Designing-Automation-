interface GirderParams {
  // Cross-section & vertical divisions (mm)
  BT: number;
  BB: number;
  WT: number;
  TT: number; // V1 - Top flange thickness
  TH: number; // V2 - Top haunch depth
  VW: number; // V3 - Vertical web height
  BH: number; // V4 - Bottom haunch depth
  TB: number; // V5 - Bottom flange thickness
  // Longitudinal Plan & Elevation (mm)
  L: number;
  EW: number;
  CW: number;
  EL: number;
  TL: number;
  RC: number;
  // Metadata & annotation settings
  concreteDensity: number;
  TXT: number;
  OFF: number;
  S: number;
  // Derived values
  H: number;
  CL: number;
  TP: number;
  BP: number;
}

interface GirderOutput {
  success: boolean;
  message: string;
  calculated?: {
    H: number;
    CL: number;
    TP: number;
    BP: number;
  };
  dxfContent?: string;
}

function main(
  workbook: ExcelScript.Workbook,
  // Cross-Section & Vertical Divisions (mm)
  BT: number = 1000,
  BB: number = 800,
  WT: number = 275,
  TT: number = 150,
  TH: number = 100,
  VW: number = 600,
  BH: number = 150,
  TB: number = 200,
  // Longitudinal Plan & Side Elevation (mm)
  L: number = 19300,
  EW: number = 850,
  CW: number = 300,
  EL: number = 1200,
  TL: number = 1650,
  RC: number = 10,
  // Metadata & Annotation Settings
  concreteDensity: number = 2500,
  TXT: number = 30,
  OFF: number = 250,
  S: number = 1,
  // Section Toggles (controlled by landing page checkboxes)
  includeSection: boolean = true,
  includePlanAndElevation: boolean = true
): GirderOutput {
  // Derived dimensions
  const H = TT + TH + VW + BH + TB;
  const CL = L - 2 * EL - 2 * TL;
  const TP = (BT - WT) / 2;
  const BP = (BB - WT) / 2;

  const p: GirderParams = {
    BT, BB, WT, TT, TH, VW, BH, TB,
    L, EW, CW, EL, TL, RC,
    concreteDensity, TXT, OFF, S,
    H, CL, TP, BP
  };

  // 1. Update Excel INPUT sheet
  setupUnifiedInputSheet(workbook, p);

  // 2. Validate inputs
  const validationError = validateInputs(p, includeSection, includePlanAndElevation);
  if (validationError) {
    return { success: false, message: validationError };
  }

  // 3. Build DXF entities by section
  const entities: string[] = [];
  const annTxt = p.TXT * p.S;

  // Dynamic Y-baseline for Elevation & Cross-Section so nothing overlaps Plan
  const yElevBottom = -(p.EW / 2 + 1200 + p.H + 800);

  // --- SECTION 1: CROSS-SECTION VIEW ---
  if (includeSection) {
    // Align vertically with Side Elevation, offset cleanly to the left
    const secCenterX = -(Math.max(p.BT, p.BB) / 2 + 6 * p.OFF + 600);
    drawCrossSection(entities, p, secCenterX, yElevBottom, annTxt);
  }

  // --- SECTION 2: PLAN VIEW & SIDE ELEVATION ---
  if (includePlanAndElevation) {
    const x1 = p.EL;
    const x2 = p.EL + p.TL;
    const x3 = x2 + p.CL;
    const x4 = x3 + p.TL;

    drawPlanView(entities, p, x1, x2, x3, x4, annTxt);
    drawSideElevation(entities, p, x1, x2, x3, x4, yElevBottom, annTxt);
  }

  if (entities.length === 0) {
    return {
      success: false,
      message: "No views selected. Enable at least one drawing section."
    };
  }

  // 4. Assemble unified DXF file
  return {
    success: true,
    message: "Unified Girder Excel sheet updated and DXF generated successfully.",
    calculated: { H, CL, TP, BP },
    dxfContent: buildDxfDocument(entities)
  };
}

// ===========================================================
// 1. UNIFIED EXCEL INPUT SHEET SETUP
// ===========================================================
function setupUnifiedInputSheet(workbook: ExcelScript.Workbook, p: GirderParams) {
  let ws = workbook.getWorksheet("INPUT");
  if (!ws) {
    ws = workbook.addWorksheet("INPUT");
  }
  ws.getUsedRange()?.clear();

  ws.getRange("A1:C1").merge();
  ws.getRange("A1").setValue("I-GIRDER UNIFIED GENERATOR - INPUT PARAMETERS");
  ws.getRange("A1").getFormat().getFont().setBold(true);
  ws.getRange("A1").getFormat().getFont().setSize(14);

  ws.getRange("A3:C3").setValues([["PARAMETER", "VALUE", "DESCRIPTION"]]);
  ws.getRange("A3:C3").getFormat().getFont().setBold(true);
  ws.getRange("A3:C3").getFormat().getFill().setColor("#D2E1F0");

  const rows: (string | number)[][] = [
    ["BT", p.BT, "Top Flange Width (mm)"],
    ["BB", p.BB, "Bottom Flange Width (mm)"],
    ["WT", p.WT, "Central Web Width (mm)"],
    ["TT (V1)", p.TT, "Top Flange Thickness / Top Division (mm)"],
    ["TH (V2)", p.TH, "Top Haunch Depth / 2nd Division (mm)"],
    ["VW (V3)", p.VW, "Vertical Web Height / Central Division (mm)"],
    ["BH (V4)", p.BH, "Bottom Haunch Depth / 4th Division (mm)"],
    ["TB (V5)", p.TB, "Bottom Flange Thickness / Bottom Division (mm)"],
    ["L", p.L, "Overall Girder Length (mm)"],
    ["EW", p.EW, "End Outside Width in Plan (mm)"],
    ["CW", p.CW, "Central Internal Width in Plan (mm)"],
    ["EL", p.EL, "End Straight Length (mm)"],
    ["TL", p.TL, "Transition Length (mm)"],
    ["RC", p.RC, "Ribs per Transition (adjustable)"],
    ["DENSITY", p.concreteDensity, "Concrete Density (kg/m3)"],
    ["TXT", p.TXT, "Dimension Text Height (mm)"],
    ["OFF", p.OFF, "Dimension Offset (mm)"],
    ["S", p.S, "Annotation Scale Factor"]
  ];

  ws.getRange("A4:C21").setValues(rows);
  ws.getRange("B4:B21").getFormat().getFill().setColor("#FFFAD2");

  // Calculated parameters section
  ws.getRange("A23:C23").setValues([["CALCULATED", "VALUE", "DESCRIPTION"]]);
  ws.getRange("A23:C23").getFormat().getFont().setBold(true);
  ws.getRange("A23:C23").getFormat().getFill().setColor("#D2E1F0");

  ws.getRange("A24:A27").setValues([["H"], ["CL"], ["TP"], ["BP"]]);
  ws.getRange("B24").setFormula("=SUM(B7:B11)");
  ws.getRange("B25").setFormula("=B12-2*B15-2*B16");
  ws.getRange("B26").setFormula("=(B4-B6)/2");
  ws.getRange("B27").setFormula("=(B5-B6)/2");
  ws.getRange("C24:C27").setValues([
    ["Overall Girder Depth (mm)"],
    ["Central Straight Length (mm)"],
    ["Top Flange Projection (mm)"],
    ["Bottom Flange Projection (mm)"]
  ]);
  ws.getRange("B24:B27").getFormat().getFill().setColor("#E1F0E1");

  ws.getRange("A:A").getFormat().setColumnWidth(110);
  ws.getRange("B:B").getFormat().setColumnWidth(100);
  ws.getRange("C:C").getFormat().setColumnWidth(290);
}

// ===========================================================
// 2. VALIDATION
// ===========================================================
function validateInputs(
  p: GirderParams,
  includeSection: boolean,
  includePlanAndElevation: boolean
): string | null {
  if (
    p.TT <= 0 || p.TH < 0 || p.VW <= 0 || p.BH < 0 || p.TB <= 0 ||
    p.WT <= 0 || p.TXT <= 0 || p.OFF <= 0 || p.S <= 0
  ) {
    return "All core dimensions and annotation settings must be positive.";
  }

  if (includeSection) {
    if (p.BT <= 0 || p.BB <= 0) {
      return "Top and bottom flange widths (BT, BB) must be positive.";
    }
    if (p.BT < p.WT || p.BB < p.WT) {
      return "Flange widths (BT, BB) cannot be smaller than web width (WT).";
    }
  }

  if (includePlanAndElevation) {
    if (p.L <= 0 || p.EW <= 0 || p.CW <= 0 || p.EL <= 0 || p.TL <= 0) {
      return "Plan and elevation lengths/widths (L, EW, CW, EL, TL) must be positive.";
    }
    if (p.CL <= 0) {
      return "Calculated central length (CL) is invalid. Ensure L is greater than 2*EL + 2*TL.";
    }
    if (p.CW <= p.WT || p.EW <= p.CW) {
      return "Check EW, CW, and WT. Expected EW > CW > WT.";
    }
    if (p.RC < 0 || p.RC > 100) {
      return "Rib count (RC) must be between 0 and 100.";
    }
  }

  return null;
}

// ===========================================================
// 3. SECTION 1: CROSS-SECTION VIEW (FROM CODE 2)
// ===========================================================
function drawCrossSection(
  entities: string[],
  p: GirderParams,
  cx: number,
  y0: number,
  txt: number
) {
  const { BT, BB, WT, TT, TH, VW, BH, TB, H, OFF } = p;

  const pts: [number, number][] = [
    [cx - BT / 2, y0 + H],
    [cx + BT / 2, y0 + H],
    [cx + BT / 2, y0 + H - TT],
    [cx + WT / 2, y0 + H - TT - TH],
    [cx + WT / 2, y0 + TB + BH],
    [cx + BB / 2, y0 + TB],
    [cx + BB / 2, y0],
    [cx - BB / 2, y0],
    [cx - BB / 2, y0 + TB],
    [cx - WT / 2, y0 + TB + BH],
    [cx - WT / 2, y0 + H - TT - TH],
    [cx - BT / 2, y0 + H - TT]
  ];

  // 12-point outline
  for (let i = 0; i < pts.length; i++) {
    const next = (i + 1) % pts.length;
    addLine(entities, pts[i][0], pts[i][1], pts[next][0], pts[next][1], "GIRDER_OUTLINE");
  }

  // Vertical centreline
  addLine(entities, cx, y0 - OFF * 0.5, cx, y0 + H + OFF * 0.5, "CENTRELINE");

  // Cross-section dimensions
  dimH(entities, cx - BT / 2, cx + BT / 2, y0 + H, y0 + H + OFF, `BT = ${fmt(BT)}`, txt);
  dimH(entities, cx - BB / 2, cx + BB / 2, y0, y0 - OFF, `BB = ${fmt(BB)}`, txt);
  dimH(entities, cx - WT / 2, cx + WT / 2, y0 + TB + BH + VW / 2, y0 + TB + BH + VW / 2, `WT = ${fmt(WT)}`, txt);

  dimV(entities, cx + BT / 2, y0, y0 + H, cx + BT / 2 + OFF, `H = ${fmt(H)}`, txt);
  dimV(entities, cx + BT / 2, y0 + H - TT, y0 + H, cx + BT / 2 + 2 * OFF, `TT = ${fmt(TT)}`, txt);
  dimV(entities, cx + WT / 2, y0 + H - TT - TH, y0 + H - TT, cx + BT / 2 + 3 * OFF, `TH = ${fmt(TH)}`, txt);
  dimV(entities, cx + WT / 2, y0 + TB + BH, y0 + TB + BH + VW, cx + BT / 2 + 4 * OFF, `VW = ${fmt(VW)}`, txt);
  dimV(entities, cx + WT / 2, y0 + TB, y0 + TB + BH, cx + BB / 2 + 2 * OFF, `BH = ${fmt(BH)}`, txt);
  dimV(entities, cx + BB / 2, y0, y0 + TB, cx + BB / 2 + OFF, `TB = ${fmt(TB)}`, txt);

  addText(entities, "I-GIRDER CROSS-SECTION", cx - BT / 2, y0 + H + 3 * OFF, txt, "ANNOTATIONS");
}

// ===========================================================
// 4. SECTION 2A: PLAN VIEW (FROM CODE 1)
// ===========================================================
function drawPlanView(
  entities: string[],
  p: GirderParams,
  x1: number, x2: number, x3: number, x4: number,
  txt: number
) {
  const { L, EW, CW, WT, OFF } = p;
  const y0 = 0;
  const he = EW / 2;
  const hc = CW / 2;
  const hw = WT / 2;
  const midX = (x2 + x3) / 2;

  // Outside boundary
  addLine(entities, 0, y0 - he, L, y0 - he, "GIRDER_OUTLINE");
  addLine(entities, 0, y0 + he, L, y0 + he, "GIRDER_OUTLINE");
  addLine(entities, 0, y0 - he, 0, y0 + he, "GIRDER_OUTLINE");
  addLine(entities, L, y0 - he, L, y0 + he, "GIRDER_OUTLINE");

  // Internal tapered lines (lower & upper)
  addLine(entities, x1, y0 - he, x2, y0 - hc, "DETAIL_LINES");
  addLine(entities, x2, y0 - hc, x3, y0 - hc, "DETAIL_LINES");
  addLine(entities, x3, y0 - hc, x4, y0 - he, "DETAIL_LINES");

  addLine(entities, x1, y0 + he, x2, y0 + hc, "DETAIL_LINES");
  addLine(entities, x2, y0 + hc, x3, y0 + hc, "DETAIL_LINES");
  addLine(entities, x3, y0 + hc, x4, y0 + he, "DETAIL_LINES");

  // Central web reference lines & centreline
  addLine(entities, x2, y0 + hw, x3, y0 + hw, "CENTRELINE");
  addLine(entities, x2, y0 - hw, x3, y0 - hw, "CENTRELINE");
  addLine(entities, 0, y0, L, y0, "CENTRELINE");

  // Annotations & Dimensions
  addText(entities, "PLAN OF I-GIRDER", 0, he + 800, txt, "ANNOTATIONS");
  addText(entities, "ALL DIMENSIONS IN mm", 0, y0 - he - 800, txt, "ANNOTATIONS");

  dimH(entities, 0, L, -he, -he - 450, fmt(L), txt);
  dimH(entities, 0, x1, he, he + 200, fmt(x1), txt);
  dimH(entities, x1, x2, he, he + 200, fmt(x2 - x1), txt);
  dimH(entities, x2, x3, he, he + 200, fmt(x3 - x2), txt);
  dimH(entities, x3, x4, he, he + 200, fmt(x4 - x3), txt);
  dimH(entities, x4, L, he, he + 200, fmt(L - x4), txt);

  dimV(entities, 0, y0 - he, y0 + he, -OFF, fmt(EW), txt);
  dimV(entities, midX, y0 - hc, y0 + hc, midX, fmt(CW), txt);
  dimV(entities, midX, y0 - hw, y0 + hw, midX + OFF, fmt(WT), txt);
}

// ===========================================================
// 5. SECTION 2B: SIDE ELEVATION (FROM CODE 1)
// ===========================================================
function drawSideElevation(
  entities: string[],
  p: GirderParams,
  x1: number, x2: number, x3: number, x4: number,
  y0: number,
  txt: number
) {
  const { L, H, TT, TH, VW, BH, TB, RC, OFF } = p;
  const yTop = y0 + H;

  // Vertical division levels measured down from top
  const yA = yTop - TT;
  const yB = yA - TH;
  const yC = yB - VW;
  const yD = yC - BH;

  // Outer elevation rectangle
  addLine(entities, 0, y0, L, y0, "GIRDER_OUTLINE");
  addLine(entities, 0, yTop, L, yTop, "GIRDER_OUTLINE");
  addLine(entities, 0, y0, 0, yTop, "GIRDER_OUTLINE");
  addLine(entities, L, y0, L, yTop, "GIRDER_OUTLINE");

  // The flange edges run end to end. Each web edge runs only between the two tapers.
  addLine(entities, 0, yA, L, yA, "DETAIL_LINES");
  addLine(entities, 0, yD, L, yD, "DETAIL_LINES");

  // With a zero-depth haunch the flange already covers the entire edge.
  if (TH > 0) {
    addLine(entities, x1, yA, x2, yB, "DETAIL_LINES");
    addLine(entities, x2, yB, x3, yB, "DETAIL_LINES");
    addLine(entities, x3, yB, x4, yA, "DETAIL_LINES");
  }
  if (BH > 0) {
    addLine(entities, x1, yD, x2, yC, "DETAIL_LINES");
    addLine(entities, x2, yC, x3, yC, "DETAIL_LINES");
    addLine(entities, x3, yC, x4, yD, "DETAIL_LINES");
  }

  // Close each taper at both ends. RC counts only the interior ribs.
  if (TH > 0 || BH > 0) {
    addLine(entities, x1, yD, x1, yA, "DETAIL_LINES");
    addLine(entities, x2, yC, x2, yB, "DETAIL_LINES");
    addLine(entities, x3, yC, x3, yB, "DETAIL_LINES");
    addLine(entities, x4, yD, x4, yA, "DETAIL_LINES");
  }

  if (RC > 0) {
    for (let i = 1; i <= RC; i++) {
      const t = i / (RC + 1);

      const xxL = x1 + (x2 - x1) * t;
      const upperL = yA + (yB - yA) * t;
      const lowerL = yD + (yC - yD) * t;
      addLine(entities, xxL, lowerL, xxL, upperL, "DETAIL_LINES");

      const xxR = x3 + (x4 - x3) * t;
      const upperR = yB + (yA - yB) * t;
      const lowerR = yC + (yD - yC) * t;
      addLine(entities, xxR, lowerR, xxR, upperR, "DETAIL_LINES");
    }
  }

  // Annotations & Dimensions
  addText(entities, "SIDE ELEVATION OF I-GIRDER", 0, yTop + 500, txt, "ANNOTATIONS");
  addText(entities, "ALL DIMENSIONS IN mm", 0, y0 - 800, txt, "ANNOTATIONS");

  dimH(entities, 0, L, y0, y0 - 450, fmt(L), txt);
  dimH(entities, 0, x1, yTop, yTop + 200, fmt(x1), txt);
  dimH(entities, x1, x2, yTop, yTop + 200, fmt(x2 - x1), txt);
  dimH(entities, x2, x3, yTop, yTop + 200, fmt(x3 - x2), txt);
  dimH(entities, x3, x4, yTop, yTop + 200, fmt(x4 - x3), txt);
  dimH(entities, x4, L, yTop, yTop + 200, fmt(L - x4), txt);

  // Overall depth & vertical chain
  dimV(entities, L, y0, yTop, L + OFF, fmt(H), txt);
  dimV(entities, L, yA, yTop, L + 2 * OFF, fmt(TT), txt);
  dimV(entities, L, yB, yA, L + 2 * OFF, fmt(TH), txt);
  dimV(entities, L, yC, yB, L + 2 * OFF, fmt(VW), txt);
  dimV(entities, L, yD, yC, L + 2 * OFF, fmt(BH), txt);
  dimV(entities, L, y0, yD, L + 2 * OFF, fmt(TB), txt);
}

// ===========================================================
// 6. DXF GEOMETRY & DIMENSION HELPERS
// ===========================================================
function fmt(val: number): string {
  return Number(val.toFixed(2)).toString();
}

function addLine(
  entities: string[],
  x1: number, y1: number,
  x2: number, y2: number,
  layer: string
) {
  entities.push(
    `0\nLINE\n8\n${layer}\n10\n${x1}\n20\n${y1}\n30\n0.0\n11\n${x2}\n21\n${y2}\n31\n0.0`
  );
}

function addText(
  entities: string[],
  text: string,
  x: number, y: number,
  height: number,
  layer: string
) {
  entities.push(
    `0\nTEXT\n8\n${layer}\n10\n${x}\n20\n${y}\n30\n0.0\n40\n${height}\n1\n${text}`
  );
}

function dimH(
  entities: string[],
  x1: number, x2: number,
  featureY: number, dimY: number,
  label: string, textHeight: number
) {
  const arrow = textHeight * 0.25;
  const midX = (x1 + x2) / 2;

  addLine(entities, x1, dimY, x2, dimY, "DIMENSIONS");
  addLine(entities, x1, featureY, x1, dimY, "DIMENSIONS");
  addLine(entities, x2, featureY, x2, dimY, "DIMENSIONS");

  addLine(entities, x1, dimY, x1 + arrow, dimY + arrow, "DIMENSIONS");
  addLine(entities, x1, dimY, x1 + arrow, dimY - arrow, "DIMENSIONS");
  addLine(entities, x2, dimY, x2 - arrow, dimY + arrow, "DIMENSIONS");
  addLine(entities, x2, dimY, x2 - arrow, dimY - arrow, "DIMENSIONS");

  addText(entities, label, midX, dimY + textHeight * 0.3, textHeight, "DIMENSIONS");
}

function dimV(
  entities: string[],
  featureX: number,
  y1: number, y2: number,
  dimX: number,
  label: string, textHeight: number
) {
  const arrow = textHeight * 0.25;
  const midY = (y1 + y2) / 2;

  addLine(entities, dimX, y1, dimX, y2, "DIMENSIONS");
  addLine(entities, featureX, y1, dimX, y1, "DIMENSIONS");
  addLine(entities, featureX, y2, dimX, y2, "DIMENSIONS");

  addLine(entities, dimX, y1, dimX - arrow, y1 + arrow, "DIMENSIONS");
  addLine(entities, dimX, y1, dimX + arrow, y1 + arrow, "DIMENSIONS");
  addLine(entities, dimX, y2, dimX - arrow, y2 - arrow, "DIMENSIONS");
  addLine(entities, dimX, y2, dimX + arrow, y2 - arrow, "DIMENSIONS");

  addText(entities, label, dimX + textHeight * 0.5, midY, textHeight, "DIMENSIONS");
}

function buildDxfDocument(entities: string[]): string {
  const header = [
    "0", "SECTION",
    "2", "TABLES",
    "0", "TABLE",
    "2", "LAYER",
    "70", "5",
    "0", "LAYER", "2", "GIRDER_OUTLINE", "70", "0", "62", "7", "6", "CONTINUOUS",
    "0", "LAYER", "2", "CENTRELINE", "70", "0", "62", "3", "6", "CONTINUOUS",
    "0", "LAYER", "2", "DIMENSIONS", "70", "0", "62", "2", "6", "CONTINUOUS",
    "0", "LAYER", "2", "ANNOTATIONS", "70", "0", "62", "4", "6", "CONTINUOUS",
    "0", "LAYER", "2", "DETAIL_LINES", "70", "0", "62", "8", "6", "CONTINUOUS",
    "0", "ENDTAB",
    "0", "ENDSEC",
    "0", "SECTION",
    "2", "ENTITIES"
  ].join("\n");

  const footer = ["0", "ENDSEC", "0", "EOF"].join("\n");
  return `${header}\n${entities.join("\n")}\n${footer}`;
}
