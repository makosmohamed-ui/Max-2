// Slim 3/4 tilted front-elevation vector faceplate of Schneider Electric Harmony RSL1PVBU (6.2mm)
// Socket RSLZVA1 + Plug-in Relay RSL1AB4BD (12-24 VAC/DC, 6A 250V, 1 C/O)
// Subtle diagonal tilt inspired by IMG_3224_7af32c6e.jpeg so every terminal screw & wire stays separated:
//   TOP stepped contacts (back→front): 12 (NC) → 11 (COM) → 14 (NO)
//   Ejector / retaining latch lever
//   Vertical plug-in relay cartridge (RSL1AB4BD) with panel tag (R1..R4)
//   Prominent front bezel: "12-24 VAC/DC" + round green dome LED
//   BOTTOM stepped coil terminals (front→back): A1 → A2 + DIN rail latch clip

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

const slottedScrew = (cx: number, cy: number, r: number, ang: number) => {
  const rad = (ang * Math.PI) / 180;
  const dx = Math.cos(rad) * (r * 0.72);
  const dy = Math.sin(rad) * (r * 0.72);
  return (
    `<circle cx="${cx}" cy="${cy}" r="${(r + 1.8).toFixed(1)}" fill="#07090d" stroke="#334155" stroke-width="0.55"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r + 0.5).toFixed(1)}" fill="#11151b"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#rslScrew)" stroke="#64748b" stroke-width="0.5"/>` +
    `<line x1="${(cx - dx).toFixed(1)}" y1="${(cy - dy).toFixed(1)}" x2="${(cx + dx).toFixed(1)}" y2="${(cy + dy).toFixed(1)}" stroke="#1e293b" stroke-width="1.65" stroke-linecap="round"/>`
  );
};

export function rslFaceSvg(
  tag = 'R1',
  lit = false,
  pulled = false,
  _forceMode: 'auto' | 'on' | 'off' = 'auto',
): string {
  const cleanTag = tag.replace(/[<>&"]/g, '').slice(0, 5) || 'R1';

  const ledGlow = lit
    ? `<circle cx="30.2" cy="164.8" r="9.2" fill="#22c55e" opacity=".36"/>` +
      `<circle cx="30.2" cy="164.8" r="5.5" fill="#0d1419" stroke="#334155" stroke-width="0.65"/>` +
      `<circle cx="30.2" cy="164.8" r="4.4" fill="url(#rslLedOn)" stroke="#16a34a" stroke-width="0.65"/>` +
      `<circle cx="28.8" cy="163.3" r="1.35" fill="#ecfdf5" opacity=".95"/>`
    : `<circle cx="30.2" cy="164.8" r="5.5" fill="#0d1419" stroke="#334155" stroke-width="0.65"/>` +
      `<circle cx="30.2" cy="164.8" r="4.4" fill="url(#rslLedOff)" stroke="#1e3a24" stroke-width="0.65"/>` +
      `<circle cx="28.8" cy="163.3" r="1.2" fill="#86efac" opacity=".25"/>`;

  const relayCartridge =
    `<rect x="19" y="89.5" width="21.5" height="49.5" rx="1.3" fill="#171b21" stroke="#3b424c" stroke-width="0.65"/>` +
    `<rect x="20.2" y="91" width="19.1" height="46.5" rx="0.9" fill="url(#rslCartridge)"/>` +
    `<line x1="20.6" y1="118.5" x2="38.9" y2="118.5" stroke="#2c3440" stroke-width="0.6"/>` +
    `<text x="29.8" y="126.5" style="font:700 4.8px ${F};fill:#94a3b8;text-anchor:middle;direction:ltr">RSL1</text>` +
    `<text x="29.8" y="133.2" style="font:700 4.3px ${F};fill:#64748b;text-anchor:middle;direction:ltr">6A 24V</text>` +
    // Crisp white panel ID sticker (R1..R4)
    `<rect x="19.6" y="94.2" width="20.3" height="19" rx="1.3" fill="#f8fafc" stroke="#64748b" stroke-width="0.6"/>` +
    `<text x="29.75" y="107.8" style="font:800 10.6px ${F};fill:#0f172a;text-anchor:middle;direction:ltr">${cleanTag}</text>`;

  return `<defs>
  <linearGradient id="rslSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#2c323b"/>
    <stop offset=".5" stop-color="#1e232a"/>
    <stop offset="1" stop-color="#13161c"/>
  </linearGradient>
  <linearGradient id="rslStep" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#343b44"/>
    <stop offset=".38" stop-color="#242830"/>
    <stop offset="1" stop-color="#171a20"/>
  </linearGradient>
  <linearGradient id="rslNose" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#3c434f"/>
    <stop offset=".26" stop-color="#252a33"/>
    <stop offset="1" stop-color="#16191f"/>
  </linearGradient>
  <linearGradient id="rslCartridge" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#242932"/>
    <stop offset=".5" stop-color="#1b1f26"/>
    <stop offset="1" stop-color="#12151a"/>
  </linearGradient>
  <radialGradient id="rslScrew" cx=".34" cy=".30" r=".72">
    <stop offset="0" stop-color="#f8fafc"/>
    <stop offset=".58" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#64748b"/>
  </radialGradient>
  <radialGradient id="rslLedOn" cx=".35" cy=".30" r=".7">
    <stop offset="0" stop-color="#bbf7d0"/>
    <stop offset=".45" stop-color="#4ade80"/>
    <stop offset="1" stop-color="#15803d"/>
  </radialGradient>
  <radialGradient id="rslLedOff" cx=".35" cy=".30" r=".7">
    <stop offset="0" stop-color="#22c55e" stop-opacity=".45"/>
    <stop offset=".55" stop-color="#14532d"/>
    <stop offset="1" stop-color="#052e16"/>
  </radialGradient>
</defs>

<rect x="0" y="0" width="44" height="253" fill="transparent"/>

<!-- Subtle 3/4 left side flank (RSLZVA1 depth matching IMG_3224) -->
<path d="M4 12L18 18V234L7 238L4 230Z" fill="url(#rslSide)" stroke="#3f4752" stroke-width="0.65"/>
<line x1="8.5" y1="76" x2="8.5" y2="178" stroke="#64748b" stroke-width="0.45" opacity=".45"/>
<text transform="rotate(90 12.2 128)" x="12.2" y="128" style="font:700 4.3px ${F};fill:#94a3b8;text-anchor:middle;direction:ltr;opacity:.85">RSLZVA1 · 6A</text>

<!-- Bottom DIN rail locking latch clip -->
<path d="M8 236H25L23.5 249.5H9.5Z" fill="#232830" stroke="#0d1015" stroke-width="0.75"/>
<rect x="11" y="241" width="11" height="4" rx="0.6" fill="#12161c" stroke="#3f4652" stroke-width="0.45"/>

<!-- ═══ TOP STEP 1: Terminal 12 (NC) — shifted LEFT (x=13) ═══ -->
<path d="M3 2.5H23V28L12 31L3 27Z" fill="url(#rslStep)" stroke="#475569" stroke-width="0.65"/>
<rect x="4" y="3.5" width="18" height="8.5" rx="0.7" fill="#151920"/>
<circle cx="7.4" cy="7.7" r="1.25" fill="#f87171"/>
<text x="14.5" y="10.2" style="font:800 7.6px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">12</text>
${slottedScrew(13, 19.5, 4.1, 28)}

<!-- ═══ TOP STEP 2: Terminal 11 (COM) — CENTER (x=22.5) ═══ -->
<path d="M12.5 25.5H32.5V51L21 54L12.5 50Z" fill="url(#rslStep)" stroke="#475569" stroke-width="0.65"/>
<rect x="13.5" y="26.5" width="18" height="8.5" rx="0.7" fill="#151920"/>
<circle cx="16.9" cy="30.7" r="1.25" fill="#38bdf8"/>
<text x="24" y="33.2" style="font:800 7.6px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">11</text>
${slottedScrew(22.5, 42.5, 4.1, 130)}

<!-- ═══ TOP STEP 3: Terminal 14 (NO) — shifted RIGHT (x=32) ═══ -->
<path d="M21.5 48.5H42V74.5L31 77.5L21.5 73.5Z" fill="url(#rslStep)" stroke="#475569" stroke-width="0.65"/>
<rect x="22.8" y="49.5" width="18" height="8.5" rx="0.7" fill="#151920"/>
<circle cx="26.2" cy="53.7" r="1.25" fill="#4ade80"/>
<text x="33.4" y="56.2" style="font:800 7.6px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">14</text>
${slottedScrew(32, 65.5, 4.1, 46)}

<!-- ═══ Front Housing Rail (right-aligned for 3/4 slant) ═══ -->
<rect x="18" y="76.5" width="24" height="100" rx="1.3" fill="#1b1f26" stroke="#3f4752" stroke-width="0.65"/>

<!-- ═══ Retaining / Ejector Lever Clip ═══ -->
<g ${pulled ? 'transform="translate(0 -5) rotate(-18 30 82)"' : ''}>
  <rect x="18" y="77.2" width="23.5" height="9.8" rx="1.2" fill="#2e343e" stroke="#64748b" stroke-width="0.65"/>
  <rect x="20.5" y="79" width="18.5" height="2.8" rx="0.5" fill="#414957"/>
  <line x1="20.5" y1="84" x2="39" y2="84" stroke="#11151b" stroke-width="1"/>
</g>

<!-- ═══ Empty Socket Bay (visible when pulled out) ═══ -->
<rect x="19" y="89.5" width="21.5" height="49.5" rx="1.3" fill="#090d12" stroke="#475569" stroke-width="0.65"/>
${[96, 105, 114, 123, 132].map((py) => `<rect x="23.5" y="${py}" width="12.5" height="2.3" rx="0.55" fill="#d97706" opacity="0.88"/>`).join('')}

<!-- ═══ Plug-in Slim Relay Module (RSL1AB4BD) Seated or Pulled Out ═══ -->
${
  pulled
    ? `<g transform="translate(5 -10) rotate(8 29.8 114)">` +
      `<rect x="23" y="138" width="2.4" height="5.5" fill="#e2e8f0"/><rect x="28.6" y="138" width="2.4" height="5.5" fill="#e2e8f0"/><rect x="34.2" y="138" width="2.4" height="5.5" fill="#e2e8f0"/>` +
      relayCartridge +
      `</g>`
    : relayCartridge
}

<!-- ═══ Prominent Front Indicator Nose (12-24 VAC/DC + Green Dome LED) ═══ -->
<rect x="18" y="140.5" width="24.2" height="33.5" rx="1.9" fill="url(#rslNose)" stroke="#64748b" stroke-width="0.7"/>
<rect x="19.3" y="142" width="21.6" height="14.5" rx="1" fill="#171b22"/>
<text x="30.1" y="148.4" style="font:800 5.9px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">12-24</text>
<text x="30.1" y="154.6" style="font:700 4.6px ${F};fill:#e2e8f0;text-anchor:middle;direction:ltr">VAC/DC</text>
${ledGlow}

<!-- ═══ BOTTOM STEP 1: Coil Terminal A1 — shifted RIGHT (x=31.5) ═══ -->
<path d="M21 176.5H42V206L39.5 208.5H21Z" fill="url(#rslStep)" stroke="#475569" stroke-width="0.65"/>
${slottedScrew(31.5, 189, 4.1, 118)}
<rect x="22" y="197" width="19" height="9" rx="0.9" fill="#151920" stroke="#fbbf24" stroke-width="0.55"/>
<text x="31.5" y="204.2" style="font:800 7.7px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">A1</text>

<!-- ═══ BOTTOM STEP 2: Coil Terminal A2 — shifted LEFT (x=20.5) ═══ -->
<path d="M10 207.5H31V237L28.5 239.5H10Z" fill="url(#rslStep)" stroke="#475569" stroke-width="0.65"/>
${slottedScrew(20.5, 220, 4.1, 68)}
<rect x="11" y="228" width="19" height="9" rx="0.9" fill="#151920" stroke="#60a5fa" stroke-width="0.55"/>
<text x="20.5" y="235.2" style="font:800 7.7px ${F};fill:#f8fafc;text-anchor:middle;direction:ltr">A2</text>
`;
}
