import { HudCue } from './HudOverlay';
import { ChapterConfig, ShotDefinition } from './ChapterRenderer';
import {
  SceneController,
  createUnifiedLibraryTimelapseWorld,
  createWorldMapFlyoverScene,
  createUnifiedBaghdadWorld,
} from './three/scenes';
import {
  createPatronLanguageRomanWorld,
  createAlexandriaCopiesWorld,
  createBanuMusaStakeholdersWorld,
  createRisalahCatalogueWorld,
  createForensicWorkbenchWorld,
} from './three/scenesCh2Ch3';
import {
  createSyriacRelayWorld,
  createMythVsRealityBaghdadWorld,
  createThreeTraditionsMapWorld,
  createKnowledgeRippleWorld,
  createThreeDecisionsWorld,
  createLedgerAndBridgeWorld,
  createFinaleOneBookWorld,
} from './three/scenesCh4Ch6';

export const ALL_SCENE_FACTORIES: Record<string, () => SceneController> = {
  // Chapter 1 (0 - 59.2s)
  libraryTimelapseHall: createUnifiedLibraryTimelapseWorld,
  worldMapFlyover: createWorldMapFlyoverScene,
  baghdadUnifiedWorld: createUnifiedBaghdadWorld,

  // Chapter 2 (59.2 - 126.0s)
  patronLanguageRoman: createPatronLanguageRomanWorld,
  alexandriaCopies: createAlexandriaCopiesWorld,
  banuMusaStakeholders: createBanuMusaStakeholdersWorld,

  // Chapter 3 (126.0 - 199.0s)
  risalahCatalogue: createRisalahCatalogueWorld,
  forensicWorkbench: createForensicWorkbenchWorld,

  // Chapter 4 (199.0 - 273.3s)
  syriacRelay: createSyriacRelayWorld,
  mythVsRealityBaghdad: createMythVsRealityBaghdadWorld,

  // Chapter 5 (273.3 - 326.3s)
  threeTraditionsMap: createThreeTraditionsMapWorld,
  knowledgeRipple: createKnowledgeRippleWorld,
  threeDecisions: createThreeDecisionsWorld,

  // Chapter 6 (326.3 - 384.0s)
  ledgerAndBridge: createLedgerAndBridgeWorld,
  finaleOneBook: createFinaleOneBookWorld,
};

export const ALL_SHOTS: ShotDefinition[] = [
  { id: 'libraryTimelapseHall', startSec: 0.0, endSec: 18.0 },
  { id: 'worldMapFlyover', startSec: 18.0, endSec: 22.6 },
  { id: 'baghdadUnifiedWorld', startSec: 22.6, endSec: 59.2 },

  { id: 'patronLanguageRoman', startSec: 59.2, endSec: 85.2 },
  { id: 'alexandriaCopies', startSec: 85.2, endSec: 101.2 },
  { id: 'banuMusaStakeholders', startSec: 101.2, endSec: 126.0 },

  { id: 'risalahCatalogue', startSec: 126.0, endSec: 158.5 },
  { id: 'forensicWorkbench', startSec: 158.5, endSec: 199.0 },

  { id: 'syriacRelay', startSec: 199.0, endSec: 222.0 },
  { id: 'mythVsRealityBaghdad', startSec: 222.0, endSec: 273.3 },

  { id: 'threeTraditionsMap', startSec: 273.3, endSec: 288.8 },
  { id: 'knowledgeRipple', startSec: 288.8, endSec: 309.8 },
  { id: 'threeDecisions', startSec: 309.8, endSec: 326.3 },

  { id: 'ledgerAndBridge', startSec: 326.3, endSec: 363.3 },
  { id: 'finaleOneBook', startSec: 363.3, endSec: 384.0 },
];

export const ALL_HUD_CUES: HudCue[] = [
  // ========================
  // CHAPTER 1 (0 - 59.2s | 0 - 1776)
  // ========================
  {
    id: 'bab-1-intro',
    startFrame: 6,
    endFrame: 150,
    chapterBadge: { label: 'BAB 1', title: 'HUNAIN & BAIT AL-HIKMAH' },
    topText: 'ABAD KE-9',
    redBanner: 'HUNAIN IBN ISHAQ',
    topPx: 112,
  },
  {
    id: 'salinan-langka',
    startFrame: 174,
    endFrame: 306,
    topText: 'SALINAN LANGKA',
    redBanner: 'SULIT DITEMUKAN',
    topPx: 28,
  },
  {
    id: 'hari-ini',
    startFrame: 330,
    endFrame: 417,
    topText: 'HARI INI',
    redBanner: 'HITUNGAN DETIK',
    checkBadge: true,
    topPx: 28,
  },
  {
    id: 'masa-hunain',
    startFrame: 438,
    endFrame: 530,
    topText: 'MASA HUNAIN',
    redBanner: 'DISALIN TANGAN',
    topPx: 28,
  },
  {
    id: 'berburu-naskah',
    startFrame: 549,
    endFrame: 668,
    topText: 'BERBURU NASKAH',
    redBanner: 'LINTAS KOTA',
    topPx: 28,
  },
  {
    id: 'satu-pertanyaan',
    startFrame: 765,
    endFrame: 852,
    topText: 'SATU PERTANYAAN',
    redBanner: 'APAKAH LENGKAP?',
    topPx: 28,
  },
  {
    id: 'catatan-hunain',
    startFrame: 870,
    endFrame: 954,
    topText: 'CATATAN HUNAIN',
    redBanner: 'ARSIP SEJARAH',
    topPx: 28,
  },
  {
    id: 'tiga-data',
    startFrame: 972,
    endFrame: 1158,
    topText: '3 DATA PENTING',
    redBanner: 'ARSIP TERJEMAHAN',
    topPx: 28,
  },
  {
    id: 'baghdad-pill',
    startFrame: 1200,
    endFrame: 1305,
    locationPill: { text: 'BAGHDAD · BAIT AL-HIKMAH', leftPct: 50, topPct: 15 },
  },
  {
    id: 'kota-ilmu',
    startFrame: 1305,
    endFrame: 1398,
    topText: 'KOTA ILMU ABBASIYAH',
    redBanner: 'BAGHDAD',
    topPx: 28,
  },
  {
    id: 'rumah-kebijaksanaan',
    startFrame: 1428,
    endFrame: 1566,
    topText: 'KEHIDUPAN ILMU',
    redBanner: 'MULAI DARI 1 BUKU',
    topPx: 28,
  },
  {
    id: 'kekhalifahan',
    startFrame: 1593,
    endFrame: 1665,
    topText: 'KEKHALIFAHAN',
    redBanner: 'ABBASIYAH',
    topPx: 28,
  },
  {
    id: 'pusat-intelektual',
    startFrame: 1680,
    endFrame: 1770,
    topText: 'PUSAT INTELEKTUAL',
    redBanner: 'DUNIA ISLAM',
    topPx: 28,
  },

  // ========================
  // CHAPTER 2 (59.2 - 126.0s | 1776 - 3780)
  // ========================
  {
    id: 'bab-2-intro',
    startFrame: 1782,
    endFrame: 1950,
    chapterBadge: { label: 'BAB 2', title: 'SANG DOKTER & PEMESANNYA' },
    topText: 'ERA ABBASIYAH',
    redBanner: 'PENDANAAN ILMU',
    topPx: 112,
  },
  {
    id: 'hunain-tri-bahasa',
    startFrame: 2016,
    endFrame: 2235,
    topText: 'HUNAIN IBN ISHAQ',
    redBanner: '3 BAHASA UTAMA',
    topPx: 28,
  },
  {
    id: 'galen-romawi',
    startFrame: 2256,
    endFrame: 2430,
    topText: 'GALEN',
    redBanner: 'DOKTER ROMAWI',
    topPx: 28,
  },
  {
    id: 'naskah-kasus-khusus',
    startFrame: 2445,
    endFrame: 2544,
    topText: 'NASKAH LANGKA',
    redBanner: 'KASUS KHUSUS',
    topPx: 28,
  },
  {
    id: 'alexandria-habits',
    startFrame: 2565,
    endFrame: 2800,
    topText: 'TRADISI ALEXANDRIA',
    redBanner: 'SERING DISALIN',
    topPx: 28,
  },
  {
    id: 'alexandria-forgotten',
    startFrame: 2820,
    endFrame: 3021,
    topText: 'KARYA TERLUPAKAN',
    redBanner: 'SULIT DITEMUKAN',
    topPx: 28,
  },
  {
    id: 'banu-musa-pill',
    startFrame: 3048,
    endFrame: 3190,
    locationPill: { text: 'BAGHDAD · MAJELIS BANU MUSA', leftPct: 50, topPct: 14 },
  },
  {
    id: 'banu-musa-patron',
    startFrame: 3110,
    endFrame: 3285,
    topText: 'BANU MUSA',
    redBanner: 'PATRON SAINS',
    topPx: 28,
  },
  {
    id: 'dokter-suryani',
    startFrame: 3306,
    endFrame: 3420,
    topText: 'DOKTER SEZAMAN',
    redBanner: 'PESAN SURYANI',
    topPx: 28,
  },
  {
    id: 'tiga-pihak-penting',
    startFrame: 3435,
    endFrame: 3765,
    topText: '3 PIHAK PENTING',
    redBanner: 'RANTAI ILMU',
    topPx: 28,
  },

  // ========================
  // CHAPTER 3 (126.0 - 199.0s | 3780 - 5970)
  // ========================
  {
    id: 'bab-3-intro',
    startFrame: 3788,
    endFrame: 4110,
    chapterBadge: { label: 'BAB 3', title: 'SURAT PENUH BUKTI' },
    topText: 'ALI IBN YAHYA',
    redBanner: 'PERTANYAAN TAJAM',
    topPx: 112,
  },
  {
    id: 'jawaban-panjang',
    startFrame: 4165,
    endFrame: 4250,
    topText: 'HUNAIN MENULIS',
    redBanner: '"JAWABANNYA PANJANG"',
    topPx: 28,
  },
  {
    id: 'risalah-katalog',
    startFrame: 4260,
    endFrame: 4530,
    topText: 'RISALAH HUNAIN',
    redBanner: 'KATALOG TERJEMAHAN',
    topPx: 28,
  },
  {
    id: 'kondisi-naskah',
    startFrame: 4560,
    endFrame: 4740,
    topText: 'KONDISI NASKAH',
    redBanner: 'TIDAK SEMUA UTUH',
    topPx: 28,
  },
  {
    id: 'meja-bedah-teks',
    startFrame: 4770,
    endFrame: 5050,
    topText: 'MEJA BEDAH TEKS',
    redBanner: 'NASKAH YUNANI',
    topPx: 28,
  },
  {
    id: 'uji-ketelitian',
    startFrame: 5080,
    endFrame: 5420,
    topText: 'UJI KETELITIAN',
    redBanner: 'ADA BARIS TERLEWAT?',
    topPx: 28,
  },
  {
    id: 'risiko-medis',
    startFrame: 5448,
    endFrame: 5760,
    topText: 'RISIKO KESALAHAN',
    redBanner: 'TERAPI BISA BERUBAH',
    topPx: 28,
  },
  {
    id: 'standar-dokter',
    startFrame: 5790,
    endFrame: 5955,
    topText: 'STANDAR DOKTER',
    redBanner: 'AKURASI ADALAH KUNCI',
    checkBadge: true,
    topPx: 28,
  },

  // ========================
  // CHAPTER 4 (199.0 - 273.3s | 5970 - 8199)
  // ========================
  {
    id: 'bab-4-intro',
    startFrame: 5978,
    endFrame: 6240,
    chapterBadge: { label: 'BAB 4', title: 'JALUR SURYANI & MITOS KOTA' },
    topText: 'JALUR PENERJEMAHAN',
    redBanner: 'YUNANI → SURYANI → ARAB',
    topPx: 112,
  },
  {
    id: 'realitas-lapangan',
    startFrame: 6270,
    endFrame: 6640,
    topText: 'REALITAS LAPANGAN',
    redBanner: 'TIDAK HANYA 1 JALUR',
    topPx: 28,
  },
  {
    id: 'mitos-populer',
    startFrame: 6672,
    endFrame: 7038,
    topText: 'MITOS POPULER',
    redBanner: 'GEDUNG RAKSASA?',
    topPx: 28,
  },
  {
    id: 'fakta-sejarah',
    startFrame: 7060,
    endFrame: 7350,
    topText: 'FAKTA SEJARAH',
    redBanner: 'SUMBER TERBATAS',
    topPx: 28,
  },
  {
    id: 'ihsanoglu',
    startFrame: 7370,
    endFrame: 7575,
    topText: 'EKMELEDDIN IHSANOGLU',
    redBanner: 'JEJAK ISTANA ABBASIYAH',
    topPx: 28,
  },
  {
    id: 'bukti-surat-hunain',
    startFrame: 7605,
    endFrame: 7920,
    topText: 'BUKTI SURAT HUNAIN',
    redBanner: 'JARINGAN TERSEBAR',
    topPx: 28,
  },
  {
    id: 'jejak-nyata',
    startFrame: 7950,
    endFrame: 8184,
    topText: 'JEJAK NYATA',
    redBanner: 'BUKAN 1 ATAP TUNGGAL',
    topPx: 28,
  },

  // ========================
  // CHAPTER 5 (273.3 - 326.3s | 8199 - 9789)
  // ========================
  {
    id: 'bab-5-intro',
    startFrame: 8208,
    endFrame: 8460,
    chapterBadge: { label: 'BAB 5', title: 'BAHASA ILMU BERSAMA' },
    topText: 'TIGA TRADISI ILMU',
    redBanner: 'YUNANI · PERSIA · INDIA',
    topPx: 112,
  },
  {
    id: 'bahasa-arab-sains',
    startFrame: 8480,
    endFrame: 8655,
    topText: 'BAHASA ARAB',
    redBanner: 'BAHASA SAINS BERSAMA',
    topPx: 28,
  },
  {
    id: 'efek-berantai',
    startFrame: 8682,
    endFrame: 9015,
    topText: 'EFEK BERANTAI',
    redBanner: 'DIKAJI & DIAJARKAN',
    topPx: 28,
  },
  {
    id: 'lintas-masa',
    startFrame: 9045,
    endFrame: 9280,
    topText: 'LINTAS MASA',
    redBanner: 'MELAMPAUI PEMESANNYA',
    topPx: 28,
  },
  {
    id: 'kembali-ke-galen',
    startFrame: 9315,
    endFrame: 9510,
    topText: 'KEMBALI KE GALEN',
    redBanner: '3 KEPUTUSAN NYATA',
    topPx: 28,
  },
  {
    id: 'fondasi-ilmu',
    startFrame: 9540,
    endFrame: 9774,
    topText: 'SALINAN · CEK · PERBAIKI',
    redBanner: 'FONDASI ILMU',
    topPx: 28,
  },

  // ========================
  // CHAPTER 6 (326.3 - 384.0s | 9789 - 11520)
  // ========================
  {
    id: 'bab-6-intro',
    startFrame: 9798,
    endFrame: 10050,
    chapterBadge: { label: 'BAB 6', title: 'JEJAK DI BALIK RAK BUKU' },
    topText: 'ARKEOLOGI KERJA NYATA',
    redBanner: 'SIAP · REVISI · DICARI',
    topPx: 112,
  },
  {
    id: 'jejak-pekerja',
    startFrame: 10080,
    endFrame: 10215,
    topText: 'JEJAK PEKERJA',
    redBanner: 'BUKAN DAFTAR KAKU',
    topPx: 28,
  },
  {
    id: 'gambaran-nyata',
    startFrame: 10230,
    endFrame: 10560,
    topText: 'GAMBARAN NYATA',
    redBanner: 'DOKTER, PEMESAN & PEMBACA',
    topPx: 28,
  },
  {
    id: 'lintas-era',
    startFrame: 10590,
    endFrame: 10885,
    topText: 'LINTAS ERA',
    redBanner: 'PERTANYAAN YANG SAMA',
    topPx: 28,
  },
  {
    id: 'rak-penuh',
    startFrame: 10920,
    endFrame: 11160,
    topText: 'BAIT AL-HIKMAH',
    redBanner: 'LEBIH DARI RAK PENUH',
    topPx: 28,
  },
  {
    id: 'penutup-satu-buku',
    startFrame: 11190,
    endFrame: 11490,
    topText: 'UNTUK PEMBACA MASA DEPAN',
    redBanner: 'DIMULAI DARI 1 BUKU',
    checkBadge: true,
    topPx: 28,
  },
];

function buildChapterConfig(id: string, startSec: number, endSec: number): ChapterConfig {
  return {
    id,
    startSec,
    endSec,
    shots: ALL_SHOTS.filter((s) => s.endSec > startSec && s.startSec < endSec),
    cues: ALL_HUD_CUES,
  };
}

export const CHAPTER_CONFIGS = {
  Chapter01: buildChapterConfig('Chapter01', 0.0, 59.2),
  Chapter02: buildChapterConfig('Chapter02', 59.2, 126.0),
  Chapter03: buildChapterConfig('Chapter03', 126.0, 199.0),
  Chapter04: buildChapterConfig('Chapter04', 199.0, 273.3),
  Chapter05: buildChapterConfig('Chapter05', 273.3, 326.3),
  Chapter06: buildChapterConfig('Chapter06', 326.3, 384.0),
};

export const FULL_EPISODE_CONFIG: ChapterConfig = buildChapterConfig(
  'FullEpisode',
  0.0,
  384.0,
);
