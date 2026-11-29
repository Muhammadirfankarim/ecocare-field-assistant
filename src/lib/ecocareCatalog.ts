// src/lib/ecocareCatalog.ts
import {
  BuildingFloorSurvey,
  EcoCareUnitSpec,
  HariAktif,
  RoomCategory,
  SegmenGedung,
  SpecialFloorCode,
  ToiletSubZone,
  UnitCategory,
} from '@/types/floorSurvey';

/**
 * Katalog Resmi 24 Unit EcoCare Hygiene (berdasarkan Modul Pelatihan EcoCare & form Survey of Premises).
 */
export const ECOCARE_UNIT_CATALOG: EcoCareUnitSpec[] = [
  {
    id: 'SCENT_D300',
    excelHeader: 'SCENT AIR D300',
    shortLabel: 'Scent D300',
    officialName: 'ECOCARE SCENTING',
    shortCodeParen: '(D300)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SUPPORTING_NEW',
    hierarchyLabel: 'Smart Scenting',
    summaryInsight:
      'Mesin diffuser teknologi Cold Air Diffusion (uap nano kering) untuk ruang resepsionis, lobi, dan ruang tunggu hingga cakupan 300 m³.',
    sopPlacement:
      'Letakkan di meja resepsionis, konsol lobi, atau pasang di dinding dekat sirkulasi udara masuk.',
    powerOrRefillSpec: 'Daya hemat 0,0060 kWh (~Rp3.096/bln) • Kapasitas oil 200 ml',
    defaultCoreColumn: true,
    recommendedRooms: ['LOBBY', 'WAITING_ROOM', 'CORRIDOR_LIFT', 'OFFICE_WORKSPACE'],
  },
  {
    id: 'LCD',
    excelHeader: 'LCD',
    shortLabel: 'LCD Spray',
    officialName: 'ECOCARE LCD SPRAY',
    shortCodeParen: '(LCD)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Dispenser pengharum ruangan aerosol otomatis dengan layar LCD digital yang dapat diprogram sesuai jam dan hari kerja gedung.',
    sopPlacement:
      'Pasang di dinding ketinggian 2–2,5 m; jauhkan min. 1,5 m dari exhaust fan/AC. Di toilet besar pisahkan unit untuk Men Room & Women Room.',
    powerOrRefillSpec: '2x baterai D (LCD Standar) / AA (Slim) • Siklus 6.000 spray / 2 bulan',
    defaultCoreColumn: true,
    recommendedRooms: [
      'TOILET',
      'MEETING_ROOM',
      'CONSULTATION_CLINIC',
      'CORRIDOR_LIFT',
      'OFFICE_WORKSPACE',
      'WORSHIP_MUSHOLLA',
    ],
  },
  {
    id: 'ESD',
    excelHeader: 'ESD',
    shortLabel: 'Soap Dispenser (ESD)',
    officialName: 'ECOCARE SOAP DISPENSER',
    shortCodeParen: '(ESD)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser sabun cuci tangan cair higienis berpompa terukur (0,5 ml/tekan) untuk area wastafel toilet, klinik, dan pantry.',
    sopPlacement:
      'Pasang di dinding tepat di atas meja/bak wastafel (ketinggian nyaman dijangkau semua pengguna).',
    powerOrRefillSpec: 'Kapasitas 1.000 ml (MS1000 / SP829) atau 500 ml (Fave 701W) • Sistem pompa manual',
    defaultCoreColumn: true,
    recommendedRooms: ['TOILET', 'WASHBASIN_WASTAFEL', 'PANTRY_KITCHEN', 'CONSULTATION_CLINIC'],
  },
  {
    id: 'ETD',
    excelHeader: 'ETD',
    shortLabel: 'Tissue Roll (ETD)',
    officialName: 'ECOCARE TISSUE DISPENSER',
    shortCodeParen: '(ETD)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser tisu gulung (jumbo/standard roll tissue) berpengunci pengaman untuk bilik kloset agar tisu tetap kering, bersih, dan terkontrol.',
    sopPlacement:
      'Pasang di dinding dalam setiap bilik kloset (sisi berlawanan dari Sanitary Bin pada bilik wanita).',
    powerOrRefillSpec: 'Bodi ABS tahan benturan + kunci pengaman • Roll / Jumbo Roll Tissue',
    defaultCoreColumn: true,
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'EMD',
    excelHeader: 'EMD',
    shortLabel: 'Multifold Towel (EMD)',
    officialName: 'ECOCARE MULTIFOLD DISPENSER',
    shortCodeParen: '(EMD)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser tisu lipat pengering tangan (multifold/interleaved hand towel) di area wastafel; pengguna hanya menyentuh lembar yang ditarik.',
    sopPlacement:
      'Pasang di dinding samping atau di atas meja wastafel yang mudah dijangkau setelah cuci tangan.',
    powerOrRefillSpec: 'Tisu lipat multifold higienis • Pengambilan per lembar mencegah pemborosan',
    defaultCoreColumn: true,
    recommendedRooms: ['TOILET', 'WASHBASIN_WASTAFEL', 'PANTRY_KITCHEN', 'CONSULTATION_CLINIC'],
  },
  {
    id: 'EST',
    excelHeader: 'EST',
    shortLabel: 'Sanitizer Manual (EST)',
    officialName: 'ECOCARE SANITIZER MANUAL',
    shortCodeParen: '(EST)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Unit sanitasi pipa bilas kloset & urinoir mekanis otomatis dengan cairan QC antimikroba (bacteriostatic, fungistatic, detergent) pencegah kerak & bau pesing.',
    sopPlacement:
      '1 unit untuk 1 pipa bilas luar kloset atau urinoir standar (yang dapat dibor/disambung ke feed pipe).',
    powerOrRefillSpec: 'Mekanis tanpa baterai/listrik • Tangki 650 ml untuk 1.300x flushing',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'EDST',
    excelHeader: 'EDST',
    shortLabel: 'Digital Sanitizer (EDST)',
    officialName: 'ECOCARE DIGITAL SANITIZER',
    shortCodeParen: '(EDST)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Unit sanitasi tetes digital (0,1 ml berkala) khusus urinoir sensor autoflush atau kloset pipa tanam/dinding marmer yang dilarang dibor.',
    sopPlacement:
      'Pasang di sisi kanan urinoir/atas tangki kloset pipa tanam tanpa melubangi instalasi sensor utama.',
    powerOrRefillSpec: '2x baterai C 1,5V • Cartridge 300 ml (3.000 drop / siklus 35–70 hari)',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'ESBD',
    excelHeader: 'ESBD',
    shortLabel: 'Sanitary Bin Digital (ESBD)',
    officialName: 'ECOCARE SANITARY BIN DIGITAL',
    shortCodeParen: '(ESBD)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Tempat pembuangan pembalut wanita otomatis sensor inframerah (0,5 detik) berdesain ramping, mencegah sumbatan pipa kloset & kontaminasi silang.',
    sopPlacement:
      'Letakkan di lantai sudut dalam bilik toilet wanita / disabilitas, sisi berlawanan dari dispenser tisu ETD.',
    powerOrRefillSpec: 'Kapasitas 25L • 4x baterai AA Alkaline + Sanitary Fluid antibakteri',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'ESB',
    excelHeader: 'ESB',
    shortLabel: 'Sanitary Bin Manual (ESB)',
    officialName: 'ECOCARE SANITARY BIN MANUAL',
    shortCodeParen: '(ESB)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Tempat pembuangan pembalut wanita dengan pedal kaki mekanis (hands-free), liner bag, dan cairan Sanitary Fluid penekan bakteri & bau.',
    sopPlacement:
      'Letakkan di lantai sudut bilik toilet wanita (sisi berlawanan dispenser tisu); servis berkala oleh teknisi wanita EcoCare.',
    powerOrRefillSpec: 'Pedal mekanis tanpa baterai • Sanitary Fluid 40 ml dasar + 40 ml atas',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'ESC',
    excelHeader: 'ESC',
    shortLabel: 'Seat Cleaner (ESC)',
    officialName: 'ECOCARE SEAT CLEANER',
    shortCodeParen: '(ESC)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser cairan disinfektan cepat kering untuk membersihkan alas duduk kloset sebelum digunakan, mencegah penularan kuman & penyakit kulit.',
    sopPlacement:
      'Pasang di dinding samping dalam bilik kloset duduk, berdekatan dengan dispenser tisu ETD.',
    powerOrRefillSpec: 'Pouch disinfektan antibakteri aman kulit • Manual tuas / Auto T900 (4x AA)',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'EFS',
    excelHeader: 'EFS',
    shortLabel: 'Foam Soap (EFS)',
    officialName: 'ECOCARE FOAM SOAP DISPENSER',
    shortCodeParen: '(EFS)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser sabun cuci tangan berbentuk busa instan lembut (SP830), menghemat pemakaian sabun dan air bilasan wastafel hingga 35% tanpa residu kerak.',
    sopPlacement:
      'Pasang di dinding atas meja wastafel toilet perkantoran, green building, dan fasilitas edukasi.',
    powerOrRefillSpec: 'Tangki 1.000 ml • Dosis terukur 0,5 ml/tekan • Hemat air 35%',
    recommendedRooms: ['TOILET', 'WASHBASIN_WASTAFEL', 'OFFICE_WORKSPACE'],
  },
  {
    id: 'AUTO_SOAP',
    excelHeader: 'AUTO SOAP',
    shortLabel: 'Auto Soap/Foam (AK)',
    officialName: 'ECOCARE AUTO SOAP / FOAM',
    shortCodeParen: '(AK1205/1255)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'FLAGSHIP_PRODUCT',
    hierarchyLabel: 'Flagship Touchless',
    summaryInsight:
      'Dispenser sabun sensor inframerah tanpa sentuhan (Stainless Steel 304 IPX5 AK1205/AK1255 atau SP811/1017T) untuk higienitas premium tanpa kontak.',
    sopPlacement:
      'Pasang di dinding wastafel dengan jarak aman minimal 25–35 cm di atas counter top agar sensor tidak terpicu pantulan.',
    powerOrRefillSpec: 'Tangki 700–800 ml • 5 level dosis • Sensor IR 0,2 detik • Baterai AA',
    recommendedRooms: ['TOILET', 'WASHBASIN_WASTAFEL', 'CONSULTATION_CLINIC', 'LOBBY'],
  },
  {
    id: 'EHD',
    excelHeader: 'EHD',
    shortLabel: 'Hand Dryer (EHD)',
    officialName: 'ECOCARE HAND DRYER',
    shortCodeParen: '(EHD)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'FLAGSHIP_PRODUCT',
    hierarchyLabel: 'Flagship Touchless',
    summaryInsight:
      'Pengering tangan elektrik otomatis berkecepatan tinggi (Mini AK2822, Coffeemaker 1.350W, atau Dual-Jet Hands-In) menghilangkan sampah tisu di toilet.',
    sopPlacement:
      'Pasang di dinding jalur keluar area wastafel dekat titik instalasi stopkontak listrik 220V.',
    powerOrRefillSpec: 'Listrik 220V (900W Mini / 1.350W Coffeemaker / 1.650–2.050W Dual-Jet)',
    recommendedRooms: ['TOILET', 'WASHBASIN_WASTAFEL'],
  },
  {
    id: 'EAF',
    excelHeader: 'EAF',
    shortLabel: 'Air Freshener Blower (EAF)',
    officialName: 'ECOCARE AIR FRESHENER BLOWER',
    shortCodeParen: '(EAF)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Penyegar udara sistem blower kipas hening (tanpa gas semprot aerosol) dengan sensor cahaya Day/24 Jam, ideal untuk ruang tertutup seperti lift & toilet.',
    sopPlacement:
      'Pasang tinggi 1,8–2 m dari lantai (min. 1,5 m dari exhaust fan). Di lift, posisikan searah aliran hembusan udara.',
    powerOrRefillSpec: '1x baterai D 1,5V • Interval 30 detik ON / 90 detik OFF • Cakupan 3x3x3 m',
    recommendedRooms: ['TOILET', 'CORRIDOR_LIFT', 'WORSHIP_MUSHOLLA'],
  },
  {
    id: 'EWB',
    excelHeader: 'EWB',
    shortLabel: 'Waterbase (EWB)',
    officialName: 'ECOCARE WATERBASE FRESHENER',
    shortCodeParen: '(EWB)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Pengharum non-aerosol 100% berbahan dasar air murni tanpa alkohol & propelan, aman bagi pernapasan di ruang medis, klinik, dan ruang laktasi.',
    sopPlacement:
      'Pasang di dinding ruang periksa/tindakan/laktasi; hindari posisi tepat di atas kertas dokumen atau kursi duduk.',
    powerOrRefillSpec: '4x baterai AA Alkaline 1,5V • Cartridge essential waterbase non-alkohol',
    recommendedRooms: ['CONSULTATION_CLINIC', 'LACTATION_NURSING', 'WAITING_ROOM'],
  },
  {
    id: 'EMB',
    excelHeader: 'EMB',
    shortLabel: 'Microburst (EMB)',
    officialName: 'ECOCARE MICROBURST',
    shortCodeParen: '(EMB)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Unit penyegar kompak dengan aerosol konsentrat minyak esensial (essential oil) berdaya tahan aroma lebih kuat dan elegan untuk ruang rapat & eksekutif.',
    sopPlacement:
      'Pasang di dinding ruang rapat, lounge VIP, atau ruang direksi pada ketinggian 2–2,5 m.',
    powerOrRefillSpec: '2x baterai AA Alkaline 1,5V • Essential oil aerosol compact',
    recommendedRooms: ['MEETING_ROOM', 'OFFICE_WORKSPACE', 'LOBBY'],
  },
  {
    id: 'EHS',
    excelHeader: 'EHS',
    shortLabel: 'Hand Sanitizer (EHS)',
    officialName: 'ECOCARE HAND SANITIZER',
    shortCodeParen: '(EHS)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Dispenser gel antiseptik pembersih tangan cepat kering tanpa perlu bilas air untuk titik akses pintu masuk, koridor, lobi lift, dan ruang rapat.',
    sopPlacement:
      'Pasang di dinding samping pintu masuk ruangan/koridor atau pada standing pole di lobi & depan lift.',
    powerOrRefillSpec: 'Pouch gel antiseptik antibakteri lembut di kulit (Manual / Touchless)',
    recommendedRooms: [
      'LOBBY',
      'WAITING_ROOM',
      'MEETING_ROOM',
      'CONSULTATION_CLINIC',
      'CORRIDOR_LIFT',
      'OFFICE_WORKSPACE',
    ],
  },
  {
    id: 'EDM',
    excelHeader: 'EDM',
    shortLabel: 'Doormats (EDM)',
    officialName: 'ECOCARE DOORMATS',
    shortCodeParen: '(EDM)',
    category: 'FLOOR_PEST_SUPPORT',
    categoryLabel: 'Kebersihan Lantai & Hama',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Keset sewa nilon & karet nitril anti-slip berdaya serap hingga 3x berat unit, menahan 70% debu, air hujan, serta minyak dapur agar lantai tetap aman.',
    sopPlacement:
      'Letakkan di ambang pintu masuk lobi utama, akses keluar-masuk toilet, pintu ruang meeting, atau akses dapur.',
    powerOrRefillSpec: 'Ukuran 60x90 / 120x180 / 120x240 cm • Layanan tukar & cuci rutin EcoCare',
    recommendedRooms: ['LOBBY', 'CORRIDOR_LIFT', 'PANTRY_KITCHEN', 'MEETING_ROOM'],
  },
  {
    id: 'EFL',
    excelHeader: 'EFL',
    shortLabel: 'Ecoflies (EFL)',
    officialName: 'ECOFLIES INSECT CONTROL',
    shortCodeParen: '(EFL)',
    category: 'FLOOR_PEST_SUPPORT',
    categoryLabel: 'Kebersihan Lantai & Hama',
    hierarchy: 'SECONDARY_PRODUCT',
    hierarchyLabel: 'Produk Sekunder',
    summaryInsight:
      'Unit pengendali/pengusir serangga terbang (khususnya lalat) yang aman untuk area dapur, kantin, pantry, dan area makan tanpa racun kontak langsung.',
    sopPlacement:
      'Pasang di dinding tinggi 2–2,5 m dekat pintu akses dapur/kantin; jauhkan dari display makanan terbuka & AC.',
    powerOrRefillSpec: '2x baterai D • Partikel aktif melayang aman & cepat terurai',
    recommendedRooms: ['PANTRY_KITCHEN'],
  },
  {
    id: 'SCENT_A80',
    excelHeader: 'SCENT A80',
    shortLabel: 'Mini Scent (A80)',
    officialName: 'ECOCARE MINI SCENT DIFFUSER',
    shortCodeParen: '(SC-008 A80)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SUPPORTING_NEW',
    hierarchyLabel: 'Smart Scenting',
    summaryInsight:
      'Diffuser aroma nano-mist ultra-senyap & hemat listrik (1,5W / 0,0015 kWh) dengan jangkauan hingga 100 m³ (36 m²), ideal untuk ruang meeting & VIP.',
    sopPlacement:
      'Letakkan di atas meja credenza ruang meeting, ruang direksi, atau pasang di dinding dekat resepsionis kecil.',
    powerOrRefillSpec: 'Daya ultra-hemat 0,0015 kWh (~Rp777/bln) • Botol 100 ml • Baterai 3x C / USB 5V',
    recommendedRooms: ['MEETING_ROOM', 'OFFICE_WORKSPACE', 'WAITING_ROOM', 'LOBBY'],
  },
  {
    id: 'SCENT_S3000',
    excelHeader: 'SCENT S3000',
    shortLabel: 'Standing Scent (S3000)',
    officialName: 'ECOCARE STANDING SCENT',
    shortCodeParen: '(SC-007 S3000)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SUPPORTING_NEW',
    hierarchyLabel: 'Smart Scenting',
    summaryInsight:
      'Mesin scent diffuser berdiri mandiri (free standing) aluminium anodized dengan jangkauan luas 3.000 m³ untuk atrium, lobi tinggi, atau hall.',
    sopPlacement:
      'Tempatkan berdiri di sudut strategis lantai lobi utama, atrium, atau hall tanpa membongkar plafon AC.',
    powerOrRefillSpec: 'Daya 12W DC 12V • Kapasitas botol 500 ml / 1.000 ml • Cakupan 3.000 m³',
    recommendedRooms: ['LOBBY', 'CORRIDOR_LIFT'],
  },
  {
    id: 'SCENT_B5000',
    excelHeader: 'SCENT B5000',
    shortLabel: 'HVAC Scent (B5000)',
    officialName: 'ECOCARE LARGE AREA SCENT',
    shortCodeParen: '(SC-005 B5000)',
    category: 'SCENTING_AIR',
    categoryLabel: 'Pengharum & Smart Scenting',
    hierarchy: 'SUPPORTING_NEW',
    hierarchyLabel: 'Smart Scenting',
    summaryInsight:
      'Mesin scent diffuser skala besar (5.000 m³) yang terhubung ke saluran ducting AC Sentral (HVAC/AHU) untuk menyebarkan aroma merata ke seluruh lantai/lobi.',
    sopPlacement:
      'Hubungkan selang injeksi nano-mist ke saluran ducting utama AC Sentral / ruang AHU lantai terkait.',
    powerOrRefillSpec: 'Daya 0,0310 kWh (~Rp16.128/bln) • Kapasitas 1.000 ml • Cakupan 5.000 m³',
    recommendedRooms: ['LOBBY', 'CORRIDOR_LIFT'],
  },
  {
    id: 'URINAL_SCREEN',
    excelHeader: 'URINAL SCREEN',
    shortLabel: 'Urinal Screen',
    officialName: 'ECOCARE URINAL SCREEN',
    shortCodeParen: '(US)',
    category: 'RESTROOM_SANITATION',
    categoryLabel: 'Sanitasi Toilet',
    hierarchy: 'SUPPORTING_NEW',
    hierarchyLabel: 'Pendukung',
    summaryInsight:
      'Saringan mangkuk urinoir pria berpewangi aktif 30 hari dengan fitur anti-splash (mengurangi percikan balik urine) & penahan kotoran/puntung rokok.',
    sopPlacement:
      'Letakkan langsung di dasar mangkuk setiap unit urinoir pada Toilet Pria (Men Room).',
    powerOrRefillSpec: 'Aktif wangi hingga 30 hari • Tanpa daya listrik',
    recommendedRooms: ['TOILET'],
  },
  {
    id: 'SHOWER_SOAP',
    excelHeader: 'SHOWER SOAP',
    shortLabel: 'Shower Soap 2-in-1',
    officialName: 'ECOCARE SHOWER SOAP 2-IN-1',
    shortCodeParen: '(SP829/819)',
    category: 'HAND_HYGIENE_TISSUE',
    categoryLabel: 'Cuci Tangan & Tisu',
    hierarchy: 'MAIN_PRODUCT',
    hierarchyLabel: 'Produk Utama',
    summaryInsight:
      'Dispenser sabun mandi cair & sampo (SP 829 1.000 ml atau SP 819 Mini 400 ml) dengan opsi refill Luxury White Milk (VIP) atau Sabun 3-in-1 (Gym/Hotel/Staf).',
    sopPlacement:
      'Pasang di dinding dalam bilik shower kamar mandi eksekutif, hotel, gym/fitness, atau ruang bilas staf.',
    powerOrRefillSpec:
      'SP 829 (1.000 ml) / SP 819 Mini (400 ml) • Refill White Milk (VIP) / 3-in-1',
    recommendedRooms: ['TOILET'],
  },
];

export const UNIT_SPEC_BY_ID: Record<string, EcoCareUnitSpec> = Object.fromEntries(
  ECOCARE_UNIT_CATALOG.map((u) => [u.id, u])
);

export const CORE_DEFAULT_COLUMN_IDS = ECOCARE_UNIT_CATALOG.filter(
  (u) => u.defaultCoreColumn
).map((u) => u.id);

export const UNIT_CATEGORY_META: Record<
  UnitCategory,
  { label: string; color: string; bgBadge: string }
> = {
  SCENTING_AIR: {
    label: 'Pengharum & Smart Scenting',
    color: '#059669',
    bgBadge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  HAND_HYGIENE_TISSUE: {
    label: 'Cuci Tangan & Tisu',
    color: '#0284c7',
    bgBadge: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  RESTROOM_SANITATION: {
    label: 'Sanitasi Toilet',
    color: '#0d9488',
    bgBadge: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  FLOOR_PEST_SUPPORT: {
    label: 'Kebersihan Lantai & Hama',
    color: '#d97706',
    bgBadge: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

export interface RoomTemplateSpec {
  roomCategory: RoomCategory;
  defaultName: string;
  shortLabel: string;
  description: string;
  detailPlaceholder: string;
  color: string;
}

export const ROOM_TEMPLATES: RoomTemplateSpec[] = [
  {
    roomCategory: 'LOBBY',
    defaultName: 'LOBBY',
    shortLabel: 'Lobby',
    description: 'Lobi utama, resepsionis, atau lobi lift lantai',
    detailPlaceholder: 'Opsional: Lobby Utama / Lobby Lift Timur',
    color: '#059669',
  },
  {
    roomCategory: 'TOILET',
    defaultName: 'TOILET',
    shortLabel: 'Toilet (SOP Zona)',
    description: 'Pecah detail Men Room, Women Room, Toilet Disabilitas, Unisex',
    detailPlaceholder: 'Opsional: Sayap Barat / VIP',
    color: '#0d9488',
  },
  {
    roomCategory: 'MEETING_ROOM',
    defaultName: 'RUANG MEETING',
    shortLabel: 'Ruang Meeting',
    description: 'Ruang rapat dengan nama ruangan spesifik (misal Ruang Mawar)',
    detailPlaceholder: 'Contoh: Ruang Mawar / Ruang Melati / Boardroom',
    color: '#0284c7',
  },
  {
    roomCategory: 'WAITING_ROOM',
    defaultName: 'RUANG TUNGGU',
    shortLabel: 'Ruang Tunggu',
    description: 'Area tunggu tamu, pasien, atau pengunjung',
    detailPlaceholder: 'Contoh: Ruang Tunggu VIP / Poli Anak',
    color: '#14b8a6',
  },
  {
    roomCategory: 'CONSULTATION_CLINIC',
    defaultName: 'RUANG KONSULTASI',
    shortLabel: 'Ruang Klinik / Tindakan',
    description: 'Ruang konsultasi, timbang ukur, pemeriksaan, atau tindakan',
    detailPlaceholder: 'Contoh: Konsultasi I / Timbang Ukur II / Tindakan',
    color: '#06b6d4',
  },
  {
    roomCategory: 'WASHBASIN_WASTAFEL',
    defaultName: 'WASTAFEL',
    shortLabel: 'Wastafel',
    description: 'Area cuci tangan terbuka di luar bilik toilet',
    detailPlaceholder: 'Contoh: Wastafel Koridor / Wastafel Luar',
    color: '#3b82f6',
  },
  {
    roomCategory: 'LACTATION_NURSING',
    defaultName: 'RUANG LAKTASI',
    shortLabel: 'Ruang Laktasi',
    description: 'Ruang menyusui / ibu & anak (aman pernapasan non-alkohol)',
    detailPlaceholder: 'Contoh: Ruang Laktasi Lt. 1',
    color: '#6366f1',
  },
  {
    roomCategory: 'CORRIDOR_LIFT',
    defaultName: 'KORIDOR & LIFT',
    shortLabel: 'Koridor / Lift',
    description: 'Selasar lantai, foyer lift, atau sangkar lift',
    detailPlaceholder: 'Contoh: Koridor Timur / Lift Penumpang 1-4',
    color: '#8b5cf6',
  },
  {
    roomCategory: 'PANTRY_KITCHEN',
    defaultName: 'PANTRY / DAPUR',
    shortLabel: 'Pantry / Kantin',
    description: 'Pantry karyawan, dapur saji, atau kantin',
    detailPlaceholder: 'Contoh: Pantry Staf / Dapur Utama',
    color: '#d97706',
  },
  {
    roomCategory: 'OFFICE_WORKSPACE',
    defaultName: 'RUANG KERJA',
    shortLabel: 'Ruang Kerja / Staff',
    description: 'Open space kantor, ruang direksi, atau divisi tertentu',
    detailPlaceholder: 'Contoh: Ruang Finance / Ruang Direksi',
    color: '#64748b',
  },
  {
    roomCategory: 'WORSHIP_MUSHOLLA',
    defaultName: 'MUSHOLLA',
    shortLabel: 'Musholla',
    description: 'Ruang ibadah & area wudhu lantai',
    detailPlaceholder: 'Contoh: Musholla Utama / Area Wudhu',
    color: '#10b981',
  },
  {
    roomCategory: 'CUSTOM',
    defaultName: 'RUANGAN LAINNYA',
    shortLabel: 'Ruangan Custom',
    description: 'Input nama ruangan bebas sesuai kondisi lapangan',
    detailPlaceholder: 'Ketik nama ruangan lengkap...',
    color: '#475569',
  },
];

export const ROOM_TEMPLATE_BY_CATEGORY: Record<RoomCategory, RoomTemplateSpec> =
  Object.fromEntries(ROOM_TEMPLATES.map((t) => [t.roomCategory, t])) as Record<
    RoomCategory,
    RoomTemplateSpec
  >;

export const TOILET_SUBZONE_OPTIONS: Array<{
  value: ToiletSubZone;
  label: string;
  shortLabel: string;
}> = [
  { value: 'MEN_ROOM', label: 'MEN ROOM', shortLabel: 'Men Room (Pria)' },
  { value: 'WOMEN_ROOM', label: 'WOMEN ROOM', shortLabel: 'Women Room (Wanita)' },
  { value: 'DISABILITY_ROOM', label: 'TOILET DISABILITAS', shortLabel: 'Toilet Disabilitas' },
  { value: 'UNISEX_ROOM', label: 'TOILET UNISEX', shortLabel: 'Toilet Unisex' },
  { value: 'VIP_TOILET', label: 'TOILET VIP', shortLabel: 'Toilet VIP' },
  { value: 'WASTAFEL_AREA', label: 'WASTAFEL AREA', shortLabel: 'Area Wastafel Toilet' },
  { value: 'GENERAL', label: 'UMUM', shortLabel: 'Toilet Umum (Gabung)' },
];

export const TOILET_SUBZONE_LABEL_MAP: Record<ToiletSubZone, string> = Object.fromEntries(
  TOILET_SUBZONE_OPTIONS.map((o) => [o.value, o.label])
) as Record<ToiletSubZone, string>;

export const SPECIAL_FLOOR_METADATA: Record<
  SpecialFloorCode,
  { floorNumber: number; floorLabel: string; shortLabel: string }
> = {
  B3: { floorNumber: -3, floorLabel: 'Basement 3 (B3)', shortLabel: 'B3' },
  B2: { floorNumber: -2, floorLabel: 'Basement 2 (B2)', shortLabel: 'B2' },
  B1: { floorNumber: -1, floorLabel: 'Basement 1 (B1)', shortLabel: 'B1' },
  LG: { floorNumber: 0, floorLabel: 'Lower Ground (LG)', shortLabel: 'LG' },
  GF: { floorNumber: 0.5, floorLabel: 'Ground Floor (GF)', shortLabel: 'GF' },
  MZ: { floorNumber: 1.5, floorLabel: 'Mezzanine (MZ)', shortLabel: 'MZ' },
  RF: { floorNumber: 999, floorLabel: 'Rooftop (RF)', shortLabel: 'RF' },
};

/**
 * Menghasilkan label LOCATION rapi (gaya huruf kapital standar spreadsheet EcoCare).
 */
export function formatDisplayLocation(
  roomName: string,
  customDetailName: string,
  subZone: ToiletSubZone,
  subZoneLabel?: string
): string {
  const base = (roomName || 'RUANGAN').trim().toUpperCase();
  const detail = (customDetailName || '').trim().toUpperCase();
  const zoneText =
    subZone !== 'GENERAL'
      ? (subZoneLabel || TOILET_SUBZONE_LABEL_MAP[subZone] || '').trim().toUpperCase()
      : '';

  const parts: string[] = [];
  if (detail && detail === base) {
    parts.push(detail);
  } else if (detail && base === 'RUANGAN LAINNYA') {
    parts.push(detail);
  } else if (detail) {
    parts.push(`${base} - ${detail}`);
  } else {
    parts.push(base);
  }

  if (zoneText && !parts[0].includes(zoneText)) {
    parts.push(zoneText);
  }

  return parts.join(' - ');
}

/**
 * Menghitung interval semprot LCD Sprayer untuk siklus servis 2 bulan (6.000 spray).
 */
export function calculateLcdSprayInterval(
  hariAktif: HariAktif,
  jamOperasional: number
): number {
  const daysPerWeek = hariAktif === '5 Hari Kerja' ? 5 : 7;
  const safeHours = Math.min(24, Math.max(1, Number(jamOperasional) || 12));
  return Number(((safeHours * 60 * daysPerWeek * 8) / 6000).toFixed(1));
}

/**
 * Menghasilkan rekomendasi paket unit SOP EcoCare per ruangan & sub-zona toilet.
 */
export function getRoomSopRecommendation(
  roomCategory: RoomCategory,
  subZone: ToiletSubZone,
  segmen: SegmenGedung
): { units: Record<string, number>; rationale: string } {
  const isHealthcare =
    segmen === 'Healthcare & Education' ||
    segmen === 'Hospital & Clinic (HOC)' ||
    segmen === 'Education (EDS)';
  const isPremium =
    segmen === 'Corporate & Financial' ||
    segmen === 'Commercial Office (COF)' ||
    segmen === 'Bank & Finance (BAF)' ||
    segmen === 'Hotel, Motel, Inn (HMI)' ||
    segmen === 'Shopping Mall (SHM)';

  if (roomCategory === 'TOILET') {
    if (subZone === 'MEN_ROOM') {
      return {
        units: {
          LCD: 1,
          EST: 2,
          URINAL_SCREEN: 2,
          ESD: 1,
          ETD: 1,
          EMD: 1,
        },
        rationale:
          'SOP Toilet Pria: LCD pengharum, EST/EDST sanitasi bilas, Urinal Screen anti-splash, serta ESD/ETD/EMD.',
      };
    }
    if (subZone === 'WOMEN_ROOM') {
      return {
        units: {
          LCD: 1,
          ESBD: 2,
          ESC: 2,
          ESD: 1,
          ETD: 2,
          EMD: 1,
        },
        rationale:
          'SOP Toilet Wanita: Wajib Sanitary Bin (ESBD/ESB) + Seat Cleaner (ESC) di tiap bilik, LCD, ESD, ETD, & EMD.',
      };
    }
    if (subZone === 'DISABILITY_ROOM') {
      return {
        units: {
          LCD: 1,
          ESBD: 1,
          ESC: 1,
          ESD: 1,
          ETD: 1,
          EMD: 1,
        },
        rationale:
          'SOP Toilet Disabilitas: Disarankan akses sensor touchless (ESBD/LCD) + ESC + ESD + ETD + EMD dalam 1 ruang.',
      };
    }
    if (subZone === 'WASTAFEL_AREA') {
      return {
        units: {
          ESD: 2,
          EMD: 1,
          EHD: 1,
        },
        rationale: 'SOP Area Wastafel Toilet: Sabun cuci tangan (ESD/EFS), Hand Towel (EMD), dan/atau Hand Dryer (EHD).',
      };
    }
    return {
      units: {
        LCD: 1,
        ESD: 1,
        ETD: 1,
        ESBD: 1,
        ESC: 1,
      },
      rationale:
        'SOP Toilet Unisex/Umum: Lengkapi pengharum (LCD), cuci tangan (ESD), tisu (ETD), Seat Cleaner (ESC), & Sanitary Bin (ESBD).',
    };
  }

  switch (roomCategory) {
    case 'LOBBY':
      return {
        units: {
          ...(isPremium ? { SCENT_D300: 1 } : { SCENT_D300: 1 }),
          EDM: 2,
          EHS: 1,
        },
        rationale:
          'SOP Lobby Utama: Smart Scenting D300 untuk aroma berkelas, Keset EDM anti-slip penahan 70% debu, dan Hand Sanitizer EHS.',
      };
    case 'WAITING_ROOM':
      return {
        units: isHealthcare
          ? { EWB: 1, EHS: 1 }
          : { SCENT_D300: 1, EHS: 1 },
        rationale: isHealthcare
          ? 'SOP Ruang Tunggu Klinik/RS: Waterbase EWB bebas alkohol aman bagi pasien + Hand Sanitizer EHS.'
          : 'SOP Ruang Tunggu: Scenting D300/LCD untuk kenyamanan tamu + Hand Sanitizer EHS.',
      };
    case 'CONSULTATION_CLINIC':
      return {
        units: {
          ...(isHealthcare ? { EWB: 1 } : { LCD: 1 }),
          ESD: 1,
          EHS: 1,
        },
        rationale:
          'SOP Ruang Konsultasi/Tindakan: Pengharum aman pernapasan (EWB/LCD), Sabun Wastafel ESD, & Antiseptik EHS.',
      };
    case 'MEETING_ROOM':
      return {
        units: {
          ...(isPremium ? { SCENT_A80: 1 } : { EMB: 1 }),
          EHS: 1,
        },
        rationale:
          'SOP Ruang Meeting: Mini Scenting A80 (ultra-silent) atau Microburst EMB essential oil + Hand Sanitizer di pintu.',
      };
    case 'LACTATION_NURSING':
      return {
        units: {
          EWB: 1,
          ESD: 1,
          EMD: 1,
        },
        rationale:
          'SOP Ruang Laktasi: Wajib Waterbase EWB (100% air, bebas alkohol & propelan) demi keamanan ibu dan bayi.',
      };
    case 'WASHBASIN_WASTAFEL':
      return {
        units: {
          ESD: 1,
          EMD: 1,
        },
        rationale: 'SOP Titik Wastafel: Sabun cuci tangan (ESD/EFS) dan Hand Towel Multifold (EMD).',
      };
    case 'CORRIDOR_LIFT':
      return {
        units: {
          LCD: 1,
          EAF: 1,
          EHS: 1,
        },
        rationale:
          'SOP Koridor & Lift: EAF kipas hening di dalam sangkar lift + LCD Sprayer & EHS di area koridor.',
      };
    case 'PANTRY_KITCHEN':
      return {
        units: {
          EFL: 1,
          ESD: 1,
          EDM: 1,
        },
        rationale:
          'SOP Pantry/Dapur: Ecoflies EFL pengusir lalat ramah pangan, Sabun ESD Fave, dan Keset EDM serap minyak/air.',
      };
    case 'OFFICE_WORKSPACE':
      return {
        units: {
          LCD: 1,
          EHS: 1,
        },
        rationale: 'SOP Ruang Kerja: LCD Sprayer terjadwal jam kerja + Hand Sanitizer EHS.',
      };
    case 'WORSHIP_MUSHOLLA':
      return {
        units: {
          LCD: 1,
          EDM: 1,
        },
        rationale: 'SOP Musholla: Pengharum ruang LCD/EAF + Keset EDM penyerap air di akses tempat wudhu.',
      };
    case 'CUSTOM':
    default:
      return {
        units: {
          LCD: 1,
          EHS: 1,
        },
        rationale: 'Paket dasar ruangan tertutup: Pengharum terjadwal LCD + Hand Sanitizer EHS.',
      };
  }
}

export function getPICSuggestion(segmen: SegmenGedung): string {
  switch (segmen) {
    case 'Bank & Finance (BAF)':
    case 'Commercial Office (COF)':
    case 'Education (EDS)':
      return 'GA / Bagian Umum';
    case 'Commercial Building (COB)':
    case 'Shopping Mall (SHM)':
      return 'Manager Building / HK';
    case 'Hospital & Clinic (HOC)':
      return 'GA / Umum / Kesling / RT';
    case 'Hotel, Motel, Inn (HMI)':
      return 'Executive Housekeeping';
    case 'Restaurant & Entertainment (REN)':
    case 'Recreation / Health Club (RHC)':
      return 'Manager Outlet / Owner';
    case 'Manufacture & Industrial (MAI)':
      return 'GA / General Service';
    case 'Government / Institutions (GOI)':
      return 'Kabag Umum / Karumga';
    case 'Public Religion (POR)':
      return 'Bagian Umum';
    case 'Other (OTH)':
      return 'Owner / Estate Manager';
    case 'Corporate & Financial':
      return 'GA / Bagian Umum / Building Manager';
    case 'Healthcare & Education':
      return 'GA / Kesling / Bagian Umum / RT';
    case 'Hospitality & Lifestyle':
      return 'Executive HK / Outlet Manager / BM';
    case 'Industrial & Institutional':
      return 'GA / General Service / Kabag Umum';
    case 'Other':
      return 'Owner Rumah / Estate Manager';
    default:
      return 'Purchasing / GA / Facility Manager';
  }
}

export function createEmptyBuildingSurvey(): BuildingFloorSurvey {
  const now = new Date().toISOString();
  return {
    id: `SURVEY-${Date.now().toString(36).toUpperCase()}`,
    runId: `HYCARE-FLR-${Date.now().toString(36).toUpperCase()}`,
    namaGedung: '',
    alamatLokasi: '',
    picNama: '',
    salesName: '',
    surveyType: 'NEW_CUSTOMER',
    segmen: 'Commercial Office (COF)',
    hariAktif: '5 Hari Kerja',
    jamOperasional: 10,
    totalFloors: 10,
    includeSpecialFloors: [],
    locations: [],
    catatanUmum: '',
    createdAtUtc: now,
    updatedAtUtc: now,
    syncStatus: 'LOCAL_ONLY',
    lastSyncedAtUtc: null,
    schemaVersion: 2,
  };
}

/**
 * Contoh survei referensi sesuai foto "SURVEY OF PREMISES - PROSSI CLINIC KELAPA GADING"
 * (hanya dimuat jika pengguna mengklik tombol "Muat Contoh Prossi Clinic").
 */
export function buildProssiClinicSampleSurvey(): BuildingFloorSurvey {
  const now = new Date().toISOString();
  const sampleRows: Array<{
    floorNumber: number;
    roomCategory: RoomCategory;
    roomName: string;
    customDetailName: string;
    subZone: ToiletSubZone;
    units: Record<string, number>;
  }> = [
    { floorNumber: 1, roomCategory: 'LOBBY', roomName: 'LOBBY', customDetailName: '', subZone: 'GENERAL', units: { SCENT_D300: 1 } },
    { floorNumber: 1, roomCategory: 'WAITING_ROOM', roomName: 'RUANG TUNGGU', customDetailName: '', subZone: 'GENERAL', units: { SCENT_D300: 1 } },
    { floorNumber: 1, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG TIMBANG UKUR', customDetailName: 'I', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 1, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG TIMBANG UKUR', customDetailName: 'II', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 2, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG KONSULTASI', customDetailName: 'I', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 2, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG KONSULTASI', customDetailName: 'II', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 2, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG KONSULTASI', customDetailName: 'III', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 2, roomCategory: 'LACTATION_NURSING', roomName: 'RUANG LAKTASI', customDetailName: '', subZone: 'GENERAL', units: {} },
    { floorNumber: 2, roomCategory: 'CONSULTATION_CLINIC', roomName: 'RUANG TINDAKAN', customDetailName: '', subZone: 'GENERAL', units: { LCD: 1 } },
    { floorNumber: 1, roomCategory: 'WASHBASIN_WASTAFEL', roomName: 'WASTAFEL', customDetailName: '', subZone: 'GENERAL', units: { ESD: 1, EMD: 1 } },
    { floorNumber: 1, roomCategory: 'TOILET', roomName: 'TOILET', customDetailName: '', subZone: 'UNISEX_ROOM', units: { LCD: 1, ESD: 1, ETD: 1 } },
  ];

  return {
    id: `SURVEY-PROSSI-SAMPLE`,
    runId: `HYCARE-SAMPLE-${Date.now().toString(36).toUpperCase()}`,
    namaGedung: 'PROSSI CLINIC KELAPA GADING',
    alamatLokasi: 'Kelapa Gading, Jakarta Utara',
    picNama: 'Kepala Klinik / Bagian Umum',
    salesName: '',
    surveyType: 'NEW_CUSTOMER',
    segmen: 'Hospital & Clinic (HOC)',
    hariAktif: '7 Hari Kerja',
    jamOperasional: 12,
    totalFloors: 3,
    includeSpecialFloors: [],
    locations: sampleRows.map((row, idx) => {
      const subZoneLabel =
        row.subZone !== 'GENERAL' ? TOILET_SUBZONE_LABEL_MAP[row.subZone] : '';
      return {
        id: `LOC-SAMPLE-${idx + 1}`,
        floorKey: `F${row.floorNumber}`,
        floorNumber: row.floorNumber,
        floorLabel: `Lantai ${row.floorNumber}`,
        roomCategory: row.roomCategory,
        roomName: row.roomName,
        customDetailName: row.customDetailName,
        subZone: row.subZone,
        subZoneLabel,
        displayLocation: formatDisplayLocation(
          row.roomName,
          row.customDetailName,
          row.subZone,
          subZoneLabel
        ),
        units: { ...row.units },
        notes: '',
        sortOrder: idx + 1,
        updatedAtUtc: now,
      };
    }),
    catatanUmum: 'Contoh referensi berdasarkan tabel Survey of Premises Prossi Clinic Kelapa Gading.',
    createdAtUtc: now,
    updatedAtUtc: now,
    syncStatus: 'LOCAL_ONLY',
    lastSyncedAtUtc: null,
    schemaVersion: 2,
  };
}
