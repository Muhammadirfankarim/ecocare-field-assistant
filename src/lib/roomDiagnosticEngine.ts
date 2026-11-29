// src/lib/roomDiagnosticEngine.ts
import {
  HariAktif,
  PengharumRuang,
  RoomCategory,
  RoomDiagnosticEvaluation,
  RoomDiagnosticParams,
  RoomDiagnosticRecommendationItem,
  SegmenGedung,
  TipeDispenserOtomatis,
  TipeHandDryer,
  TipeWastafel,
  ToiletSubZone,
} from '@/types/floorSurvey';
import { calculateLcdSprayInterval, UNIT_SPEC_BY_ID } from './ecocareCatalog';

function clampInt(val: number, min = 0, max = 999): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.floor(val)));
}

function isHealthcareSegment(segmen: SegmenGedung): boolean {
  return (
    segmen === 'Hospital & Clinic (HOC)' ||
    segmen === 'Education (EDS)' ||
    segmen === 'Healthcare & Education'
  );
}

function isHighTrafficSegment(segmen: SegmenGedung): boolean {
  return (
    segmen === 'Shopping Mall (SHM)' ||
    segmen === 'Hotel, Motel, Inn (HMI)' ||
    segmen === 'Restaurant & Entertainment (REN)' ||
    segmen === 'Hospitality & Lifestyle' ||
    segmen === 'Manufacture & Industrial (MAI)' ||
    segmen === 'Industrial & Institutional'
  );
}

function isLuxuryOrMallSegment(segmen: SegmenGedung): boolean {
  return (
    segmen === 'Shopping Mall (SHM)' ||
    segmen === 'Hotel, Motel, Inn (HMI)' ||
    segmen === 'Hospitality & Lifestyle'
  );
}

function isIndustrialSegment(segmen: SegmenGedung): boolean {
  return (
    segmen === 'Manufacture & Industrial (MAI)' ||
    segmen === 'Government / Institutions (GOI)' ||
    segmen === 'Industrial & Institutional'
  );
}

/**
 * Menghasilkan parameter awal yang bersih & sesuai standar segmen + tipe ruangan/sub-zona.
 */
export function createDefaultDiagnosticParams(
  roomCategory: RoomCategory,
  subZone: ToiletSubZone,
  segmen: SegmenGedung
): RoomDiagnosticParams {
  const isHealth = isHealthcareSegment(segmen);
  const isHighTraffic = isHighTrafficSegment(segmen);
  const isIndus = isIndustrialSegment(segmen);

  const defaultWastafelType: TipeWastafel = isHealth
    ? 'TOUCHLESS_AUTO'
    : isHighTraffic
    ? 'TRAFIK_PADAT'
    : 'TRAFIK_GREEN';

  const defaultAutoSoap: TipeDispenserOtomatis = isHealth
    ? 'AUTO_STAINLESS'
    : isLuxuryOrMallSegment(segmen)
    ? 'AUTO_1017T'
    : isIndus
    ? 'AUTO_SP811_WALL'
    : 'AUTO_AK1255';

  const defaultHandDryer: TipeHandDryer = isLuxuryOrMallSegment(segmen)
    ? 'HANDS_IN_DUAL'
    : segmen === 'Commercial Office (COF)' ||
      segmen === 'Bank & Finance (BAF)' ||
      segmen === 'Corporate & Financial'
    ? 'COFFEEMAKER'
    : 'JET_MINI_AK2822';

  const defaultPengharumRuang: PengharumRuang =
    roomCategory === 'LACTATION_NURSING' ||
    (roomCategory === 'CONSULTATION_CLINIC' && isHealth)
      ? 'EWB_WATERBASE'
      : roomCategory === 'MEETING_ROOM'
      ? 'SCENT_A80'
      : roomCategory === 'WORSHIP_MUSHOLLA' || roomCategory === 'OFFICE_WORKSPACE'
      ? 'LCD_SPRAY'
      : 'LCD_SPRAY';

  const base: RoomDiagnosticParams = {
    kondisiPipa: isIndus ? 'PIPA_MANUAL' : 'PIPA_TANAM',
    jumlahUrinoirKloset: 2,
    pasangUrinalScreen: subZone === 'MEN_ROOM' || subZone === 'UNISEX_ROOM',
    jumlahUrinoir: 2,
    khawatirBakteriKloset: subZone !== 'WASTAFEL_AREA',
    autoSeatCleanerTouchless:
      isHealth || segmen === 'Commercial Office (COF)' || segmen === 'Bank & Finance (BAF)',
    jumlahKlosetDuduk: 2,
    butuhSanitaryBin:
      subZone === 'WOMEN_ROOM' ||
      subZone === 'DISABILITY_ROOM' ||
      subZone === 'UNISEX_ROOM' ||
      subZone === 'VIP_TOILET' ||
      subZone === 'GENERAL',
    tipeSanitaryBin: isIndus ? 'MANUAL_PEDAL' : 'AUTOLID_SENSOR',
    jumlahKubikalWanita: subZone === 'DISABILITY_ROOM' ? 1 : 2,
    butuhTisuRoll: subZone !== 'WASTAFEL_AREA',
    jumlahBilikTisu: subZone === 'DISABILITY_ROOM' ? 1 : 2,
    tipeWastafel: defaultWastafelType,
    tipeDispenserOtomatis: defaultAutoSoap,
    jumlahWastafel: subZone === 'DISABILITY_ROOM' ? 1 : 2,
    metodePengeringTangan: isHighTraffic ? 'HAND_DRYER_EHD' : 'MULTIFOLD_EMD',
    tipeHandDryer: defaultHandDryer,
    butuhSabunShower: false,
    tipeSabunShower: segmen === 'Recreation / Health Club (RHC)' ? 'SABUN_3IN1' : 'LUXURY_MILK',
    jumlahShower: 1,
    kondisiScentingLobi:
      roomCategory === 'WAITING_ROOM' && isHealth
        ? 'WATERBASE_EWB'
        : isLuxuryOrMallSegment(segmen) && roomCategory === 'LOBBY'
        ? 'FREESTANDING_3000'
        : 'STANDALONE_300',
    dayaListrikScent: 'AUTO',
    pintuMasukLicinDebu: roomCategory === 'LOBBY',
    jumlahPintuMasuk: roomCategory === 'LOBBY' ? 2 : 1,
    pengharumRuang: defaultPengharumRuang,
    jumlahTitikPengharum: 1,
    ruangSempitLift: roomCategory === 'CORRIDOR_LIFT',
    jumlahLift: 2,
    koridorPublikTerbuka: roomCategory === 'CORRIDOR_LIFT',
    jumlahTitikKoridor: 2,
    butuhKesetPintu: roomCategory === 'MEETING_ROOM' || roomCategory === 'WORSHIP_MUSHOLLA',
    masalahLalat: roomCategory === 'PANTRY_KITCHEN',
    jumlahTitikLalat: 1,
    sabunPantryEkonomis: roomCategory === 'PANTRY_KITCHEN',
    kesetMinyakDapur: roomCategory === 'PANTRY_KITCHEN',
    handSanitizerOlahMakanan: roomCategory === 'PANTRY_KITCHEN' && isHealth,
    butuhHandSanitizer:
      roomCategory === 'LOBBY' ||
      roomCategory === 'WAITING_ROOM' ||
      roomCategory === 'CONSULTATION_CLINIC' ||
      roomCategory === 'MEETING_ROOM' ||
      roomCategory === 'CORRIDOR_LIFT',
    jumlahHandSanitizer: 1,
  };

  if (roomCategory === 'TOILET' && subZone === 'WASTAFEL_AREA') {
    base.kondisiPipa = 'NONE';
    base.pasangUrinalScreen = false;
    base.khawatirBakteriKloset = false;
    base.butuhSanitaryBin = false;
    base.butuhTisuRoll = false;
    base.pengharumRuang = 'NONE';
  } else if (roomCategory === 'TOILET' && subZone === 'DISABILITY_ROOM') {
    base.jumlahUrinoirKloset = 1;
    base.jumlahKlosetDuduk = 1;
    base.jumlahKubikalWanita = 1;
    base.jumlahBilikTisu = 1;
    base.jumlahWastafel = 1;
    base.pasangUrinalScreen = false;
  } else if (roomCategory === 'TOILET' && subZone === 'MEN_ROOM') {
    base.butuhSanitaryBin = false;
  } else if (roomCategory === 'TOILET' && subZone === 'WOMEN_ROOM') {
    base.pasangUrinalScreen = false;
  } else if (roomCategory === 'WASHBASIN_WASTAFEL') {
    base.kondisiPipa = 'NONE';
    base.pasangUrinalScreen = false;
    base.khawatirBakteriKloset = false;
    base.butuhSanitaryBin = false;
    base.butuhTisuRoll = false;
    base.pengharumRuang = 'NONE';
    base.jumlahWastafel = 1;
    base.metodePengeringTangan = 'MULTIFOLD_EMD';
  }

  return base;
}

function getAutoSoapVariantLabel(tipe: TipeDispenserOtomatis): string {
  switch (tipe) {
    case 'AUTO_STAINLESS':
      return 'AK1205/1205C Stainless Steel 304 IPX5';
    case 'AUTO_1017T':
      return 'Auto Foam 1017 T (Anti-Kerak, Hemat 35%)';
    case 'AUTO_SP811_WALL':
      return 'SP811/SP812 Wall (4x AA, 12.000 Semprot)';
    case 'AUTO_AK1255':
    default:
      return 'Auto Foam AK1255 (Touchless Sensor)';
  }
}

function getHandDryerVariantLabel(tipe: TipeHandDryer): string {
  switch (tipe) {
    case 'HANDS_IN_DUAL':
      return 'Dual-Jet Hands-In 95 m/s (Trafik Tinggi / Mewah)';
    case 'COFFEEMAKER':
      return 'Hand Dryer Coffeemaker 1.350W (Kantor / Restoran)';
    case 'JET_MINI_AK2822':
    default:
      return 'Mini High-Speed AK2822 900W (Hemat Ruang)';
  }
}

/**
 * Mengevaluasi parameter kondisi lapangan per ruangan menjadi rekomendasi unit EcoCare
 * yang deterministik sesuai SOP (tanpa asumsi).
 */
export function evaluateRoomDiagnostic(
  roomCategory: RoomCategory,
  subZone: ToiletSubZone,
  segmen: SegmenGedung,
  params: RoomDiagnosticParams,
  hariAktif: HariAktif,
  jamOperasional: number
): RoomDiagnosticEvaluation {
  const units: Record<string, number> = {};
  const items: RoomDiagnosticRecommendationItem[] = [];
  const technicalWarnings: string[] = [];
  const noteParts: string[] = [];

  const pushItem = (item: RoomDiagnosticRecommendationItem) => {
    const qty = clampInt(item.qty, 0, 999);
    if (qty <= 0) return;
    units[item.unitId] = (units[item.unitId] || 0) + qty;
    items.push({ ...item, qty });
    if (item.warning) {
      technicalWarnings.push(item.warning);
    }
  };

  // =========================================================================
  // 1. TOILET & WASTAFEL
  // =========================================================================
  if (roomCategory === 'TOILET' || roomCategory === 'WASHBASIN_WASTAFEL') {
    const hasToiletFixtures =
      roomCategory === 'TOILET' && subZone !== 'WASTAFEL_AREA';

    if (hasToiletFixtures) {
      // A. Pipa Kloset & Urinoir (EST vs EDST)
      if (params.kondisiPipa === 'PIPA_MANUAL') {
        const qty = Math.max(1, clampInt(params.jumlahUrinoirKloset, 1));
        pushItem({
          unitId: 'EST',
          excelHeader: UNIT_SPEC_BY_ID['EST'].excelHeader,
          qty,
          variantLabel: 'EST Mekanis Bilas (Tanpa Baterai)',
          rationale:
            'Pipa bilas luar standar dapat dibor sehingga cocok menggunakan katup mekanis EST tanpa listrik/baterai.',
        });
        noteParts.push('Pipa luar -> EST');
      } else if (params.kondisiPipa === 'PIPA_TANAM') {
        const qty = Math.max(1, clampInt(params.jumlahUrinoirKloset, 1));
        const warn =
          'SOP Pipa Tanam / Marmer / Autoflush: DILARANG DIBOR. Wajib bawa unit EDST Digital (bukan EST manual).';
        pushItem({
          unitId: 'EDST',
          excelHeader: UNIT_SPEC_BY_ID['EDST'].excelHeader,
          qty,
          variantLabel: 'EDST Digital Tetes Sensor (Tanpa Bor)',
          rationale:
            'Pipa tanam / dinding marmer / sensor autoflush dilindungi sistem tetes digital tanpa pengeboran.',
          warning: warn,
        });
        noteParts.push('Pipa tanam/marmer (tanpa bor) -> EDST');
      }

      // B. Urinal Screen (khusus toilet yang memiliki urinoir pria)
      if (
        params.pasangUrinalScreen &&
        (subZone === 'MEN_ROOM' ||
          subZone === 'UNISEX_ROOM' ||
          subZone === 'VIP_TOILET' ||
          subZone === 'GENERAL')
      ) {
        const qty = Math.max(1, clampInt(params.jumlahUrinoir, 1));
        pushItem({
          unitId: 'URINAL_SCREEN',
          excelHeader: UNIT_SPEC_BY_ID['URINAL_SCREEN'].excelHeader,
          qty,
          variantLabel: 'Urinal Screen Anti-Splash 30 Hari',
          rationale:
            'Menahan kotoran/puntung rokok dan mengurangi percikan balik urine di mangkuk urinoir.',
        });
      }

      // C. Pembersih Dudukan Kloset (ESC / Auto T900)
      if (params.khawatirBakteriKloset) {
        const qty = Math.max(1, clampInt(params.jumlahKlosetDuduk, 1));
        const variantLabel = params.autoSeatCleanerTouchless
          ? 'Auto Seat Cleaner T900 (Sensor Touchless)'
          : 'ESC Manual Disinfektan';
        pushItem({
          unitId: 'ESC',
          excelHeader: UNIT_SPEC_BY_ID['ESC'].excelHeader,
          qty,
          variantLabel,
          rationale: params.autoSeatCleanerTouchless
            ? 'Sensor tanpa sentuhan mengeluarkan cairan disinfektan ke tisu sebelum kloset duduk digunakan.'
            : 'Disinfektan cepat kering di dinding bilik kloset duduk untuk sterilisasi alas duduk.',
        });
        if (params.autoSeatCleanerTouchless) {
          noteParts.push('Seat Cleaner: Auto T900');
        }
      }

      // D. Sanitary Bin (ESBD vs ESB) — hanya untuk Women/Disability/Unisex/VIP/General
      if (
        params.butuhSanitaryBin &&
        subZone !== 'MEN_ROOM'
      ) {
        const qty = Math.max(1, clampInt(params.jumlahKubikalWanita, 1));
        if (params.tipeSanitaryBin === 'MANUAL_PEDAL') {
          pushItem({
            unitId: 'ESB',
            excelHeader: UNIT_SPEC_BY_ID['ESB'].excelHeader,
            qty,
            variantLabel: 'ESB Pedal Kaki Mekanis',
            rationale:
              'Pembuangan pembalut hands-free ekonomis dengan pedal mekanis & cairan Sanitary Fluid.',
          });
        } else {
          pushItem({
            unitId: 'ESBD',
            excelHeader: UNIT_SPEC_BY_ID['ESBD'].excelHeader,
            qty,
            variantLabel: 'ESBD Digital Autolid Sensor 25L',
            rationale:
              'Tutup membuka otomatis 0,5 detik via sensor inframerah + cairan antibakteri, mencegah kloset tersumbat.',
          });
        }
      }

      // E. Dispenser Tisu Gulung Bilik Kloset (ETD)
      if (params.butuhTisuRoll) {
        const qty = Math.max(1, clampInt(params.jumlahBilikTisu, 1));
        pushItem({
          unitId: 'ETD',
          excelHeader: UNIT_SPEC_BY_ID['ETD'].excelHeader,
          qty,
          variantLabel: 'ETD Roll Tissue Berpengunci',
          rationale:
            'Menjaga ketersediaan tisu bilik kloset tetap higienis, kering, dan terkontrol.',
        });
      }

      // F. Sabun Mandi / Shower 2-in-1 (SP829 / SP819)
      if (params.butuhSabunShower) {
        const qty = Math.max(1, clampInt(params.jumlahShower, 1));
        const isMallLuxuryWarning =
          params.tipeSabunShower === 'LUXURY_MILK' &&
          (segmen === 'Shopping Mall (SHM)' || segmen === 'Hospitality & Lifestyle');
        const warn = isMallLuxuryWarning
          ? 'SOP EcoCare: Refill Luxury Soap White Milk khusus lokasi VIP/Executive Club — dilarang di mall publik agar service cost cabang terjaga.'
          : undefined;

        pushItem({
          unitId: 'SHOWER_SOAP',
          excelHeader: UNIT_SPEC_BY_ID['SHOWER_SOAP'].excelHeader,
          qty,
          variantLabel:
            params.tipeSabunShower === 'LUXURY_MILK'
              ? 'SP829/819 + Refill Luxury White Milk (VIP)'
              : 'SP829/819 + Refill Sabun 3-in-1 (Hand, Body & Shampoo)',
          rationale:
            'Dispenser bilik shower basah untuk mandi & cuci tangan praktis dalam satu unit.',
          warning: warn,
        });
        noteParts.push(
          params.tipeSabunShower === 'LUXURY_MILK'
            ? 'Shower: Luxury White Milk'
            : 'Shower: 3-in-1'
        );
      }
    }

    // G. Sabun Cuci Tangan Wastafel (ESD vs EFS vs AUTO_SOAP)
    if (params.tipeWastafel !== 'NONE') {
      const qty = Math.max(1, clampInt(params.jumlahWastafel, 1));
      if (params.tipeWastafel === 'TRAFIK_PADAT') {
        pushItem({
          unitId: 'ESD',
          excelHeader: UNIT_SPEC_BY_ID['ESD'].excelHeader,
          qty,
          variantLabel: 'ESD-MS1000 Sabun Cair 1.000 ml',
          rationale:
            'Kapasitas besar 1 Liter untuk trafik ramai agar sabun tidak cepat habis.',
        });
      } else if (params.tipeWastafel === 'TRAFIK_GREEN') {
        pushItem({
          unitId: 'EFS',
          excelHeader: UNIT_SPEC_BY_ID['EFS'].excelHeader,
          qty,
          variantLabel: 'EFS-SP830 Foam Soap Hemat Air 35%',
          rationale:
            'Sabun busa instan menghemat air bilasan & sabun hingga 35%, mendukung Green Building.',
        });
      } else if (params.tipeWastafel === 'TOUCHLESS_AUTO') {
        const variant = getAutoSoapVariantLabel(params.tipeDispenserOtomatis);
        pushItem({
          unitId: 'AUTO_SOAP',
          excelHeader: UNIT_SPEC_BY_ID['AUTO_SOAP'].excelHeader,
          qty,
          variantLabel: variant,
          rationale:
            'Dispenser sensor inframerah tanpa sentuhan; pasang min. 25–35 cm di atas meja wastafel.',
        });
        noteParts.push(`Sabun Auto: ${variant}`);
      }
    }

    // H. Pengering Tangan Wastafel (EMD / EHD)
    if (
      params.metodePengeringTangan === 'MULTIFOLD_EMD' ||
      params.metodePengeringTangan === 'BOTH_EMD_EHD'
    ) {
      const qty = Math.max(
        1,
        Math.ceil(clampInt(params.jumlahWastafel, 1) / 2)
      );
      pushItem({
        unitId: 'EMD',
        excelHeader: UNIT_SPEC_BY_ID['EMD'].excelHeader,
        qty,
        variantLabel: 'EMD Multifold Hand Towel',
        rationale:
          'Pengeringan tangan higienis dengan tisu lipat per lembar tanpa menyentuh sisa tumpukan.',
      });
    }
    if (
      params.metodePengeringTangan === 'HAND_DRYER_EHD' ||
      params.metodePengeringTangan === 'BOTH_EMD_EHD'
    ) {
      const qty = Math.max(
        1,
        Math.ceil(clampInt(params.jumlahWastafel, 1) / 2)
      );
      const variant = getHandDryerVariantLabel(params.tipeHandDryer);
      pushItem({
        unitId: 'EHD',
        excelHeader: UNIT_SPEC_BY_ID['EHD'].excelHeader,
        qty,
        variantLabel: variant,
        rationale:
          'Menghilangkan 100% sampah kertas tisu basah di area wastafel (memerlukan sumber listrik 220V).',
      });
      noteParts.push(`Hand Dryer: ${variant}`);
    }

    // I. Pengharum Area Toilet
    if (hasToiletFixtures && params.pengharumRuang !== 'NONE') {
      const qty = Math.max(1, clampInt(params.jumlahTitikPengharum, 1));
      applyRoomScentSelection(params.pengharumRuang, qty, pushItem, noteParts, hariAktif, jamOperasional);
    }

    // J. Hand Sanitizer Toilet
    if (params.butuhHandSanitizer) {
      pushItem({
        unitId: 'EHS',
        excelHeader: UNIT_SPEC_BY_ID['EHS'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahHandSanitizer, 1)),
        variantLabel: 'EHS Gel Antiseptik Pintu Keluar',
        rationale: 'Perlindungan higienis ekstra di pintu keluar toilet.',
      });
    }
  }

  // =========================================================================
  // 2. LOBBY & RUANG TUNGGU
  // =========================================================================
  else if (roomCategory === 'LOBBY' || roomCategory === 'WAITING_ROOM') {
    if (params.kondisiScentingLobi !== 'NONE') {
      const qty = Math.max(1, clampInt(params.jumlahTitikPengharum, 1));
      if (params.kondisiScentingLobi === 'HVAC_5000') {
        pushItem({
          unitId: 'SCENT_B5000',
          excelHeader: UNIT_SPEC_BY_ID['SCENT_B5000'].excelHeader,
          qty,
          variantLabel: 'SC-005 B5000 HVAC Sentral (5.000 m³)',
          rationale:
            'Terhubung ke ducting AC Sentral (AHU) untuk menyebarkan nano-mist merata di lobi luas. Daya 0,0310 kWh (~Rp16.128/bln).',
        });
        noteParts.push('Scenting HVAC 5.000m³ (B5000)');
      } else if (params.kondisiScentingLobi === 'FREESTANDING_3000') {
        pushItem({
          unitId: 'SCENT_S3000',
          excelHeader: UNIT_SPEC_BY_ID['SCENT_S3000'].excelHeader,
          qty,
          variantLabel: 'SC-007 S3000 Free Standing (3.000 m³)',
          rationale:
            'Unit berdiri mandiri untuk atrium/lobi tinggi hingga 3.000 m³ tanpa membongkar instalasi AC.',
        });
        noteParts.push('Scenting Standing 3.000m³ (S3000)');
      } else if (
        params.kondisiScentingLobi === 'SMALL_100' ||
        (params.kondisiScentingLobi === 'STANDALONE_300' &&
          params.dayaListrikScent === 'LOW_POWER')
      ) {
        pushItem({
          unitId: 'SCENT_A80',
          excelHeader: UNIT_SPEC_BY_ID['SCENT_A80'].excelHeader,
          qty,
          variantLabel: 'SC-008 A80 Ultra-Low Power (100 m³)',
          rationale:
            'Cocok untuk meja resepsionis / lobi kecil; daya sangat hemat 0,0015 kWh (~Rp777/bln).',
        });
        noteParts.push('Scenting Hemat Daya A80 (100m³)');
      } else if (params.kondisiScentingLobi === 'STANDALONE_300') {
        pushItem({
          unitId: 'SCENT_D300',
          excelHeader: UNIT_SPEC_BY_ID['SCENT_D300'].excelHeader,
          qty,
          variantLabel: 'SC-006 D300 Stand Alone (300 m³)',
          rationale:
            'Diffuser compact untuk resepsionis & ruang tunggu hingga 300 m³. Daya 0,0060 kWh (~Rp3.096/bln).',
        });
      } else if (params.kondisiScentingLobi === 'WATERBASE_EWB') {
        pushItem({
          unitId: 'EWB',
          excelHeader: UNIT_SPEC_BY_ID['EWB'].excelHeader,
          qty,
          variantLabel: 'EWB Waterbase Bebas Alkohol',
          rationale:
            'Formula 100% air tanpa alkohol & propelan, aman bagi ruang tunggu pasien/anak.',
        });
      } else if (params.kondisiScentingLobi === 'LCD_SPRAY') {
        pushItem({
          unitId: 'LCD',
          excelHeader: UNIT_SPEC_BY_ID['LCD'].excelHeader,
          qty,
          variantLabel: 'LCD Automatic Spray',
          rationale: 'Penyegar aerosol terjadwal sesuai jam operasional gedung.',
        });
      }
    }

    if (params.pintuMasukLicinDebu) {
      pushItem({
        unitId: 'EDM',
        excelHeader: UNIT_SPEC_BY_ID['EDM'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahPintuMasuk, 1)),
        variantLabel: 'EDM Keset Anti-Slip Penahan Debu & Air',
        rationale:
          'Menyerap hingga 70% debu & air hujan dari alas kaki di akses masuk lobi.',
      });
    }

    if (params.butuhHandSanitizer) {
      pushItem({
        unitId: 'EHS',
        excelHeader: UNIT_SPEC_BY_ID['EHS'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahHandSanitizer, 1)),
        variantLabel: 'EHS Standing Pole / Dinding Resepsionis',
        rationale: 'Memudahkan tamu mensterilkan tangan saat tiba di lobi.',
      });
    }
  }

  // =========================================================================
  // 3. KORIDOR & LIFT
  // =========================================================================
  else if (roomCategory === 'CORRIDOR_LIFT') {
    if (params.ruangSempitLift) {
      pushItem({
        unitId: 'EAF',
        excelHeader: UNIT_SPEC_BY_ID['EAF'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahLift, 1)),
        variantLabel: 'EAF Blower Kipas Hening (Non-Aerosol)',
        rationale:
          'Kipas hening tanpa suara desis semprotan untuk sangkar lift/ruang sempit 3x3x3 m.',
      });
    }
    if (params.koridorPublikTerbuka) {
      const interval = calculateLcdSprayInterval(hariAktif, jamOperasional);
      pushItem({
        unitId: 'LCD',
        excelHeader: UNIT_SPEC_BY_ID['LCD'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahTitikKoridor, 1)),
        variantLabel: `LCD Sprayer Koridor (Interval ${interval} mnt)`,
        rationale: `Dipasang tiap jarak 8–10 m koridor dengan timer semprot tiap ${interval} menit.`,
      });
    }
    if (params.butuhHandSanitizer) {
      pushItem({
        unitId: 'EHS',
        excelHeader: UNIT_SPEC_BY_ID['EHS'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahHandSanitizer, 1)),
        variantLabel: 'EHS Koridor / Foyer Lift',
        rationale: 'Titik sanitasi tangan di area lalu lintas koridor & depan lift.',
      });
    }
    if (params.butuhKesetPintu) {
      pushItem({
        unitId: 'EDM',
        excelHeader: UNIT_SPEC_BY_ID['EDM'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahPintuMasuk, 1)),
        variantLabel: 'EDM Proteksi Lantai Akses Lift/Koridor',
        rationale: 'Melindungi lantai foyer lift & koridor dari jejak kotoran.',
      });
    }
  }

  // =========================================================================
  // 4. PANTRY / DAPUR / KANTIN
  // =========================================================================
  else if (roomCategory === 'PANTRY_KITCHEN') {
    if (params.masalahLalat) {
      pushItem({
        unitId: 'EFL',
        excelHeader: UNIT_SPEC_BY_ID['EFL'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahTitikLalat, 1)),
        variantLabel: 'Ecoflies EFL Pengusir Lalat Ramah Pangan',
        rationale:
          'Pasang tinggi 2–2,5 m dekat pintu akses dapur/kantin (jauhkan dari makanan terbuka).',
      });
    }
    if (params.sabunPantryEkonomis) {
      pushItem({
        unitId: 'ESD',
        excelHeader: UNIT_SPEC_BY_ID['ESD'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahWastafel, 1)),
        variantLabel: 'ESD Fave 701W Kompak 500 ml',
        rationale: 'Dispenser sabun cuci tangan kompak untuk wastafel pantry staf.',
      });
      noteParts.push('Sabun Pantry: Fave 701W');
    }
    if (params.handSanitizerOlahMakanan) {
      pushItem({
        unitId: 'AUTO_SOAP',
        excelHeader: UNIT_SPEC_BY_ID['AUTO_SOAP'].excelHeader,
        qty: 1,
        variantLabel: 'Auto Foam AK1255 Touchless Olah Makanan',
        rationale:
          'Sterilisasi tangan juru masak tanpa menyentuh dispenser sebelum mengolah pangan.',
      });
    }
    if (
      params.metodePengeringTangan === 'MULTIFOLD_EMD' ||
      params.metodePengeringTangan === 'BOTH_EMD_EHD'
    ) {
      pushItem({
        unitId: 'EMD',
        excelHeader: UNIT_SPEC_BY_ID['EMD'].excelHeader,
        qty: 1,
        variantLabel: 'EMD Multifold Hand Towel Pantry',
        rationale: 'Pengering tangan tisu lipat higienis di area wastafel pantry.',
      });
    }
    if (params.kesetMinyakDapur) {
      pushItem({
        unitId: 'EDM',
        excelHeader: UNIT_SPEC_BY_ID['EDM'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahPintuMasuk, 1)),
        variantLabel: 'EDM Khusus Serap Minyak, Lemak & Air Dapur',
        rationale:
          'Menahan minyak & lemak di pintu dapur agar tidak membuat koridor/area makan licin.',
      });
      noteParts.push('EDM Khusus Minyak Dapur');
    }
  }

  // =========================================================================
  // 5. RUANGAN SPESIFIK (MEETING, KLINIK/TINDAKAN, LAKTASI, KERJA, MUSHOLLA, CUSTOM)
  // =========================================================================
  else {
    if (params.pengharumRuang !== 'NONE') {
      const qty = Math.max(1, clampInt(params.jumlahTitikPengharum, 1));
      if (
        roomCategory === 'LACTATION_NURSING' &&
        params.pengharumRuang === 'LCD_SPRAY'
      ) {
        technicalWarnings.push(
          'SOP Ruang Laktasi: Sebaiknya pilih EWB (Waterbase 100% air bebas alkohol/propelan) demi keamanan ibu menyusui & bayi.'
        );
      }
      applyRoomScentSelection(
        params.pengharumRuang,
        qty,
        pushItem,
        noteParts,
        hariAktif,
        jamOperasional
      );
    }

    // Jika ruangan memiliki wastafel internal (misal Ruang Tindakan / Konsultasi / Laktasi)
    if (params.tipeWastafel !== 'NONE') {
      const qty = Math.max(1, clampInt(params.jumlahWastafel, 1));
      if (params.tipeWastafel === 'TOUCHLESS_AUTO') {
        const variant = getAutoSoapVariantLabel(params.tipeDispenserOtomatis);
        pushItem({
          unitId: 'AUTO_SOAP',
          excelHeader: UNIT_SPEC_BY_ID['AUTO_SOAP'].excelHeader,
          qty,
          variantLabel: variant,
          rationale: 'Cuci tangan tanpa sentuh di dalam ruang tindakan/konsultasi.',
        });
      } else if (params.tipeWastafel === 'TRAFIK_GREEN') {
        pushItem({
          unitId: 'EFS',
          excelHeader: UNIT_SPEC_BY_ID['EFS'].excelHeader,
          qty,
          variantLabel: 'EFS-SP830 Sabun Busa',
          rationale: 'Sabun busa hemat air untuk wastafel dalam ruangan.',
        });
      } else {
        pushItem({
          unitId: 'ESD',
          excelHeader: UNIT_SPEC_BY_ID['ESD'].excelHeader,
          qty,
          variantLabel: 'ESD Sabun Cair Wastafel',
          rationale: 'Sabun cair higienis untuk wastafel di dalam ruangan.',
        });
      }

      if (
        params.metodePengeringTangan === 'MULTIFOLD_EMD' ||
        params.metodePengeringTangan === 'BOTH_EMD_EHD'
      ) {
        pushItem({
          unitId: 'EMD',
          excelHeader: UNIT_SPEC_BY_ID['EMD'].excelHeader,
          qty,
          variantLabel: 'EMD Hand Towel',
          rationale: 'Pengering tangan tisu lipat untuk wastafel ruangan.',
        });
      }
    }

    if (params.butuhHandSanitizer) {
      pushItem({
        unitId: 'EHS',
        excelHeader: UNIT_SPEC_BY_ID['EHS'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahHandSanitizer, 1)),
        variantLabel: 'EHS Dinding Pintu Ruangan',
        rationale: 'Sanitasi tangan praktis di akses masuk ruangan.',
      });
    }

    if (params.butuhKesetPintu) {
      pushItem({
        unitId: 'EDM',
        excelHeader: UNIT_SPEC_BY_ID['EDM'].excelHeader,
        qty: Math.max(1, clampInt(params.jumlahPintuMasuk, 1)),
        variantLabel: 'EDM Proteksi Karpet/Lantai Ruangan',
        rationale: 'Melindungi karpet/lantai ruangan dari debu sepatu.',
      });
    }
  }

  const hasLcd = (units['LCD'] || 0) > 0;
  const lcdIntervalMinutes = hasLcd
    ? calculateLcdSprayInterval(hariAktif, jamOperasional)
    : null;

  return {
    units,
    items,
    technicalWarnings,
    autoNotesSummary: noteParts.join(' • '),
    lcdIntervalMinutes,
  };
}

function applyRoomScentSelection(
  pengharumRuang: PengharumRuang,
  qty: number,
  pushItem: (item: RoomDiagnosticRecommendationItem) => void,
  noteParts: string[],
  hariAktif: HariAktif,
  jamOperasional: number
) {
  switch (pengharumRuang) {
    case 'LCD_SPRAY': {
      const interval = calculateLcdSprayInterval(hariAktif, jamOperasional);
      pushItem({
        unitId: 'LCD',
        excelHeader: UNIT_SPEC_BY_ID['LCD'].excelHeader,
        qty,
        variantLabel: `LCD Spray (Timer ${interval} mnt)`,
        rationale: `Pengharum aerosol terjadwal tiap ${interval} menit (siklus 2 bulan / 6.000 spray).`,
      });
      break;
    }
    case 'EAF_BLOWER':
      pushItem({
        unitId: 'EAF',
        excelHeader: UNIT_SPEC_BY_ID['EAF'].excelHeader,
        qty,
        variantLabel: 'EAF Blower Kipas Hening (Non-Aerosol)',
        rationale: 'Penyebar wangi kipas hening 30s ON / 90s OFF tanpa suara semprotan.',
      });
      break;
    case 'EWB_WATERBASE':
      pushItem({
        unitId: 'EWB',
        excelHeader: UNIT_SPEC_BY_ID['EWB'].excelHeader,
        qty,
        variantLabel: 'EWB Waterbase 100% Air Bebas Alkohol',
        rationale:
          'Pengharum aman pernapasan bebas alkohol & propelan untuk ruang medis/laktasi/sensitif.',
      });
      noteParts.push('Pengharum: EWB Waterbase');
      break;
    case 'EMB_ESSENTIAL':
      pushItem({
        unitId: 'EMB',
        excelHeader: UNIT_SPEC_BY_ID['EMB'].excelHeader,
        qty,
        variantLabel: 'EMB Microburst Essential Oil',
        rationale: 'Aromaterapi minyak esensial konsentrat tinggi untuk ruang rapat/VIP.',
      });
      break;
    case 'SCENT_A80':
      pushItem({
        unitId: 'SCENT_A80',
        excelHeader: UNIT_SPEC_BY_ID['SCENT_A80'].excelHeader,
        qty,
        variantLabel: 'SC-008 A80 Mini Scenting (100 m³, Ultra-Silent)',
        rationale:
          'Nano-mist ultra-senyap (0,0015 kWh ~Rp777/bln) ideal untuk ruang rapat & direksi.',
      });
      noteParts.push('Scent A80 (100m³)');
      break;
    case 'SCENT_D300':
      pushItem({
        unitId: 'SCENT_D300',
        excelHeader: UNIT_SPEC_BY_ID['SCENT_D300'].excelHeader,
        qty,
        variantLabel: 'SC-006 D300 Stand Alone (300 m³)',
        rationale: 'Diffuser nano-mist untuk ruangan sedang/besar hingga 300 m³.',
      });
      break;
    case 'NONE':
    default:
      break;
  }
}
