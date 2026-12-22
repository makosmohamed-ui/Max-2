// Photorealistic straight-on front faceplate of Siemens SIMATIC S7-1200 CPU 1215C DC/DC/RLY
// (6ES7 215-1HG40-0XB0) with optional SB 1232 AQ Signal Board (6ES7 232-4HA30-0XB0),
// X10/X11/X19/X12 terminals, X50 MC slot, and X1 P1R/P2R PROFINET in exact 1002x645 coordinates.
import { PART_PHOTOS } from '../assets/mediaMap';

export interface PlcFaceOptions {
  label?: string;
  powered?: boolean;
  run?: boolean;
  error?: boolean;
  maint?: boolean;
  di?: boolean[];
  dq?: boolean[];
  smDi?: boolean[];
  withExpansion?: boolean;
  aqOn?: boolean;
  p1Link?: boolean;
  p1RxTx?: boolean;
  p2Link?: boolean;
  doorsOpen?: boolean;
  mcInserted?: boolean;
  sb1232Installed?: boolean;
}

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

// Base photo already renders realistic dark recessed lenses; only draw luminous LED glow when ON
const plcLamp = (x: number, y: number, on: boolean, c = '#6dff4a') => {
  if (!on) return '';
  return (
    `<circle cx="${x}" cy="${y}" r="8.2" fill="${c}" opacity=".30"/>` +
    `<rect x="${x - 5.3}" y="${y - 4.1}" width="10.6" height="8.2" rx="1.2" fill="${c}"/>` +
    `<rect x="${x - 3.2}" y="${y - 2.2}" width="6.4" height="2.8" rx="0.7" fill="#ffffff" opacity=".62"/>`
  );
};

// Blank cover + hidden X19 when optional SB 1232 AQ module is removed
const SB1232_BLANK =
  `<g>` +
  `<rect x="266" y="156" width="282" height="342" rx="3" fill="#5e6b75" stroke="#363f47" stroke-width="1.2"/>` +
  `<rect x="272" y="162" width="270" height="82" rx="2" fill="#55616b"/>` +
  `<rect x="270" y="254" width="274" height="178" rx="2" fill="#687580" stroke="#48525b" stroke-width="0.9"/>` +
  `<rect x="270" y="446" width="274" height="46" rx="2" fill="#58646e"/>` +
  `<rect x="342" y="502" width="194" height="82" rx="4" fill="#5b6771" stroke="#39424a" stroke-width="1"/>` +
  `<rect x="350" y="510" width="178" height="66" rx="3" fill="#505b64" opacity=".75"/>` +
  `</g>`;

export function sm1221ExpansionSvg(powered: boolean, smDi: boolean[]): string {
  // Exact 1002..1300 x 0..645 coordinates matching Siemens SM 1221 DC (6ES7 221-1BH32-0XB0)
  // Color, matte PBT plastic shading, bevel seams, individual recessed LED windows, and direct silkscreen
  // tuned to match the real Siemens CPU 1215C faceplate photo immediately to its left.
  const xsLeft = Array.from({ length: 7 }, (_, i) => 1054 + i * 29.5);
  const xsRight = Array.from({ length: 7 }, (_, i) => 1068.5 + i * 29.5);

  const euroScrew = (cx: number, cy: number, ang: number) => {
    const rad = (ang * Math.PI) / 180;
    const dx = Math.cos(rad) * 4.9;
    const dy = Math.sin(rad) * 4.9;
    return (
      `<circle cx="${cx}" cy="${cy}" r="9.6" fill="#0c1116" stroke="#222a32" stroke-width="0.9"/>` +
      `<circle cx="${cx}" cy="${cy}" r="7.3" fill="url(#smScrew)"/>` +
      `<circle cx="${cx - 1.5}" cy="${cy - 1.6}" r="4.1" fill="#ffffff" opacity=".24"/>` +
      `<line x1="${(cx - dx).toFixed(1)}" y1="${(cy - dy).toFixed(1)}" x2="${(cx + dx).toFixed(1)}" y2="${(cy + dy).toFixed(1)}" stroke="#1b232b" stroke-width="2.3" stroke-linecap="round"/>`
    );
  };

  const renderBlock7 = (xs: number[], yTop: number, h: number, screwY: number, slotTop: boolean, seed: number) =>
    `<rect x="${xs[0] - 14}" y="${yTop}" width="${xs[6] - xs[0] + 28}" height="${h}" rx="2.2" fill="#171e24" stroke="#090c10" stroke-width="1"/>` +
    xs
      .map((sx, i) => {
        const entryY = slotTop ? yTop + 3 : yTop + h - 12;
        const ridgeY = slotTop ? yTop + h - 9 : yTop + 3;
        return (
          `<rect x="${sx - 13}" y="${yTop + 1.5}" width="26" height="${h - 3}" rx="1.3" fill="#1f262e" stroke="#0b0f13" stroke-width=".8"/>` +
          `<rect x="${sx - 8}" y="${entryY}" width="16" height="8.5" rx="1.1" fill="#070a0d"/>` +
          euroScrew(sx, screwY, (i * 53 + seed) % 180) +
          `<rect x="${sx - 9.5}" y="${ridgeY}" width="19" height="5.5" rx="0.9" fill="#0f1419"/>`
        );
      })
      .join('');

  // Direct matte silkscreen row aligned pixel-for-pixel over each actual screw center (no white sticker boxes!)
  const silkStrip = (xs: number[], y: number, cols: string[], groupTag?: string) => {
    const dots =
      `<circle cx="${xs[0]}" cy="${y - 3.6}" r="2.2" fill="#d9e2e8" opacity=".82"/>` +
      `<circle cx="${xs[1]}" cy="${y - 3.6}" r="2.2" fill="#d9e2e8" opacity=".82"/>`;

    const cells = cols
      .map(
        (lbl, idx) =>
          `<text x="${xs[idx + 2]}" y="${y}" style="font:600 11.4px ${F};fill:#e4ebf0;text-anchor:middle;direction:ltr;letter-spacing:-0.1px">${lbl}</text>`,
      )
      .join('');

    const grp = groupTag
      ? `<text x="${xs[6] + 18}" y="${y}" style="font:600 10.6px ${F};fill:#d4dde4;text-anchor:start;direction:ltr">${groupTag}</text>`
      : '';

    return dots + cells + grp;
  };

  // Authentic Siemens DataMatrix QR code (light-etched on dark matte plastic, matching CPU)
  const qrCells: string[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (r === 0 || c === 0 || ((r * 7 + c * 3 + r * c) % 2 === 0)) {
        qrCells.push(`<rect x="${1020 + c * 3.4}" y="${366 + r * 3.4}" width="2.9" height="2.9" fill="#d5dfe7" opacity=".76"/>`);
      }
    }
  }

  // Individual recessed LED windows directly in the molded matte faceplate (matches real CPU 1215C)
  const ledPocket = (cx: number, cy: number, on: boolean, color?: string) =>
    `<rect x="${cx - 6}" y="${cy - 4.8}" width="12" height="9.6" rx="1.2" fill="#232b33" stroke="#3c464f" stroke-width=".75"/>` +
    `<rect x="${cx - 4.6}" y="${cy - 3.4}" width="9.2" height="6.8" rx="0.8" fill="#181f25"/>` +
    plcLamp(cx, cy, on, color);

  let leds = ledPocket(1024.5, 246.1, powered, '#6dff4a');

  const ledStartX = 1072;
  const ledStep = 25.5;
  let ledMarksTop = '';
  let ledMarksBot = '';
  for (let i = 0; i < 8; i++) {
    const lx = ledStartX + i * ledStep;
    const numTxt = String(i);
    leds += ledPocket(lx, 246.1, Boolean(smDi[i]));
    ledMarksTop += `<text x="${lx}" y="269" style="font:600 11.5px ${F};fill:#e4ebf0;text-anchor:middle;direction:ltr">${numTxt}</text>`;

    leds += ledPocket(lx, 428.1, Boolean(smDi[8 + i]));
    ledMarksBot += `<text x="${lx}" y="414" style="font:600 11.5px ${F};fill:#e4ebf0;text-anchor:middle;direction:ltr">${numTxt}</text>`;
  }

  return (
    `<g>` +
    `<defs>` +
    // Exact Siemens S7-1200 matte slate-grey studio gradients sampled visually from CPU 1215C photo
    `<linearGradient id="smShell" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#85929d"/>` +
    `<stop offset=".07" stop-color="#6c7985"/>` +
    `<stop offset=".26" stop-color="#5d6a75"/>` +
    `<stop offset=".5" stop-color="#5a6772"/>` +
    `<stop offset=".78" stop-color="#525f6a"/>` +
    `<stop offset=".94" stop-color="#48535d"/>` +
    `<stop offset="1" stop-color="#3c464f"/>` +
    `</linearGradient>` +
    `<linearGradient id="smFace" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#828f9a"/>` +
    `<stop offset=".10" stop-color="#707d88"/>` +
    `<stop offset=".32" stop-color="#66737e"/>` +
    `<stop offset=".68" stop-color="#5e6b76"/>` +
    `<stop offset=".92" stop-color="#525f6a"/>` +
    `<stop offset="1" stop-color="#47535d"/>` +
    `</linearGradient>` +
    `<linearGradient id="smLegend" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#525f6a"/>` +
    `<stop offset=".5" stop-color="#5a6772"/>` +
    `<stop offset="1" stop-color="#4d5964"/>` +
    `</linearGradient>` +
    `<linearGradient id="smLatch" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#8e9ba6"/>` +
    `<stop offset=".45" stop-color="#727f8b"/>` +
    `<stop offset="1" stop-color="#5a6670"/>` +
    `</linearGradient>` +
    `<linearGradient id="smScrew" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#dce4eb"/>` +
    `<stop offset=".5" stop-color="#9aa7b3"/>` +
    `<stop offset="1" stop-color="#5e6b76"/>` +
    `</linearGradient>` +
    // Subtle injection-molded matte PBT plastic texture matching the real CPU photograph
    `<filter id="smGrain" x="0" y="0" width="100%" height="100%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>` +
    `<feColorMatrix type="saturate" values="0" in="n" result="g"/>` +
    `<feComponentTransfer in="g" result="t"><feFuncA type="linear" slope="0.045"/></feComponentTransfer>` +
    `<feBlend in="SourceGraphic" in2="t" mode="overlay"/>` +
    `</filter>` +
    `</defs>` +

    // Main outer housing flush against CPU 1215C at x=1002
    `<rect x="1002" y="0" width="298" height="645" rx="6" fill="url(#smShell)" stroke="#2c353d" stroke-width="1.4" filter="url(#smGrain)"/>` +
    // Subtle top molded bevel highlight matching CPU crown
    `<rect x="1005" y="1" width="292" height="5" rx="2" fill="#a2afb9" opacity=".32"/>` +
    // Left bus docking seam against CPU 1215C
    `<line x1="1002.6" y1="3" x2="1002.6" y2="642" stroke="#1e252c" stroke-width="1.9"/>` +
    `<line x1="1004.2" y1="6" x2="1004.2" y2="639" stroke="#9aa7b2" stroke-width=".9" opacity=".42"/>` +
    // Right molded outer edge shadow
    `<line x1="1298.8" y1="6" x2="1298.8" y2="639" stroke="#2f3942" stroke-width="1.2" opacity=".7"/>` +

    // ===== TOP OPEN BAY: Two staggered 7-pin blocks (X10 outer + X11 inner) =====
    `<rect x="1026" y="6" width="260" height="123" rx="3" fill="#0d1217" stroke="#313b44" stroke-width="1.1"/>` +
    `<rect x="1028" y="9" width="5" height="117" fill="#1b5a34"/>` +
    `<rect x="1279" y="9" width="5" height="117" fill="#1b5a34"/>` +
    `<rect x="1033" y="9" width="246" height="117" rx="2" fill="#10151b"/>` +
    renderBlock7(xsLeft, 10, 52, 36, true, 25) +
    renderBlock7(xsRight, 66, 54, 93, true, 55) +
    // Left vertical X10 & X11 markers
    `<text transform="rotate(-90 1017 36)" x="1017" y="36" style="font:600 10.5px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">X10</text>` +
    `<text transform="rotate(-90 1017 93)" x="1017" y="93" style="font:600 10.5px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">X11</text>` +

    // Top recessed silkscreen legend band (direct crisp print on matte dark slate plastic)
    `<rect x="1008" y="132" width="286" height="68" rx="2" fill="url(#smLegend)" opacity=".92"/>` +
    `<line x1="1008" y1="132.5" x2="1294" y2="132.5" stroke="#2c353d" stroke-width="1" opacity=".6"/>` +
    `<line x1="1050" y1="184" x2="1256" y2="184" stroke="#cbd5e1" stroke-width=".85" opacity=".65"/>` +
    `<text x="1153" y="196" style="font:600 9.8px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr;letter-spacing:.35px">24VDC INPUTS</text>` +
    `<circle cx="1018" cy="144" r="4.6" fill="#44505b" stroke="#85929d" stroke-width=".7"/>` +
    silkStrip(xsLeft, 152, ['1M', '.0', '.1', '.2', '.3'], 'DI a') +
    silkStrip(xsRight, 175, ['2M', '.4', '.5', '.6', '.7']) +
    // Top hinge groove (exact match to CPU 1215C y=224)
    `<rect x="1003" y="210" width="296" height="12" fill="#3a454f" opacity=".52"/>` +
    `<line x1="1003" y1="224" x2="1299" y2="224" stroke="#222a32" stroke-width="2.4"/>` +
    `<line x1="1003" y1="226.4" x2="1299" y2="226.4" stroke="#9aa7b2" stroke-width="1.1" opacity=".55"/>` +

    // ===== MIDDLE RAISED FACEPLATE: Individual LED pockets + Latch + SM 1221 DC + QR =====
    `<rect x="1004" y="227" width="294" height="222" fill="url(#smFace)" filter="url(#smGrain)"/>` +
    `<text transform="rotate(-90 1026 280)" x="1026" y="280" style="font:600 10.5px ${F};fill:#e4ebf0;text-anchor:middle;direction:ltr">DIAG</text>` +
    // Subtle hairline bracket under top DI a LEDs (matching real CPU DI a bracket)
    `<line x1="1062" y1="258" x2="1062" y2="273" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    `<line x1="1062" y1="273" x2="1264" y2="273" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    `<line x1="1264" y1="258" x2="1264" y2="273" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    `<text x="1064" y="286" style="font:600 11px ${F};fill:#e4ebf0;text-anchor:start;direction:ltr">DI a</text>` +
    ledMarksTop +
    // Molded sliding bus-release latch with subtle bevel shadow
    `<rect x="1044" y="319" width="84" height="34" rx="2.5" fill="#2a333b" stroke="#1b2228" stroke-width="1.1"/>` +
    `<rect x="1047" y="322" width="13" height="28" rx="1.4" fill="url(#smLatch)" stroke="#3e4952" stroke-width=".8"/>` +
    `<line x1="1051" y1="325" x2="1051" y2="347" stroke="#3c464f" stroke-width="1"/>` +
    `<line x1="1055.5" y1="325" x2="1055.5" y2="347" stroke="#c8d3dc" stroke-width=".9" opacity=".7"/>` +
    `<rect x="1061.5" y="322.5" width="63" height="27" rx="1.5" fill="url(#smLatch)" stroke="#424d57" stroke-width=".8"/>` +
    // SM 1221 DC Title (crisp matte white print matching CPU 1215C DC/DC/RLY typography)
    `<text x="1234" y="337" style="font:700 16px ${F};fill:#ecf1f5;text-anchor:middle;direction:ltr">SM 1221</text>` +
    `<text x="1234" y="355" style="font:600 14px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">DC</text>` +
    // Laser-etched DataMatrix QR code (no dark box frame, etched into faceplate like CPU)
    qrCells.join('') +
    // Bottom DI b LEDs & hairline bracket
    `<text x="1064" y="397" style="font:600 11px ${F};fill:#e4ebf0;text-anchor:start;direction:ltr">DI b</text>` +
    `<line x1="1062" y1="401" x2="1264" y2="401" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    `<line x1="1062" y1="401" x2="1062" y2="417" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    `<line x1="1264" y1="401" x2="1264" y2="417" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>` +
    ledMarksBot +
    leds +

    // ===== BOTTOM SECTION: Silkscreen + Two staggered 7-pin blocks (X12 inner + X13 outer) =====
    `<line x1="1003" y1="450" x2="1299" y2="450" stroke="#222a32" stroke-width="2.4"/>` +
    `<line x1="1003" y1="452.4" x2="1299" y2="452.4" stroke="#9aa7b2" stroke-width="1" opacity=".48"/>` +
    // Bottom recessed silkscreen legend band
    `<rect x="1008" y="456" width="286" height="58" rx="2" fill="url(#smLegend)" opacity=".92"/>` +
    // Left vertical module number 221-1BH32-0XB0
    `<text transform="rotate(-90 1018 486)" x="1018" y="486" style="font:600 9.4px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">221-1BH32-0XB0</text>` +
    `<text x="1153" y="466" style="font:600 9.8px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr;letter-spacing:.35px">24VDC INPUTS</text>` +
    `<line x1="1050" y1="470" x2="1256" y2="470" stroke="#cbd5e1" stroke-width=".85" opacity=".65"/>` +
    silkStrip(xsRight, 486, ['3M', '.0', '.1', '.2', '.3']) +
    silkStrip(xsLeft, 507, ['4M', '.4', '.5', '.6', '.7'], 'DI b') +
    // Left vertical X12 & X13 markers
    `<text transform="rotate(-90 1017 552)" x="1017" y="552" style="font:600 10.5px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">X12</text>` +
    `<text transform="rotate(-90 1017 608)" x="1017" y="608" style="font:600 10.5px ${F};fill:#dce4eb;text-anchor:middle;direction:ltr">X13</text>` +
    // Bottom recessed bay pocket with green PCB rails & 2 staggered 7-pin blocks (X12 inner + X13 outer)
    `<rect x="1026" y="518" width="260" height="121" rx="3" fill="#0d1217" stroke="#313b44" stroke-width="1.1"/>` +
    `<rect x="1028" y="521" width="5" height="115" fill="#1b5a34"/>` +
    `<rect x="1279" y="521" width="5" height="115" fill="#1b5a34"/>` +
    `<rect x="1033" y="521" width="246" height="115" rx="2" fill="#10151b"/>` +
    renderBlock7(xsRight, 524, 54, 551, false, 40) +
    renderBlock7(xsLeft, 582, 52, 608, false, 70) +
    `</g>`
  );
}

export function plcFaceSvg(opts: PlcFaceOptions = {}): string {
  const cleanLabel = (opts.label || 'PLC1').replace(/[<>&"]/g, '').slice(0, 10) || 'PLC1';
  const powered = Boolean(opts.powered);
  const run = opts.run !== false;
  const error = Boolean(opts.error);
  const maint = Boolean(opts.maint);
  const di = opts.di || [];
  const dq = opts.dq || [];
  const smDi = opts.smDi || [];
  const withExpansion = Boolean(opts.withExpansion);
  const sbInstalled = opts.sb1232Installed !== false;
  const aqActive = opts.aqOn !== undefined ? Boolean(opts.aqOn) : run;
  const p1Link = Boolean(opts.p1Link);
  const p1RxTx = Boolean(opts.p1RxTx);
  const p2Link = Boolean(opts.p2Link);
  const mcInserted = opts.mcInserted !== false;

  const sbPocket = (cx: number, cy: number, on: boolean, color = '#6dff4a') =>
    `<rect x="${cx - 6}" y="${cy - 4.8}" width="12" height="9.6" rx="1.2" fill="#232b33" stroke="#3c464f" stroke-width=".75"/>` +
    `<rect x="${cx - 4.6}" y="${cy - 3.4}" width="9.2" height="6.8" rx="0.8" fill="#181f25"/>` +
    plcLamp(cx, cy, on, color);

  // Authentic SB 1232 AQ Signal Board LEDs (top 4 recessed lenses + bottom AQ 0 bracket & 4 recessed lenses)
  let sbLeds = '';
  if (sbInstalled) {
    const sbXs = [434, 456.8, 479.6, 502.4];
    sbLeds +=
      `<text x="424" y="397" style="font:600 12px ${F};fill:#dce4eb;text-anchor:start;direction:ltr">AQ</text>` +
      `<path d="M424 417 L424 402 L512 402 L512 417" fill="none" stroke="#cbd5e1" stroke-width=".95" opacity=".78"/>` +
      `<text x="434" y="415" style="font:600 12px ${F};fill:#e4ebf0;text-anchor:middle;direction:ltr">0</text>`;
    for (let i = 0; i < 4; i++) {
      // Top row: pocket 0 = DIAG/status (green OK, red on fault), pockets 1..3 unlit dark lenses
      sbLeds += sbPocket(sbXs[i], 246.1, i === 0 && powered, error ? '#ff4d4d' : '#6dff4a');
      // Bottom row: pocket 0 = AQ 0 active channel LED (bright green when outputting 0-10V), pockets 1..3 unlit
      sbLeds += sbPocket(sbXs[i], 428.2, i === 0 && powered && aqActive, '#6dff4a');
    }
  }

  let leds = '';
  // CPU status LEDs (RUN/STOP, ERROR, MAINT) — snapped to exact dark lens centers on plc1215c.webp
  leds += plcLamp(52.0, 246.0, powered, run ? '#6dff4a' : '#f59e0b');
  leds += plcLamp(74.5, 246.0, powered && error, '#ff4d4d');
  leds += plcLamp(97.0, 246.0, powered && maint, '#f59e0b');

  // DI a (.0-.7) & DI b (.0-.5)
  for (let i = 0; i < 8; i++) leds += plcLamp(630.0 + 22.84 * i, 246.1, Boolean(di[i]));
  for (let i = 0; i < 6; i++) leds += plcLamp(835.9 + 22.84 * i, 246.1, Boolean(di[8 + i]));

  // DQ a (.0-.7) & DQ b (.0-.1)
  for (let i = 0; i < 8; i++) leds += plcLamp(631.1 + 22.82 * i, 428.2, Boolean(dq[i]));
  for (let i = 0; i < 2; i++) leds += plcLamp(836.6 + 22.9 * i, 428.1, Boolean(dq[8 + i]));

  // PROFINET Port LEDs (X1 P1R & X1 P2R faceplate LINK pockets + RJ45 jack corner LEDs)
  if (p1Link) {
    leds += plcLamp(62.0, 475.0, true, '#4ade80');
    leds += `<rect x="78.5" y="613.5" width="11" height="7" rx="1.4" fill="#4ade80" opacity=".88"/>`;
  }
  if (p1RxTx) {
    leds += `<rect x="148.5" y="613" width="11" height="6.8" rx="1.4" fill="#facc15" opacity=".9"/>`;
  }
  if (p2Link) {
    leds += plcLamp(195.0, 475.0, true, '#4ade80');
  }

  // X50 SIMATIC Memory Card status inside real slot recess
  const mcBadge = mcInserted
    ? `<rect x="935" y="138" width="9" height="74" rx="2" fill="#2b677c" stroke="#539cb5" stroke-width="0.9"/>`
    : `<rect x="910" y="136" width="38" height="78" rx="2" fill="#23282e" stroke="#f59e0b" stroke-width="1"/>` +
      `<text x="929" y="179" font-size="8.5" font-weight="bold" fill="#fbbf24" text-anchor="middle" font-family="${F}">NO MC</text>`;

  // Subtle engraved label tag beneath SIEMENS logo (keep original CPU 1215C faceplate untouched)
  const tagPlate =
    `<g>` +
    `<rect x="52" y="92" width="134" height="23" rx="2.5" fill="#eef2f5" fill-opacity=".94" stroke="#3c464f" stroke-width="0.9"/>` +
    `<text x="119" y="108.5" style="font:700 14.5px ${F};text-anchor:middle;fill:#182026;direction:ltr">${cleanLabel}</text>` +
    `</g>`;

  return (
    `<image href="${PART_PHOTOS.plc1215c}" x="0" y="0" width="1002" height="645" preserveAspectRatio="none"/>` +
    tagPlate +
    mcBadge +
    (sbInstalled ? sbLeds : SB1232_BLANK) +
    leds +
    (withExpansion ? sm1221ExpansionSvg(powered, smDi) : '')
  );
}

export const PLC_FACE_SVG = plcFaceSvg();
