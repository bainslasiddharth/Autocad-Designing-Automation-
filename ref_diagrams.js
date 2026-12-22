/**
 * Bridge CAD Reference Diagrams (Orthographic Parameter Guides)
 * Renders interactive annotated SVG blueprint drawings matching the parameter
 * codes shown in the Bridge CAD sidebars:
 *   - i-girder (Cross-section, Plan & Elevation)
 *   - side-shutter (5 material blocks, 4mm sheet, 65mm flat, 28x18 slots)
 *   - t-girder (Cross-section & Elevation)
 *   - pier-cap (Plan, Elevation & Side View)
 *   - crash-barrier (Section A-A & Side View)
 *   - jersey-barrier (End Profile & Elevation)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BridgeRefDiagrams = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const META = {
    'i-girder': {
      title: 'I-Girder Reference',
      subtitle: 'Cross-section, half-plan & elevation parameters',
      params: {
        BT: { name: 'Top flange width', unit: 'mm' },
        BB: { name: 'Bottom flange width', unit: 'mm' },
        WT: { name: 'Web width', unit: 'mm' },
        TT: { name: 'Top flange thickness', unit: 'mm' },
        TH: { name: 'Top haunch depth', unit: 'mm' },
        VW: { name: 'Web height', unit: 'mm' },
        BH: { name: 'Bottom haunch depth', unit: 'mm' },
        TB: { name: 'Bottom flange thickness', unit: 'mm' },
        L: { name: 'Overall length', unit: 'mm' },
        EL: { name: 'End straight length', unit: 'mm' },
        TL: { name: 'Transition length', unit: 'mm' },
        EW: { name: 'End outside width (plan)', unit: 'mm' },
        CW: { name: 'Internal transition width (plan)', unit: 'mm' },
        RC: { name: 'Ribs per transition', unit: 'nos' },
        TXT: { name: 'Annotation text height', unit: 'mm' },
        OFF: { name: 'Dimension line offset', unit: 'mm' },
        S: { name: 'Note scale factor', unit: 'x' },
        'ρ': { name: 'Concrete density', unit: 'kg/m³' }
      }
    },
    'side-shutter': {
      title: 'Side Shutter Blocks Reference',
      subtitle: '5 separated material blocks + 28x18 mm obround slots',
      params: {
        BT: { name: 'Top inner shutter face width', unit: 'mm' },
        WT: { name: 'Web inner clearance width', unit: 'mm' },
        BB: { name: 'Bottom inner face width', unit: 'mm' },
        TT: { name: 'Top flange height', unit: 'mm' },
        TH: { name: 'Top haunch depth', unit: 'mm' },
        VW: { name: 'Web height', unit: 'mm' },
        BH: { name: 'Bottom haunch depth', unit: 'mm' },
        TB: { name: 'Bottom flange height', unit: 'mm' },
        t: { name: 'Face sheet thickness (SHUTTER_4MM_SHEET)', unit: 'mm' },
        d: { name: 'Outer & stiffener flat depth', unit: 'mm' }
      }
    },
    'standard-panel': {
      title: 'Standard Shuttering Panel Reference',
      subtitle: '4-view production panel blocks (Side, Elevation, Top & Bottom)',
      params: {
        LP: { name: 'Standard panel length', unit: 'mm' },
        P: { name: 'Vertical rib bay spacing c/c', unit: 'mm' },
        t: { name: 'Skin plate / face sheet thickness', unit: 'mm' },
        d: { name: 'Frame & stiffener flat depth', unit: 'mm' },
        BT: { name: 'Top flange width (sets TP)', unit: 'mm' },
        WT: { name: 'Web width (sets TP/BP)', unit: 'mm' },
        BB: { name: 'Bottom flange width (sets BP)', unit: 'mm' },
        TT: { name: 'Top flange vertical height', unit: 'mm' },
        TH: { name: 'Top haunch depth', unit: 'mm' },
        VW: { name: 'Web vertical height', unit: 'mm' },
        BH: { name: 'Bottom haunch depth', unit: 'mm' },
        TB: { name: 'Bottom flange vertical height', unit: 'mm' }
      }
    },
    't-girder': {
      title: 'T-Girder Reference',
      subtitle: 'Flange, web, haunch, soffit slope & end block geometry',
      params: {
        L: { name: 'Overall length', unit: 'mm' },
        W: { name: 'Flange width', unit: 'mm' },
        B: { name: 'Web width', unit: 'mm' },
        H: { name: 'Full depth (mid-span)', unit: 'mm' },
        D: { name: 'End depth', unit: 'mm' },
        E: { name: 'End flat length (soffit)', unit: 'mm' },
        R: { name: 'Slope length (soffit)', unit: 'mm' },
        F: { name: 'Flange thickness', unit: 'mm' },
        A: { name: 'Haunch horizontal width', unit: 'mm' },
        V: { name: 'Haunch vertical depth', unit: 'mm' },
        C: { name: 'Bottom chamfer size', unit: 'mm' },
        I: { name: 'End inset to block', unit: 'mm' },
        K: { name: 'End block length', unit: 'mm' },
        J: { name: 'End block depth', unit: 'mm' }
      }
    },
    'pier-cap': {
      title: 'Pier Cap Reference',
      subtitle: 'Plan, elevation & side view with hidden pier rings',
      params: {
        W: { name: 'Pier cap width', unit: 'mm' },
        EL: { name: 'Cantilever length (each end)', unit: 'mm' },
        CL: { name: 'Central pier zone length', unit: 'mm' },
        '2·EL+CL': { name: 'Overall length (auto L = 2·EL + CL)', unit: 'mm' },
        H: { name: 'Full depth at pier', unit: 'mm' },
        HE: { name: 'End cantilever depth', unit: 'mm' },
        OD: { name: 'Outer pier ring diameter', unit: 'mm' },
        ID: { name: 'Inner pier ring diameter', unit: 'mm' }
      }
    },
    'crash-barrier': {
      title: 'Crash Barrier Reference',
      subtitle: 'Section A-A profile slopes/radii & side elevation',
      params: {
        W: { name: 'Base width', unit: 'mm' },
        H: { name: 'Overall height', unit: 'mm' },
        B: { name: 'Back vertical base height', unit: 'mm' },
        L: { name: 'Section length', unit: 'mm' },
        T: { name: 'Top crown width', unit: 'mm' },
        A: { name: 'Left back-face top inset', unit: 'mm' },
        F: { name: 'Upper front face horizontal offset', unit: 'mm' },
        U: { name: 'Upper slope intersection height', unit: 'mm' },
        D: { name: 'Lower slope intersection height', unit: 'mm' },
        R: { name: 'Upper fillet radius', unit: 'mm' },
        S: { name: 'Lower fillet radius', unit: 'mm' }
      }
    },
    'jersey-barrier': {
      title: 'Jersey Barrier Reference',
      subtitle: 'Symmetrical end profile & longitudinal length',
      params: {
        L: { name: 'Overall length', unit: 'mm' },
        W: { name: 'Base width', unit: 'mm' },
        H: { name: 'Overall height', unit: 'mm' },
        T: { name: 'Crown width', unit: 'mm' },
        B: { name: 'Lower vertical base height', unit: 'mm' },
        S: { name: 'Lower slope vertical rise', unit: 'mm' },
        V: { name: 'Curved neck vertical rise', unit: 'mm' },
        F: { name: 'Curved neck horizontal inset', unit: 'mm' },
        R: { name: 'Curved neck radius', unit: 'mm' }
      }
    }
  };

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtVal(v) {
    if (v == null || Number.isNaN(v)) return '';
    return Number(Number(v).toFixed(1)).toString();
  }

  function defsMarkup() {
    return `<defs>
      <style>
        .ref-sec-title{font:700 9.5px Arial,sans-serif;letter-spacing:.7px;fill:#475569}
        .ref-item,.ref-tag{pointer-events:bounding-box}
        .ref-cl{stroke:#16a34a;stroke-width:1;stroke-dasharray:6 3 1.5 3}
        .ref-detail{stroke:#64748b;stroke-width:.95;stroke-dasharray:3 2}
        .ref-ext{stroke:#0284c7;stroke-width:.9;stroke-opacity:.7}
        .ref-dim{stroke:#0284c7;stroke-width:1.25}
        .ref-ldr{stroke:#0284c7;stroke-width:.9;stroke-dasharray:2 2}
        .ref-tag rect{fill:#ffffff;stroke:#0284c7;stroke-width:1.15}
        .ref-tag text{font:700 9.5px monospace;fill:#0f172a}
        .ref-item.is-hot .ref-dim,.ref-item.is-hot .ref-ext,.ref-item.is-hot .ref-ldr{stroke:#ea580c;stroke-width:1.9;stroke-opacity:1}
        .ref-item.is-hot .ref-dot{fill:#ea580c}
        .ref-tag.is-hot rect,.ref-item.is-hot .ref-tag rect{fill:#fff7ed;stroke:#ea580c;stroke-width:1.7}
        .ref-tag.is-hot text,.ref-item.is-hot .ref-tag text{fill:#c2410c}
      </style>
      <pattern id="refGrid" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M16 0H0V16" fill="none" stroke="#e2e8f0" stroke-width="0.6" stroke-opacity="0.65"/>
      </pattern>
      <pattern id="refHatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1="0" y1="0" x2="0" y2="12" stroke="#94a3b8" stroke-width="0.7" stroke-opacity="0.32"/>
      </pattern>
      <marker id="arrE" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
        <path d="M0,1.5 L9,5 L0,8.5 z" fill="context-stroke"/>
      </marker>
      <marker id="arrS" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
        <path d="M10,1.5 L1,5 L10,8.5 z" fill="context-stroke"/>
      </marker>
    </defs>`;
  }

  function pill(code, x, y, values, showValues, activeParam, minW) {
    const val = showValues && values && values[code] != null ? fmtVal(values[code]) : '';
    const text = val ? `${code}=${val}` : code;
    const w = Math.max(minW || 24, text.length * 6.5 + 10);
    const h = 16;
    const isHot = activeParam === code;
    return `<g class="ref-tag${isHot ? ' is-hot' : ''}" data-param="${esc(code)}">
      <rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="3.5"/>
      <text x="${x.toFixed(1)}" y="${(y + 3.4).toFixed(1)}" text-anchor="middle">${esc(text)}</text>
    </g>`;
  }

  function dimH(code, x1, x2, y, fy1, fy2, opts) {
    const o = opts || {};
    const isHot = o.active === code;
    const ext = [];
    if (fy1 != null) ext.push(`<line class="ref-ext" x1="${x1}" y1="${fy1}" x2="${x1}" y2="${y + (y >= fy1 ? 4 : -4)}"/>`);
    if (fy2 != null) ext.push(`<line class="ref-ext" x1="${x2}" y1="${fy2}" x2="${x2}" y2="${y + (y >= fy2 ? 4 : -4)}"/>`);
    const px = o.px != null ? o.px : (x1 + x2) / 2;
    const py = o.py != null ? o.py : y;
    const span = Math.abs(x2 - x1);
    const shaft = span >= 16
      ? `<line class="ref-dim" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" marker-start="url(#arrS)" marker-end="url(#arrE)"/>`
      : `<line class="ref-dim" x1="${Math.min(x1, x2) - 12}" y1="${y}" x2="${Math.min(x1, x2)}" y2="${y}" marker-end="url(#arrE)"/><line class="ref-dim" x1="${Math.max(x1, x2) + 12}" y1="${y}" x2="${Math.max(x1, x2)}" y2="${y}" marker-end="url(#arrE)"/>`;
    return `<g class="ref-item${isHot ? ' is-hot' : ''}" data-param="${esc(code)}">${ext.join('')}${shaft}${pill(code, px, py, o.values, o.showValues, o.active)}</g>`;
  }

  function dimV(code, x, y1, y2, fx1, fx2, opts) {
    const o = opts || {};
    const isHot = o.active === code;
    const ext = [];
    if (fx1 != null) ext.push(`<line class="ref-ext" x1="${fx1}" y1="${y1}" x2="${x + (x >= fx1 ? 4 : -4)}" y2="${y1}"/>`);
    if (fx2 != null) ext.push(`<line class="ref-ext" x1="${fx2}" y1="${y2}" x2="${x + (x >= fx2 ? 4 : -4)}" y2="${y2}"/>`);
    const px = o.px != null ? o.px : x;
    const py = o.py != null ? o.py : (y1 + y2) / 2;
    const span = Math.abs(y2 - y1);
    const shaft = span >= 16
      ? `<line class="ref-dim" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" marker-start="url(#arrS)" marker-end="url(#arrE)"/>`
      : `<line class="ref-dim" x1="${x}" y1="${Math.min(y1, y2) - 10}" x2="${x}" y2="${Math.min(y1, y2)}" marker-end="url(#arrE)"/><line class="ref-dim" x1="${x}" y1="${Math.max(y1, y2) + 10}" x2="${x}" y2="${Math.max(y1, y2)}" marker-end="url(#arrE)"/>`;
    const ldr = o.px != null && Math.abs(o.px - x) > 18
      ? `<line class="ref-ldr" x1="${x}" y1="${(y1 + y2) / 2}" x2="${o.px}" y2="${py}"/>`
      : '';
    return `<g class="ref-item${isHot ? ' is-hot' : ''}" data-param="${esc(code)}">${ext.join('')}${shaft}${ldr}${pill(code, px, py, o.values, o.showValues, o.active)}</g>`;
  }

  function callout(code, tx, ty, bx, by, opts) {
    const o = opts || {};
    const isHot = o.active === code;
    return `<g class="ref-item${isHot ? ' is-hot' : ''}" data-param="${esc(code)}">
      <circle cx="${tx}" cy="${ty}" r="2.2" fill="#0284c7" class="ref-dot"/>
      <polyline class="ref-dim" points="${tx},${ty} ${bx},${by}" fill="none"/>
      ${pill(code, bx, by, o.values, o.showValues, o.active)}
    </g>`;
  }

  function sectionHeader(title, y, x) {
    return `<text x="${x || 14}" y="${y}" class="ref-sec-title">${esc(title)}</text>`;
  }

  function buildIGirderSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const cx = 158;
    // Cross-section polygon (total H: 46..210)
    const secPts = [
      [cx - 66, 46], [cx + 66, 46], [cx + 66, 64], [cx + 20, 82], [cx + 20, 174],
      [cx + 54, 192], [cx + 54, 210], [cx - 54, 210], [cx - 54, 192], [cx - 20, 174],
      [cx - 20, 82], [cx - 66, 64]
    ].map(p => p.join(',')).join(' ');

    // Right vertical breakdown cleanly staggered in X/Y so zero badges collide
    const vTT = dimV('TT', 252, 46, 64, cx + 66, cx + 66, { ...o, px: 300, py: 52 });
    const vTH = dimV('TH', 252, 64, 82, cx + 66, cx + 20, { ...o, px: 344, py: 78 });
    const vVW = dimV('VW', 252, 82, 174, cx + 20, cx + 20, { ...o, px: 252, py: 128 });
    const vBH = dimV('BH', 252, 174, 192, cx + 20, cx + 54, { ...o, px: 344, py: 178 });
    const vTB = dimV('TB', 252, 192, 210, cx + 54, cx + 54, { ...o, px: 300, py: 204 });

    // Derived total H visual guide on left
    const hGuide = `<g class="ref-muted">
      <line class="ref-ext" x1="${cx - 66}" y1="46" x2="48" y2="46"/>
      <line class="ref-ext" x1="${cx - 54}" y1="210" x2="48" y2="210"/>
      <line x1="54" y1="46" x2="54" y2="210" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 2" marker-start="url(#arrS)" marker-end="url(#arrE)"/>
      <text x="48" y="131" text-anchor="end" font-size="9.5" fill="#64748b" font-family="monospace">H</text>
    </g>`;

    // Plan & Elevation (x = 52..344)
    const x0 = 52, x1 = 98, x2 = 156, x3 = 232, x4 = 290, x5 = 344;
    const yp = 290;
    const planRibs = [1, 2, 3].map(i => {
      const rxL = x1 + ((x2 - x1) * i) / 4;
      const rxR = x3 + ((x4 - x3) * i) / 4;
      return `<line x1="${rxL}" y1="362" x2="${rxL}" y2="404" class="ref-detail"/><line x1="${rxR}" y1="362" x2="${rxR}" y2="404" class="ref-detail"/>`;
    }).join('');

    return `<svg viewBox="0 0 380 486" width="100%" class="ref-svg" role="img" aria-label="I-Girder annotated reference drawing">
      ${defsMarkup()}
      <rect width="380" height="486" fill="#f8fafc"/>
      <rect width="380" height="486" fill="url(#refGrid)"/>
      ${sectionHeader('CROSS-SECTION', 16)}
      <polygon points="${secPts}" fill="url(#refHatch)" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="${cx}" y1="38" x2="${cx}" y2="218" class="ref-cl"/>
      ${hGuide}
      ${dimH('BT', cx - 66, cx + 66, 28, 46, 46, o)}
      ${dimH('WT', cx - 20, cx + 20, 128, null, null, { ...o, py: 112 })}
      ${dimH('BB', cx - 54, cx + 54, 227, 210, 210, o)}
      ${vTT}${vTH}${vVW}${vBH}${vTB}
      ${callout('OFF', cx - 66, 37, 42, 28, o)}

      <line x1="12" y1="247" x2="368" y2="247" stroke="#e2e8f0" stroke-width="1"/>
      ${sectionHeader('PLAN & ELEVATION', 262)}
      <!-- Plan view -->
      <rect x="${x0}" y="${yp - 22}" width="${x5 - x0}" height="44" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <polyline points="${x1},${yp - 22} ${x2},${yp - 9} ${x3},${yp - 9} ${x4},${yp - 22}" fill="none" stroke="#475569" stroke-width="1.1"/>
      <polyline points="${x1},${yp + 22} ${x2},${yp + 9} ${x3},${yp + 9} ${x4},${yp + 22}" fill="none" stroke="#475569" stroke-width="1.1"/>
      <line x1="${x0 - 6}" y1="${yp}" x2="${x5 + 6}" y2="${yp}" class="ref-cl"/>
      ${dimV('EW', 25, yp - 22, yp + 22, x0, x0, o)}
      ${dimV('CW', 194, yp - 9, yp + 9, null, null, { ...o, px: 194, py: yp })}

      <!-- Elevation view -->
      <rect x="${x0}" y="352" width="${x5 - x0}" height="62" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <line x1="${x0}" y1="360" x2="${x5}" y2="360" class="ref-detail"/>
      <line x1="${x0}" y1="406" x2="${x5}" y2="406" class="ref-detail"/>
      <polyline points="${x1},360 ${x2},367 ${x3},367 ${x4},360" fill="none" stroke="#1e293b" stroke-width="1.1"/>
      <polyline points="${x1},406 ${x2},399 ${x3},399 ${x4},406" fill="none" stroke="#1e293b" stroke-width="1.1"/>
      <line x1="${x1}" y1="360" x2="${x1}" y2="406" class="ref-detail"/>
      <line x1="${x2}" y1="367" x2="${x2}" y2="399" class="ref-detail"/>
      <line x1="${x3}" y1="367" x2="${x3}" y2="399" class="ref-detail"/>
      <line x1="${x4}" y1="360" x2="${x4}" y2="406" class="ref-detail"/>
      ${planRibs}
      ${dimH('EL', x0, x1, 434, 414, 414, o)}
      ${dimH('TL', x1, x2, 434, 414, 414, o)}
      <text x="194" y="438" text-anchor="middle" font-size="9" fill="#64748b" font-family="monospace">CL</text>
      ${callout('RC', 258, 382, 266, 336, o)}
      ${dimH('L', x0, x5, 461, 414, 414, o)}

      <!-- Annotation key strip for TXT / S -->
      <rect x="14" y="472" width="352" height="12" rx="3" fill="none"/>
      ${pill('TXT', 260, 260, values, showValues, active, 32)}
      ${pill('S', 316, 260, values, showValues, active, 24)}
    </svg>`;
  }

  function buildSideShutterSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const cx = 152;
    const rightInner = [[cx + 56, 56], [cx + 56, 82], [cx + 16, 102], [cx + 16, 286], [cx + 42, 308], [cx + 42, 356]];
    const drawSide = (sign) => {
      const sheetOuter = rightInner.map(([x, y]) => [cx + sign * (Math.abs(x - cx) + 4), y]).map(p => p.join(',')).join(' ');
      const innerStr = rightInner.map(([x, y]) => [cx + sign * Math.abs(x - cx), y].join(',')).join(' ');
      const outer = rightInner.map(([x, y]) => [cx + sign * (Math.abs(x - cx) + 18), y]);
      const outerBox = [
        [cx + sign * (56 + 4), 56], [cx + sign * (56 + 18), 56],
        [cx + sign * (56 + 18), 86], [cx + sign * (16 + 18), 107],
        [cx + sign * (16 + 18), 282], [cx + sign * (42 + 18), 303],
        [cx + sign * (42 + 18), 356], [cx + sign * (42 + 4), 356],
        [cx + sign * (42 + 4), 308], [cx + sign * (16 + 4), 286],
        [cx + sign * (16 + 4), 102], [cx + sign * (56 + 4), 82]
      ].map(p => p.join(',')).join(' ');
      const slots = [69, 128, 174, 220, 266, 330].map(sy => {
        const sx = sy < 95 ? cx + sign * 67 : sy > 300 ? cx + sign * 53 : cx + sign * 27;
        return `<rect x="${sx - 2.4}" y="${sy - 4.2}" width="4.8" height="8.4" rx="2.4" fill="#ffffff" stroke="#ea580c" stroke-width="1"/>`;
      }).join('');
      const stiffYs = [150, 198, 244];
      const stiffs = stiffYs.map(sy => `<rect x="${cx + sign * 20 - (sign < 0 ? 14 : 0)}" y="${sy - 1.5}" width="14" height="3" fill="#16a34a"/>`).join('');
      const cleats = [150, 244].map(sy => `<rect x="${cx + sign * 16 - (sign < 0 ? 4 : 0)}" y="${sy - 5}" width="4" height="10" fill="#c026d3"/>`).join('');
      const endCaps = [
        `<rect x="${cx + sign * 60 - (sign < 0 ? 14 : 0)}" y="56" width="14" height="3.5" fill="#ca8a04"/>`,
        `<rect x="${cx + sign * 46 - (sign < 0 ? 14 : 0)}" y="352.5" width="14" height="3.5" fill="#ca8a04"/>`
      ].join('');
      return `
        <polygon points="${outerBox}" fill="#fff7ed" stroke="#ea580c" stroke-width="1.3"/>
        <polyline points="${innerStr}" fill="none" stroke="#0891b2" stroke-width="2.6"/>
        <polyline points="${sheetOuter}" fill="none" stroke="#06b6d4" stroke-width="1"/>
        ${endCaps}${stiffs}${cleats}${slots}
      `;
    };
    const rTT = dimV('TT', 252, 56, 82, cx + 56, cx + 56, { ...o, px: 300, py: 66 });
    const rTH = dimV('TH', 252, 82, 102, cx + 56, cx + 16, { ...o, px: 344, py: 94 });
    const rVW = dimV('VW', 252, 102, 286, cx + 16, cx + 16, { ...o, px: 252, py: 194 });
    const rBH = dimV('BH', 252, 286, 308, cx + 16, cx + 42, { ...o, px: 344, py: 292 });
    const rTB = dimV('TB', 252, 308, 356, cx + 42, cx + 42, { ...o, px: 300, py: 332 });

    return `<svg viewBox="0 0 380 470" width="100%" class="ref-svg" role="img" aria-label="Side Shutter Material Blocks Reference">
      ${defsMarkup()}
      <rect width="380" height="470" fill="#f8fafc"/>
      <rect width="380" height="470" fill="url(#refGrid)"/>
      ${sectionHeader('SIDE SHUTTER ASSEMBLY (5 BLOCKS)', 16)}
      ${drawSide(1)}${drawSide(-1)}
      <line x1="${cx}" y1="46" x2="${cx}" y2="365" class="ref-cl"/>
      ${dimH('BT', cx - 56, cx + 56, 36, 56, 56, o)}
      ${dimH('t', cx - 60, cx - 56, 20, 56, 56, { ...o, px: cx - 72, py: 20 })}
      ${dimH('d', cx - 74, cx - 60, 42, 56, 56, { ...o, px: cx - 86, py: 42 })}
      ${dimH('WT', cx - 16, cx + 16, 194, null, null, { ...o, py: 194 })}
      ${dimH('BB', cx - 42, cx + 42, 376, 356, 356, o)}
      ${rTT}${rTH}${rVW}${rBH}${rTB}

      <!-- Color key legend box at bottom -->
      <rect x="16" y="398" width="348" height="62" rx="6" fill="#ffffff" stroke="#cbd5e1"/>
      <circle cx="28" cy="412" r="4" fill="#0891b2"/><text x="37" y="415" font-size="9.5" fill="#0f172a" font-family="monospace">1. SHUTTER_4MM_SHEET (t)</text>
      <circle cx="28" cy="427" r="4" fill="#ea580c"/><text x="37" y="430" font-size="9.5" fill="#0f172a" font-family="monospace">2. SHUTTER_OUTER_FLAT_65X8 (d) w/ 28x18 slots</text>
      <circle cx="28" cy="442" r="4" fill="#ca8a04"/><text x="37" y="445" font-size="9.5" fill="#0f172a" font-family="monospace">3. TOP &amp; BOT FLATS   4. HORIZ STIFF   5. CLEAT ANGLE</text>
      <rect x="330" y="408" width="14" height="24" rx="7" fill="#fff7ed" stroke="#ea580c" stroke-width="1.4"/>
      <line x1="326" y1="420" x2="348" y2="420" stroke="#94a3b8" stroke-width="0.8"/>
      <line x1="337" y1="404" x2="337" y2="436" stroke="#94a3b8" stroke-width="0.8"/>
      <text x="337" y="446" text-anchor="middle" font-size="8" fill="#ea580c" font-family="monospace">28x18</text>
    </svg>`;
  }

  function buildTGirderSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const cx = 165;
    const secPts = [
      [cx - 88, 46], [cx + 88, 46], [cx + 88, 64],
      [cx + 42, 64], [cx + 22, 82], [cx + 22, 206],
      [cx + 12, 216], [cx - 12, 216], [cx - 22, 206],
      [cx - 22, 82], [cx - 42, 64], [cx - 88, 64]
    ].map(p => p.join(',')).join(' ');

    // Elevation profile (x = 40..338)
    const x0 = 40, xI = 62, xK = 96, xE = 114, xR = 164, xR2 = 236, xE2 = 270, xK2 = 304, xL = 338;
    const elevPoly = `${x0},290 ${xL},290 ${xL},346 ${xE2},346 ${xR2},380 ${xR},380 ${xE},346 ${x0},346`;

    return `<svg viewBox="0 0 380 486" width="100%" class="ref-svg" role="img" aria-label="T-Girder annotated reference drawing">
      ${defsMarkup()}
      <rect width="380" height="486" fill="#f8fafc"/>
      <rect width="380" height="486" fill="url(#refGrid)"/>
      ${sectionHeader('CROSS-SECTION (MID-SPAN)', 16)}
      <polygon points="${secPts}" fill="url(#refHatch)" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="${cx}" y1="36" x2="${cx}" y2="225" class="ref-cl"/>
      ${dimH('W', cx - 88, cx + 88, 28, 46, 46, o)}
      ${dimV('F', 280, 46, 64, cx + 88, cx + 88, { ...o, px: 304, py: 52 })}
      ${dimV('V', 280, 64, 82, cx + 42, cx + 22, { ...o, px: 342, py: 76 })}
      ${dimH('A', cx + 22, cx + 42, 92, 82, 64, { ...o, px: cx + 52, py: 98 })}
      ${dimH('B', cx - 22, cx + 22, 148, null, null, o)}
      ${callout('C', cx + 17, 211, cx + 62, 214, o)}
      ${dimV('H', 48, 46, 216, cx - 88, cx - 12, o)}

      <line x1="12" y1="242" x2="368" y2="242" stroke="#e2e8f0" stroke-width="1"/>
      ${sectionHeader('ELEVATION & END BLOCK', 258)}
      <polygon points="${elevPoly}" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <!-- End diaphragm blocks -->
      <rect x="${xI}" y="290" width="${xK - xI}" height="32" fill="url(#refHatch)" stroke="#475569" stroke-width="1.1"/>
      <rect x="${xK2 - (xK - xI)}" y="290" width="${xK - xI}" height="32" fill="url(#refHatch)" stroke="#475569" stroke-width="1.1"/>
      <line x1="${x0}" y1="300" x2="${xL}" y2="300" class="ref-detail"/>
      ${dimH('I', x0, xI, 274, 290, 290, { ...o, px: 46, py: 256 })}
      ${dimH('K', xI, xK, 276, 290, 290, { ...o, px: 94, py: 276 })}
      ${dimV('J', 112, 290, 322, xK, xK, { ...o, px: 132, py: 312 })}
      ${dimV('D', 24, 290, 346, x0, x0, o)}
      ${dimH('E', x0, xE, 412, 346, 346, o)}
      ${dimH('R', xE, xR, 412, 346, 380, o)}
      ${dimH('L', x0, xL, 452, 346, 346, o)}
    </svg>`;
  }

  function buildPierCapSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const xL = 48, xCL = 128, xCR = 252, xR = 332;
    const cx = 190;
    return `<svg viewBox="0 0 380 480" width="100%" class="ref-svg" role="img" aria-label="Pier Cap annotated reference drawing">
      ${defsMarkup()}
      <rect width="380" height="480" fill="#f8fafc"/>
      <rect width="380" height="480" fill="url(#refGrid)"/>
      ${sectionHeader('PLAN VIEW', 16)}
      <rect x="${xL}" y="44" width="${xR - xL}" height="96" fill="#ffffff" stroke="#1e293b" stroke-width="1.7"/>
      <line x1="${xCL}" y1="44" x2="${xCL}" y2="140" class="ref-detail"/>
      <line x1="${xCR}" y1="44" x2="${xCR}" y2="140" class="ref-detail"/>
      <!-- Hidden circular pier rings -->
      <circle cx="${cx}" cy="92" r="42" fill="none" stroke="#0284c7" stroke-width="1.3" stroke-dasharray="4 3"/>
      <circle cx="${cx}" cy="92" r="28" fill="none" stroke="#0f766e" stroke-width="1.3" stroke-dasharray="4 3"/>
      ${dimV('W', 26, 44, 140, xL, xL, o)}
      ${dimH('EL', xL, xCL, 28, 44, 44, o)}
      ${dimH('CL', xCL, xCR, 28, 44, 44, o)}
      ${callout('OD', cx + 38, 72, 326, 162, o)}
      ${callout('ID', cx + 22, 108, 326, 184, o)}

      <line x1="12" y1="200" x2="368" y2="200" stroke="#e2e8f0" stroke-width="1"/>
      ${sectionHeader('ELEVATION', 216)}
      <polygon points="${xL},236 ${xR},236 ${xR},268 ${xCR},300 ${xCL},300 ${xL},268" fill="url(#refHatch)" stroke="#1e293b" stroke-width="1.7"/>
      <line x1="${xL}" y1="268" x2="${xR}" y2="268" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 2"/>
      ${dimV('HE', 28, 236, 268, xL, xL, o)}
      ${dimV('H', 352, 236, 300, xR, xCR, o)}
      ${dimH('2·EL+CL', xL, xR, 330, 268, 268, { ...o, minW: 54 })}

      <line x1="12" y1="358" x2="368" y2="358" stroke="#e2e8f0" stroke-width="1"/>
      ${sectionHeader('SIDE VIEW', 374)}
      <rect x="135" y="402" width="110" height="58" fill="#ffffff" stroke="#1e293b" stroke-width="1.7"/>
      <line x1="135" y1="431" x2="245" y2="431" stroke="#475569" stroke-width="1.1"/>
      ${dimH('W', 135, 245, 388, 402, 402, o)}
      ${dimV('H', 268, 402, 460, 245, 245, o)}
      ${dimV('HE', 110, 402, 431, 135, 135, o)}
    </svg>`;
  }

  function buildCrashBarrierSvg(values, showValues, active) {
    const o = { values, showValues, active };
    // Accurate section A-A profile anchored at x=62..204, yBot=356..yTop=72
    const xL = 62, xA = 76, xAT = 128, xKnee = 148, xW = 204;
    const yBot = 356, yB = 296, yD = 258, yU = 192, yTop = 72;
    const secPath = `M${xL},${yBot} L${xW},${yBot} L${xW},${yD} Q${xW},${yD - 18} 192,${yD - 28} L152,${yU + 14} Q${xKnee},${yU} 145,${yU - 18} L${xAT},${yTop} L${xA},${yTop} L${xL},${yB} Z`;
    const tangentPath = `${xW},${yBot} ${xW},${yD} ${xKnee},${yU} ${xAT},${yTop}`;

    return `<svg viewBox="0 0 380 456" width="100%" class="ref-svg" role="img" aria-label="Crash Barrier annotated reference drawing">
      ${defsMarkup()}
      <rect width="380" height="456" fill="#f8fafc"/>
      <rect width="380" height="456" fill="url(#refGrid)"/>
      ${sectionHeader('SECTION A-A', 16)}
      ${sectionHeader('SIDE VIEW', 16, 292)}
      <!-- Tangent helper lines (slope intersections U & D) -->
      <polyline points="${tangentPath}" fill="none" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 2"/>
      <path d="${secPath}" fill="url(#refHatch)" stroke="#1e293b" stroke-width="1.8"/>

      ${dimH('A', xL, xA, 48, yTop, yTop, { ...o, px: 54, py: 44 })}
      ${dimH('T', xA, xAT, 48, yTop, yTop, o)}
      ${dimH('F', xAT, xKnee, 114, yTop, yU, { ...o, px: 162, py: 114 })}
      ${dimH('W', xL, xW, 384, yBot, yBot, o)}
      ${dimV('H', 22, yTop, yBot, xA, xL, { ...o, py: 204 })}
      ${dimV('B', 44, yB, yBot, xL, xL, { ...o, py: 326 })}
      ${dimV('D', 228, yD, yBot, xW, xW, { ...o, py: 324 })}
      ${dimV('U', 262, yU, yBot, xKnee, xW, { ...o, py: 256 })}
      ${callout('R', 150, 186, 178, 150, o)}
      ${callout('S', 198, 250, 224, 222, o)}

      <!-- Side view on right -->
      <rect x="292" y="72" width="72" height="284" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <line x1="292" y1="${yB}" x2="364" y2="${yB}" class="ref-detail"/>
      <line x1="292" y1="${yD}" x2="364" y2="${yD}" class="ref-detail"/>
      <line x1="292" y1="${yU}" x2="364" y2="${yU}" class="ref-detail"/>
      ${dimH('L', 292, 364, 384, yBot, yBot, o)}
    </svg>`;
  }

  function buildJerseyBarrierSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const cx = 148;
    const xW = 94, xF = 34, xT = 22;
    const yBot = 356, yB = 312, yS = 248, yV = 198, yTop = 72;
    const pts = [
      `${cx - xW},${yBot}`, `${cx + xW},${yBot}`,
      `${cx + xW},${yB}`, `${cx + xF},${yS}`,
      `${cx + xT + 3},${yV + 18}`, `${cx + xT},${yTop}`,
      `${cx - xT},${yTop}`, `${cx - xT - 3},${yV + 18}`,
      `${cx - xF},${yS}`, `${cx - xW},${yB}`
    ].join(' ');

    return `<svg viewBox="0 0 380 456" width="100%" class="ref-svg" role="img" aria-label="Jersey Barrier annotated reference drawing">
      ${defsMarkup()}
      <rect width="380" height="456" fill="#f8fafc"/>
      <rect width="380" height="456" fill="url(#refGrid)"/>
      ${sectionHeader('END PROFILE', 16)}
      ${sectionHeader('ELEVATION', 16, 294)}
      <polygon points="${pts}" fill="url(#refHatch)" stroke="#1e293b" stroke-width="1.8"/>
      <line x1="${cx}" y1="62" x2="${cx}" y2="366" class="ref-cl"/>
      <!-- Reference levels across right half -->
      <line x1="${cx + xF}" y1="${yS}" x2="${cx + 12}" y2="${yS}" class="ref-ext"/>
      <line x1="${cx + xT}" y1="${yV}" x2="${cx + xF}" y2="${yV}" class="ref-ext"/>

      ${dimH('T', cx - xT, cx + xT, 44, yTop, yTop, o)}
      ${dimH('W', cx - xW, cx + xW, 384, yBot, yBot, o)}
      ${dimH('F', cx + xT, cx + xF, 174, yV, yS, { ...o, px: cx + 50, py: 170 })}
      ${dimV('H', 26, yTop, yBot, cx - xT, cx - xW, o)}
      ${dimV('B', 260, yB, yBot, cx + xW, cx + xW, o)}
      ${dimV('S', 260, yS, yB, cx + xF, cx + xW, o)}
      ${dimV('V', 260, yV, yS, cx + xT, cx + xF, o)}
      ${callout('R', cx - 28, 224, cx - 72, 186, o)}

      <!-- Elevation on right -->
      <rect x="294" y="72" width="70" height="284" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      <line x1="294" y1="${yB}" x2="364" y2="${yB}" class="ref-detail"/>
      <line x1="294" y1="${yS}" x2="364" y2="${yS}" class="ref-detail"/>
      <line x1="294" y1="${yV}" x2="364" y2="${yV}" class="ref-detail"/>
      ${dimH('L', 294, 364, 384, yBot, yBot, o)}
    </svg>`;
  }

  function buildStandardPanelRefSvg(values, showValues, active) {
    const o = { values, showValues, active };
    const sx = 46, ex = 152, ew = 138;
    const yT = 148, yB = 346;
    const sidePts = `${sx + 28},${yT} ${sx + 42},${yT} ${sx + 42},${yT + 26} ${sx + 16},${yT + 44} ${sx + 16},${yB - 76} ${sx + 42},${yB - 56} ${sx + 42},${yB} ${sx + 28},${yB} ${sx + 28},${yB - 48} ${sx},${yB - 70} ${sx},${yT + 38} ${sx + 28},${yT + 20}`;
    const ribs = [1, 2, 3, 4].map(i => `<line x1="${ex + (ew * i) / 5}" y1="${yT}" x2="${ex + (ew * i) / 5}" y2="${yB}" stroke="#16a34a" stroke-width="1"/>`).join('');
    const hLines = [yT + 14, yT + 42, yT + 88, yT + 132, yB - 74, yB - 54].map(y => `<line x1="${ex}" y1="${y}" x2="${ex + ew}" y2="${y}" stroke="#16a34a" stroke-width="1"/>`).join('');
    const viewSlots = (vy) => [0.5, 1.5, 2.5, 3.5, 4.5].map(k => `<circle cx="${ex + (ew * k) / 5}" cy="${vy}" r="2.2" fill="#ffffff" stroke="#ea580c" stroke-width="1"/>`).join('');

    return `<svg viewBox="0 0 380 482" width="100%" class="ref-svg" role="img" aria-label="Standard Shuttering Panel Reference">
      ${defsMarkup()}
      <rect width="380" height="482" fill="#f8fafc"/>
      <rect width="380" height="482" fill="url(#refGrid)"/>
      ${sectionHeader('SIDE VIEW', 16, 26)}
      ${sectionHeader('TOP VIEW', 16, ex)}
      <!-- Top view -->
      <rect x="${ex}" y="44" width="${ew}" height="48" fill="#ffffff" stroke="#1e293b" stroke-width="1.4"/>
      <rect x="${ex}" y="78" width="${ew}" height="14" fill="#fff7ed" stroke="#ea580c" stroke-width="1.1"/>
      ${[1, 2, 3, 4].map(i => `<line x1="${ex + (ew * i) / 5}" y1="44" x2="${ex + (ew * i) / 5}" y2="78" stroke="#475569" stroke-width="0.9"/>`).join('')}
      ${viewSlots(85)}
      ${dimV('d', ex - 16, 78, 92, ex, ex, o)}
      ${dimH('LP', ex, ex + ew, 28, 44, 44, o)}

      <!-- Side view -->
      <polygon points="${sidePts}" fill="#ecfeff" stroke="#0891b2" stroke-width="1.5"/>
      ${callout('t', sx + 28, yT + 4, sx + 14, yT - 18, o)}
      ${dimV('TT', 18, yT, yT + 26, sx + 28, sx + 42, { ...o, py: yT + 12 })}
      ${dimV('TH', 18, yT + 26, yT + 44, sx + 42, sx, { ...o, py: yT + 38 })}
      ${dimV('VW', 18, yT + 44, yB - 76, sx, sx, o)}
      ${dimV('BH', 18, yB - 76, yB - 56, sx, sx + 42, { ...o, py: yB - 66 })}
      ${dimV('TB', 18, yB - 56, yB, sx + 42, sx + 42, o)}

      <!-- Elevation -->
      <text x="${ex}" y="112" class="ref-sec-title">ELEVATION</text>
      <rect x="${ex}" y="${yT}" width="${ew}" height="${yB - yT}" fill="#ffffff" stroke="#1e293b" stroke-width="1.6"/>
      ${ribs}${hLines}
      <rect x="${ex + ew / 2 - 9}" y="${yT + 86}" width="18" height="28" fill="#fdf4ff" stroke="#c026d3" stroke-width="1.2"/>
      <circle cx="${ex + ew / 2}" cy="${yT + 100}" r="2.6" fill="#ffffff" stroke="#c026d3" stroke-width="1.2"/>
      <text x="${ex + ew + 6}" y="${yT + 96}" font-size="8.5" fill="#c026d3" font-family="monospace">PL-100x100x6</text>
      <text x="${ex + ew + 6}" y="${yT + 108}" font-size="8.5" fill="#c026d3" font-family="monospace">Hole Ø18</text>
      ${dimH('P', ex, ex + ew / 5, yT - 16, yT, yT, { ...o, px: ex + 14, py: yT - 18 })}
      ${dimH('LP', ex, ex + ew, yB + 18, yB, yB, o)}

      <!-- Bottom view -->
      <rect x="${ex}" y="388" width="${ew}" height="48" fill="#ffffff" stroke="#1e293b" stroke-width="1.4"/>
      <rect x="${ex}" y="388" width="${ew}" height="14" fill="#fff7ed" stroke="#ea580c" stroke-width="1.1"/>
      ${[1, 2, 3, 4].map(i => `<line x1="${ex + (ew * i) / 5}" y1="402" x2="${ex + (ew * i) / 5}" y2="436" stroke="#475569" stroke-width="0.9"/>`).join('')}
      ${viewSlots(395)}
      <text x="${ex}" y="458" class="ref-sec-title">BOTTOM VIEW</text>
      <text x="366" y="458" text-anchor="end" font-size="8.5" fill="#ea580c" font-family="monospace">SLOT-18X28 (TYP.)</text>
    </svg>`;
  }

  function renderReferenceSvg(key, values, opts) {
    const showValues = Boolean(opts && opts.showValues);
    const active = (opts && opts.activeParam) || null;
    if (key === 'side-shutter') return buildSideShutterSvg(values, showValues, active);
    if (key === 'standard-panel') return buildStandardPanelRefSvg(values, showValues, active);
    if (key === 't-girder') return buildTGirderSvg(values, showValues, active);
    if (key === 'pier-cap') return buildPierCapSvg(values, showValues, active);
    if (key === 'crash-barrier') return buildCrashBarrierSvg(values, showValues, active);
    if (key === 'jersey-barrier') return buildJerseyBarrierSvg(values, showValues, active);
    return buildIGirderSvg(values, showValues, active);
  }

  function getMeta(key) {
    return META[key] || META['i-girder'];
  }

  return { META, getMeta, renderReferenceSvg };
}));
