import type { ReactNode } from 'react';
import type { SeerahFilter, SeerahLang } from '../../lib/seerahConstants';

const C = {
  bg: 'rgb(var(--c-bg))',
  fg: 'rgb(var(--c-fg))',
  surface: 'rgb(var(--c-surface))',
  surface2: 'rgb(var(--c-surface-2))',
  muted: 'rgb(var(--c-muted))',
  line: 'rgb(var(--c-line))',
  accent: 'rgb(var(--c-accent))',
  accentFg: 'rgb(var(--c-accent-fg))',
  accentSoft: 'rgb(var(--c-accent-soft))',
  danger: 'rgb(var(--c-danger))',
} as const;

function DiagramFrame({
  caption,
  badge,
  children,
}: {
  caption: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-bg">
      <div className="flex items-center justify-between gap-2 border-b border-line/70 bg-surface-2/60 px-3 py-1.5">
        <figcaption className="text-[11px] font-bold tracking-wide text-muted">
          {caption}
        </figcaption>
        {badge && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
            {badge}
          </span>
        )}
      </div>
      <div className="px-2 py-2.5">{children}</div>
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/* Overview Banners (Full Chronology + Mecca / Taif / Madinah tabs)           */
/* -------------------------------------------------------------------------- */

export function CityOverviewDiagram({ city, lang }: { city: SeerahFilter; lang: SeerahLang }) {
  const ms = lang === 'ms';

  if (city === 'all') {
    const stages = [
      { x: 30, ch: '1', place: ms ? 'Makkah' : 'Mecca', lbl: ms ? 'Ibrahim' : 'Ibrahim', hi: true },
      { x: 90, ch: '2–3', place: ms ? 'Makkah' : 'Mecca', lbl: ms ? "Hira'–Duka" : 'Hira–Loss', hi: false },
      { x: 150, ch: '4–7', place: 'Taif', lbl: ms ? 'Taif & Doa' : 'Taif & Dua', hi: true },
      { x: 210, ch: '8', place: ms ? 'Makkah' : 'Mecca', lbl: ms ? 'Hijrah' : 'Hijrah', hi: false },
      { x: 270, ch: '9–12', place: 'Madinah', lbl: ms ? "Quba'–Uhud" : 'Quba–Uhud', hi: true },
      { x: 330, ch: '13–14', place: ms ? 'Makkah' : 'Mecca', lbl: ms ? 'Fath Makkah' : 'Return', hi: true },
    ];
    return (
      <DiagramFrame
        caption={ms ? 'Kronologi Penuh Sirah (Makkah → Taif → Madinah → Makkah)' : 'Full Seerah Chronology (Mecca → Taif → Madinah → Mecca)'}
        badge={ms ? '14 bab' : '14 chapters'}
      >
        <svg viewBox="0 0 360 98" className="h-auto w-full" role="img" aria-label={ms ? 'Kronologi penuh sirah 14 bab' : 'Full 14-chapter Seerah chronology'}>
          <line x1="30" y1="48" x2="330" y2="48" stroke={C.line} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="30" y1="48" x2="330" y2="48" stroke={C.accent} strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" opacity="0.7" />
          {stages.map((s) => (
            <g key={s.ch}>
              <text x={s.x} y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill={C.muted}>
                {s.place}
              </text>
              <text x={s.x} y="30" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.accent}>
                {ms ? `Bab ${s.ch}` : `Ch ${s.ch}`}
              </text>
              <circle
                cx={s.x}
                cy="48"
                r={s.hi ? 6.5 : 5.5}
                fill={s.hi ? C.accent : C.surface}
                stroke={C.accent}
                strokeWidth="2.2"
              />
              <text x={s.x} y="70" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.fg}>
                {s.lbl}
              </text>
            </g>
          ))}
          <text x="180" y="90" textAnchor="middle" fontSize="8.3" fill={C.muted}>
            {ms ? 'Disusun mengikut urutan sejarah dari Kaabah Nabi Ibrahim hingga Pembukaan Makkah' : "Ordered chronologically from Ibrahim's Kaaba to the Conquest of Mecca"}
          </text>
        </svg>
      </DiagramFrame>
    );
  }

  if (city === 'mecca') {
    const stops = [
      { x: 28, yr: ms ? 'Bab 1' : 'Ch 1', lbl: ms ? 'Ibrahim' : 'Ibrahim' },
      { x: 88, yr: ms ? 'Bab 2' : 'Ch 2', lbl: ms ? "Gua Hira'" : 'Hira' },
      { x: 149, yr: ms ? 'Bab 3' : 'Ch 3', lbl: ms ? "al-Mu'alla" : "Mu'alla" },
      { x: 210, yr: ms ? 'Bab 8' : 'Ch 8', lbl: ms ? 'Thawr' : 'Thawr' },
      { x: 271, yr: ms ? 'Bab 13' : 'Ch 13', lbl: ms ? 'Hudaibiyyah' : 'Hudaybiyyah' },
      { x: 332, yr: ms ? 'Bab 14' : 'Ch 14', lbl: ms ? 'Fath' : 'Fath' },
    ];
    return (
      <DiagramFrame
        caption={ms ? 'Garis Masa Sirah Makkah (Kronologi)' : 'Mecca Seerah Timeline (Chronological)'}
        badge={ms ? '6 bab' : '6 chapters'}
      >
        <svg viewBox="0 0 360 88" className="h-auto w-full" role="img" aria-label={ms ? 'Garis masa sirah Makkah' : 'Mecca Seerah timeline'}>
          <line x1="28" y1="42" x2="332" y2="42" stroke={C.line} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="28" y1="42" x2="332" y2="42" stroke={C.accent} strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" opacity="0.65" />
          {stops.map((s, idx) => (
            <g key={s.lbl}>
              <text x={s.x} y="22" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={C.accent}>
                {s.yr}
              </text>
              <circle
                cx={s.x}
                cy="42"
                r={idx === 0 || idx === 5 ? 6.5 : 5}
                fill={idx === 0 || idx === 5 ? C.accent : C.surface}
                stroke={C.accent}
                strokeWidth="2.2"
              />
              <text x={s.x} y="66" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.fg}>
                {s.lbl}
              </text>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (city === 'madinah') {
    return (
      <DiagramFrame
        caption={ms ? 'Kronologi & Peta Ziarah Madinah (Bab 9 → 12)' : 'Madinah Chronology & Ziyarah Map (Ch 9 → 12)'}
        badge={ms ? '4 bab' : '4 chapters'}
      >
        <svg viewBox="0 0 360 124" className="h-auto w-full" role="img" aria-label={ms ? 'Peta ziarah Madinah' : 'Madinah ziyarah map'}>
          {/* Subtle compass cross */}
          <line x1="180" y1="12" x2="180" y2="112" stroke={C.line} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="40" y1="62" x2="320" y2="62" stroke={C.line} strokeWidth="1" strokeDasharray="3 3" />
          <text x="180" y="10" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.muted}>
            {ms ? 'UTARA' : 'NORTH'}
          </text>
          <text x="180" y="121" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.muted}>
            {ms ? 'SELATAN (ARAH TIBA HIJRAH DARI MAKKAH)' : 'SOUTH (HIJRAH ARRIVAL FROM MECCA)'}
          </text>

          {/* Connecting routes from Masjid an-Nabawi */}
          <line x1="180" y1="62" x2="180" y2="30" stroke={C.accent} strokeWidth="1.8" opacity="0.6" />
          <line x1="180" y1="62" x2="88" y2="42" stroke={C.accent} strokeWidth="1.8" opacity="0.6" />
          <line x1="180" y1="62" x2="180" y2="96" stroke={C.accent} strokeWidth="1.8" opacity="0.6" />

          {/* Uhud (North - Ch 12) */}
          <rect x="128" y="17" width="104" height="22" rx="11" fill={C.surface} stroke={C.accent} strokeWidth="1.5" />
          <text x="180" y="31" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.fg}>
            {ms ? '12 · Uhud (3H)' : '12 · Uhud (3 AH)'}
          </text>

          {/* Qiblatayn (NW - Ch 11) */}
          <rect x="10" y="31" width="114" height="22" rx="11" fill={C.surface} stroke={C.line} strokeWidth="1.5" />
          <text x="67" y="45" textAnchor="middle" fontSize="8.8" fontWeight="600" fill={C.fg}>
            {ms ? '11 · Qiblatayn (2H)' : '11 · Qiblatayn (2 AH)'}
          </text>

          {/* Masjid an-Nabawi (Center - Ch 10) */}
          <rect x="112" y="51" width="136" height="24" rx="12" fill={C.accent} />
          <text x="180" y="66.5" textAnchor="middle" fontSize="9.3" fontWeight="800" fill={C.accentFg}>
            {ms ? '10 · Masjid an-Nabawi' : '10 · Masjid an-Nabawi'}
          </text>

          {/* Distance hint */}
          <rect x="256" y="51" width="94" height="24" rx="8" fill={C.accentSoft} />
          <text x="303" y="66" textAnchor="middle" fontSize="8.8" fontWeight="700" fill={C.accent}>
            {ms ? 'Raudhah & Makam' : 'Rawdah & Maqam'}
          </text>

          {/* Masjid Quba (South - Ch 9, First Arrival) */}
          <rect x="118" y="86" width="124" height="22" rx="11" fill={C.surface} stroke={C.accent} strokeWidth="1.5" />
          <text x="180" y="100" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.fg}>
            {ms ? "9 · Masjid Quba' (1H)" : '9 · Masjid Quba (1 AH)'}
          </text>
        </svg>
      </DiagramFrame>
    );
  }

  // Taif chronological route & Miqat overview (Ch 4 -> 5 -> 6 -> 7)
  return (
    <DiagramFrame
      caption={ms ? 'Kronologi Perjalanan Taif (Bab 4 → 7 · ~80 km)' : 'Taif Journey Chronology (Ch 4 → 7 · ~80 km)'}
      badge={ms ? '> 2 marhalah' : '> 2 marhalah'}
    >
      <svg viewBox="0 0 360 116" className="h-auto w-full" role="img" aria-label={ms ? 'Kronologi perjalanan Makkah ke Taif' : 'Mecca to Taif chronological profile'}>
        {/* Mountain silhouette */}
        <path
          d="M 18 92 L 100 84 L 185 68 L 280 28 L 342 26 L 342 96 L 18 96 Z"
          fill={C.accentSoft}
          opacity="0.55"
        />
        <path
          d="M 18 92 L 100 84 L 185 68 L 280 28 L 342 26"
          fill="none"
          stroke={C.accent}
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Mecca point */}
        <circle cx="42" cy="89" r="5.5" fill={C.accent} />
        <text x="42" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
          {ms ? 'Makkah' : 'Mecca'}
        </text>
        <text x="42" y="107" textAnchor="middle" fontSize="8.2" fill={C.muted}>
          {ms ? 'Mula jalan' : 'Walk starts'}
        </text>

        {/* Qarn al-Manazil (Ch 7 on return) */}
        <circle cx="180" cy="68" r="6" fill={C.surface} stroke={C.accent} strokeWidth="2.5" />
        <text x="180" y="54" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.fg}>
          {ms ? '7 · Qarn al-Manazil' : '7 · Qarn al-Manazil'}
        </text>
        <text x="180" y="85" textAnchor="middle" fontSize="8.2" fontWeight="700" fill={C.accent}>
          {ms ? 'Pulang · Awan & Miqat' : 'Return · Cloud & Miqat'}
        </text>

        {/* Taif point (Ch 4, 5, 6) */}
        <circle cx="304" cy="27" r="6" fill={C.accent} />
        <text x="304" y="15" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.fg}>
          {ms ? '4–6 · Taif (1,879 m)' : '4–6 · Taif (1,879 m)'}
        </text>
        <text x="304" y="45" textAnchor="middle" fontSize="8.2" fill={C.muted}>
          {ms ? 'Ditolak → Doa → Addas' : 'Stoned → Dua → Addas'}
        </text>
      </svg>
    </DiagramFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Individual Story Diagrams (all 14 entries)                                 */
/* -------------------------------------------------------------------------- */

export function SeerahStoryDiagram({ entryId, lang }: { entryId: string; lang: SeerahLang }) {
  const ms = lang === 'ms';

  switch (entryId) {
    /* 1. Ibrahim, Hajar & Ismail AS */
    case 'mecca-ibrahim-hajar-ismail':
      return (
        <DiagramFrame
          caption={ms ? "Laluan Sa'ie Siti Hajar AS & Zamzam" : "Hajar's 7-Lap Path & Zamzam"}
          badge={ms ? '7 pusingan' : '7 laps'}
        >
          <svg viewBox="0 0 360 128" className="h-auto w-full" role="img" aria-label={ms ? "Gambar rajah Safa, Marwa dan Zamzam" : "Diagram of Safa, Marwa, and Zamzam"}>
            {/* Valley ground profile */}
            <path
              d="M 16 86 Q 52 54 96 86 L 264 86 Q 308 54 344 86"
              fill={C.surface2}
              stroke={C.line}
              strokeWidth="2"
            />
            {/* Green lights valley strip */}
            <rect x="136" y="79" width="88" height="10" rx="5" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.2" />
            <text x="180" y="104" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.accent}>
              {ms ? 'Lampu Hijau (Lembah — berlari anak)' : 'Green Lights (Valley dip — brisk pace)'}
            </text>

            {/* Safa & Marwa labels */}
            <circle cx="56" cy="70" r="6" fill={C.accent} />
            <text x="56" y="54" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={C.fg}>
              Safa
            </text>
            <text x="56" y="104" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Mula (1)' : 'Start (1)'}
            </text>

            <circle cx="304" cy="70" r="6" fill={C.accent} />
            <text x="304" y="54" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={C.fg}>
              Marwa
            </text>
            <text x="304" y="104" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Tamat (7)' : 'End (7)'}
            </text>

            {/* Back-and-forth arc */}
            <path d="M 68 62 Q 180 28 292 62" fill="none" stroke={C.accent} strokeWidth="2" strokeDasharray="4 4" />
            <rect x="122" y="18" width="116" height="24" rx="12" fill={C.accentSoft} />
            <text x="180" y="33.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.accent}>
              {ms ? 'Zamzam & Kaabah' : 'Zamzam & Kaaba'}
            </text>

            {/* Bottom reflection */}
            <text x="180" y="120" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Ikhtiar seorang ibu + Tawakal penuh kepada Allah' : "A mother's sincere effort + total trust in Allah"}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 2. Treaty of Hudaybiyyah */
    case 'mecca-hudaybiyyah':
      return (
        <DiagramFrame
          caption={ms ? 'Daripada Halangan kepada Kemenangan Nyata' : 'From Setback to Manifest Victory'}
          badge="6 H → 7 H"
        >
          <svg viewBox="0 0 360 116" className="h-auto w-full" role="img" aria-label={ms ? 'Aliran Perjanjian Hudaibiyyah' : 'Treaty of Hudaybiyyah flow'}>
            {/* Step 1 */}
            <rect x="10" y="16" width="102" height="72" rx="12" fill={C.surface} stroke={C.line} strokeWidth="1.5" />
            <text x="61" y="34" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.accent}>
              {ms ? '1 · 6 HIJRAH' : '1 · 6 AH'}
            </text>
            <text x="61" y="51" textAnchor="middle" fontSize="10" fontWeight="700" fill={C.fg}>
              {ms ? 'Dihalang' : 'Halted'}
            </text>
            <text x="61" y="66" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? '1,400 berihram' : '1,400 in Ihram'}
            </text>
            <text x="61" y="78" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'di Hudaibiyyah' : 'at Hudaybiyyah'}
            </text>

            {/* Arrow 1 */}
            <path d="M 116 52 L 126 52" stroke={C.accent} strokeWidth="2" markerEnd="none" />
            <polygon points="124,48 131,52 124,56" fill={C.accent} />

            {/* Step 2 */}
            <rect x="131" y="16" width="102" height="72" rx="12" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.5" />
            <text x="182" y="34" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.accent}>
              {ms ? '2 · HIKMAH' : '2 · WISDOM'}
            </text>
            <text x="182" y="51" textAnchor="middle" fontSize="10" fontWeight="700" fill={C.fg}>
              {ms ? 'Ummu Salamah' : 'Umm Salamah'}
            </text>
            <text x="182" y="66" textAnchor="middle" fontSize="8.5" fill={C.fg}>
              {ms ? 'Nasihat tenang &' : 'Wise counsel &'}
            </text>
            <text x="182" y="78" textAnchor="middle" fontSize="8.5" fill={C.fg}>
              {ms ? 'damai 10 tahun' : '10-year truce'}
            </text>

            {/* Arrow 2 */}
            <path d="M 237 52 L 247 52" stroke={C.accent} strokeWidth="2" />
            <polygon points="245,48 252,52 245,56" fill={C.accent} />

            {/* Step 3 */}
            <rect x="252" y="16" width="98" height="72" rx="12" fill={C.surface} stroke={C.accent} strokeWidth="1.8" />
            <text x="301" y="34" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.accent}>
              {ms ? '3 · 7 HIJRAH' : '3 · 7 AH'}
            </text>
            <text x="301" y="51" textAnchor="middle" fontSize="10" fontWeight="700" fill={C.fg}>
              {ms ? "Umrah Qada'" : "'Umrat al-Qada"}
            </text>
            <text x="301" y="66" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Kembali aman' : 'Peaceful return'}
            </text>
            <text x="301" y="78" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              Fathan Mubina
            </text>

            <text x="180" y="106" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Surah al-Fath 48:1 — Penundaan yang membuka pintu dakwah' : 'Surah al-Fath 48:1 — A pause that opened hearts to Islam'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 3. Fath Makkah */
    case 'mecca-fath-makkah':
      return (
        <DiagramFrame
          caption={ms ? 'Fath Makkah: Kemenangan dengan Rahmat' : 'Fath Makkah: Victory Through Mercy'}
          badge={ms ? 'Ramadan 8 H' : 'Ramadan 8 AH'}
        >
          <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={ms ? 'Gambar rajah Fath Makkah' : 'Conquest of Mecca diagram'}>
            {/* Center Kaaba */}
            <rect x="150" y="34" width="60" height="52" rx="6" fill={C.fg} opacity="0.92" />
            <rect x="150" y="45" width="60" height="6" fill={C.accent} />
            <text x="180" y="72" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.bg}>
              {ms ? 'KAABAH' : 'KAABA'}
            </text>
            <text x="180" y="23" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.accent}>
              {ms ? 'Azan Bilal RA di atas Kaabah' : 'Bilal RA calls Adhan atop Kaaba'}
            </text>

            {/* Left pill: 21 years hardship */}
            <rect x="12" y="40" width="116" height="40" rx="10" fill={C.surface} stroke={C.line} strokeWidth="1.5" />
            <text x="70" y="56" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              {ms ? '21 Tahun Ujian' : '21 Years of Harm'}
            </text>
            <text x="70" y="70" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Boikot, seksa, usir' : 'Boycott & exile'}
            </text>

            {/* Right pill: Mercy */}
            <rect x="232" y="40" width="116" height="40" rx="10" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.5" />
            <text x="290" y="56" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.accent}>
              {ms ? 'Kemaafan Penuh' : 'Total Amnesty'}
            </text>
            <text x="290" y="70" textAnchor="middle" fontSize="8.5" fill={C.fg}>
              {ms ? '"Kamu semua bebas"' : '"Go, you are free"'}
            </text>

            {/* Connecting lines */}
            <line x1="128" y1="60" x2="148" y2="60" stroke={C.line} strokeWidth="1.8" />
            <line x1="212" y1="60" x2="232" y2="60" stroke={C.accent} strokeWidth="1.8" />

            <text x="180" y="108" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? '10,000 sahabat · 360 berhala dibersihkan · Kepala Nabi tertunduk tawaduk' : '10,000 companions · 360 idols cleared · Prophet bowed low in humility'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 4. Jabal al-Noor */
    case 'mecca-jabal-al-noor':
      return (
        <DiagramFrame
          caption={ms ? "Jabal al-Noor (~634 m) & Gua Hira'" : "Jabal al-Noor (~634 m) & Cave of Hira"}
          badge="Iqra' 96:1–5"
        >
          <svg viewBox="0 0 360 122" className="h-auto w-full" role="img" aria-label={ms ? "Profil Jabal al-Noor dan Gua Hira'" : 'Jabal al-Noor profile'}>
            {/* Mountain */}
            <path d="M 18 102 L 128 32 L 154 24 L 180 34 L 280 102 Z" fill={C.surface2} stroke={C.line} strokeWidth="2" />
            {/* Cave opening near peak */}
            <ellipse cx="152" cy="40" rx="10" ry="7" fill={C.accent} />
            <text x="152" y="17" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.accent}>
              {ms ? "Gua Hira' · Wahyu Pertama" : 'Cave of Hira · 1st Revelation'}
            </text>

            {/* Khadijah's path */}
            <path d="M 48 92 Q 92 72 138 46" fill="none" stroke={C.accent} strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="48" cy="92" r="4.5" fill={C.accent} />
            <text x="72" y="114" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.muted}>
              {ms ? 'Khadijah RA mendaki bawa bekalan' : 'Khadijah RA climbed with food & water'}
            </text>

            {/* Right callout card */}
            <rect x="218" y="34" width="130" height="58" rx="12" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.4" />
            <text x="283" y="53" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.accent}>
              {ms ? 'Sokongan Khadijah' : "Khadijah's Embrace"}
            </text>
            <text x="283" y="68" textAnchor="middle" fontSize="8.5" fill={C.fg}>
              {ms ? '"Allah tidak akan' : '"Allah will never'}
            </text>
            <text x="283" y="81" textAnchor="middle" fontSize="8.5" fill={C.fg}>
              {ms ? 'menghinakanmu!"' : 'disgrace you!"'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 5. Jabal Thawr */
    case 'mecca-jabal-thawr':
      return (
        <DiagramFrame
          caption={ms ? 'Rangkaian 4 Wira di Gua Thawr (3 Malam)' : 'The 4-Person Hijrah Relay at Jabal Thawr'}
          badge={ms ? '3 malam' : '3 nights'}
        >
          <svg viewBox="0 0 360 132" className="h-auto w-full" role="img" aria-label={ms ? 'Rangkaian hijrah di Gua Thawr' : 'Jabal Thawr Hijrah relay diagram'}>
            {/* Top cave box */}
            <rect x="92" y="10" width="176" height="36" rx="12" fill={C.accent} />
            <text x="180" y="26" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.accentFg}>
              {ms ? 'Gua Thawr · Nabi ﷺ & Abu Bakar RA' : 'Cave · Prophet ﷺ & Abu Bakr RA'}
            </text>
            <text x="180" y="39" textAnchor="middle" fontSize="8.5" fill={C.accentFg} opacity="0.9">
              {ms ? '"Jangan bersedih, Allah bersama kita" (9:40)' : '"Do not grieve; Allah is with us" (9:40)'}
            </text>

            {/* Arrows down to 3 night helpers */}
            <line x1="120" y1="46" x2="62" y2="66" stroke={C.accent} strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="180" y1="46" x2="180" y2="66" stroke={C.accent} strokeWidth="1.6" strokeDasharray="3 3" />
            <line x1="240" y1="46" x2="298" y2="66" stroke={C.accent} strokeWidth="1.6" strokeDasharray="3 3" />

            {/* Helper 1: Abdullah */}
            <rect x="8" y="68" width="108" height="52" rx="10" fill={C.surface} stroke={C.line} strokeWidth="1.4" />
            <text x="62" y="84" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              Abdullah RA
            </text>
            <text x="62" y="98" textAnchor="middle" fontSize="8.2" fill={C.muted}>
              {ms ? 'Dengar rancangan' : 'Listened by day,'}
            </text>
            <text x="62" y="110" textAnchor="middle" fontSize="8.2" fill={C.muted}>
              {ms ? 'siang, lapor malam' : 'briefed by night'}
            </text>

            {/* Helper 2: Asma */}
            <rect x="126" y="68" width="108" height="52" rx="10" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.4" />
            <text x="180" y="84" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.accent}>
              {"Asma' RA"}
            </text>
            <text x="180" y="98" textAnchor="middle" fontSize="8.2" fill={C.fg}>
              {ms ? 'Hamil, daki malam' : 'Pregnant climb,'}
            </text>
            <text x="180" y="110" textAnchor="middle" fontSize="8.2" fill={C.fg}>
              {ms ? 'bawa makanan & air' : 'food & water'}
            </text>

            {/* Helper 3: Amir */}
            <rect x="244" y="68" width="108" height="52" rx="10" fill={C.surface} stroke={C.line} strokeWidth="1.4" />
            <text x="298" y="84" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              Amir bin Fuhairah
            </text>
            <text x="298" y="98" textAnchor="middle" fontSize="8.2" fill={C.muted}>
              {ms ? 'Gembala kambing' : 'Grazed sheep to'}
            </text>
            <text x="298" y="110" textAnchor="middle" fontSize="8.2" fill={C.muted}>
              {ms ? 'padam jejak kaki' : 'erase footprints'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 6. Jannat al-Mu'alla */
    case 'mecca-jannat-mualla':
      return (
        <DiagramFrame
          caption={ms ? 'Jejak Kesetiaan Sayyidatina Khadijah RA' : "Sayyidatina Khadijah's Legacy of Loyalty"}
          badge={ms ? 'Utara Haram' : 'North of Haram'}
        >
          <svg viewBox="0 0 360 106" className="h-auto w-full" role="img" aria-label={ms ? 'Garis masa Khadijah RA di Jannat al-Mualla' : 'Khadijah RA legacy timeline'}>
            <line x1="36" y1="48" x2="324" y2="48" stroke={C.accent} strokeWidth="2" opacity="0.5" />
            {[
              { x: 46, top: ms ? 'Mukmin' : '1st', bot: ms ? 'Pertama' : 'Believer' },
              { x: 135, top: ms ? '3 Tahun' : '3-Year', bot: ms ? 'Pemulauan' : 'Boycott' },
              { x: 225, top: ms ? 'Wafat &' : 'Laid to', bot: ms ? 'al-Mualla' : 'Rest Here' },
              { x: 314, top: ms ? 'Cinta Abadi' : 'Remembered', bot: ms ? 'Rasulullah ﷺ' : 'For Life' },
            ].map((item, i) => (
              <g key={item.top}>
                <circle cx={item.x} cy="48" r="7" fill={i === 2 ? C.accent : C.surface} stroke={C.accent} strokeWidth="2.2" />
                <text x={item.x} y="27" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
                  {item.top}
                </text>
                <text x={item.x} y="71" textAnchor="middle" fontSize="9" fontWeight="600" fill={C.muted}>
                  {item.bot}
                </text>
              </g>
            ))}
            <text x="180" y="95" textAnchor="middle" fontSize="8.5" fill={C.accent}>
              {ms ? 'Berdoa KEPADA Allah memohon rahmat UNTUK ahli kubur' : 'Pray TO Allah alone, asking mercy FOR the believers here'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 7. Masjid an-Nabawi & Rawdah */
    case 'madinah-nabawi-rawdah':
      return (
        <DiagramFrame
          caption={ms ? 'Susun Atur Raudhah & Makam (Arah Kiblat)' : 'Rawdah & Sacred Chamber Layout'}
          badge={ms ? 'Panduan di lokasi' : 'On-site map'}
        >
          <svg viewBox="0 0 360 132" className="h-auto w-full" role="img" aria-label={ms ? 'Pelan Raudhah dan Makam Rasulullah' : 'Masjid an-Nabawi Rawdah floorplan'}>
            {/* Outer mosque floor */}
            <rect x="16" y="14" width="328" height="86" rx="12" fill={C.surface} stroke={C.line} strokeWidth="1.5" />

            {/* Minbar */}
            <rect x="30" y="28" width="52" height="58" rx="8" fill={C.surface2} stroke={C.line} strokeWidth="1.4" />
            <text x="56" y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              Minbar
            </text>
            <text x="56" y="68" textAnchor="middle" fontSize="8" fill={C.muted}>
              {ms ? 'Mimbar' : 'Pulpit'}
            </text>

            {/* Rawdah highlight */}
            <rect x="92" y="24" width="128" height="66" rx="10" fill={C.accentSoft} stroke={C.accent} strokeWidth="2" />
            <text x="156" y="48" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.accent}>
              {ms ? 'RAUDHAH' : 'RAWDAH'}
            </text>
            <text x="156" y="63" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.fg}>
              {ms ? 'Taman Syurga' : 'Garden of Paradise'}
            </text>
            <text x="156" y="77" textAnchor="middle" fontSize="8" fill={C.muted}>
              {ms ? 'Antara mimbar & rumah Nabi' : 'Between pulpit & home'}
            </text>

            {/* Sacred Chamber */}
            <rect x="230" y="28" width="102" height="58" rx="8" fill={C.surface2} stroke={C.accent} strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="281" y="46" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.fg}>
              {ms ? 'Makam Mulia' : 'Sacred Chamber'}
            </text>
            <text x="281" y="60" textAnchor="middle" fontSize="8" fill={C.muted}>
              Rasulullah ﷺ
            </text>
            <text x="281" y="73" textAnchor="middle" fontSize="8" fill={C.muted}>
              Abu Bakr · Umar RA
            </text>

            {/* Qiblah bar along bottom */}
            <rect x="80" y="106" width="200" height="20" rx="10" fill={C.accent} />
            <text x="180" y="119.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={C.accentFg}>
              {ms ? '↓ ARAH KIBLAT — Hadap sini ketika berdoa ↓' : '↓ QIBLAH WALL — Face here for personal dua ↓'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 8. Masjid Quba */
    case 'madinah-masjid-quba':
      return (
        <DiagramFrame
          caption={ms ? "3 Langkah Meraih Pahala Umrah di Masjid Quba'" : '3 Steps for the Umrah Reward at Masjid Quba'}
          badge="Ibn Majah #1412"
        >
          <svg viewBox="0 0 360 104" className="h-auto w-full" role="img" aria-label={ms ? "Langkah solat di Masjid Quba'" : 'Masjid Quba 3 steps'}>
            {[
              { x: 10, n: '1', t: ms ? 'Wuduk di Hotel' : 'Wudu at Hotel', s: ms ? 'Bersuci di tempat' : 'Purify before', s2: ms ? 'penginapan' : 'leaving hotel', hi: false },
              { x: 130, n: '2', t: ms ? "Pergi ke Quba'" : 'Go to Quba', s: ms ? 'Kekalkan wuduk' : 'Maintain wudu', s2: ms ? 'sepanjang jalan' : 'on the way', hi: false },
              { x: 250, n: '3', t: ms ? 'Solat 2 Rakaat' : 'Pray 2 Raka\'at', s: ms ? 'Pahala seperti' : 'Reward like', s2: ms ? 'satu Umrah!' : 'one Umrah!', hi: true },
            ].map((b, idx) => (
              <g key={b.n}>
                <rect
                  x={b.x}
                  y="14"
                  width="100"
                  height="76"
                  rx="12"
                  fill={b.hi ? C.accentSoft : C.surface}
                  stroke={b.hi ? C.accent : C.line}
                  strokeWidth={b.hi ? 1.8 : 1.4}
                />
                <circle cx={b.x + 50} cy="30" r="9.5" fill={C.accent} />
                <text x={b.x + 50} y="33.5" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.accentFg}>
                  {b.n}
                </text>
                <text x={b.x + 50} y="53" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
                  {b.t}
                </text>
                <text x={b.x + 50} y="67" textAnchor="middle" fontSize="8.2" fill={b.hi ? C.accent : C.muted}>
                  {b.s}
                </text>
                <text x={b.x + 50} y="79" textAnchor="middle" fontSize="8.2" fontWeight={b.hi ? '700' : '400'} fill={b.hi ? C.accent : C.muted}>
                  {b.s2}
                </text>
                {idx < 2 && (
                  <polygon
                    points={`${b.x + 106},48 ${b.x + 114},52 ${b.x + 106},56`}
                    fill={C.accent}
                  />
                )}
              </g>
            ))}
          </svg>
        </DiagramFrame>
      );

    /* 9. Battle of Uhud */
    case 'madinah-uhud':
      return (
        <DiagramFrame
          caption={ms ? 'Peta Medan Bukit Uhud & Bukit Pemanah' : "Mount Uhud & Archers' Hill Overview"}
          badge="3 H"
        >
          <svg viewBox="0 0 360 128" className="h-auto w-full" role="img" aria-label={ms ? 'Peta medan Uhud' : 'Battle of Uhud terrain'}>
            {/* Mount Uhud ridge at top */}
            <path d="M 14 48 L 85 16 L 175 26 L 265 14 L 346 48 Z" fill={C.surface2} stroke={C.line} strokeWidth="1.8" />
            <text x="180" y="38" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={C.fg}>
              {ms ? 'BUKIT UHUD ("Gunung yang mencintai kita")' : 'MOUNT UHUD ("A mountain that loves us")'}
            </text>

            {/* Martyrs' enclosure */}
            <rect x="24" y="60" width="144" height="44" rx="10" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.6" />
            <text x="96" y="78" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.accent}>
              {ms ? "70 Syuhada' Uhud" : '70 Martyrs Enclosure'}
            </text>
            <text x="96" y="93" textAnchor="middle" fontSize="8.2" fill={C.fg}>
              {ms ? "Hamzah & Mus'ab RA" : "Hamza & Mus'ab RA"}
            </text>

            {/* Archers' Hill */}
            <ellipse cx="268" cy="82" rx="68" ry="22" fill={C.surface} stroke={C.line} strokeWidth="1.6" />
            <text x="268" y="79" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              {ms ? 'Bukit Pemanah' : "Archers' Hill"}
            </text>
            <text x="268" y="93" textAnchor="middle" fontSize="8" fill={C.muted}>
              Jabal Rumat
            </text>

            <text x="180" y="121" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Ucap salam & doa kepada Allah di luar pagar — jangan kutip batu/pasir' : 'Greet & pray to Allah from outside the fence — do not collect stones'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 10. Masjid al-Qiblatayn */
    case 'madinah-qiblatayn':
      return (
        <DiagramFrame
          caption={ms ? 'Perpindahan Kiblat 180° Di Tengah Solat' : 'The 180° Mid-Prayer Qiblah Shift'}
          badge="Surah 2:144"
        >
          <svg viewBox="0 0 360 124" className="h-auto w-full" role="img" aria-label={ms ? 'Kompas perpindahan kiblat 180 darjah' : '180 degree Qiblah shift compass'}>
            {/* Left: Old Qiblah (North) */}
            <rect x="14" y="24" width="114" height="72" rx="12" fill={C.surface} stroke={C.line} strokeWidth="1.5" />
            <text x="71" y="42" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.muted}>
              {ms ? 'SEBELUM (16–17 BLN)' : 'BEFORE (16–17 MOS)'}
            </text>
            <text x="71" y="60" textAnchor="middle" fontSize="10" fontWeight="700" fill={C.fg}>
              {ms ? '↑ Utara' : '↑ North'}
            </text>
            <text x="71" y="77" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Baitulmaqdis' : 'Bayt al-Maqdis'}
            </text>

            {/* Center: 180° curved rotation badge */}
            <circle cx="180" cy="60" r="28" fill={C.accentSoft} stroke={C.accent} strokeWidth="2" />
            <text x="180" y="57" textAnchor="middle" fontSize="12" fontWeight="800" fill={C.accent}>
              180°
            </text>
            <text x="180" y="70" textAnchor="middle" fontSize="7.8" fontWeight="700" fill={C.fg}>
              {ms ? 'Saat rukuk' : 'Mid-ruku\''}
            </text>

            {/* Right: New Qiblah (South) */}
            <rect x="232" y="24" width="114" height="72" rx="12" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.8" />
            <text x="289" y="42" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={C.accent}>
              {ms ? 'SELEPAS WAHYU' : 'AFTER REVELATION'}
            </text>
            <text x="289" y="60" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.fg}>
              {ms ? '↓ Selatan' : '↓ South'}
            </text>
            <text x="289" y="77" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.fg}>
              {ms ? 'Kaabah, Makkah' : 'Kaaba, Mecca'}
            </text>

            <text x="180" y="114" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Jemaah Bani Salamah berpusing serentak tanpa membatalkan solat' : 'Banu Salamah pivoted together in unison without breaking prayer'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 11. Year of Sorrow & Walk to Taif */
    case 'taif-year-of-sorrow':
      return (
        <DiagramFrame
          caption={ms ? '80 km Mendaki Ke Taif: Ujian Paling Berat' : '80 km Uphill to Taif: The Hardest Day'}
          badge="Bukhari #3231"
        >
          <svg viewBox="0 0 360 116" className="h-auto w-full" role="img" aria-label={ms ? 'Perjalanan kaki ke Taif bersama Zaid' : 'Journey on foot to Taif with Zayd'}>
            {[
              { x: 10, t: ms ? '1. Duka Berganda' : '1. Double Loss', s: ms ? 'Khadijah &' : 'Khadijah &', s2: ms ? 'Abu Talib wafat' : 'Abu Talib gone', hi: false },
              { x: 130, t: ms ? '2. 80 km Mendaki' : '2. 80 km Walk', s: ms ? 'Jalan kaki dengan' : 'On foot with', s2: ms ? 'Zaid bin Harithah' : 'Zayd ibn Harithah', hi: false },
              { x: 250, t: ms ? '3. Perisai Zaid' : "3. Zayd's Shield", s: ms ? 'Dilontar batu,' : 'Stoned out,', s2: ms ? 'luka demi Nabi' : 'shielded Prophet', hi: true },
            ].map((b, i) => (
              <g key={b.t}>
                <rect
                  x={b.x}
                  y="14"
                  width="100"
                  height="72"
                  rx="12"
                  fill={b.hi ? C.accentSoft : C.surface}
                  stroke={b.hi ? C.accent : C.line}
                  strokeWidth={b.hi ? 1.8 : 1.4}
                />
                <text x={b.x + 50} y="36" textAnchor="middle" fontSize="9.2" fontWeight="800" fill={b.hi ? C.accent : C.fg}>
                  {b.t}
                </text>
                <text x={b.x + 50} y="54" textAnchor="middle" fontSize="8.3" fill={C.muted}>
                  {b.s}
                </text>
                <text x={b.x + 50} y="68" textAnchor="middle" fontSize="8.3" fontWeight={b.hi ? '700' : '400'} fill={b.hi ? C.fg : C.muted}>
                  {b.s2}
                </text>
                {i < 2 && <polygon points={`${b.x + 106},46 ${b.x + 114},50 ${b.x + 106},54`} fill={C.accent} />}
              </g>
            ))}
            <text x="180" y="105" textAnchor="middle" fontSize="8.5" fill={C.accent}>
              {ms ? 'Seterusnya: Berteduh di kebun anggur → Doa Taif (Bab 5)' : 'Next: Sheltering in the grape orchard → Dua of Taif (Ch 5)'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 12. Dua of Taif */
    case 'taif-dua-of-taif':
      return (
        <DiagramFrame
          caption={ms ? '3 Gerak Hati Dalam Doa Taif' : '3 Heart Movements of the Dua of Taif'}
          badge={ms ? 'Di kebun anggur' : 'In the orchard'}
        >
          <svg viewBox="0 0 360 112" className="h-auto w-full" role="img" aria-label={ms ? 'Tiga gerakan hati Doa Taif' : 'Three movements of Dua of Taif'}>
            {[
              { x: 10, step: ms ? '1. JUJUR' : '1. HONESTY', l1: ms ? 'Mengadu lemah' : 'Confessing pain', l2: ms ? 'hanya pada Allah' : 'to Allah alone', hi: false },
              { x: 130, step: ms ? '2. REDHA' : '2. SURRENDER', l1: ms ? 'Asal Engkau' : 'No resentment,', l2: ms ? 'tidak murka' : 'only His pleasure', hi: true },
              { x: 250, step: ms ? '3. JAWAPAN' : '3. RELIEF', l1: "Isra' & Mi'raj", l2: ms ? '→ Pelukan Madinah' : '→ Open Madinah', hi: false },
            ].map((b, i) => (
              <g key={b.step}>
                <rect
                  x={b.x}
                  y="14"
                  width="100"
                  height="72"
                  rx="12"
                  fill={b.hi ? C.accentSoft : C.surface}
                  stroke={b.hi ? C.accent : C.line}
                  strokeWidth={b.hi ? 1.8 : 1.4}
                />
                <text x={b.x + 50} y="34" textAnchor="middle" fontSize="8.8" fontWeight="800" fill={C.accent}>
                  {b.step}
                </text>
                <text x={b.x + 50} y="54" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.fg}>
                  {b.l1}
                </text>
                <text x={b.x + 50} y="70" textAnchor="middle" fontSize="8.3" fill={C.muted}>
                  {b.l2}
                </text>
                {i < 2 && <polygon points={`${b.x + 106},46 ${b.x + 114},50 ${b.x + 106},54`} fill={C.accent} />}
              </g>
            ))}
            <text x="180" y="103" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Keluhan jujur tanpa dendam — baca teks penuh di My Duas' : 'Vulnerable honesty with zero bitterness — full text in My Duas'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 13. Masjid Addas */
    case 'taif-masjid-addas':
      return (
        <DiagramFrame
          caption={ms ? 'Pertemuan Penuh Maruah di Kebun Addas' : 'The Orchard Encounter With Addas'}
          badge={ms ? 'Nineveh → Taif' : 'Nineveh → Taif'}
        >
          <svg viewBox="0 0 360 110" className="h-auto w-full" role="img" aria-label={ms ? 'Kisah Addas dan Rasulullah' : 'Story of Addas diagram'}>
            <rect x="12" y="18" width="96" height="62" rx="12" fill={C.surface} stroke={C.line} strokeWidth="1.4" />
            <text x="60" y="39" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              Addas (Nineveh)
            </text>
            <text x="60" y="54" textAnchor="middle" fontSize="8.3" fill={C.muted}>
              {ms ? 'Hulur anggur' : 'Offered grapes'}
            </text>
            <text x="60" y="67" textAnchor="middle" fontSize="8.3" fill={C.muted}>
              {ms ? 'pada musafir luka' : 'to wounded guest'}
            </text>

            <polygon points="113,45 121,49 113,53" fill={C.accent} />

            <rect x="124" y="18" width="112" height="62" rx="12" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.6" />
            <text x="180" y="38" textAnchor="middle" fontSize="10" fontWeight="800" fill={C.accent}>
              "Bismillah"
            </text>
            <text x="180" y="54" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.fg}>
              {ms ? 'Memuliakan Nabi' : 'Honored Prophet'}
            </text>
            <text x="180" y="67" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={C.fg}>
              {ms ? 'Yunus AS: "Saudaraku"' : 'Yunus AS: "My brother"'}
            </text>

            <polygon points="241,45 249,49 241,53" fill={C.accent} />

            <rect x="252" y="18" width="96" height="62" rx="12" fill={C.surface} stroke={C.accent} strokeWidth="1.4" />
            <text x="300" y="39" textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.fg}>
              {ms ? 'Hati Tersentuh' : 'Heart Touched'}
            </text>
            <text x="300" y="54" textAnchor="middle" fontSize="8.3" fill={C.muted}>
              {ms ? 'Cium kepala,' : 'Kissed head,'}
            </text>
            <text x="300" y="67" textAnchor="middle" fontSize="8.3" fill={C.muted}>
              {ms ? 'tangan & kaki Nabi' : 'hands & feet'}
            </text>

            <text x="180" y="100" textAnchor="middle" fontSize="8.5" fill={C.muted}>
              {ms ? 'Senyum & hormati setiap pekerja yang anda temui sepanjang Umrah' : 'Greet every cleaner, driver & worker you meet with the same dignity'}
            </text>
          </svg>
        </DiagramFrame>
      );

    /* 14. Qarn al-Manazil */
    case 'taif-qarn-al-manazil':
      return (
        <DiagramFrame
          caption={ms ? "Laluan Fiqh Syafi'i: Makkah ↔ Qarn al-Manazil ↔ Taif" : "Shafi'i Route: Mecca ↔ Qarn al-Manazil ↔ Taif"}
          badge="Al-Kafi #1789"
        >
          <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={ms ? "Laluan Tawaf Wada' dan Miqat Qarn al-Manazil" : 'Tawaf Wada and Qarn al-Manazil Miqat route'}>
            {/* Outbound arrow (top): Mecca -> Taif */}
            <line x1="68" y1="36" x2="292" y2="36" stroke={C.danger} strokeWidth="2" />
            <polygon points="288,31 297,36 288,41" fill={C.danger} />
            <rect x="108" y="14" width="144" height="20" rx="10" fill={C.surface} stroke={C.danger} strokeWidth="1.2" />
            <text x="180" y="27.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={C.danger}>
              {ms ? "Keluar >2 marhalah: Wajib Tawaf Wada'" : "Leaving >2 marhalah: Wajib Tawaf Wada'"}
            </text>

            {/* Nodes */}
            <circle cx="44" cy="58" r="18" fill={C.accent} />
            <text x="44" y="61" textAnchor="middle" fontSize="8.8" fontWeight="800" fill={C.accentFg}>
              {ms ? 'Makkah' : 'Mecca'}
            </text>

            <rect x="132" y="45" width="96" height="26" rx="13" fill={C.accentSoft} stroke={C.accent} strokeWidth="1.6" />
            <text x="180" y="61" textAnchor="middle" fontSize="8.8" fontWeight="800" fill={C.accent}>
              Qarn al-Manazil
            </text>

            <circle cx="316" cy="58" r="18" fill={C.surface} stroke={C.accent} strokeWidth="2" />
            <text x="316" y="61" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={C.fg}>
              Taif
            </text>

            {/* Return arrow (bottom): Taif -> Mecca */}
            <line x1="292" y1="82" x2="68" y2="82" stroke={C.accent} strokeWidth="2" />
            <polygon points="72,77 63,82 72,87" fill={C.accent} />
            <rect x="94" y="88" width="172" height="20" rx="10" fill={C.accentSoft} />
            <text x="180" y="101.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill={C.accent}>
              {ms ? 'Pulang untuk Umrah: Ihram di Miqat ini' : 'Returning for Umrah: Enter Ihram here'}
            </text>
          </svg>
        </DiagramFrame>
      );

    default:
      return null;
  }
}
