// High-detail vector faceplate of Mean Well EDR-120-24 Industrial DIN-Rail Power Supply
// Modeled directly from IMG_3318_01dceb0a.jpeg and EDR-120-SPEC datasheet in 99x302 coords
// Terminal centers match PANEL_K.p_psu:
// Top TB2 (y=21.1): -V(19.7), -V#2(34.4), +V(49.7), +V#2(66.3)
// Bottom TB1 (y=276.3): PE(36.3), N(51.0), L(69.7)

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

const termScrew = (cx: number, cy: number, r: number, ang: number) => {
  const rad = (ang * Math.PI) / 180;
  const rad90 = rad + Math.PI / 2;
  const x1 = Math.cos(rad) * (r * 0.72);
  const y1 = Math.sin(rad) * (r * 0.72);
  const x2 = Math.cos(rad90) * (r * 0.56);
  const y2 = Math.sin(rad90) * (r * 0.56);
  return (
    `<circle cx="${cx}" cy="${cy}" r="${(r + 1.1).toFixed(1)}" fill="#0b1f12" stroke="#15803d" stroke-width="0.6"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#psuScrew)" stroke="#475569" stroke-width="0.55"/>` +
    `<line x1="${(cx - x1).toFixed(1)}" y1="${(cy - y1).toFixed(1)}" x2="${(cx + x1).toFixed(1)}" y2="${(cy + y1).toFixed(1)}" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round"/>` +
    `<line x1="${(cx - x2).toFixed(1)}" y1="${(cy - y2).toFixed(1)}" x2="${(cx + x2).toFixed(1)}" y2="${(cy + y2).toFixed(1)}" stroke="#1e293b" stroke-width="1.05" stroke-linecap="round"/>`
  );
};

export function psuFaceSvg(
  lit = false,
  tag = '',
  off = false,
  adjOpen = false,
  volts = 24.0,
): string {
  const cleanTag = tag.replace(/[<>&"]/g, '').slice(0, 6);
  const dialRot = Math.round((volts - 24) * 38);
  const ledMarkup = lit
    ? `<circle cx="69" cy="88" r="7.5" fill="#22c55e" opacity="0.38"/>` +
      `<circle cx="69" cy="88" r="3.4" fill="#86efac" stroke="#15803d" stroke-width="0.7"/>` +
      `<circle cx="68" cy="87" r="1.2" fill="#ffffff"/>`
    : `<circle cx="69" cy="88" r="3.4" fill="#182a1e" stroke="#334155" stroke-width="0.7"/>` +
      `<circle cx="68" cy="87" r="1" fill="#4ade80" opacity="0.22"/>`;

  return `<defs>
  <linearGradient id="psuMetal" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#94a3b8"/>
    <stop offset="0.18" stop-color="#e2e8f0"/>
    <stop offset="0.85" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#64748b"/>
  </linearGradient>
  <linearGradient id="psuFace" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#3586a8"/>
    <stop offset="0.55" stop-color="#287191"/>
    <stop offset="1" stop-color="#1e5c78"/>
  </linearGradient>
  <linearGradient id="psuGreenBlk" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#16a34a"/>
    <stop offset="1" stop-color="#14532d"/>
  </linearGradient>
  <radialGradient id="psuScrew" cx="0.35" cy="0.3" r="0.72">
    <stop offset="0" stop-color="#ffffff"/>
    <stop offset="0.55" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#64748b"/>
  </radialGradient>
</defs>

<!-- Metal Brushed Aluminum Housing & Right Side Depth -->
<rect x="2" y="2" width="95" height="298" rx="2.5" fill="url(#psuMetal)" stroke="#475569" stroke-width="1"/>
<rect x="92" y="3" width="5" height="296" rx="1" fill="#94a3b8" opacity="0.55"/>

<!-- Signature Mean Well Teal-Blue Front Label Plate -->
<rect x="6" y="7" width="84" height="288" rx="2" fill="url(#psuFace)" stroke="#1e3a5f" stroke-width="0.7"/>

<!-- Top Terminal Block TB2 (4x Output Terminals: -V, -V, +V, +V) -->
<rect x="11.5" y="9.5" width="63.5" height="23" rx="1.6" fill="url(#psuGreenBlk)" stroke="#052e16" stroke-width="0.8"/>
<line x1="27.2" y1="10" x2="27.2" y2="32" stroke="#052e16" stroke-width="0.7" opacity="0.65"/>
<line x1="42.1" y1="10" x2="42.1" y2="32" stroke="#052e16" stroke-width="0.7" opacity="0.65"/>
<line x1="58.0" y1="10" x2="58.0" y2="32" stroke="#052e16" stroke-width="0.7" opacity="0.65"/>
${termScrew(19.7, 21.1, 4.9, 32)}
${termScrew(34.4, 21.1, 4.9, 118)}
${termScrew(49.7, 21.1, 4.9, 55)}
${termScrew(66.3, 21.1, 4.9, 145)}

<!-- TB2 Terminal Polarity Markings (24V DC OUT) -->
<text x="19.7" y="42.5" style="font:800 7.4px ${F};fill:#7dd3fc;text-anchor:middle;direction:ltr">-V</text>
<text x="34.4" y="42.5" style="font:800 7.4px ${F};fill:#7dd3fc;text-anchor:middle;direction:ltr">-V</text>
<text x="49.7" y="42.5" style="font:800 7.4px ${F};fill:#fca5a5;text-anchor:middle;direction:ltr">+V</text>
<text x="66.3" y="42.5" style="font:800 7.4px ${F};fill:#fca5a5;text-anchor:middle;direction:ltr">+V</text>
<text x="45" y="52.5" style="font:800 5.4px ${F};fill:${lit ? '#86efac' : '#cbd5e1'};text-anchor:middle;direction:ltr">24V DC OUTPUT</text>

<!-- MW MEAN WELL Red Logo Badge -->
<rect x="13" y="64" width="32" height="19" rx="1.2" fill="#c81e2f" stroke="#fecdd3" stroke-width="0.4"/>
<text x="29" y="75.2" style="font:900 10.5px ${F};fill:#ffffff;text-anchor:middle;font-style:italic;direction:ltr">MW</text>
<rect x="14.5" y="77.2" width="29" height="4.4" rx="0.6" fill="#ffffff"/>
<text x="29" y="80.8" style="font:800 3.9px ${F};fill:#c81e2f;text-anchor:middle;direction:ltr">MEAN WELL</text>

<!-- +V ADJ Potentiometer & DC OK LED -->
<g transform="rotate(${dialRot} 69 70.5)">
  <circle cx="69" cy="70.5" r="5.6" fill="#0f172a" stroke="${adjOpen ? '#facc15' : '#cbd5e1'}" stroke-width="${adjOpen ? '1.3' : '0.7'}"/>
  <path d="M67.2 68.7L70.8 72.3M70.8 68.7L67.2 72.3" stroke="${adjOpen ? '#facc15' : '#64748b'}" stroke-width="0.9"/>
</g>
<text x="79.5" y="72.5" style="font:800 6.5px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">+</text>
<text x="69" y="82.5" style="font:700 5.4px ${F};fill:${adjOpen ? '#fde047' : '#f8fafc'};text-anchor:middle;direction:ltr">+V ADJ</text>
${ledMarkup}
<text x="69" y="100.5" style="font:800 5.8px ${F};fill:${lit ? '#86efac' : '#f8fafc'};text-anchor:middle;direction:ltr">DC OK</text>
${
  off || !lit
    ? `<rect x="12" y="90" width="38" height="14" rx="2.5" fill="#7f1d1d" stroke="#f87171" stroke-width="0.8"/>` +
      `<text x="31" y="99.6" style="font:800 7.2px ${F};fill:#fecaca;text-anchor:middle;direction:ltr">0V OFF</text>`
    : adjOpen || Math.abs(volts - 24) > 0.05
      ? `<rect x="12" y="90" width="40" height="14" rx="2.5" fill="#0f172a" stroke="#facc15" stroke-width="0.8"/>` +
        `<text x="32" y="99.6" style="font:800 7.2px ${F};fill:#fde047;text-anchor:middle;direction:ltr">${volts.toFixed(1)}V</text>`
      : `<rect x="12" y="90" width="40" height="14" rx="2.5" fill="#14532d" stroke="#4ade80" stroke-width="0.9"/>` +
        `<text x="32" y="99.6" style="font:800 7.2px ${F};fill:#bbf7d0;text-anchor:middle;direction:ltr">24V ON</text>`
}

<!-- Model Title & Ratings Block -->
<text x="48" y="132" style="font:800 13.5px ${F};fill:#ffffff;text-anchor:middle;letter-spacing:0.3px;direction:ltr">EDR-120-24</text>
<text x="12" y="149" style="font:700 6.2px ${F};fill:#f1f5f9;text-anchor:start;direction:ltr">INPUT: 100-240VAC   2.6A</text>
<text x="84" y="156.5" style="font:600 5.2px ${F};fill:#e2e8f0;text-anchor:end;direction:ltr">50/60Hz</text>
<text x="12" y="164" style="font:700 6.2px ${F};fill:#f1f5f9;text-anchor:start;direction:ltr">OUTPUT:     24V ⎓     5A</text>

<!-- Fine Print & Certifications -->
<text x="12" y="176" style="font:600 4.1px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">"Use copper wire only"</text>
<text x="12" y="182" style="font:600 4.1px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">"Max surrounding air temp: 50°C"</text>
<text x="12" y="191" style="font:600 3.9px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">MEAN WELL ENTERPRISES CO.,LTD.</text>

<!-- CE / UL / TUV Badges -->
<text x="20" y="213" style="font:800 11px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">CE</text>
<circle cx="44" cy="208" r="5" fill="none" stroke="#e2e8f0" stroke-width="0.7"/>
<text x="44" y="210" style="font:800 4.8px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">UL</text>
<rect x="57" y="203" width="22" height="10" rx="1" fill="none" stroke="#e2e8f0" stroke-width="0.65"/>
<text x="68" y="210" style="font:700 4.4px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">TUV</text>

${
  cleanTag
    ? `<rect x="28" y="220" width="40" height="14" rx="2" fill="#ffffff" stroke="#334155" stroke-width="0.7"/>` +
      `<text x="48" y="230.2" style="font:800 9px ${F};fill:#0f172a;text-anchor:middle;direction:ltr">${cleanTag}</text>`
    : `<text x="48" y="232" style="font:700 5.4px ${F};fill:#f1f5f9;text-anchor:middle;direction:ltr">MW02  MADE IN CHINA</text>`
}

<text x="53" y="244" style="font:800 5.2px ${F};fill:#e2e8f0;text-anchor:middle;direction:ltr">220V AC INPUT</text>

<!-- Bottom TB1 Labels (PE, N, L) -->
<text x="36.3" y="258.5" style="font:800 6.8px ${F};fill:#86efac;text-anchor:middle;direction:ltr">PE</text>
<text x="51.0" y="258.5" style="font:800 8.5px ${F};fill:#7dd3fc;text-anchor:middle;direction:ltr">N</text>
<text x="69.7" y="258.5" style="font:800 8.5px ${F};fill:#fca5a5;text-anchor:middle;direction:ltr">L</text>

<!-- Bottom Terminal Block TB1 (3x Input Terminals: PE, N, L) -->
<rect x="27.5" y="264.5" width="51.5" height="23" rx="1.6" fill="url(#psuGreenBlk)" stroke="#052e16" stroke-width="0.8"/>
<line x1="43.6" y1="265" x2="43.6" y2="287" stroke="#052e16" stroke-width="0.7" opacity="0.65"/>
<line x1="60.4" y1="265" x2="60.4" y2="287" stroke="#052e16" stroke-width="0.7" opacity="0.65"/>
${termScrew(36.3, 276.3, 4.9, 68)}
${termScrew(51.0, 276.3, 4.9, 14)}
${termScrew(69.7, 276.3, 4.9, 126)}
`;
}
