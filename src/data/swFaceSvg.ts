// Straight-on front faceplate of the real Koosha 5-port industrial black Ethernet switch
// (5 crimson-red RJ45 cages, unobstructed left status LEDs 1-5 + PWR, bottom 24V DC barrel jack)
// Exact 60x136 panel coordinate space (mounted at PXA.sw = { x: 760, y: 974, sc: 1 }).

export interface SwFaceOptions {
  powered?: boolean;
  ports?: boolean[]; // [P1(PLC), P2(PC1), P3(HMI), P4, P5]
  offBadge?: boolean;
}

export const SW_W = 60;
export const SW_H = 136;
export const SW_PORT_CX = 38;
export const SW_PORT_YS = [27, 46.5, 66, 85.5, 105] as const;
export const SW_PWR_JACK_X = 40;
export const SW_PWR_JACK_Y = 136;

export function swFaceSvg(opts: SwFaceOptions = {}): string {
  const powered = Boolean(opts.powered);
  const ports = opts.ports || [];

  const ledDot = (cx: number, cy: number, on: boolean) =>
    `<circle cx="${cx}" cy="${cy}" r="2.7" fill="#090c11" stroke="#334155" stroke-width=".6"/>` +
    (on
      ? `<circle cx="${cx}" cy="${cy}" r="4.6" fill="#22c55e" opacity=".35"/>` +
        `<circle cx="${cx}" cy="${cy}" r="1.95" fill="#4ade80"/>` +
        `<circle cx="${cx - 0.55}" cy="${cy - 0.55}" r="0.65" fill="#ecfdf5" opacity=".85"/>`
      : `<circle cx="${cx}" cy="${cy}" r="1.65" fill="#18202c"/>`);

  const rj45RedPort = (cy: number, num: number, linkOn: boolean) => {
    const x0 = SW_PORT_CX - 12.5;
    const y0 = cy - 8;
    const pins = Array.from({ length: 8 }, (_, k) => {
      const py = cy - 4.2 + k * 1.2;
      return `<line x1="${SW_PORT_CX + 3.5}" y1="${py.toFixed(1)}" x2="${SW_PORT_CX + 8.2}" y2="${py.toFixed(1)}" stroke="#d4a74a" stroke-width=".65" opacity=".85"/>`;
    }).join('');
    return (
      // Left-column LED + crisp port number (completely clear of right-exiting cables)
      ledDot(9.2, cy, linkOn) +
      `<text x="18.8" y="${(cy + 2.7).toFixed(1)}" style="font:700 7.5px 'IBM Plex Mono',sans-serif;fill:#e2e8f0;text-anchor:middle;direction:ltr">${num}</text>` +
      // Vivid crimson-red RJ45 outer frame matching real Koosha black switch
      `<rect x="${x0}" y="${y0}" width="25" height="16" rx="1.6" fill="url(#swRedBezel)" stroke="#450a0a" stroke-width=".85"/>` +
      `<rect x="${x0 + 1}" y="${y0 + 1}" width="23" height="14" rx="1.1" fill="none" stroke="#f87171" stroke-opacity=".35" stroke-width=".65"/>` +
      // Stepped dark RJ45 T-slot opening
      `<path d="M${x0 + 3.2} ${y0 + 2.3} H${x0 + 21.8} V${y0 + 13.7} H${x0 + 3.2} V${y0 + 11.2} H${x0 + 5.8} V${y0 + 10.1} H${x0 + 3.2} V${y0 + 5.9} H${x0 + 5.8} V${y0 + 4.8} H${x0 + 3.2} Z" fill="#06080c" stroke="#1f2937" stroke-width=".5"/>` +
      // Gold internal contact pins
      pins
    );
  };

  const portsSvg = SW_PORT_YS.map((py, idx) => rj45RedPort(py, idx + 1, Boolean(ports[idx]))).join('');

  const offBadge = opts.offBadge
    ? `<g pointer-events="none"><rect x="11" y="3" width="38" height="13" rx="3" fill="#b91c1c" stroke="#fecaca" stroke-width=".9"/><text x="30" y="12.2" style="font:800 8px sans-serif;fill:#fff;text-anchor:middle;direction:ltr">OFF</text></g>`
    : '';

  return (
    `<g>` +
    `<defs>` +
    `<linearGradient id="swBody" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0" stop-color="#2c323b"/>` +
    `<stop offset=".16" stop-color="#1c2128"/>` +
    `<stop offset=".85" stop-color="#14181e"/>` +
    `<stop offset="1" stop-color="#0b0e12"/>` +
    `</linearGradient>` +
    `<linearGradient id="swRedBezel" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#dc2626"/>` +
    `<stop offset=".5" stop-color="#b91c1c"/>` +
    `<stop offset="1" stop-color="#7f1d1d"/>` +
    `</linearGradient>` +
    `</defs>` +
    // Subtle DIN mounting clip tabs top & bottom
    `<rect x="18" y="-3" width="24" height="4" rx="1" fill="#334155" stroke="#0f172a" stroke-width=".7"/>` +
    `<rect x="18" y="${SW_H - 1}" width="24" height="4" rx="1" fill="#334155" stroke="#0f172a" stroke-width=".7"/>` +
    // Drop shadow + straight-on black switch enclosure
    `<rect x="2" y="2.5" width="${SW_W}" height="${SW_H}" rx="4" fill="#000" opacity=".38"/>` +
    `<rect x="0" y="0" width="${SW_W}" height="${SW_H}" rx="3.5" fill="url(#swBody)" stroke="#3f4754" stroke-width="1"/>` +
    `<line x1="2.5" y1="1.2" x2="${SW_W - 2.5}" y2="1.2" stroke="#64748b" stroke-width=".8" opacity=".55"/>` +
    // Left dark LED gutter panel
    `<rect x="3.5" y="16" width="19.5" height="98.5" rx="1.8" fill="#0d1117" stroke="#262e3a" stroke-width=".7"/>` +
    // Top micro-silkscreen header
    `<text x="30" y="10.8" style="font:700 6.8px 'IBM Plex Mono',sans-serif;fill:#cbd5e1;text-anchor:middle;letter-spacing:.45px;direction:ltr">SWITCH 5P</text>` +
    `<line x1="5" y1="14" x2="${SW_W - 5}" y2="14" stroke="#334155" stroke-width=".7"/>` +
    // 5 Red RJ45 ports + unobstructed left LEDs
    portsSvg +
    // Bottom PWR indicator + 24V DC barrel socket recess
    `<line x1="5" y1="117" x2="${SW_W - 5}" y2="117" stroke="#334155" stroke-width=".7"/>` +
    ledDot(9.2, 126, powered) +
    `<text x="22.5" y="128.4" style="font:700 6.6px 'IBM Plex Mono',sans-serif;fill:#94a3b8;text-anchor:middle;direction:ltr">PWR</text>` +
    // Bottom 24V DC Barrel Socket housing
    `<rect x="${SW_PWR_JACK_X - 7}" y="121.5" width="14" height="14.5" rx="2" fill="#090c10" stroke="#475569" stroke-width=".75"/>` +
    `<circle cx="${SW_PWR_JACK_X}" cy="128.5" r="3.8" fill="#020408" stroke="#64748b" stroke-width=".7"/>` +
    `<circle cx="${SW_PWR_JACK_X}" cy="128.5" r="1.4" fill="#d4a74a"/>` +
    `<text x="${SW_PWR_JACK_X}" y="120.4" style="font:700 5.4px 'IBM Plex Mono',sans-serif;fill:#facc15;text-anchor:middle;direction:ltr">24V</text>` +
    offBadge +
    `</g>`
  );
}
