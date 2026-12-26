import type { PracticeCheckpoint, PracticeStageKey } from '../types/practice';

export interface PracticeStageTab {
  key: PracticeStageKey;
  label: string;
  labelMs: string;
  firstCheckpointId: string;
}

export const PRACTICE_STAGE_TABS: PracticeStageTab[] = [
  { key: 'miqat', label: 'Miqat', labelMs: 'Miqat', firstCheckpointId: '1a_ihram_prayer' },
  {
    key: 'haram_entry',
    label: 'Haram Entry',
    labelMs: 'Masuk Haram',
    firstCheckpointId: '2_haram_entry',
  },
  { key: 'tawaf', label: 'Tawaf', labelMs: 'Tawaf', firstCheckpointId: '3a_tawaf_start' },
  {
    key: 'post_tawaf',
    label: 'Post-Tawaf',
    labelMs: 'Selepas Tawaf',
    firstCheckpointId: '4a_maqam_prayer',
  },
  { key: 'sai', label: "Sa'ie", labelMs: "Sa'ie", firstCheckpointId: '5a_sai_safa_approach' },
  { key: 'tahallul', label: 'Tahallul', labelMs: 'Tahallul', firstCheckpointId: '6_tahallul' },
  {
    key: 'tawaf_wada',
    label: "Tawaf Wada'",
    labelMs: "Tawaf Wada'",
    firstCheckpointId: '7_tawaf_wada',
  },
];

function buildTawafLoopCheckpoints(startOrder: number): PracticeCheckpoint[] {
  const list: PracticeCheckpoint[] = [];
  let order = startOrder;

  for (let lap = 1; lap <= 7; lap += 1) {
    const canSkip = lap >= 2 && lap <= 6;
    const isRamlLap = lap <= 3;

    list.push({
      id: `3b_tawaf_${lap}_mid`,
      scene: 'tawaf',
      stageKey: 'tawaf',
      order: order++,
      title: `Tawaf Round ${lap} / 7 — Mid-Circuit (Optional)`,
      titleMs: `Tawaf Pusingan ${lap} / 7 — Pertengahan (Pilihan)`,
      badges: ['RUKUN'],
      badgeClarification: 'RUKUN (7 Valid Circuits) · Optional Pause — No Fixed Round Dua',
      badgeClarificationMs: 'RUKUN (7 Pusingan Sah) · Hentian Pilihan — Tiada Doa Wajib Pusingan',
      kind: 'optional_pause',
      actionButtonLabel: `Continue to Rukun Yamani (Round ${lap}) →`,
      actionButtonLabelMs: `Terus ke Rukun Yamani (Pusingan ${lap}) →`,
      duaIds: ['dua-tawaf-baqiyat-zikr'],
      ruleIds: ['rukun-tawaf', 'tawaf-alignment-hijr', 'tawaf-skin-contact'],
      fiqhNote:
        'Optional — there is no fixed round-by-round dua in Tawaf. Keep your left shoulder parallel to the Kaaba and stay completely outside Syazarwan and Hijr Ismail.',
      fiqhNoteMs:
        'Pilihan — tiada doa khusus wajib mengikut pusingan. Pastikan bahu kiri sejajar Kaabah dan kekal di luar Syazarwan serta Hijr Ismail.',
      cameraSegment: {
        splineId: 'tawaf_orbit',
        startT: 0.0,
        endT: 0.72,
        durationMs: 3600,
        lookAtTarget: [0, 1.5, 0],
      },
      lapNumber: lap,
      maleOnlyCue: isRamlLap
        ? "Men (Rounds 1–3): Sunnah to perform Raml (brisk walk with short steps) and Idtiba' (right shoulder uncovered) if space permits."
        : "Men (Rounds 4–7): Walk at a normal calm pace; Idtiba' remains until Tawaf finishes.",
      maleOnlyCueMs: isRamlLap
        ? "Lelaki (Pusingan 1–3): Sunat melakukan Raml (berjalan cepat langkah pendek) dan Idtiba' (bahu kanan terdedah) jika ruang lapang."
        : "Lelaki (Pusingan 4–7): Berjalan tenang seperti biasa; kekal dalam Idtiba' sehingga selesai Tawaf.",
      femaleOnlyCue:
        'Women: Walk at a normal, calm pace throughout all 7 circuits (no Raml or Idtiba\').',
      femaleOnlyCueMs:
        "Wanita: Berjalan tenang seperti biasa sepanjang kesemua 7 pusingan (tiada Raml atau Idtiba').",
      supportsWuduBreakDrill: true,
      showPersonalDuasPreview: true,
      canSkipToLapSeven: canSkip,
      skipTargetId: canSkip ? '3b_tawaf_7_mid' : undefined,
    });

    list.push({
      id: `3b_tawaf_${lap}_yamani`,
      scene: 'tawaf',
      stageKey: 'tawaf',
      order: order++,
      title: `Tawaf Round ${lap} / 7 — Rukun Yamani → Hajar Aswad`,
      titleMs: `Tawaf Pusingan ${lap} / 7 — Rukun Yamani → Hajar Aswad`,
      badges: ['RUKUN', 'SUNNAH'],
      badgeClarification: 'RUKUN (Complete Circuit) · SUNNAH (Rukun Yamani Dua & Istilam)',
      badgeClarificationMs: 'RUKUN (Sempurnakan Pusingan) · SUNNAH (Doa Rukun Yamani & Istilam)',
      kind: 'recitation',
      actionButtonLabel:
        lap < 7
          ? `Pass Green Line · Start Round ${lap + 1} →`
          : 'Complete Round 7 → Post-Tawaf',
      actionButtonLabelMs:
        lap < 7
          ? `Lintasi Garisan Hijau · Mula Pusingan ${lap + 1} →`
          : 'Selesai Pusingan 7 → Selepas Tawaf',
      duaIds:
        lap < 7
          ? ['dua-tawaf-rabbana-atina', 'dua-tawaf-istilam']
          : ['dua-tawaf-rabbana-atina'],
      ruleIds: ['rukun-tawaf'],
      fiqhNote:
        lap < 7
          ? 'Recite the Sunnah dua from Rukun Yamani until the green line at Hajar Aswad, then perform Istilam to begin the next circuit.'
          : 'Recite the Sunnah dua from Rukun Yamani until passing the green line at Hajar Aswad to complete all 7 circuits.',
      fiqhNoteMs:
        lap < 7
          ? 'Baca doa sunnah dari Rukun Yamani hingga garisan hijau di Hajar Aswad, kemudian Istilam untuk memulakan pusingan seterusnya.'
          : 'Baca doa sunnah dari Rukun Yamani sehingga melintasi garisan hijau Hajar Aswad bagi menyempurnakan kesemua 7 pusingan.',
      cameraSegment: {
        splineId: 'tawaf_orbit',
        startT: 0.72,
        endT: 1.0,
        durationMs: 2200,
        lookAtTarget: [0, 1.5, 0],
      },
      lapNumber: lap,
      supportsWuduBreakDrill: true,
      canSkipToLapSeven: canSkip,
      skipTargetId: canSkip ? '3b_tawaf_7_mid' : undefined,
    });
  }

  return list;
}

function buildSaiLapCheckpoints(startOrder: number): PracticeCheckpoint[] {
  const list: PracticeCheckpoint[] = [];
  let order = startOrder;

  for (let lap = 1; lap <= 7; lap += 1) {
    const isOdd = lap % 2 === 1;
    const canSkip = lap >= 2 && lap <= 6;
    const fromHill = isOdd ? 'Safa' : 'Marwa';
    const toHill = isOdd ? 'Marwa' : 'Safa';
    const isFinal = lap === 7;

    list.push({
      id: `5c_sai_lap_${lap}`,
      scene: 'sai',
      stageKey: 'sai',
      order: order++,
      title: `Sa'ie Lap ${lap} / 7 — ${fromHill} → ${toHill}`,
      titleMs: `Sa'ie Pusingan ${lap} / 7 — ${fromHill} → ${toHill}`,
      badges: ['RUKUN', 'SUNNAH'],
      badgeClarification: isFinal
        ? "RUKUN (7 Laps Complete at Marwa) · SUNNAH (Male Jog Between Green Lights)"
        : "RUKUN (7 Laps) · SUNNAH (Male Jog Between Green Lights & Hilltop 3× Zikr)",
      badgeClarificationMs: isFinal
        ? "RUKUN (7 Pusingan Tamat di Marwa) · SUNNAH (Lelaki Berlari Anak di Lampu Hijau)"
        : "RUKUN (7 Pusingan) · SUNNAH (Lelaki Berlari Anak di Lampu Hijau & Zikir 3× di Puncak)",
      kind: isFinal ? 'physical_action' : 'recitation',
      actionButtonLabel: isFinal
        ? 'Finish Lap 7 at Marwa → Tahallul'
        : `Complete ${toHill} Stop → Start Lap ${lap + 1}`,
      actionButtonLabelMs: isFinal
        ? 'Tamat Pusingan 7 di Marwa → Tahallul'
        : `Selesai di ${toHill} → Mula Pusingan ${lap + 1}`,
      duaIds: isFinal
        ? ['dua-sai-green-lights', 'dua-end-marwa-acceptance']
        : ['dua-sai-green-lights', 'dua-sai-top-safa-marwa'],
      ruleIds: ['rukun-sai'],
      fiqhNote: isFinal
        ? "Cover the full distance to Marwa to finish Lap 7. Wudu is Sunnah (not a condition of validity) during Sa'ie."
        : `Walk the full length from ${fromHill} to ${toHill}. Upon reaching ${toHill}, face the Kaaba direction and recite the 3× Takbir & Tahlil with personal duas.`,
      fiqhNoteMs: isFinal
        ? "Sempurnakan jarak penuh hingga ke Bukit Marwa untuk menamatkan Pusingan 7. Berwuduk adalah sunat (bukan syarat sah) semasa Sa'ie."
        : `Berjalan penuh dari ${fromHill} ke ${toHill}. Setibanya di puncak ${toHill}, menghadap ke arah Kaabah dan baca 3× Takbir & Tahlil berserta doa peribadi.`,
      cameraSegment: {
        splineId: isOdd ? 'sai_outbound' : 'sai_return',
        startT: 0.0,
        endT: 1.0,
        durationMs: 4200,
        lookAtTarget: isOdd ? [14, 1.4, -14] : [14, 1.4, 14],
        greenLightRange: [0.35, 0.65],
      },
      lapNumber: lap,
      maleOnlyCue:
        'Men: Brisk jogging (berlari anak) is Sunnah strictly between the two green light markers (Milain al-Akhdarain) if safe.',
      maleOnlyCueMs:
        'Lelaki: Sunat berlari-lari anak khusus antara dua penanda lampu hijau (Milain al-Akhdarain) jika selamat.',
      femaleOnlyCue:
        'Women: Maintain a normal, calm walking speed across the green light zone throughout all 7 laps.',
      femaleOnlyCueMs:
        'Wanita: Kekalkan kelajuan berjalan biasa yang tenang melintasi zon lampu hijau sepanjang kesemua 7 pusingan.',
      requiresThreeTapCounter: !isFinal,
      showPersonalDuasPreview: true,
      canSkipToLapSeven: canSkip,
      skipTargetId: canSkip ? '5c_sai_lap_7' : undefined,
    });
  }

  return list;
}

const tawafLoop = buildTawafLoopCheckpoints(6);
const afterTawafOrder = 6 + tawafLoop.length;
const saiLaps = buildSaiLapCheckpoints(afterTawafOrder + 4);
const afterSaiOrder = afterTawafOrder + 4 + saiLaps.length;

/**
 * Complete ordered Mazhab Syafi'i walkthrough sequence for Practice Mode.
 * Guardrail: ZERO generated religious text — references vetted IDs in
 * `src/data/verifiedDuas.json` and `src/data/fiqhRules.json` only.
 */
export const PRACTICE_CHECKPOINTS: PracticeCheckpoint[] = [
  {
    id: '1a_ihram_prayer',
    scene: 'miqat',
    stageKey: 'miqat',
    order: 1,
    title: 'Solat Sunat Ihram (2 Raka’at)',
    titleMs: 'Solat Sunat Ihram (2 Rakaat)',
    badges: ['SUNNAH'],
    badgeClarification: 'SUNNAH — Never obligatory; skip if in a makruh prayer time or on board a plane',
    badgeClarificationMs: 'SUNNAH — Bukan wajib; boleh ditinggalkan jika waktu makruh solat atau di dalam pesawat',
    kind: 'prayer',
    actionButtonLabel: 'Prayer Done / Skip → Niyyah',
    actionButtonLabelMs: 'Selesai Solat / Langkau → Niat',
    ruleIds: ['wajib-miqat'],
    fiqhNote:
      'Perform 2 raka’at of Solat Sunat Ihram before entering Ihram at the Miqat if it is not a makruh prayer time. This prayer is Sunnah in Mazhab Syafi’i.',
    fiqhNoteMs:
      'Tunaikan 2 rakaat Solat Sunat Ihram sebelum berniat di Miqat sekiranya bukan waktu makruh solat. Solat ini adalah Sunat dalam Mazhab Syafi’i.',
    prayerNote:
      '[PLACEHOLDER: Confirm preferred Sunnah surah recitations for Solat Sunat Ihram (commonly al-Kafirun & al-Ikhlas) against Tabung Haji manual in Phase 6D.]',
    prayerNoteMs:
      '[PLACEHOLDER: Sahkan surah sunat pilihan bagi Solat Sunat Ihram (lazimnya al-Kafirun & al-Ikhlas) dengan buku panduan Tabung Haji pada Fasa 6D.]',
    cameraSegment: {
      splineId: 'miqat_to_haram',
      startT: 0.0,
      endT: 0.07,
      durationMs: 1800,
      lookAtTarget: [-54, 1.8, 41],
    },
  },
  {
    id: '1b_niyyah',
    scene: 'miqat',
    stageKey: 'miqat',
    order: 2,
    title: 'Lafaz Niat Umrah (Miqat)',
    titleMs: 'Lafaz Niat Umrah (Miqat)',
    badges: ['RUKUN', 'WAJIB', 'SUNNAH'],
    badgeClarification: 'RUKUN (Heart Intention) · WAJIB (At Miqat & 13 Prohibitions) · SUNNAH (Verbal Lafaz)',
    badgeClarificationMs: 'RUKUN (Niat di Hati) · WAJIB (Di Miqat & 13 Larangan) · SUNNAH (Lafaz Lisan)',
    kind: 'recitation',
    actionButtonLabel: "I've Made Niyyah → Board Bus to Mecca",
    actionButtonLabelMs: 'Sudah Berniat → Naik Bas ke Makkah',
    duaIds: ['dua-miqat-niat-umrah'],
    optionalFemaleDuaId: 'dua-miqat-niat-bersyarat',
    ruleIds: ['rukun-niat-ihram', 'wajib-miqat', 'wajib-larangan-ihram', 'women-niat-bersyarat'],
    fiqhNote:
      'Niyyah is an intention in the heart (not a Quranic ayah). You are at the Miqat border outside Mecca — once intended, all 13 Larangan Ihram take effect until Tahallul.',
    fiqhNoteMs:
      'Niat ialah qasad di dalam hati (bukan ayat al-Quran). Anda berada di sempadan Miqat di luar Makkah — sebaik berniat, kesemua 13 Larangan Ihram berkuat kuasa sehingga Tahallul.',
    femaleOnlyCue:
      'Female profile: You may toggle optional Niat Bersyarat (Isytirat) below if expecting menstruation with a tight return flight (Irsyad Hukum Siri 32).',
    femaleOnlyCueMs:
      'Profil wanita: Anda boleh aktifkan pilihan Niat Bersyarat (Isytirat) di bawah jika menjangka haid dengan jadual penerbangan pulang ketat (Irsyad Hukum Siri 32).',
    maleOnlyCue:
      'Male profile: Ensure you are wearing two unstitched ihram sheets with head uncovered before making Niyyah.',
    maleOnlyCueMs:
      'Profil lelaki: Pastikan anda memakai dua helai kain ihram tidak berjahit dan kepala tidak bertutup sebelum berniat.',
    cameraSegment: {
      splineId: 'miqat_to_haram',
      startT: 0.07,
      endT: 0.16,
      durationMs: 2000,
      lookAtTarget: [-48, 1.8, 37],
    },
  },
  {
    id: '1c_talbiyah',
    scene: 'miqat',
    stageKey: 'miqat',
    order: 3,
    title: 'Talbiyah — Bus Journey to Mecca',
    titleMs: 'Talbiyah — Perjalanan Bas ke Makkah',
    badges: ['SUNNAH'],
    kind: 'recitation',
    actionButtonLabel: 'Arrive at Masjid al-Haram Entrance →',
    actionButtonLabelMs: 'Tiba di Pintu Masuk Masjidil Haram →',
    duaIds: ['dua-miqat-talbiyah'],
    fiqhNote:
      'Travelling from the Miqat boundary across the Tanah Haram border toward Masjid al-Haram. Recite Talbiyah calmly until you begin Round 1 of Tawaf at Hajar Aswad.',
    fiqhNoteMs:
      'Dalam perjalanan dari sempadan Miqat melintasi sempadan Tanah Haram menuju Masjidil Haram. Perbanyakkan bacaan Talbiyah dengan tenang sehingga memulakan pusingan pertama Tawaf di Hajar Aswad.',
    maleOnlyCue: 'Men: Raise your voice calmly while reciting Talbiyah.',
    maleOnlyCueMs: 'Lelaki: Sunat menyaringkan suara dengan tenang semasa bertalbiyah.',
    femaleOnlyCue: 'Women: Recite Talbiyah softly so only you hear yourself.',
    femaleOnlyCueMs: 'Wanita: Perlahankan suara Talbiyah sekadar didengari oleh diri sendiri.',
    cameraSegment: {
      splineId: 'miqat_to_haram',
      startT: 0.16,
      endT: 0.58,
      durationMs: 4400,
      lookAtTarget: [-24, 2.2, 20],
    },
  },
  {
    id: '2_haram_entry',
    scene: 'haram_entry',
    stageKey: 'haram_entry',
    order: 4,
    title: 'Entering Masjid al-Haram & First Sight of Kaaba',
    titleMs: 'Masuk Masjidil Haram & Melihat Kaabah',
    badges: ['SUNNAH'],
    kind: 'recitation',
    actionButtonLabel: 'Walk Across Mataf to Hajar Aswad →',
    actionButtonLabelMs: 'Berjalan Merentasi Mataf ke Hajar Aswad →',
    duaIds: ['dua-haram-entering-masjid', 'dua-first-sight-kaaba'],
    fiqhNote:
      'Step through the outer Haram entrance with your right foot. From the entrance colonnade, pause safely out of the walkway as the Kaaba first appears in the distance and recite your dua.',
    fiqhNoteMs:
      'Melangkah masuk melalui pintu luar Masjidil Haram dengan kaki kanan. Dari ruang masuk, berhenti di tempat selamat sebaik Kaabah kelihatan dari jauh dan bacalah doa.',
    cameraSegment: {
      splineId: 'miqat_to_haram',
      startT: 0.58,
      endT: 0.74,
      durationMs: 2600,
      lookAtTarget: [0, 2.2, 0],
    },
  },
  {
    id: '3a_tawaf_start',
    scene: 'tawaf',
    stageKey: 'tawaf',
    order: 5,
    title: 'Tawaf Start Line — Niat Tawaf, Hajar Aswad & Istilam',
    titleMs: 'Garisan Mula Tawaf — Niat Tawaf, Hajar Aswad & Istilam',
    badges: ['SYARAT_SAH', 'SUNNAH'],
    badgeClarification:
      'SYARAT SAH (Qasad Tawaf, Wudu, Aurah, Clean Shoe Bag, Left Shoulder) · SUNNAH (Lafaz Niat Tawaf & Istilam)',
    badgeClarificationMs:
      'SYARAT SAH (Qasad Tawaf, Wuduk, Aurat, Beg Kasut Suci, Bahu Kiri) · SUNNAH (Lafaz Niat Tawaf & Istilam)',
    kind: 'physical_action',
    actionButtonLabel: 'Niat & Istilam → Begin Round 1',
    actionButtonLabelMs: 'Niat & Istilam → Mula Pusingan 1',
    duaIds: ['dua-tawaf-niat', 'dua-tawaf-istilam'],
    ruleIds: ['tawaf-niat', 'tawaf-purity-najis', 'tawaf-alignment-hijr', 'tawaf-skin-contact'],
    fiqhNote:
      'Align with the green floor line at Hajar Aswad with your left shoulder facing the Kaaba. Set your Niat Tawaf Umrah here (covered by Niat Ihram in Mazhab Syafi’i, Sunnah to renew for pure qasad & khuruj min al-khilaf), verify wudu, aurah, clean shoe bag (Al-Kafi #1541), and stay outside Syazarwan & Hijr Ismail (Irsyad Siri 79).',
    fiqhNoteMs:
      'Sejajarkan diri pada garisan hijau Hajar Aswad dengan bahu kiri menghala Kaabah. Niatkan Tawaf Umrah di sini (sudah tercakup dalam Niat Ihram menurut Mazhab Syafi’i, sunat diperbaharui untuk qasad murni & khuruj min al-khilaf), pastikan berwuduk, menutup aurat, beg kasut suci (Al-Kafi #1541), dan kekal di luar Syazarwan serta Hijr Ismail (Irsyad Siri 79).',
    maleOnlyCue:
      "Men: Uncover your right shoulder (Idtiba') before starting Tawaf; Raml (brisk walk) applies to Rounds 1–3.",
    maleOnlyCueMs:
      "Lelaki: Dedahkan bahu kanan (Idtiba') sebelum mula Tawaf; Raml (berjalan cepat) sunat pada Pusingan 1–3.",
    femaleOnlyCue:
      "Women: Keep aurah fully covered and walk calmly (no Idtiba' or Raml).",
    femaleOnlyCueMs:
      "Wanita: Pelihara aurat sepenuhnya dan berjalan tenang (tiada Idtiba' atau Raml).",
    cameraSegment: {
      splineId: 'miqat_to_haram',
      startT: 0.74,
      endT: 1.0,
      durationMs: 2800,
      lookAtTarget: [0, 1.8, 0],
    },
    lapNumber: 1,
  },
  ...tawafLoop,
  {
    id: '4a_maqam_prayer',
    scene: 'maqam_ibrahim',
    stageKey: 'post_tawaf',
    order: afterTawafOrder,
    title: 'Solat Sunat Tawaf (2 Raka’at)',
    titleMs: 'Solat Sunat Tawaf (2 Rakaat)',
    badges: ['SUNNAH'],
    badgeClarification: 'SUNNAH — Pray behind Maqam Ibrahim or anywhere in Masjid al-Haram if crowded',
    badgeClarificationMs: 'SUNNAH — Solat di belakang Maqam Ibrahim atau mana-mana ruang Masjidil Haram jika sesak',
    kind: 'prayer',
    actionButtonLabel: 'Prayer Completed → Zamzam',
    actionButtonLabelMs: 'Selesai Solat → Air Zamzam',
    fiqhNote:
      'Solat Sunat Tawaf (2 raka’at) is Sunnah in Mazhab Syafi’i. If the area behind Maqam Ibrahim is crowded, pray safely anywhere inside Masjid al-Haram.',
    fiqhNoteMs:
      'Solat Sunat Tawaf (2 rakaat) adalah Sunat dalam Mazhab Syafi’i. Jika belakang Maqam Ibrahim sesak, solatlah di mana-mana ruang selamat dalam Masjidil Haram.',
    prayerNote:
      'Commonly recited: Surah al-Kafirun (Raka’at 1) & Surah al-Ikhlas (Raka’at 2). [PLACEHOLDER: Verify full post-Tawaf prayer checklist against Tabung Haji manual in Phase 6D.]',
    prayerNoteMs:
      'Lazim dibaca: Surah al-Kafirun (Rakaat 1) & Surah al-Ikhlas (Rakaat 2). [PLACEHOLDER: Sahkan senarai semak penuh solat selepas Tawaf dengan panduan Tabung Haji pada Fasa 6D.]',
    maleOnlyCue: "Men: Cover both shoulders again after finishing Tawaf before praying.",
    maleOnlyCueMs: "Lelaki: Tutup semula kedua-dua bahu selepas selesai Tawaf sebelum menunaikan solat.",
    cameraSegment: {
      splineId: 'haram_to_sai',
      startT: 0.0,
      endT: 0.3,
      durationMs: 2000,
      lookAtTarget: [0, 1.5, 0],
    },
  },
  {
    id: '4b_zamzam',
    scene: 'zamzam',
    stageKey: 'post_tawaf',
    order: afterTawafOrder + 1,
    title: 'Drinking Zamzam Water',
    titleMs: 'Minum Air Zamzam',
    badges: ['SUNNAH'],
    kind: 'recitation',
    actionButtonLabel: 'Proceed to Safa →',
    actionButtonLabelMs: 'Menuju ke Bukit Safa →',
    duaIds: ['dua-zamzam-drinking'],
    fiqhNote:
      'Face the Kaaba (Qibla) if possible, recite Bismillah and the Zamzam dua, and drink calmly.',
    fiqhNoteMs:
      'Hadap arah Kaabah (Kiblat) jika berkesempatan, baca Bismillah serta doa minum air Zamzam dan minum dengan tenang.',
    cameraSegment: {
      splineId: 'haram_to_sai',
      startT: 0.3,
      endT: 0.65,
      durationMs: 2000,
      lookAtTarget: [0, 1.5, 0],
    },
  },
  {
    id: '5a_sai_safa_approach',
    scene: 'sai',
    stageKey: 'sai',
    order: afterTawafOrder + 2,
    title: "Sa'ie — Niat Sa'ie & Approaching Safa (Lap 1)",
    titleMs: "Sa'ie — Niat Sa'ie & Menghampiri Safa (Pusingan 1)",
    badges: ['RUKUN', 'SUNNAH'],
    badgeClarification: "RUKUN (Start Sa'ie at Safa after valid Tawaf) · SUNNAH (Niat Sa'ie & Safa Verse)",
    badgeClarificationMs: "RUKUN (Mula Sa'ie di Safa selepas Tawaf sah) · SUNNAH (Niat Sa'ie & Ayat Safa)",
    kind: 'recitation',
    actionButtonLabel: 'Niat Done · Ascend Safa →',
    actionButtonLabelMs: 'Sudah Berniat · Naik ke Safa →',
    duaIds: ['dua-sai-niat', 'dua-sai-approaching-safa'],
    ruleIds: ['sai-niat', 'rukun-sai'],
    fiqhNote:
      "At Bukit Safa before Lap 1 (after valid Tawaf), set your Niat Sa'ie Umrah (Sunnah in Mazhab Syafi'i since Sa'ie is already covered by Niat Ihram) and recite the Safa verse once as you approach Safa.",
    fiqhNoteMs:
      "Di Bukit Safa sebelum Pusingan 1 (selepas Tawaf sah), niatkan Sa'ie Umrah (sunat dalam Mazhab Syafi'i kerana sudah tercakup dalam Niat Ihram) dan baca ayat Safa sekali ketika menghampiri Bukit Safa.",
    cameraSegment: {
      splineId: 'haram_to_sai',
      startT: 0.65,
      endT: 1.0,
      durationMs: 2200,
      lookAtTarget: [14, 1.5, 14],
    },
  },
  {
    id: '5b_sai_hilltop_safa_1',
    scene: 'sai',
    stageKey: 'sai',
    order: afterTawafOrder + 3,
    title: "Sa'ie — Top of Safa (Face Kaaba)",
    titleMs: "Sa'ie — Di Puncak Safa (Hadap Kaabah)",
    badges: ['SUNNAH'],
    kind: 'recitation',
    actionButtonLabel: 'Begin Lap 1 (Safa → Marwa) →',
    actionButtonLabelMs: 'Mula Pusingan 1 (Safa → Marwa) →',
    duaIds: ['dua-sai-top-safa-marwa'],
    fiqhNote:
      'Turn toward the Kaaba direction from Safa. Recite the 3× Takbir & Tahlil and make personal duas in between.',
    fiqhNoteMs:
      'Menghadap ke arah Kaabah dari puncak Safa. Baca 3× Takbir & Tahlil serta selang-selikan dengan doa peribadi.',
    cameraSegment: {
      splineId: 'sai_outbound',
      startT: 0.0,
      endT: 0.0,
      durationMs: 900,
      lookAtTarget: [0, 1.5, 0],
    },
    lapNumber: 1,
    requiresThreeTapCounter: true,
    showPersonalDuasPreview: true,
  },
  ...saiLaps,
  {
    id: '6_tahallul',
    scene: 'tahallul',
    stageKey: 'tahallul',
    order: afterSaiOrder,
    title: 'Tahallul — End of Marwa (Min. 3 Strands)',
    titleMs: 'Tahallul — Hujung Marwa (Min. 3 Helai Rambut)',
    badges: ['RUKUN'],
    badgeClarification: "RUKUN — Minimum 3 strands of head hair in Mazhab Syafi'i",
    badgeClarificationMs: "RUKUN — Sekurang-kurangnya 3 helai rambut kepala menurut Mazhab Syafi'i",
    kind: 'physical_action',
    actionButtonLabel: 'Complete Hair Cut (3 Strands) → Exit Ihram',
    actionButtonLabelMs: 'Selesai Gunting (3 Helai) → Keluar Ihram',
    duaIds: ['dua-end-marwa-acceptance'],
    ruleIds: ['rukun-tahallul', 'women-tahallul', 'rukun-tertib'],
    fiqhNote:
      'Tahallul is a Rukun in Mazhab Syafi’i (Bayan Li al-Haj Siri 17). Once at least 3 strands are cut after valid Tawaf and Sa’ie (Tertib), all 13 Larangan Ihram end.',
    fiqhNoteMs:
      'Tahallul ialah Rukun dalam Mazhab Syafi’i (Bayan Li al-Haj Siri 17). Sebaik sekurang-kurangnya 3 helai rambut digunting selepas Tawaf dan Sa’ie (Tertib), kesemua 13 Larangan Ihram tamat.',
    femaleOnlyCue:
      'Women: Trim at least 3 strands (about a fingertip’s length) discreetly beneath your hijab/telekung or in a private area to protect aurah. Never shave.',
    femaleOnlyCueMs:
      'Wanita: Gunting sekurang-kurangnya 3 helai rambut (kira-kira seruas jari) secara tertutup di bawah telekung atau ruang peribadi bagi menjaga aurat. Wanita tidak bercukur.',
    maleOnlyCue:
      'Men: Shaving the head (halq) is most virtuous; trimming (taqsir, minimum 3 strands) is valid.',
    maleOnlyCueMs:
      'Lelaki: Bercukur licin (halq) paling afdal; bergunting (taqsir, minimum 3 helai) adalah sah.',
    cameraSegment: {
      splineId: 'sai_outbound',
      startT: 1.0,
      endT: 1.0,
      durationMs: 1200,
      lookAtTarget: [14, 1.4, -14],
    },
  },
  {
    id: '7_tawaf_wada',
    scene: 'tawaf_wada',
    stageKey: 'tawaf_wada',
    order: afterSaiOrder + 1,
    title: "Tawaf Wada' — Niat Tawaf Wada' & Farewell Drill",
    titleMs: "Tawaf Wada' — Niat Tawaf Wada' & Latihan Perpisahan",
    badges: ['WAJIB', 'SYARAT_SAH'],
    badgeClarification:
      "WAJIB (Exempt if Haid) · SYARAT SAH (Niat Tawaf Wada' required in the heart before Circuit 1)",
    badgeClarificationMs:
      "WAJIB (Dikecualikan jika Haid) · SYARAT SAH (Niat Tawaf Wada' wajib di hati sebelum Pusingan 1)",
    kind: 'recitation',
    actionButtonLabel: 'Complete Practice Walkthrough ✓',
    actionButtonLabelMs: 'Tamatkan Latihan Umrah ✓',
    duaIds: ['dua-tawaf-wada-niat', 'dua-tawaf-istilam', 'dua-tawaf-wada-farewell'],
    ruleIds: ['tawaf-wada-niat', 'tawaf-wada-taif', 'tawaf-wada-post-actions', 'women-haid-istihadhah'],
    fiqhNote:
      "Mandatory in Mazhab Syafi’i before departing Mecca beyond 2 marhalah (including Taif, Madinah, or Jeddah — Al-Kafi #1789). Because Tawaf Wada' happens AFTER exiting Ihram, intending Tawaf Wada' at Hajar Aswad before Circuit 1 is a Syarat Sah (Tabung Haji Nota Minggu 10). Depart promptly afterwards without lingering to shop or sightsee (Bayan Li al-Haj Siri 37).",
    fiqhNoteMs:
      "Wajib dalam Mazhab Syafi’i sebelum meninggalkan Makkah melebihi 2 marhalah (termasuk ke Taif, Madinah atau Jeddah — Al-Kafi #1789). Kerana Tawaf Wada' dilakukan SELEPAS keluar daripada Ihram, berniat Tawaf Wada' di Hajar Aswad sebelum Pusingan 1 adalah Syarat Sah (Tabung Haji Nota Minggu 10). Segera bertolak selepasnya tanpa berlengah membeli-belah atau bersiar-siar (Bayan Li al-Haj Siri 37).",
    femaleOnlyCue:
      "Women: Completely exempted from Tawaf Wada' with no Dam if experiencing valid menstruation (haid ≥ 24 hours; Al-Kafi #894 & Irsyad Siri 104).",
    femaleOnlyCueMs:
      "Wanita: Dikecualikan sepenuhnya daripada Tawaf Wada' tanpa Dam jika sedang haid yang sah (≥ 24 jam; Al-Kafi #894 & Irsyad Siri 104).",
    cameraSegment: {
      splineId: 'wada_orbit',
      startT: 0.0,
      endT: 1.0,
      durationMs: 3200,
      lookAtTarget: [0, 1.8, 0],
    },
  },
];

export function findCheckpointIndexById(id: string): number {
  const idx = PRACTICE_CHECKPOINTS.findIndex((c) => c.id === id);
  return idx >= 0 ? idx : 0;
}
