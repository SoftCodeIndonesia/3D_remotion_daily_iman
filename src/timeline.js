// Single source of truth for episode duration, FPS, 3D shots, and HUD overlays.
// Read directly by both Remotion and GitHub Actions (.github/workflows/render-video.yml).

export const FPS = 30;
export const DURATION = 432; // 7m 12s exact match to public/voiceover.mp3 (431.93s)

/**
 * 6 Chapters synced to the generated Gemini 3.8 Flash TTS voiceover:
 *   Ch 1:   0.00s -  72.46s (Paradox Hook & 3 Obstacles)
 *   Ch 2:  72.46s - 148.46s (Theodosian Triple Walls & Basilica Cannon)
 *   Ch 3: 148.46s - 209.93s (Golden Horn Giant Iron Chain)
 *   Ch 4: 209.93s - 290.71s (One-Night Secret Operation & 4-Division Diorama)
 *   Ch 5: 290.71s - 359.71s (Dawn of 22 April 1453: 70 Ships Over Galata Hill)
 *   Ch 6: 359.71s - 432.00s (Modern Physics Lab, 29 May 1453 & Outro)
 */
export const SHOTS = [
  // ================= CHAPTER 1 (0.0 - 72.46s) =================
  { id: 'ch1_ship_sea', scene: 'beachShip', variant: 'seaRule', startSec: 0.0, endSec: 6.5 },
  { id: 'ch1_hill_reveal', scene: 'hillConvoy', variant: 'dawnTeaser', startSec: 6.5, endSec: 18.0 },
  { id: 'ch1_map_sieges', scene: 'parchmentMap', variant: 'siegeHistory', startSec: 18.0, endSec: 36.0 },
  { id: 'ch1_alfatih_tent', scene: 'commandTent', variant: 'introAlFatih', startSec: 36.0, endSec: 47.0 },
  { id: 'ch1_three_cards', scene: 'parchmentMap', variant: 'threeCards', startSec: 47.0, endSec: 72.46 },

  // ================= CHAPTER 2 (72.46 - 148.46s) =================
  { id: 'ch2_wall_hero', scene: 'theodosianWall', variant: 'exteriorHero', startSec: 72.46, endSec: 81.0 },
  { id: 'ch2_wall_xray', scene: 'theodosianWall', variant: 'cyanXray', startSec: 81.0, endSec: 101.0 },
  { id: 'ch2_catapult_gag', scene: 'theodosianWall', variant: 'catapultBounce', startSec: 101.0, endSec: 109.0 },
  { id: 'ch2_basilica_fire', scene: 'basilicaCannon', variant: 'xrayFire', startSec: 109.0, endSec: 129.0 },
  { id: 'ch2_basilica_cool', scene: 'basilicaCannon', variant: 'overheatPatch', startSec: 129.0, endSec: 148.46 },

  // ================= CHAPTER 3 (148.46 - 209.93s) =================
  { id: 'ch3_map_north', scene: 'parchmentMap', variant: 'goldenHornHighlight', startSec: 148.46, endSec: 162.0 },
  { id: 'ch3_chain_xray', scene: 'goldenHornChain', variant: 'xrayChain', startSec: 162.0, endSec: 181.0 },
  { id: 'ch3_naval_blocked', scene: 'goldenHornChain', variant: 'galleyCrash', startSec: 181.0, endSec: 196.0 },
  { id: 'ch3_tent_dilemma', scene: 'commandTent', variant: 'advisorDoubt', startSec: 196.0, endSec: 209.93 },

  // ================= CHAPTER 4 (209.93 - 290.71s) =================
  { id: 'ch4_bold_plan', scene: 'commandTent', variant: 'moveShipOverHill', startSec: 209.93, endSec: 226.0 },
  { id: 'ch4_map_route', scene: 'parchmentMap', variant: 'galataHillRoute', startSec: 226.0, endSec: 240.0 },
  { id: 'ch4_diorama_all', scene: 'fourDivisions', variant: 'wideOverview', startSec: 240.0, endSec: 252.0 },
  { id: 'ch4_div1_div2', scene: 'fourDivisions', variant: 'focusDiv12', startSec: 252.0, endSec: 271.0 },
  { id: 'ch4_div3_div4', scene: 'fourDivisions', variant: 'focusDiv34Xray', startSec: 271.0, endSec: 290.71 },

  // ================= CHAPTER 5 (290.71 - 359.71s) =================
  { id: 'ch5_night_torches', scene: 'hillConvoy', variant: 'nightTorchMarch', startSec: 290.71, endSec: 313.0 },
  { id: 'ch5_dawn_shock', scene: 'hillConvoy', variant: 'dawnGuardShock', startSec: 313.0, endSec: 331.0 },
  { id: 'ch5_water_splash', scene: 'hillConvoy', variant: 'splashIntoHorn', startSec: 331.0, endSec: 346.0 },
  { id: 'ch5_two_front_map', scene: 'parchmentMap', variant: 'twoFrontSiege', startSec: 346.0, endSec: 359.71 },

  // ================= CHAPTER 6 (359.71 - 432.00s) =================
  { id: 'ch6_lab_friction', scene: 'physicsLab', variant: 'frictionDemo', startSec: 359.71, endSec: 382.0 },
  { id: 'ch6_lab_wind', scene: 'physicsLab', variant: 'rollersAndWind', startSec: 382.0, endSec: 398.0 },
  { id: 'ch6_may29_sunset', scene: 'outroCity', variant: 'victorySunset', startSec: 398.0, endSec: 413.0 },
  { id: 'ch6_outro_debate', scene: 'outroCity', variant: 'questionOutro', startSec: 413.0, endSec: 432.0 },
];

export const HUD_CUES = [
  // Chapter 1
  { id: 'c1_1', startFrame: Math.round(0.3 * FPS), endFrame: Math.round(6.3 * FPS), topText: 'KAPAL PERANG', redBanner: 'BERLAYAR DI LAUT' },
  { id: 'c1_2', startFrame: Math.round(7.0 * FPS), endFrame: Math.round(17.5 * FPS), topText: '70 KAPAL PERANG', redBanner: 'LEWAT ATAS BUKIT?!' },
  { id: 'c1_3', startFrame: Math.round(19.0 * FPS), endFrame: Math.round(35.0 * FPS), topText: 'KONSTANTINOPEL', redBanner: '1.000 TAHUN KEBAL' },
  { id: 'c1_4', startFrame: Math.round(37.0 * FPS), endFrame: Math.round(46.5 * FPS), topText: 'MUHAMMAD AL-FATIH', redBanner: 'SULTAN USIA 21 TAHUN' },
  { id: 'c1_5', startFrame: Math.round(48.0 * FPS), endFrame: Math.round(71.5 * FPS), topText: '3 RINTANGAN MUSTAHIL', redBanner: 'KONSTANTINOPEL 1453' },

  // Chapter 2
  { id: 'c2_1', startFrame: Math.round(73.0 * FPS), endFrame: Math.round(80.5 * FPS), topText: '1. TEMBOK THEODOSIUS', redBanner: 'TERKUAT DI DUNIA' },
  { id: 'c2_2', startFrame: Math.round(82.0 * FPS), endFrame: Math.round(100.5 * FPS), topText: 'MODE X-RAY', redBanner: '3 LAPIS PERTAHANAN' },
  { id: 'c2_3', startFrame: Math.round(101.5 * FPS), endFrame: Math.round(108.5 * FPS), topText: 'KETAPEL BIASA', redBanner: 'CUMA BIKIN DEBU!' },
  { id: 'c2_4', startFrame: Math.round(110.0 * FPS), endFrame: Math.round(128.5 * FPS), topText: 'MERIAM BASILICA', redBanner: 'PELURU 500 KG!' },
  { id: 'c2_5', startFrame: Math.round(130.0 * FPS), endFrame: Math.round(147.8 * FPS), topText: 'KELEMAHAN FATAL', redBanner: 'COOLDOWN 3 JAM!' },

  // Chapter 3
  { id: 'c3_1', startFrame: Math.round(149.5 * FPS), endFrame: Math.round(161.5 * FPS), topText: 'TITIK LEMAH:', redBanner: 'TANDUK EMAS (UTARA)' },
  { id: 'c3_2', startFrame: Math.round(163.0 * FPS), endFrame: Math.round(180.5 * FPS), topText: '2. RANTAI RAKSASA', redBanner: 'PANJANG 300 METER' },
  { id: 'c3_3', startFrame: Math.round(182.0 * FPS), endFrame: Math.round(195.5 * FPS), topText: 'JALUR LAUT', redBanner: 'TERKUNCI TOTAL!' },
  { id: 'c3_4', startFrame: Math.round(197.0 * FPS), endFrame: Math.round(209.5 * FPS), topText: 'MORAL MENURUN', redBanner: 'SAATNYA MUNDUR?' },

  // Chapter 4
  { id: 'c4_1', startFrame: Math.round(211.0 * FPS), endFrame: Math.round(225.5 * FPS), topText: 'IDE "GILA" AL-FATIH', redBanner: 'ANGKAT KAPAL LEWAT BUKIT!' },
  { id: 'c4_2', startFrame: Math.round(227.0 * FPS), endFrame: Math.round(239.5 * FPS), topText: 'JARAK 3 KILOMETER', redBanner: 'TINGGI 60+ METER' },
  { id: 'c4_3', startFrame: Math.round(241.0 * FPS), endFrame: Math.round(251.5 * FPS), topText: 'OPERASI SATU MALAM', redBanner: '4 DIVISI SERENTAK' },
  { id: 'c4_4', startFrame: Math.round(253.0 * FPS), endFrame: Math.round(270.5 * FPS), topText: 'DIVISI 1 & 2', redBanner: 'MERIAM PENGALIH + REL KAYU' },
  { id: 'c4_5', startFrame: Math.round(272.0 * FPS), endFrame: Math.round(290.0 * FPS), topText: 'DIVISI 3 & 4 (X-RAY)', redBanner: 'PELUMAS LEMAK + KATROL KERBAU' },

  // Chapter 5
  { id: 'c5_1', startFrame: Math.round(292.0 * FPS), endFrame: Math.round(312.5 * FPS), topText: 'MALAM 21 APRIL 1453', redBanner: '70 KAPAL MENDAKI BUKIT' },
  { id: 'c5_2', startFrame: Math.round(314.0 * FPS), endFrame: Math.round(330.5 * FPS), topText: 'FAJAR 22 APRIL 1453', redBanner: 'MUNCUL DI BALIK RANTAI!' },
  { id: 'c5_3', startFrame: Math.round(332.0 * FPS), endFrame: Math.round(345.5 * FPS), topText: '70 KAPAL MASUK', redBanner: 'RANTAI = SIA-SIA!' },
  { id: 'c5_4', startFrame: Math.round(347.0 * FPS), endFrame: Math.round(359.0 * FPS), topText: 'KONSTANTINOPEL', redBanner: 'TERKEPUNG DUA ARAH!' },

  // Chapter 6
  { id: 'c6_1', startFrame: Math.round(361.0 * FPS), endFrame: Math.round(381.5 * FPS), topText: '1. KOEFISIEN GESEK', redBanner: 'TURUN LEBIH DARI 70%!', checkBadge: true },
  { id: 'c6_2', startFrame: Math.round(383.0 * FPS), endFrame: Math.round(397.5 * FPS), topText: '2. RODA & 3. LAYAR', redBanner: 'DORONGAN ANGIN GRATIS!', checkBadge: true },
  { id: 'c6_3', startFrame: Math.round(399.0 * FPS), endFrame: Math.round(412.5 * FPS), topText: '29 MEI 1453', redBanner: 'KONSTANTINOPEL TAKLUK' },
  { id: 'c6_4', startFrame: Math.round(414.0 * FPS), endFrame: Math.round(424.5 * FPS), topText: 'MERIAM RAKSASA', redBanner: 'ATAU KAPAL DI GUNUNG?' },
  { id: 'c6_5', startFrame: Math.round(425.0 * FPS), endFrame: Math.round(431.8 * FPS), topText: 'TULIS PENDAPAT KALIAN', redBanner: 'DI KOLOM KOMENTAR 👇' },
];

export function getShotAt(t) {
  return SHOTS.find((s) => t >= s.startSec && t < s.endSec) || SHOTS[SHOTS.length - 1];
}
