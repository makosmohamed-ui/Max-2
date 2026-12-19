// High-detail vector faceplate of Siemens SINAMICS V20 (FSAA/FSAB 1AC 230V 0.75kW)
// Modeled directly from real panel photos (IMG_3314, IMG_3386, IMG_3269, IMG_3275) & manual (900x2110 coords)

const F = `'Liberation Sans Narrow','Arial Narrow',Arial,sans-serif`;

const qrGrid = [
  '1111111011',
  '1000001001',
  '1011101110',
  '1011101011',
  '1011101100',
  '1000001010',
  '1111111011',
  '0010110101',
  '1101001010',
  '1011101101',
]
  .map((row, r) =>
    row
      .split('')
      .map((c, col) =>
        c === '1' ? `<rect x="${64 + col * 3.8}" y="${1060 + r * 3.8}" width="3.8" height="3.8" fill="#111827"/>` : '',
      )
      .join(''),
  )
  .join('');

const screwHead = (cx: number, cy: number, r: number, ang = 35) => {
  const rad = (ang * Math.PI) / 180;
  const dx = Math.cos(rad) * r * 0.62;
  const dy = Math.sin(rad) * r * 0.62;
  const px = -dy;
  const py = dx;
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#v20Screw)" stroke="#334155" stroke-width="2"/>` +
    `<circle cx="${cx - r * 0.22}" cy="${cy - r * 0.22}" r="${r * 0.58}" fill="#ffffff" opacity=".28"/>` +
    `<path d="M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)}L${(cx + dx).toFixed(1)} ${(cy + dy).toFixed(1)}M${(cx - px * 0.65).toFixed(1)} ${(cy - py * 0.65).toFixed(1)}L${(cx + px * 0.65).toFixed(1)} ${(cy + py * 0.65).toFixed(1)}" stroke="#1e293b" stroke-width="${Math.max(3, r * 0.22).toFixed(1)}" stroke-linecap="round"/>`
  );
};

// Upper 7-pin spring block (FSAA/FSAB manual p.9): 13, 13 (paired 24V), 14, 14 (paired 0V), 12 (DIC), 15, 16
const upperLabels = ['24V', '24V', '0V', '0V', 'DIC', 'DO1+', 'DO1-'];
const upperNums = ['13', '13', '14', '14', '12', '15', '16'];
const upperPins = upperNums
  .map((num, i) => {
    const x = 261 + i * 43;
    const cx = x + 21;
    return (
      `<text x="${cx}" y="1449" style="font:800 16px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">${upperLabels[i]}</text>` +
      `<rect x="${x}" y="1458" width="41" height="112" rx="3" fill="url(#v20Clamp)" stroke="#475569" stroke-width="1.4"/>` +
      `<rect x="${x + 41}" y="1458" width="2" height="112" fill="#334155"/>` +
      `<rect x="${x + 7}" y="1464" width="27" height="20" rx="2.5" fill="#94a3b8" stroke="#475569" stroke-width="1.2"/>` +
      `<line x1="${x + 9}" y1="1467" x2="${x + 32}" y2="1467" stroke="#f1f5f9" stroke-width="1.5" opacity=".75"/>` +
      `<rect x="${x + 7}" y="1491" width="27" height="44" rx="7" fill="#0f1419" stroke="#334155" stroke-width="1.2"/>` +
      `<rect x="${x + 12}" y="1503" width="17" height="14" rx="3" fill="#cbd5e1" opacity=".82"/>` +
      `<rect x="${x + 3}" y="1539" width="35" height="26" rx="3" fill="#0f172a" stroke="#fde047" stroke-width="1.2"/>` +
      `<text x="${cx}" y="1559" style="font:800 21px ${F};fill:#fde047;text-anchor:middle;direction:ltr">${num}</text>`
    );
  })
  .join('');

// Lower-left 11-pin spring block: 1..11
const lowerLabels = ['10V', 'AI1', 'AI2', 'AO1', '0V', 'P+', 'N-', 'DI1', 'DI2', 'DI3', 'DI4'];
const lowerPins = lowerLabels
  .map((lbl, i) => {
    const x = 99 + i * 43;
    const cx = x + 21;
    return (
      `<rect x="${x}" y="1592" width="41" height="116" rx="3" fill="url(#v20Clamp)" stroke="#475569" stroke-width="1.4"/>` +
      `<rect x="${x + 41}" y="1592" width="2" height="116" fill="#334155"/>` +
      `<rect x="${x + 7}" y="1598" width="27" height="20" rx="2.5" fill="#94a3b8" stroke="#475569" stroke-width="1.2"/>` +
      `<line x1="${x + 9}" y1="1601" x2="${x + 32}" y2="1601" stroke="#f1f5f9" stroke-width="1.5" opacity=".75"/>` +
      `<rect x="${x + 7}" y="1628" width="27" height="44" rx="7" fill="#0f1419" stroke="#334155" stroke-width="1.2"/>` +
      `<rect x="${x + 12}" y="1644" width="17" height="14" rx="3" fill="#cbd5e1" opacity=".82"/>` +
      `<rect x="${x + 3}" y="1677" width="35" height="26" rx="3" fill="#0f172a" stroke="#fde047" stroke-width="1.2"/>` +
      `<text x="${cx}" y="1697" style="font:800 21px ${F};fill:#fde047;text-anchor:middle;direction:ltr">${i + 1}</text>` +
      `<text x="${cx}" y="1731" style="font:800 16px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">${lbl}</text>`
    );
  })
  .join('');

// Lower-right 3-pin relay block: DO2 NC / DO2 NO / DO2 C (17, 18, 19)
const relayLabels = ['NC', 'NO', 'C'];
const relayPins = relayLabels
  .map((lbl, i) => {
    const x = 625 + i * 59;
    const cx = x + 27;
    return (
      `<text x="${cx}" y="1551" style="font:800 14px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">DO2</text>` +
      `<text x="${cx}" y="1568" style="font:800 15px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">${lbl}</text>` +
      `<rect x="${x}" y="1584" width="54" height="58" rx="3" fill="url(#v20Clamp)" stroke="#475569" stroke-width="1.4"/>` +
      `<rect x="${x + 10}" y="1590" width="34" height="18" rx="2.5" fill="#94a3b8" stroke="#475569" stroke-width="1.2"/>` +
      `<rect x="${x + 9}" y="1642" width="36" height="60" rx="6" fill="#0d1117" stroke="#334155" stroke-width="1.4"/>` +
      `<rect x="${x + 16}" y="1652" width="22" height="18" rx="3" fill="#94a3b8" opacity=".45"/>` +
      `<rect x="${x + 10}" y="1707" width="34" height="23" rx="3" fill="#0f172a" stroke="#fde047" stroke-width="1"/>` +
      `<text x="${cx}" y="1724" style="font:800 17px ${F};fill:#fde047;text-anchor:middle;direction:ltr">${17 + i}</text>`
    );
  })
  .join('');

// Bottom 5 power terminals: U, V, W, DC-, DC+
const powerLabels = ['U', 'V', 'W', 'DC-', 'DC+'];
const powerCenters = [283, 358, 433, 507, 582];
const powerPorts = powerLabels
  .map((lbl, i) => {
    const cx = powerCenters[i];
    return (
      `<circle cx="${cx}" cy="1946" r="28" fill="#0b0e13" stroke="#1e242c" stroke-width="2.5"/>` +
      `<circle cx="${cx}" cy="1946" r="21" fill="#141920"/>` +
      screwHead(cx, 1940, 15, 25 + i * 32) +
      `<text x="${cx}" y="2038" style="font:800 27px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">${lbl}</text>`
    );
  })
  .join('');

const topLouvers = Array.from(
  { length: 9 },
  (_, i) => `<rect x="${126 + i * 74}" y="280" width="46" height="52" rx="4" fill="#14181e" stroke="#2d343d" stroke-width="1.5"/>`,
).join('');

const botLouvers = Array.from(
  { length: 9 },
  (_, i) => `<rect x="${126 + i * 74}" y="1766" width="46" height="76" rx="4" fill="#14181e" stroke="#2d343d" stroke-width="1.5"/>`,
).join('');

const heatsinkFins = Array.from(
  { length: 14 },
  (_, i) => `<rect x="${74 + i * 54}" y="12" width="18" height="260" rx="2" fill="#475569" opacity=".35"/>`,
).join('');

export const V20_FACE_SVG = `<defs>
  <linearGradient id="v20Alu" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#94a3b8"/>
    <stop offset=".35" stop-color="#cbd5e1"/>
    <stop offset=".7" stop-color="#94a3b8"/>
    <stop offset="1" stop-color="#64748b"/>
  </linearGradient>
  <linearGradient id="v20Body" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#535b65"/>
    <stop offset=".45" stop-color="#414851"/>
    <stop offset="1" stop-color="#2e343b"/>
  </linearGradient>
  <linearGradient id="v20Bop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2b3138"/>
    <stop offset="1" stop-color="#1e2328"/>
  </linearGradient>
  <linearGradient id="v20Dark" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#363c44"/>
    <stop offset="1" stop-color="#21262c"/>
  </linearGradient>
  <linearGradient id="v20Bay" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#15191f"/>
    <stop offset="1" stop-color="#20262e"/>
  </linearGradient>
  <linearGradient id="v20Clamp" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#cbd5e1"/>
    <stop offset=".45" stop-color="#aeb7c2"/>
    <stop offset="1" stop-color="#8b95a1"/>
  </linearGradient>
  <radialGradient id="v20Screw" cx=".38" cy=".35" r=".7">
    <stop offset="0" stop-color="#f8fafc"/>
    <stop offset=".55" stop-color="#cbd5e1"/>
    <stop offset="1" stop-color="#64748b"/>
  </radialGradient>
  <radialGradient id="v20Brass" cx=".4" cy=".35" r=".65">
    <stop offset="0" stop-color="#fde68a"/>
    <stop offset=".55" stop-color="#ca9e3e"/>
    <stop offset="1" stop-color="#785315"/>
  </radialGradient>
  <linearGradient id="v20Red" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ef4444"/>
    <stop offset="1" stop-color="#b91c1c"/>
  </linearGradient>
  <linearGradient id="v20Grn" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4ade80"/>
    <stop offset="1" stop-color="#15803d"/>
  </linearGradient>
  <linearGradient id="v20BtnB" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9fb0c4"/>
    <stop offset="1" stop-color="#6f8096"/>
  </linearGradient>
  <linearGradient id="v20Glass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f8fafc" stop-opacity=".42"/>
    <stop offset=".5" stop-color="#cbd5e1" stop-opacity=".18"/>
    <stop offset="1" stop-color="#94a3b8" stop-opacity=".35"/>
  </linearGradient>
</defs>

<!-- Aluminum Heatsink & Mounting Ears -->
<rect x="44" y="6" width="812" height="2092" rx="14" fill="url(#v20Alu)" stroke="#475569" stroke-width="2"/>
${heatsinkFins}
<rect x="760" y="6" width="96" height="92" rx="8" fill="url(#v20Alu)" stroke="#475569" stroke-width="1.5"/>
<circle cx="808" cy="48" r="22" fill="#1e293b" stroke="#64748b" stroke-width="2"/>

<!-- Bottom Mounting Flanges & Output Earth PE Screw -->
<rect x="145" y="1980" width="95" height="114" rx="8" fill="url(#v20Alu)" stroke="#475569" stroke-width="1.5"/>
<circle cx="192" cy="2046" r="20" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
<rect x="642" y="1965" width="128" height="128" rx="10" fill="url(#v20Alu)" stroke="#475569" stroke-width="1.5"/>
<circle cx="712" cy="2022" r="34" fill="#334155" opacity=".3"/>
${screwHead(712, 2022, 26, 48)}
<text x="712" y="2076" style="font:800 18px ${F};fill:#1e293b;text-anchor:middle;direction:ltr">PE</text>

<!-- Top Mains Terminal Housing (1AC 230V: PE, L1, L2/N) -->
<path d="M52 260V36Q52 14 78 14H822Q848 14 848 36V260Z" fill="url(#v20Dark)" stroke="#1e2329" stroke-width="2"/>
<rect x="115" y="20" width="125" height="106" rx="8" fill="#232830" stroke="#475569" stroke-width="1.5"/>
${screwHead(178, 66, 26, 20)}
<text x="178" y="114" style="font:800 20px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">PE</text>

<rect x="255" y="24" width="365" height="248" rx="8" fill="url(#v20Dark)" stroke="#475569" stroke-width="1.8"/>
<rect x="275" y="34" width="325" height="58" rx="4" fill="#1c2127"/>
<rect x="330" y="34" width="6" height="58" fill="#111519"/>
<rect x="435" y="34" width="6" height="58" fill="#111519"/>
<rect x="540" y="34" width="6" height="58" fill="#111519"/>
<text x="380" y="148" style="font:800 30px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">L1</text>
<text x="490" y="148" style="font:800 30px ${F};fill:#fef08a;text-anchor:middle;direction:ltr">L2/N</text>
<circle cx="380" cy="222" r="34" fill="#090c10" stroke="#475569" stroke-width="2"/>
<circle cx="490" cy="222" r="34" fill="#090c10" stroke="#475569" stroke-width="2"/>
${screwHead(380, 222, 18, 55)}
${screwHead(490, 222, 18, 125)}

<!-- Main Upper Housing & Cooling Louvers -->
<rect x="22" y="264" width="856" height="1596" rx="18" fill="url(#v20Body)" stroke="#1e242b" stroke-width="2.5"/>
<rect x="26" y="268" width="848" height="1588" rx="16" fill="none" stroke="#6b7480" stroke-width="1.5" opacity=".55"/>
${topLouvers}

<!-- BOP Operator Panel -->
<rect x="44" y="362" width="812" height="642" rx="12" fill="url(#v20Bop)" stroke="#14171c" stroke-width="2"/>
<rect x="48" y="366" width="804" height="634" rx="10" fill="none" stroke="#4b5563" stroke-width="1" opacity=".45"/>

<!-- SIEMENS Teal Badge & SINAMICS V20 Title -->
<rect x="92" y="408" width="212" height="50" rx="2" fill="#2d9b9a" stroke="#1f6f70" stroke-width="1.5"/>
<text x="198" y="444" style="font:800 34px ${F};fill:#ffffff;text-anchor:middle;letter-spacing:1.5px;direction:ltr">SIEMENS</text>
<text x="808" y="446" style="font:600 40px ${F};fill:#e2e8f0;text-anchor:end;letter-spacing:1px;direction:ltr">SINAMICS V20</text>

<!-- LCD Window (Unlit olive glass when off; ivLcd / Trainer renders active #b9c7a4 over x=212,y=548,w=478,h=194) -->
<rect x="200" y="536" width="502" height="218" rx="10" fill="#14181c" stroke="#3f4650" stroke-width="2"/>
<rect x="212" y="548" width="478" height="194" rx="6" fill="#6b7662" stroke="#1f2520" stroke-width="2"/>
<rect x="218" y="554" width="466" height="18" fill="#8b9781" opacity=".28"/>

<!-- Status LED Square (aligned to ivLcd x=771, y=556, 22x22) -->
<rect x="768" y="553" width="28" height="28" rx="3" fill="#14181c" stroke="#475569" stroke-width="1.5"/>
<rect x="772" y="557" width="20" height="20" rx="2" fill="#334155"/>

<!-- Up / Down Navigation Keys & Reverse Icon -->
<rect x="727" y="600" width="108" height="105" rx="8" fill="url(#v20BtnB)" stroke="#1e242b" stroke-width="2"/>
<polygon points="781,628 754,676 808,676" fill="#1e242b"/>
<rect x="726" y="758" width="108" height="105" rx="8" fill="url(#v20BtnB)" stroke="#1e242b" stroke-width="2"/>
<polygon points="780,835 753,787 807,787" fill="#1e242b"/>
<path d="M750 735Q780 715 810 735M780 715V748" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
<polygon points="746,736 756,729 757,741" fill="#cbd5e1"/>
<polygon points="814,736 804,729 803,741" fill="#cbd5e1"/>

<!-- Bottom BOP Keys: O, I, M, OK -->
<rect x="196" y="833" width="108" height="105" rx="8" fill="url(#v20Red)" stroke="#1e242b" stroke-width="2"/>
<circle cx="250" cy="885.5" r="25" fill="none" stroke="#1e242b" stroke-width="6.5"/>

<rect x="330" y="833" width="108" height="105" rx="8" fill="url(#v20Grn)" stroke="#1e242b" stroke-width="2"/>
<rect x="380" y="858" width="8" height="54" rx="2" fill="#1e242b"/>

<rect x="462" y="833" width="108" height="105" rx="8" fill="#eef2f6" stroke="#1e242b" stroke-width="2"/>
<text x="516" y="902" style="font:800 48px ${F};fill:#111827;text-anchor:middle;direction:ltr">M</text>

<rect x="596" y="836" width="108" height="105" rx="8" fill="url(#v20BtnB)" stroke="#1e242b" stroke-width="2"/>
<text x="650" y="904" style="font:800 40px ${F};fill:#111827;text-anchor:middle;direction:ltr">OK</text>

<!-- M + OK Hand Icon -->
<path d="M512 955V972H564M606 972H656V955" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
<path d="M568 972Q585 954 600 968L594 985H570Z" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linejoin="round"/>

<!-- Horizontal Panel Seam -->
<rect x="22" y="1012" width="856" height="8" fill="#1c2126"/>

<!-- Left White Rating Label (1AC 230V 0.75KW U + DataMatrix QR from IMG_3386 / IMG_3314) -->
<rect x="52" y="1044" width="60" height="446" rx="4" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
${qrGrid}
<text transform="rotate(-90 83 1315)" x="83" y="1325" style="font:800 25px ${F};fill:#111827;text-anchor:middle;letter-spacing:.8px;direction:ltr">1AC 230V 0.75KW U</text>

<!-- Left Recessed Latch Slot & Knurled Brass Insert -->
<rect x="136" y="1174" width="76" height="32" rx="4" fill="#0f1418" stroke="#334155" stroke-width="1.5"/>
<circle cx="154" cy="1345" r="32" fill="url(#v20Brass)" stroke="#5c3d0c" stroke-width="2"/>
<circle cx="154" cy="1345" r="19" fill="#1c1508" stroke="#926b1f" stroke-width="2"/>

<!-- Black DANGER Placard & Real Panel "NVR1" Sticker (IMG_3386) -->
<rect x="248" y="1034" width="602" height="388" rx="6" fill="#14181d" stroke="#334155" stroke-width="1.5"/>
<text x="266" y="1076" style="font:800 34px ${F};fill:#f8fafc;text-anchor:start;direction:ltr">DANGER</text>
<text x="266" y="1106" style="font:700 17px ${F};fill:#e2e8f0;text-anchor:start;direction:ltr">RISK OF ELECTRIC SHOCK!</text>
<text x="266" y="1130" style="font:600 15.5px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">HAZARDOUS VOLTAGE PRESENT</text>
<text x="266" y="1154" style="font:600 15.5px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">FOR UP TO 5 MINUTES AFTER</text>
<text x="266" y="1178" style="font:600 15.5px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">DISCONNECTION FROM POWER</text>
<text x="266" y="1202" style="font:600 15.5px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">SUPPLY! SEE INSTRUCTIONS!</text>

<!-- White NVR1 Panel Sticker (exact placement from IMG_3386) -->
<rect x="518" y="1044" width="320" height="190" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
<text x="678" y="1160" style="font:800 68px ${F};fill:#111827;text-anchor:middle;letter-spacing:2px;direction:ltr">NVR1</text>

<!-- Bottom-right warning note under NVR1 -->
<text x="444" y="1276" style="font:700 17px ${F};fill:#cbd5e1;text-anchor:start;direction:ltr">⚠ WAIT 5 MIN AFTER POWER OFF</text>
<text x="444" y="1306" style="font:600 14.5px ${F};fill:#94a3b8;text-anchor:start;direction:ltr">DISCHARGE TIME BEFORE TOUCHING</text>
<text x="444" y="1334" style="font:600 14.5px ${F};fill:#94a3b8;text-anchor:start;direction:ltr">POWER OR I/O TERMINALS</text>
<text x="444" y="1364" style="font:600 14.5px ${F};fill:#94a3b8;text-anchor:start;direction:ltr">SEE OPERATING INSTRUCTIONS</text>

<!-- Translucent Ribbed Plastic Cover Latch -->
<rect x="238" y="1256" width="184" height="162" rx="10" fill="url(#v20Glass)" stroke="#e2e8f0" stroke-opacity=".55" stroke-width="2"/>
<rect x="256" y="1312" width="146" height="48" rx="6" fill="#ffffff" fill-opacity=".16" stroke="#ffffff" stroke-opacity=".4" stroke-width="1.5"/>
<line x1="270" y1="1336" x2="388" y2="1336" stroke="#ffffff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>

<!-- Control I/O Terminal Bays -->
<rect x="248" y="1434" width="328" height="142" rx="6" fill="url(#v20Bay)" stroke="#334155" stroke-width="1.5"/>
${upperPins}

<rect x="92" y="1584" width="484" height="156" rx="6" fill="url(#v20Bay)" stroke="#334155" stroke-width="1.5"/>
${lowerPins}

<rect x="615" y="1534" width="198" height="202" rx="6" fill="url(#v20Bay)" stroke="#334155" stroke-width="1.5"/>
${relayPins}

<!-- Bottom Louvers & Seamless 5-Terminal Power Pocket (U, V, W, DC-, DC+) -->
<rect x="42" y="1752" width="816" height="114" rx="8" fill="#2c3239" stroke="#1e2329" stroke-width="1.5"/>
${botLouvers}

<rect x="226" y="1862" width="416" height="198" rx="12" fill="url(#v20Dark)" stroke="#181c21" stroke-width="2.5"/>
<rect x="234" y="1868" width="400" height="8" rx="3" fill="#4b5563" opacity=".4"/>
<rect x="236" y="1890" width="396" height="110" rx="8" fill="#1c2128" stroke="#374151" stroke-width="1.5"/>
${powerPorts}
`;
