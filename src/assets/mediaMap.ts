const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const PART_PHOTOS = {
  plc: asset('assets/parts/plc.jpg'),
  inv: asset('assets/parts/inv.jpg'),
  psu: asset('assets/parts/psu.jpg'),
  km: asset('assets/parts/km.jpg'),
  rl: asset('assets/parts/rl.jpg'),
  v20: asset('assets/parts/v20.webp'),
  v20_s: asset('assets/parts/v20_s.webp'),
  v20x: asset('assets/parts/v20x.webp'),
  v20x_s: asset('assets/parts/v20x_s.webp'),
  edr: asset('assets/parts/edr.webp'),
  edr_s: asset('assets/parts/edr_s.webp'),
  ktp: asset('assets/aistudio/IMG_3522_49b9628d.jpeg'),
  legrand: asset('assets/parts/legrand.webp'),
  legrand_s: asset('assets/parts/legrand_s.webp'),
  schrack: asset('assets/parts/schrack.webp'),
  schrack_s: asset('assets/parts/schrack_s.webp'),
  rsl: asset('assets/parts/rsl.webp'),
  rsl_s: asset('assets/parts/rsl_s.webp'),
  hp: asset('assets/parts/hp.webp'),
  cpu: asset('assets/parts/cpu.webp'),
  dahua: asset('assets/parts/dahua.webp'),
  pull: asset('assets/parts/pull.webp'),
  isob: asset('assets/parts/isob.webp'),
  isoh: asset('assets/parts/isoh.webp'),
  sock: asset('assets/parts/sock.webp'),
  sock_s: asset('assets/parts/sock_s.webp'),
  plc3: asset('assets/parts/plc3.webp'),
  plc3_s: asset('assets/parts/plc3_s.webp'),
  plc1215c: asset('assets/parts/plc1215c.webp'),
  pcm: asset('assets/parts/pcm.webp'),
  pcm_s: asset('assets/parts/pcm_s.webp'),
  vns: asset('assets/parts/vns.webp'),
  vns_s: asset('assets/parts/vns_s.webp'),
  swm: asset('assets/parts/swm.webp'),
  swm_s: asset('assets/parts/swm_s.webp'),
} as const;

export type PartPhotoId = keyof typeof PART_PHOTOS;

export const PART_DIMS: Record<string, { w: number; h: number }> = {
  plc: { w: 446, h: 314 },
  inv: { w: 362, h: 498 },
  psu: { w: 150, h: 444 },
  km: { w: 184, h: 228 },
  rl: { w: 24, h: 360 },
  v20: { w: 900, h: 1776 },
  v20x: { w: 900, h: 2110 },
  edr: { w: 297, h: 905 },
  ktp: { w: 1168, h: 864 },
  legrand: { w: 150, h: 466 },
  schrack: { w: 221, h: 309 },
  rsl: { w: 221, h: 800 },
  hp: { w: 226, h: 693 },
  cpu: { w: 482, h: 362 },
  dahua: { w: 252, h: 600 },
  pull: { w: 206, h: 118 },
  isob: { w: 250, h: 257 },
  isoh: { w: 250, h: 257 },
  sock: { w: 429, h: 478 },
  plc3: { w: 1002, h: 645 },
  plc1215c: { w: 1002, h: 645 },
  pcm: { w: 697, h: 232 },
  vns: { w: 300, h: 399 },
  swm: { w: 240, h: 487 },
};

export function partImage(id: string, scale = 1, lod = ''): string {
  const baseKey = id in PART_DIMS ? id : id.replace(/_s$/, '');
  const dim = PART_DIMS[baseKey] ?? { w: 200, h: 200 };
  const lodKey = (lod ? `${baseKey}${lod}` : baseKey) as PartPhotoId;
  const href = PART_PHOTOS[lodKey] ?? PART_PHOTOS[baseKey as PartPhotoId] ?? '';
  if (!href) return '';
  const tf = scale !== 1 ? ` transform="scale(${scale})"` : '';
  return `<image href="${href}" width="${dim.w}" height="${dim.h}"${tf}/>`;
}

export const STUDIO_ASSETS = {
  panelBackplate: asset('src/assets/images/panel_backplate_rails_1797060421631.jpg'),
  doorHmi: asset('src/assets/images/cabinet_door_hmi_1797060422735.jpg'),
  mcbFuses: asset('src/assets/images/industrial_mcb_breakers_1797060422867.jpg'),
  pushbuttons: asset('src/assets/images/industrial_pushbuttons_1797060423040.jpg'),
  gearedMotor: asset('src/assets/images/geared_motor_unit_1797060423199.jpg'),
  signalTower: asset('src/assets/images/signal_tower_beacon_1797060425155.jpg'),
} as const;

export const MANUAL_SHEETS = Array.from({ length: 9 }, (_, i) => ({
  id: i + 1,
  title: `شيت ${i + 1}`,
  src: asset(`assets/manual/sheet-${i + 1}.jpg`),
}));

export const SCHEMATICS_URL = asset('assets/manual/schematics.html');

export const PC_REAL_PHOTOS = {
  pcPorts: asset('assets/aistudio/IMG_3420_a824c428.jpeg'),
  rj45Cable: asset('assets/aistudio/IMG_3390_ce1e5269.jpeg'),
  usbcToDp: asset('assets/aistudio/IMG_3389_2f8f2d4e.jpeg'),
  hpAdapter: asset('assets/aistudio/IMG_3387_8b5f401c.jpeg'),
  acPowerCord: asset('assets/aistudio/IMG_3388_faac57e8.jpeg'),
  stationPcbSchematic: asset('assets/aistudio/IMG_3508_06f99a47.jpeg'),
} as const;

