// High-detail vector faceplate of Mersen Modulostar CMC101 Modular Cylindrical Fuse Holder (10x38, 32A 690V)
// Modeled directly from IMG_3309_f6e22dcb.jpeg and DS-IEC-Low-Voltage-GP-Modulostar-CMC10 datasheet in 64x199 coords
// Terminal centers match PANEL_K.p_f: 1=(36.4, 24.1), 2=(34.6, 173.7)

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

const pz2Screw = (cx: number, cy: number, r: number, ang: number) => {
  const rad = (ang * Math.PI) / 180;
  const rad90 = rad + Math.PI / 2;
  const x1 = Math.cos(rad) * (r * 0.72);
  const y1 = Math.sin(rad) * (r * 0.72);
  const x2 = Math.cos(rad90) * (r * 0.56);
  const y2 = Math.sin(rad90) * (r * 0.56);
  return (
    `<circle cx="${cx}" cy="${cy}" r="${(r + 2.3).toFixed(1)}" fill="#0b0f14" stroke="#64748b" stroke-width="0.7"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r + 0.9).toFixed(1)}" fill="#1e293b"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#mersenScrew)" stroke="#475569" stroke-width="0.6"/>` +
    `<line x1="${(cx - x1).toFixed(1)}" y1="${(cy - y1).toFixed(1)}" x2="${(cx + x1).toFixed(1)}" y2="${(cy + y1).toFixed(1)}" stroke="#0f172a" stroke-width="1.85" stroke-linecap="round"/>` +
    `<line x1="${(cx - x2).toFixed(1)}" y1="${(cy - y2).toFixed(1)}" x2="${(cx + x2).toFixed(1)}" y2="${(cy + y2).toFixed(1)}" stroke="#1e293b" stroke-width="1.25" stroke-linecap="round"/>`
  );
};

export function fuseFaceSvg(tag = '', blown = false, drawerOpen = false): string {
  const cleanTag = tag.replace(/[<>&"]/g, '').slice(0, 6);
  const flapTransform = drawerOpen ? 'translate(-4 14) rotate(-5 36 86)' : 'translate(0 0)';

  return `<defs>
  <linearGradient id="mersenSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#94a3b8"/>
    <stop offset="0.55" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#9ca3af"/>
  </linearGradient>
  <linearGradient id="mersenBody" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#e5e7eb"/>
    <stop offset="0.5" stop-color="#f3f4f6"/>
    <stop offset="1" stop-color="#d1d5db"/>
  </linearGradient>
  <linearGradient id="mersenFlap" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f8fafc"/>
    <stop offset="0.55" stop-color="#e5e7eb"/>
    <stop offset="1" stop-color="#cbd5e1"/>
  </linearGradient>
  <linearGradient id="mersenBrass" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#92400e"/>
    <stop offset="0.45" stop-color="#fbbf24"/>
    <stop offset="1" stop-color="#b45309"/>
  </linearGradient>
  <radialGradient id="mersenScrew" cx="0.35" cy="0.3" r="0.72">
    <stop offset="0" stop-color="#f8fafc"/>
    <stop offset="0.55" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#475569"/>
  </radialGradient>
</defs>

<!-- Transparent hit rect so open/closed fuse always stays easily clickable -->
<rect x="0" y="0" width="64" height="199" fill="transparent"/>

<!-- 3D Left Thermoplastic Side Housing & DIN Rail Mounting Clips -->
<path d="M4 12L11 5H60V194H11L4 188V12Z" fill="url(#mersenSide)" stroke="#475569" stroke-width="0.9"/>
<rect x="3" y="34" width="3" height="22" rx="1" fill="#64748b"/>
<rect x="3" y="142" width="3" height="22" rx="1" fill="#64748b"/>
<rect x="4.5" y="72" width="4.5" height="54" rx="1" fill="#94a3b8" stroke="#64748b" stroke-width="0.5"/>

<!-- Main Front Moulded Face -->
<rect x="11" y="5" width="49" height="189" rx="2.5" fill="url(#mersenBody)" stroke="#64748b" stroke-width="0.9"/>

<!-- Top & Bottom Modular Chamfer Steps -->
<line x1="12" y1="10" x2="59" y2="10" stroke="#94a3b8" stroke-width="0.6"/>
<line x1="12" y1="189" x2="59" y2="189" stroke="#94a3b8" stroke-width="0.6"/>

<!-- Top Recessed Terminal 1 (cx=36.4, cy=24.1) -->
${pz2Screw(36.4, 24.1, 7.2, 24)}

<!-- Bottom Recessed Terminal 2 (cx=34.6, cy=173.7) -->
${pz2Screw(34.6, 173.7, 7.2, 112)}

<!-- Carrier Housing Recess Frame -->
<rect x="13" y="37" width="46" height="119" rx="2" fill="#cbd5e1" stroke="#94a3b8" stroke-width="0.7"/>
${
  drawerOpen
    ? `<rect x="15" y="39" width="42" height="114" rx="2" fill="#0f172a" stroke="#334155" stroke-width="0.8"/>` +
      // Upper & lower silver contact clips inside dark fuse chamber
      `<rect x="27" y="42" width="18" height="7" rx="1" fill="#94a3b8"/>` +
      `<rect x="27" y="138" width="18" height="7" rx="1" fill="#94a3b8"/>` +
      // Cylindrical 10x38mm gG/aM fuse cartridge inside open carrier pocket
      `<rect x="25" y="47" width="22" height="16" rx="2" fill="url(#mersenBrass)" stroke="#78350f" stroke-width="0.7"/>` +
      `<rect x="25" y="63" width="22" height="60" fill="${blown ? '#94a3b8' : '#f8fafc'}" stroke="#64748b" stroke-width="0.7"/>` +
      (blown ? `<rect x="27" y="84" width="18" height="14" rx="2" fill="#1e293b" opacity="0.55"/>` : '') +
      `<text transform="rotate(-90 36 93)" x="36" y="96" style="font:700 6.5px ${F};fill:${blown ? '#ef4444' : '#0f172a'};text-anchor:middle;direction:ltr">10x38 32A</text>` +
      `<rect x="25" y="123" width="22" height="16" rx="2" fill="url(#mersenBrass)" stroke="#78350f" stroke-width="0.7"/>`
    : ''
}

<!-- Hinged Front Fuse Carrier Flap (swings open when drawerOpen=true) -->
<g transform="${flapTransform}" opacity="${drawerOpen ? '0.94' : '1'}">
  ${drawerOpen ? `<g transform="translate(0 38) scale(1 0.62)">` : ''}
  <!-- Upper Brand & Rating Hood -->
  <path d="M12.5 36.5H59.5L60.5 40V84.5L57 90H16L12.5 84.5V36.5Z" fill="url(#mersenFlap)" stroke="#64748b" stroke-width="0.8"/>

  <!-- MERSEN Logo + Orange Horizontal Stripe -->
  <text x="35.5" y="47" style="font:800 8.2px ${F};fill:#6b7280;text-anchor:middle;letter-spacing:0.3px;direction:ltr">MERSEN</text>
  <rect x="16" y="50" width="40" height="4.8" rx="1.3" fill="#f97316"/>

  <!-- Model & Ratings Silkscreen -->
  <text x="16.5" y="63.5" style="font:700 7.6px ${F};fill:#64748b;text-anchor:start;direction:ltr">CMC101</text>
  <text x="16.5" y="71.2" style="font:700 7.1px ${F};fill:#64748b;text-anchor:start;direction:ltr">10 x 38</text>
  <text x="16.5" y="77.8" style="font:700 5.6px ${F};fill:#64748b;text-anchor:start;direction:ltr">32A  690V</text>

  <!-- IEC Fuse Link Schematic Glyph -->
  <g stroke="#64748b" stroke-width="0.75" fill="none" stroke-linecap="round">
    <line x1="51.5" y1="58" x2="55.5" y2="58"/>
    <line x1="53.5" y1="58" x2="53.5" y2="60.5"/>
    <path d="M49 60.5L53.5 72.5L53.5 76.5"/>
    <rect x="48.8" y="62.2" width="3.8" height="8.5" rx="0.5" transform="rotate(-20 50.7 66.5)"/>
  </g>

  <!-- Non-Load-Break Safety Warning -->
  <text x="36" y="83.4" style="font:700 3.7px ${F};fill:#64748b;text-anchor:middle;direction:ltr">DO NOT OPERATE</text>
  <text x="36" y="87.6" style="font:700 3.7px ${F};fill:#64748b;text-anchor:middle;direction:ltr">UNDER LOAD</text>

  <!-- Lower Pull-Down Finger Grip + Dual Indicator Windows -->
  <rect x="16" y="90.5" width="40" height="58" rx="2" fill="url(#mersenFlap)" stroke="#64748b" stroke-width="0.75"/>
  <path d="M16 101.5Q36 98.5 56 101.5Q36 104.5 16 101.5Z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="0.55"/>

  <!-- Two Iconic Indicator Windows -->
  <circle cx="30.5" cy="101.5" r="3" fill="${blown ? '#ef4444' : '#0f172a'}" stroke="${blown ? '#fca5a5' : '#475569'}" stroke-width="0.6"/>
  <circle cx="41.5" cy="101.5" r="3" fill="${blown ? '#ef4444' : '#0f172a'}" stroke="${blown ? '#fca5a5' : '#475569'}" stroke-width="0.6"/>
  ${blown ? `<circle cx="30.5" cy="101.5" r="5" fill="#ef4444" opacity="0.36"/><circle cx="41.5" cy="101.5" r="5" fill="#ef4444" opacity="0.36"/>` : ''}

  <!-- Tag Sticker (F1 / F2) -->
  ${
    cleanTag
      ? `<rect x="20" y="114" width="32" height="14.5" rx="1.6" fill="#ffffff" stroke="#64748b" stroke-width="0.65"/>` +
        `<text x="36" y="124.5" style="font:800 9.5px ${F};fill:#0f172a;text-anchor:middle;direction:ltr">${cleanTag}</text>`
      : ''
  }

  <!-- Blown or Open Flag -->
  ${
    drawerOpen
      ? `<rect x="18" y="132" width="36" height="13" rx="2" fill="#f59e0b" stroke="#fde68a" stroke-width="0.7"/>` +
        `<text x="36" y="141" style="font:800 7.2px ${F};fill:#111827;text-anchor:middle;direction:ltr">OPEN</text>`
      : blown
        ? `<rect x="18" y="132" width="36" height="13" rx="2" fill="#dc2626" stroke="#fecaca" stroke-width="0.7"/>` +
          `<text x="36" y="141" style="font:800 6.8px ${F};fill:#ffffff;text-anchor:middle;direction:ltr">FAULT</text>`
        : `<line x1="21" y1="143" x2="51" y2="143" stroke="#94a3b8" stroke-width="0.7"/>`
  }
  ${drawerOpen ? `</g>` : ''}
</g>
`;
}
