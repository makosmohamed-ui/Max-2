// High-detail vector faceplate of Eaton DIL M9-10 (XTCE009B10) 24VDC Contactor (K1)
// Modeled directly from real panel photos (IMG_3299_4678119c.jpeg & IMG_3316_108db7a9.jpeg) in 190x266 coords

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

const qrGrid = [
  '1111011',
  '1001001',
  '1011101',
  '1100110',
  '1010101',
  '1001011',
  '1110111',
]
  .map((row, r) =>
    row
      .split('')
      .map((c, col) =>
        c === '1'
          ? `<rect x="${(136 + col * 2.5).toFixed(1)}" y="${(83 + r * 2.5).toFixed(1)}" width="2.5" height="2.5" fill="#64748b"/>`
          : '',
      )
      .join(''),
  )
  .join('');

const phillipsScrew = (cx: number, cy: number, ang: number) => {
  const r = 9.4;
  const rad = (ang * Math.PI) / 180;
  const dx = Math.cos(rad) * 5.8;
  const dy = Math.sin(rad) * 5.8;
  const px = -dy;
  const py = dx;
  return (
    `<circle cx="${cx}" cy="${cy}" r="11.6" fill="#181c21" stroke="#64748b" stroke-width="0.9"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#k1Screw)" stroke="#475569" stroke-width="0.8"/>` +
    `<circle cx="${cx}" cy="${cy}" r="5.6" fill="#94a3b8" opacity=".45"/>` +
    `<path d="M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)}L${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}M${(cx - px).toFixed(1)} ${(cy - py).toFixed(1)}L${(cx + px).toFixed(1)} ${(cy + py).toFixed(1)}" stroke="#1e242b" stroke-width="2.6" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="2.2" fill="#0f172a"/>`
  );
};

const topTerms: Array<[number, string, number]> = [
  [20.1, '1 L1', 28],
  [56.8, '3 L2', 112],
  [93.3, '5 L3', 46],
  [129.0, '13 NO', 78],
  [167.2, 'A1', 15],
];

const botTerms: Array<[number, string, number]> = [
  [22.4, '2 T1', 64],
  [58.9, '4 T2', 140],
  [95.4, '6 T3', 22],
  [132.1, '14 NO', 95],
  [168.9, 'A2', 42],
];

const topTabs = [8, 44, 80, 116, 152]
  .map(
    (x) =>
      `<rect x="${x}" y="62" width="30" height="12" rx="1.2" fill="#e8e9e4" stroke="#9ca3af" stroke-width="0.8"/>` +
      `<line x1="${x + 2}" y1="73.5" x2="${x + 28}" y2="73.5" stroke="#ffffff" stroke-width="0.8"/>`,
  )
  .join('');

const botTabs = [8, 44, 80, 116, 152]
  .map(
    (x) =>
      `<rect x="${x}" y="185" width="30" height="12" rx="1.2" fill="#e8e9e4" stroke="#9ca3af" stroke-width="0.8"/>` +
      `<line x1="${x + 2}" y1="185.5" x2="${x + 28}" y2="185.5" stroke="#9ca3af" stroke-width="0.8"/>`,
  )
  .join('');

export function k1FaceSvg(
  pulled = false,
  coverOpen = false,
  forced = false,
  coilLabel = '24VDC',
  stickerLabel = 'K1',
): string {
  const contactChamber = coverOpen
    ? `<g>` +
      // Open arc-chute inspection pocket exposing the 3 power poles + aux bridge
      `<rect x="14" y="80" width="136" height="96" rx="4" fill="#11161d" stroke="#38bdf8" stroke-width="1.4"/>` +
      [21, 57, 94, 130]
        .map((cx, idx) => {
          const isAux = idx === 3;
          const barW = isAux ? 12 : 16;
          const x = cx - barW / 2;
          const bridgeY = pulled ? 116 : 124;
          return (
            `<rect x="${x}" y="86" width="${barW}" height="24" rx="1.5" fill="#d97706" stroke="#92400e" stroke-width="0.8"/>` +
            `<rect x="${x}" y="144" width="${barW}" height="24" rx="1.5" fill="#d97706" stroke="#92400e" stroke-width="0.8"/>` +
            `<circle cx="${cx}" cy="107" r="3.2" fill="#e2e8f0"/>` +
            `<circle cx="${cx}" cy="147" r="3.2" fill="#e2e8f0"/>` +
            `<rect x="${x - 2}" y="${bridgeY}" width="${barW + 4}" height="16" rx="2" fill="${pulled ? '#fbbf24' : '#94a3b8'}" stroke="#1e293b" stroke-width="0.9"/>` +
            `<text x="${cx}" y="173" style="font:700 7.5px ${F};fill:#94a3b8;text-anchor:middle;direction:ltr">${isAux ? '13-14' : `T${idx + 1}`}</text>`
          );
        })
        .join('') +
      `<rect x="16" y="71" width="132" height="9" rx="2" fill="#cbd5e1" opacity="0.72" stroke="#64748b" stroke-width="0.8"/>` +
      `</g>`
    : '';

  return `<defs>
  <linearGradient id="k1Body" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#eceee9"/>
    <stop offset=".5" stop-color="#e3e5df"/>
    <stop offset="1" stop-color="#d8dad3"/>
  </linearGradient>
  <radialGradient id="k1Screw" cx=".35" cy=".32" r=".72">
    <stop offset="0" stop-color="#f8fafc"/>
    <stop offset=".55" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#64748b"/>
  </radialGradient>
</defs>

<!-- Rear DIN Base Housing -->
<rect x="6" y="0" width="178" height="266" rx="3" fill="#23272e" stroke="#11151b" stroke-width="1"/>

<!-- Front Molded Light-Grey Enclosure -->
<rect x="2" y="6" width="186" height="255" rx="3.5" fill="url(#k1Body)" stroke="#9ca3af" stroke-width="1.2"/>
<rect x="3" y="7" width="184" height="253" rx="3" fill="none" stroke="#ffffff" stroke-width="0.9" opacity=".6"/>

<!-- Top Terminal Bay Labels & Screws -->
${topTerms
  .map(
    ([cx, lbl, ang]) =>
      `<text x="${cx}" y="20.5" style="font:700 10.2px ${F};fill:#575f69;text-anchor:middle;direction:ltr">${lbl}</text>` +
      phillipsScrew(cx, 35.4, ang),
  )
  .join('')}

<!-- Coil Rating Stamp under A1 -->
<text x="167.2" y="57.5" style="font:800 9.1px ${F};fill:#334155;text-anchor:middle;direction:ltr">${coilLabel}</text>

<!-- Top Terminal Divider Line & Snap Tabs -->
<line x1="3" y1="60" x2="187" y2="60" stroke="#b6bac0" stroke-width="1"/>
${topTabs}
<line x1="3" y1="77" x2="187" y2="77" stroke="#9ca3af" stroke-width="1.2"/>

<!-- Left EATON Logo & Label Pocket Sticker -->
<text transform="rotate(-90 17 129)" x="17" y="134" style="font:900 14.5px ${F};fill:#94a3b8;text-anchor:middle;letter-spacing:1.2px;direction:ltr">EATON</text>
<rect x="27" y="88" width="26" height="64" rx="1.5" fill="#dfe1db" stroke="#9ca3af" stroke-width="0.9"/>
<rect x="28.5" y="104" width="23" height="32" rx="1.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
<text x="40" y="124.5" style="font:800 10.5px ${F};fill:#111827;text-anchor:middle;direction:ltr">${stickerLabel.slice(0, 4)}</text>

<!-- Central Mechanical Indicator & Plunger Window (aligned to d.k orange flag at x=62..124, y=112..146) -->
<path d="M59 86H122V101H104V94H59Z" fill="#181c22"/>
<rect x="60" y="109" width="70" height="40" rx="2" fill="#0f1419" stroke="#64748b" stroke-width="1"/>
<rect x="62" y="112" width="29" height="34" rx="2" fill="#2d343d" stroke="#475569" stroke-width="0.8"/>
<rect x="64" y="114" width="25" height="6" rx="1" fill="#475569" opacity=".5"/>
<path d="M59 170H122V155H104V162H59Z" fill="#181c22"/>
${
  pulled
    ? `<rect x="62" y="112" width="62" height="34" rx="2" fill="#4a2c24"/><rect x="65" y="115" width="56" height="28" rx="2" fill="#e5561f"/>`
    : ''
}
${
  forced
    ? `<rect x="67" y="120" width="52" height="18" rx="2" fill="#111827" stroke="#facc15" stroke-width="1"/>` +
      `<text x="93" y="132.5" style="font:800 9px ${F};fill:#facc15;text-anchor:middle;direction:ltr">TEST</text>`
    : ''
}

<!-- Right DataMatrix QR, Year 2015, Varistor Coil Symbol & Mounting Holes -->
${qrGrid}
<text x="145" y="110.5" style="font:700 8px ${F};fill:#64748b;text-anchor:middle;direction:ltr">2015</text>
<rect x="163" y="102" width="14" height="5" rx="1" fill="#181c22"/>
<rect x="157" y="109" width="12" height="2" fill="#181c22"/>
<rect x="171" y="109" width="12" height="2" fill="#181c22"/>
<line x1="168" y1="115" x2="168" y2="152" stroke="#64748b" stroke-width="1"/>
<rect x="163" y="124" width="10" height="20" fill="#e3e5df" stroke="#64748b" stroke-width="1"/>
<line x1="160" y1="143" x2="176" y2="125" stroke="#64748b" stroke-width="1"/>
<line x1="160" y1="143" x2="160" y2="147" stroke="#64748b" stroke-width="1"/>
<rect x="163" y="155" width="14" height="4" rx="1" fill="#181c22"/>
<circle cx="169" cy="168" r="4.3" fill="#111827" stroke="#64748b" stroke-width="0.8"/>
<rect x="143" y="153" width="6" height="19" rx="1" fill="#d1d5db" stroke="#b6bac0" stroke-width="0.6"/>

${contactChamber}

<!-- Bottom Snap Tabs & Model Designations -->
<line x1="3" y1="182" x2="187" y2="182" stroke="#9ca3af" stroke-width="1.2"/>
${botTabs}
<line x1="3" y1="199" x2="187" y2="199" stroke="#b6bac0" stroke-width="1"/>

<text x="10" y="210.5" style="font:700 8.8px ${F};fill:#575f69;text-anchor:start;direction:ltr">DIL M9-10</text>
<text x="180" y="210.5" style="font:700 8.8px ${F};fill:#575f69;text-anchor:end;direction:ltr">XTCE009B10</text>

<!-- Bottom Terminal Screws & Labels -->
${botTerms
  .map(
    ([cx, lbl, ang]) =>
      phillipsScrew(cx, 226.9, ang) +
      `<text x="${cx}" y="252.5" style="font:700 10.2px ${F};fill:#575f69;text-anchor:middle;direction:ltr">${lbl}</text>`,
  )
  .join('')}
`;
}

export const K1_FACE_SVG = k1FaceSvg();
