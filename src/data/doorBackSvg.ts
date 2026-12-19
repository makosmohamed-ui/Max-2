// Detailed photorealistic vector SVG assemblies for the open back-of-door:
// - Siemens SIMATIC HMI KTP400 Basic (6AV2 123-2DB03-0AX0) rear housing & X80/X60/X1 P1 ports
// - Schneider Electric ZA2EE101 (.3-.4 NO) + 24V LED block (Start 2S1.3) — input bottom (3), output top (4)
// - Schneider Electric ZA2EE102 (.1-.2 NC) contact block (E-Stop 2S1.2) — input bottom (1), output top (2)

export interface Ktp400RearOpts {
  powered: boolean;
  linkUp: boolean;
  ethOut: boolean;
}

export function ktp400RearSvg({ powered, linkUp, ethOut }: Ktp400RearOpts): string {
  // 276 x 226 straight-on rear chassis at local (0, 0) -> (276, 226)
  // Open bottom recessed connector bay (y = 188):
  //   - DC24V X80 2-pin socket center: x = 92, y = 188 (pins L+ at x = 86.5, M at x = 97.5)
  //   - USB X60 receptacle center:     x = 136, y = 188 (empty)
  //   - PROFINET X1 P1 RJ45 center:    x = 184, y = 188
  const topLouvers = Array.from({ length: 13 }, (_, i) => {
    const x = 76 + i * 10.2;
    return `<rect x="${x.toFixed(1)}" y="15" width="5.2" height="17" rx="1" fill="#181c22"/>`;
  }).join('');

  const sideLouvers = Array.from({ length: 8 }, (_, i) => {
    const y = 48 + i * 11.2;
    return (
      `<rect x="17" y="${y.toFixed(1)}" width="16" height="5.2" rx="1" fill="#181c22"/>` +
      `<rect x="243" y="${y.toFixed(1)}" width="16" height="5.2" rx="1" fill="#181c22"/>`
    );
  }).join('');

  const botLouvers = Array.from({ length: 6 }, (_, i) => {
    const x = 132 + i * 11.5;
    return `<rect x="${x.toFixed(1)}" y="150" width="5.6" height="14" rx="1" fill="#181c22"/>`;
  }).join('');

  const screwHead = (cx: number, cy: number, r = 5.5) =>
    `<g>` +
    `<circle cx="${cx}" cy="${cy}" r="${r + 1.5}" fill="#1b2028"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#dce3ea" stroke="#475569" stroke-width=".9"/>` +
    `<circle cx="${cx - r * 0.2}" cy="${cy - r * 0.2}" r="${r * 0.45}" fill="#fff" opacity=".55"/>` +
    `<path d="M${cx - r * 0.55} ${cy}h${r * 1.1}M${cx} ${cy - r * 0.55}v${r * 1.1}" stroke="#334155" stroke-width="1.2" stroke-linecap="round"/>` +
    `</g>`;

  const qrCells = [
    '111011', '101101', '110110', '011011', '101010', '110101',
  ]
    .map((row, r) =>
      row
        .split('')
        .map((c, col) =>
          c === '1'
            ? `<rect x="${57 + col * 3.1}" y="${60 + r * 3.1}" width="2.8" height="2.8" fill="#111827"/>`
            : '',
        )
        .join(''),
    )
    .join('');

  const ethPlugInPort = ethOut
    ? ''
    : `<g transform="translate(184 188)">` +
      `<rect x="-8" y="-7" width="16" height="14" rx="1.5" fill="#090c10"/>` +
      `<rect x="-5.5" y="-5" width="11" height="4" fill="#d4a74a" opacity=".9"/>` +
      `<rect x="-6.5" y="-1" width="13" height="15" rx="2.5" fill="#e5e2d9" stroke="#6f6c63" stroke-width=".9"/>` +
      `<path d="M-4 3h8M-3.5 6.5h7M-3 10h6" stroke="#9ca3af" stroke-width=".9"/>` +
      `</g>`;

  const pwrPlugInPort =
    `<g transform="translate(92 188)">` +
    `<rect x="-13" y="-6.5" width="26" height="16" rx="2" fill="#166534" stroke="#052e16" stroke-width=".9"/>` +
    `<rect x="-10" y="-4" width="20" height="5" rx="1" fill="#22c55e" opacity=".35"/>` +
    `<circle cx="-5.5" cy="3" r="2.2" fill="#cbd5e1" stroke="#334155" stroke-width=".6"/>` +
    `<circle cx="5.5" cy="3" r="2.2" fill="#cbd5e1" stroke="#334155" stroke-width=".6"/>` +
    `</g>`;

  return (
    `<g filter="url(#psh)">` +
    // Outer black bezel frame + molded rubber gasket groove (IMG_3476)
    `<rect x="0" y="0" width="276" height="226" rx="9" fill="#2b313a" stroke="#11151b" stroke-width="2"/>` +
    `<rect x="7" y="7" width="262" height="212" rx="6" fill="#0f1217" stroke="#475569" stroke-width=".9"/>` +
    // Inner molded industrial grey housing
    `<rect x="13" y="13" width="250" height="200" rx="6" fill="#8b949e" stroke="#4b5563" stroke-width="1.2"/>` +
    `<rect x="16" y="15" width="244" height="194" rx="5" fill="#949da7"/>` +
    `<rect x="15" y="166" width="246" height="44" rx="4" fill="#77808b" opacity=".65"/>` +
    // Open lower access notch directly under the 3 ports (IMG_3474) so wires pass cleanly into sockets
    `<rect x="64" y="170" width="148" height="50" rx="3" fill="#181c22"/>` +
    // Top, flank & bottom cooling louver grilles
    topLouvers +
    sideLouvers +
    botLouvers +
    // 4 Corner mounting screws
    screwHead(45, 22, 4.4) +
    screwHead(231, 22, 4.4) +
    screwHead(46, 200, 4.6) +
    screwHead(230, 200, 4.6) +
    // Crisp White Siemens Nameplate Sticker (IMG_3476)
    `<rect x="52" y="38" width="172" height="78" rx="2.5" fill="#f8fafc" stroke="#64748b" stroke-width=".8"/>` +
    `<text x="138" y="49" style="font:900 8.5px sans-serif;fill:#0f172a;text-anchor:middle;letter-spacing:.6px">SIEMENS</text>` +
    `<line x1="56" y1="52" x2="220" y2="52" stroke="#1e293b" stroke-width=".9"/>` +
    `<text x="57" y="58.5" style="font:700 5.5px sans-serif;fill:#334155">KTP400 Basic</text>` +
    qrCells +
    `<text x="102" y="63" style="font:700 6px monospace;fill:#1e293b">6AV2 123-2DB03-0AX0</text>` +
    `<text x="102" y="71" style="font:600 5.4px monospace;fill:#475569">V-P3B82230</text>` +
    `<text x="102" y="79" style="font:600 5.4px monospace;fill:#475569">8C-F3-19-6B-AA-D9</text>` +
    `<text x="196" y="64" style="font:800 7.5px sans-serif;fill:#111827;text-anchor:middle">EAC CE</text>` +
    `<circle cx="196" cy="76" r="5" fill="none" stroke="#1e293b" stroke-width=".9"/>` +
    `<text x="196" y="78" style="font:700 5.2px sans-serif;fill:#1e293b;text-anchor:middle">UL</text>` +
    `<line x1="56" y1="104" x2="220" y2="104" stroke="#334155" stroke-width=".7"/>` +
    `<text x="138" y="112" style="font:600 5px sans-serif;fill:#475569;text-anchor:middle">Siemens AG · Made in China · DC 24V / 0.11A</text>` +
    // Engraved Legend Strip above lower connector bay (IMG_3476)
    `<rect x="72" y="124" width="144" height="22" rx="2" fill="#818a94" stroke="#6b737d" stroke-width=".7"/>` +
    `<text x="92" y="133" style="font:700 5.6px sans-serif;fill:#e2e8f0;text-anchor:middle">DC24V</text>` +
    `<text x="92" y="141" style="font:600 5px monospace;fill:#cbd5e1;text-anchor:middle">X80 L+ M</text>` +
    `<text x="136" y="133" style="font:700 5.6px sans-serif;fill:#e2e8f0;text-anchor:middle">USB</text>` +
    `<text x="136" y="141" style="font:600 5px monospace;fill:#cbd5e1;text-anchor:middle">X60</text>` +
    `<text x="184" y="133" style="font:700 5.6px sans-serif;fill:#e2e8f0;text-anchor:middle">PROFINET (LAN)</text>` +
    `<text x="184" y="141" style="font:600 5px monospace;fill:#cbd5e1;text-anchor:middle">X1 P1</text>` +
    // Raised FE Ground Screw Boss (IMG_3476 / IMG_3474)
    `<path d="M74 176 L92 152 Q101 146 110 156 L112 176 Z" fill="#9ca5af" stroke="#5b636d" stroke-width=".9"/>` +
    screwHead(97, 161, 5.2) +
    `<path d="M62 161h10M67 155v6M64 164h6M65.5 166.5h3" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    // Metallic recessed bottom connector shield bay (X80 24V | X60 USB | X1 P1 PROFINET)
    `<rect x="68" y="172" width="140" height="36" rx="2.5" fill="#cbd5e1" stroke="#475569" stroke-width="1"/>` +
    `<rect x="73" y="176" width="38" height="28" rx="1.5" fill="#1e293b"/>` +
    pwrPlugInPort +
    // Center empty USB-A X60 port (IMG_3474)
    `<rect x="119" y="180" width="34" height="20" rx="1.5" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>` +
    `<rect x="122" y="183" width="28" height="14" rx="1" fill="#0f172a"/>` +
    `<rect x="125" y="186" width="22" height="4" fill="#e2e8f0" opacity=".8"/>` +
    // Right PROFINET X1 P1 RJ45 Metallic Shield + Link/Act LEDs
    `<rect x="163" y="175" width="42" height="29" rx="1.5" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>` +
    `<rect x="167" y="179" width="34" height="22" rx="1" fill="#111827"/>` +
    `<rect x="168" y="176.5" width="6" height="4" rx=".8" fill="${linkUp ? '#4ade80' : '#1e293b'}" ${linkUp ? 'style="filter:drop-shadow(0 0 4px #4ade80)"' : ''}/>` +
    `<rect x="194" y="176.5" width="6" height="4" rx=".8" fill="${linkUp && powered ? '#facc15' : '#1e293b'}"/>` +
    ethPlugInPort +
    `</g>`
  );
}

export interface SchneiderContactOpts {
  type: 'NO' | 'NC';
  active: boolean;
  withLamp?: boolean;
  lampOn?: boolean;
}

export function schneiderContactSvg({ type, active, withLamp = false, lampOn = false }: SchneiderContactOpts): string {
  // Exact straight-on rear view of Schneider XB4/XB5 mounting collar + slim contact module (IMG_3480 & IMG_3479)
  // Bounding box: 88 x 106
  //   - Right slim contact strip center: x = 71 (Top output 2/4 screw at y = 24, mouth y = 16; Bottom input 1/3 screw at y = 74, mouth y = 84)
  //   - Left slim LED 24V strip (when withLamp = true): x = 17 (Top X1 screw at y = 24, mouth y = 16; Bottom X2 screw at y = 74, mouth y = 84)
  const pTopOut = type === 'NO' ? '4' : '2';
  const pBotIn = type === 'NO' ? '3' : '1';
  const isNc = type === 'NC';
  const actFill = isNc ? (active ? '#dc2626' : '#7f1d1d') : active ? '#22c55e' : '#15803d';

  const screw = (cx: number, cy: number, r = 6.2) =>
    `<g>` +
    `<circle cx="${cx}" cy="${cy}" r="${r + 1.4}" fill="#0f1217"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e2e8f0" stroke="#475569" stroke-width=".8"/>` +
    `<circle cx="${cx - r * 0.22}" cy="${cy - r * 0.22}" r="${r * 0.55}" fill="#ffffff" opacity=".55"/>` +
    `<path d="M${cx - r * 0.62} ${cy}h${r * 1.24}M${cx} ${cy - r * 0.62}v${r * 1.24}" stroke="#334155" stroke-width="1.35" stroke-linecap="round"/>` +
    `<path d="M${cx - r * 0.36} ${cy - r * 0.36}l${r * 0.72} ${r * 0.72}M${cx + r * 0.36} ${cy - r * 0.36}l${-r * 0.72} ${r * 0.72}" stroke="#475569" stroke-width=".8" stroke-linecap="round"/>` +
    `</g>`;

  // Rear metal/graphite mounting collar (IMG_3480 metal ZB4 for E-Stop NC, dark ZB5/ZB4 collar for Start NO)
  const collarFill = isNc ? '#949ca6' : '#434952';
  const collarStroke = isNc ? '#475569' : '#1f2329';
  const collarInner = isNc ? '#646d78' : '#2d3239';

  const collar =
    `<g>` +
    // Top metal locking tabs + center latch ear (IMG_3480 / IMG_3479)
    `<rect x="6" y="0" width="7" height="12" rx="1.2" fill="#cbd5e1" stroke="#475569" stroke-width=".7"/>` +
    `<rect x="75" y="0" width="7" height="12" rx="1.2" fill="#cbd5e1" stroke="#475569" stroke-width=".7"/>` +
    `<path d="M32 10 Q44 -2 56 10 Z" fill="${collarFill}" stroke="${collarStroke}" stroke-width=".9"/>` +
    `<circle cx="44" cy="6" r="2.4" fill="#0f172a"/>` +
    // Main collar frame
    `<rect x="4" y="9" width="80" height="84" rx="5" fill="${collarFill}" stroke="${collarStroke}" stroke-width="1.3"/>` +
    `<rect x="10" y="15" width="68" height="72" rx="3" fill="${collarInner}" opacity=".6"/>` +
    // Center circular button rear hub + cross plunger (IMG_3480 & IMG_3479)
    `<circle cx="44" cy="51" r="19" fill="#1b1f26" stroke="${collarStroke}" stroke-width="1.2"/>` +
    `<circle cx="44" cy="51" r="14" fill="#101318" stroke="#334155" stroke-width=".9"/>` +
    `<path d="M35 51h18M44 42v18" stroke="#2c323b" stroke-width="3.2" stroke-linecap="round"/>` +
    // Left empty slot indicator when no LED module is clipped (IMG_3480)
    (withLamp ? '' : `<rect x="8" y="20" width="19" height="62" rx="2" fill="#1f242c" opacity=".45"/>`) +
    // Bottom center collar clamping screw (IMG_3480)
    `<path d="M35 92h18l-2 10h-14z" fill="${collarFill}" stroke="${collarStroke}" stroke-width=".9"/>` +
    screw(44, 99, 5) +
    `</g>`;

  // Slim vertical contact block on the RIGHT slot (28 x 78 matching IMG_3480 & IMG_3479)
  const contactStrip =
    `<g transform="translate(57 12)">` +
    // Top latch hook
    `<path d="M6 -5h14v5h-4v-2.5h-10z" fill="#11151b"/>` +
    // Slim dark molded housing
    `<rect x="0" y="0" width="28" height="78" rx="2.5" fill="#232830" stroke="#0d1015" stroke-width="1.2"/>` +
    // Top wire entry pocket & screw (الخارج فوق: 2 / 4)
    `<rect x="3" y="2" width="22" height="22" rx="2" fill="#171b21" stroke="#374151" stroke-width=".7"/>` +
    screw(14, 13, 6.2) +
    `<text x="14" y="33.5" style="font:800 8.5px monospace;fill:#f8fafc;text-anchor:middle">${pTopOut}</text>` +
    // Middle type stamp + color-coded actuator plunger window (red for NC, green for NO)
    `<text x="6.5" y="42.5" style="font:800 6.8px sans-serif;fill:#e2e8f0;text-anchor:middle">${type}</text>` +
    `<rect x="13" y="36" width="12" height="10" rx="1.5" fill="${actFill}" stroke="#090b0f" stroke-width=".7" ${active && !isNc ? 'style="filter:drop-shadow(0 0 4px #4ade80)"' : ''}/>` +
    `<path d="M16 37v8M21 37v8" stroke="#000" stroke-width=".8" opacity=".35"/>` +
    // Bottom wire entry pocket & screw (الدخل تحت: 1 / 3)
    `<text x="14" y="54" style="font:800 8.5px monospace;fill:#f8fafc;text-anchor:middle">${pBotIn}</text>` +
    `<rect x="3" y="55" width="22" height="21" rx="2" fill="#171b21" stroke="#374151" stroke-width=".7"/>` +
    screw(14, 65.5, 6.2) +
    `</g>`;

  // Optional slim 24V LED lamp module clipped on the LEFT slot (Start 2S1.3)
  const ledStrip = withLamp
    ? `<g transform="translate(3 12)">` +
      `<rect x="0" y="0" width="28" height="78" rx="2.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.1"/>` +
      // Top screw X1
      `<rect x="3" y="2" width="22" height="21" rx="2" fill="#cbd5e1" stroke="#64748b" stroke-width=".7"/>` +
      screw(14, 12.5, 5.8) +
      `<text x="14" y="32" style="font:800 6.5px monospace;fill:#0f172a;text-anchor:middle">X1</text>` +
      // Middle glowing LED lens
      `<rect x="4" y="34" width="20" height="13" rx="2" fill="#1e293b"/>` +
      `<circle cx="14" cy="40.5" r="4.5" fill="${lampOn ? '#4ade80' : '#64748b'}" ${lampOn ? 'style="filter:drop-shadow(0 0 6px #4ade80)"' : ''}/>` +
      // Bottom screw X2
      `<text x="14" y="54" style="font:800 6.5px monospace;fill:#0f172a;text-anchor:middle">X2</text>` +
      `<rect x="3" y="55" width="22" height="21" rx="2" fill="#cbd5e1" stroke="#64748b" stroke-width=".7"/>` +
      screw(14, 65.5, 5.8) +
      `</g>`
    : '';

  return `<g filter="url(#psh)">${collar}${ledStrip}${contactStrip}</g>`;
}
