import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Scale, Search, Sparkles, X } from 'lucide-react';
import { LogisticsTab } from '../components/rules/LogisticsTab';
import { RuleCard } from '../components/rules/RuleCard';
import { GuardrailNote, PageHeader } from '../components/ui';
import { useSettings } from '../context/SettingsContext';
import {
  FRAMEWORK_RULES,
  FRAMEWORK_SECTIONS,
  LARANGAN_QUICK_SEARCHES,
  LARANGAN_RULES,
  matchesFiqhQuery,
  PROHIBITION_TYPE_META,
  ruleMatchesFrameworkSection,
  type FrameworkSectionId,
} from '../lib/fiqhConstants';
import { useT } from '../lib/i18n';
import type { ProhibitionType } from '../types/umrah';

type RulesTab = 'framework' | 'larangan' | 'logistics';

const SECTION_MS: Record<FrameworkSectionId, string> = {
  all: 'Semua',
  rukun: '5 Rukun',
  wajib: '2 Wajib',
  tawaf: 'Syarat Sah Tawaf',
  tawaf_wada: "Tawaf Wada'",
  women_specific: 'Wanita',
};

const tabBtnClass = (active: boolean) =>
  [
    'tap-target flex items-center justify-center rounded-xl px-2 text-center text-xs font-bold leading-tight transition-colors',
    active ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted hover:text-fg',
  ].join(' ');

export default function RulesPage() {
  const { settings } = useSettings();
  const { isMs, t } = useT();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialRuleParam = searchParams.get('rule');
  const initialTabParam = searchParams.get('tab');

  const [tab, setTab] = useState<RulesTab>(() => {
    if (initialTabParam === 'larangan' || initialTabParam === 'logistics') return initialTabParam;
    return 'framework';
  });
  const [section, setSection] = useState<FrameworkSectionId>(() => {
    if (initialRuleParam === 'tawaf-wada-taif' || initialRuleParam === 'tawaf-wada-post-actions') {
      return 'tawaf_wada';
    }
    return 'all';
  });
  const [highlightedRuleId, setHighlightedRuleId] = useState<string | null>(initialRuleParam);
  const [laranganQuery, setLaranganQuery] = useState('');
  const [prohibFilter, setProhibFilter] = useState<'all' | ProhibitionType>('all');

  useEffect(() => {
    const ruleId = searchParams.get('rule');
    const tabParam = searchParams.get('tab');
    if (tabParam === 'framework' || tabParam === 'larangan' || tabParam === 'logistics') {
      setTab(tabParam);
    }
    if (ruleId) {
      setHighlightedRuleId(ruleId);
      if (LARANGAN_RULES.some((r) => r.id === ruleId)) {
        setTab('larangan');
      } else {
        setTab('framework');
        if (ruleId.startsWith('tawaf-wada')) setSection('tawaf_wada');
        else if (ruleId.startsWith('women-')) setSection('women_specific');
        else setSection('all');
      }
      const next = new URLSearchParams(searchParams);
      next.delete('rule');
      next.delete('tab');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const visibleFrameworkRules = useMemo(
    () => FRAMEWORK_RULES.filter((rule) => ruleMatchesFrameworkSection(rule, section)),
    [section],
  );

  const visibleLaranganRules = useMemo(
    () =>
      LARANGAN_RULES.filter((rule) => {
        if (prohibFilter !== 'all' && rule.prohibitionType !== prohibFilter) return false;
        return matchesFiqhQuery(rule, laranganQuery);
      }),
    [laranganQuery, prohibFilter],
  );

  const showPostWadaCard = section === 'all' || section === 'tawaf_wada';

  const postWadaAllowed = isMs
    ? [
        'Solat sunat Tawaf',
        'Berdoa di Multazam',
        'Solat fardu berjemaah',
        'Mengambil bagasi di hotel',
        'Makan',
        'Menunggu pengangkutan yang lewat',
      ]
    : [
        'Sunnah tawaf prayer',
        'Multazam dua',
        'Obligatory congregational prayer',
        'Collecting hotel luggage',
        'Eating',
        'Waiting for delayed transport',
      ];

  const postWadaDisallowed = isMs
    ? ['Berlengah untuk membeli-belah atau bersiar-siar']
    : ['Lingering for shopping or sightseeing'];

  return (
    <div>
      <PageHeader
        title={t('Rules & Fiqh', 'Hukum & Fiqh')}
        badge={
          settings.profile === 'female'
            ? t('Female profile', 'Profil wanita')
            : t('Male profile', 'Profil lelaki')
        }
        subtitle={t(
          "Immutable Shafi'i jurisprudence, kept strictly separate from dynamic Saudi travel logistics.",
          "Hukum Mazhab Syafi'i yang tetap, diasingkan daripada logistik perjalanan Arab Saudi yang berubah-ubah.",
        )}
      />

      {/* Fixed jurisdiction header */}
      <div className="mb-4 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3">
        <div className="flex items-start gap-3">
          <Scale aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-accent" />
          <div className="min-w-0">
            {isMs ? (
              <>
                <p className="text-sm font-bold">
                  Mazhab Syafi&rsquo;i (Rujukan: Pejabat Mufti WP &amp; Tabung Haji)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Setiap hukum ditanda mengikut status syarak dan dipautkan kepada rujukan rasmi
                  Malaysia.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold">
                  Shafi&rsquo;i School of Jurisprudence (Ref: Pejabat Mufti WP &amp; Tabung Haji)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Every fiqh entry is tagged by legal status and linked to official Malaysian
                  references.
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted/85">
                  <span className="font-semibold">BM:</span> Mazhab Syafi&rsquo;i (Rujukan: Pejabat
                  Mufti Wilayah Persekutuan &amp; Lembaga Tabung Haji)
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3-tab switcher */}
      <div
        role="tablist"
        aria-label={t('Rules sections', 'Bahagian hukum')}
        className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'framework'}
          onClick={() => setTab('framework')}
          className={tabBtnClass(tab === 'framework')}
        >
          {t('Fiqh Framework', 'Rangka Fiqh')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'larangan'}
          onClick={() => setTab('larangan')}
          className={tabBtnClass(tab === 'larangan')}
        >
          {t('13 Prohibitions', '13 Larangan')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'logistics'}
          onClick={() => setTab('logistics')}
          className={tabBtnClass(tab === 'logistics')}
        >
          {t('Travel Logistics', 'Logistik')}
        </button>
      </div>

      {/* TAB A — Fiqh Framework */}
      {tab === 'framework' && (
        <div className="space-y-4">
          {settings.profile === 'female' && section !== 'women_specific' && (
            <button
              type="button"
              onClick={() => setSection('women_specific')}
              className="tap-target flex w-full items-center justify-between gap-3 rounded-2xl border border-accent/50 bg-surface px-4 py-3 text-left transition-colors hover:border-accent"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Sparkles aria-hidden="true" size={18} className="shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold">
                    {t("Women-Specific Shafi'i Rulings", "Hukum Khusus Wanita (Mazhab Syafi'i)")}
                  </span>
                  <span className="block text-xs text-muted">
                    {t(
                      'Niat Bersyarat, 24h Haid vs. Istihadhah, Rawdah entry & Ihram dress',
                      'Niat Bersyarat, Haid 24 jam vs. Istihadhah, masuk Raudhah & pakaian Ihram',
                    )}
                  </span>
                </span>
              </span>
              <ArrowRight aria-hidden="true" size={18} className="shrink-0 text-accent" />
            </button>
          )}

          {/* Section filter pills */}
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
            {FRAMEWORK_SECTIONS.map((s) => {
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSection(s.id)}
                  aria-pressed={active}
                  className={[
                    'min-h-[42px] shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent text-accent-fg shadow-sm'
                      : 'border-line bg-surface text-muted hover:border-accent hover:text-fg',
                  ].join(' ')}
                >
                  {isMs ? SECTION_MS[s.id] : s.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {visibleFrameworkRules.map((rule) => (
              <RuleCard
                key={rule.id}
                rule={rule}
                highlighted={highlightedRuleId === rule.id}
              />
            ))}
          </div>

          {showPostWadaCard && (
            <section
              aria-labelledby="post-wada-card-heading"
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 id="post-wada-card-heading" className="text-sm font-bold">
                    {t(
                      "Post-Tawaf Wada' Permissible Actions",
                      "Perkara Dibenarkan Selepas Tawaf Wada'",
                    )}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Pejabat Mufti WP &mdash; Bayan Li al-Haj Siri 37
                  </p>
                </div>
                <Link
                  to="/ritual?stage=tawaf_wada"
                  className="shrink-0 text-xs font-bold text-accent underline underline-offset-2"
                >
                  {t('Open stage →', 'Buka tahap →')}
                </Link>
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-accent/40 bg-accent-soft/40 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                    {t('Allowed', 'Dibenarkan')}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                    {postWadaAllowed.map((item) => (
                      <li key={item}>&bull; {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-danger">
                    {t('Disallowed', 'Dilarang')}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-fg/90">
                    {postWadaDisallowed.map((item) => (
                      <li key={item}>&bull; {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB B — 13 Prohibitions */}
      {tab === 'larangan' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={laranganQuery}
                onChange={(e) => setLaranganQuery(e.target.value)}
                placeholder={t(
                  'Search e.g. "pelitup muka", "rambut", "sabun", "kuku"...',
                  'Cari cth. "pelitup muka", "rambut", "sabun", "kuku"...',
                )}
                aria-label={t('Search 13 Prohibitions of Ihram', 'Cari 13 Larangan Ihram')}
                className="w-full rounded-2xl border border-line bg-surface py-3 pl-10 pr-11 text-base text-fg placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              {laranganQuery && (
                <button
                  type="button"
                  onClick={() => setLaranganQuery('')}
                  aria-label={t('Clear search', 'Kosongkan carian')}
                  className="tap-target absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:text-fg"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              )}
            </div>

            <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
              {LARANGAN_QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setLaranganQuery(term)}
                  className="min-h-[34px] shrink-0 rounded-full border border-line bg-surface px-3 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-fg"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <section
            aria-label={t('Itlaf vs Taroffuh penalty guide', 'Panduan denda Itlaf vs Taroffuh')}
            className="grid gap-2 rounded-2xl border border-line bg-surface p-3.5 sm:grid-cols-2"
          >
            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
              <p className="text-xs font-extrabold uppercase tracking-wide text-danger">
                {t('Itlaf (Destructive)', 'Itlaf (Kerosakan)')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg/90">
                {t(
                  PROHIBITION_TYPE_META.ITLAF.forgetRule,
                  'Tetap dikenakan Fidyah walaupun terlupa (namun sekadar syak tidak dikenakan Dam).',
                )}
              </p>
            </div>
            <div className="rounded-xl border border-accent/40 bg-accent-soft/50 p-3">
              <p className="text-xs font-extrabold uppercase tracking-wide text-accent">
                {t('Taroffuh (Comfort / Adornment)', 'Taroffuh (Keselesaan / Perhiasan)')}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg/90">
                {t(
                  PROHIBITION_TYPE_META.TAROFFUH.forgetRule,
                  'Dimaafkan jika benar-benar terlupa atau jahil — tanggalkan segera apabila sedar.',
                )}
              </p>
            </div>
          </section>

          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5">
            {(
              [
                ['all', t('All (13)', 'Semua (13)')],
                ['ITLAF', 'Itlaf'],
                ['TAROFFUH', 'Taroffuh'],
                ['NIKAH_HUNTING', t('Nikah / Intimacy', 'Nikah / Jimak')],
              ] as const
            ).map(([value, label]) => {
              const active = prohibFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setProhibFilter(value)}
                  aria-pressed={active}
                  className={[
                    'min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors',
                    active
                      ? 'border-accent bg-accent text-accent-fg'
                      : 'border-line bg-surface text-muted hover:text-fg',
                  ].join(' ')}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {visibleLaranganRules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center">
              <p className="text-sm font-semibold text-fg">
                {t(
                  `No prohibitions match "${laranganQuery}".`,
                  `Tiada larangan yang sepadan dengan "${laranganQuery}".`,
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLaranganQuery('');
                  setProhibFilter('all');
                }}
                className="tap-target mt-3 inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 text-xs font-bold text-fg hover:border-accent"
              >
                {t('Show all 13 prohibitions', 'Papar semua 13 larangan')}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p aria-live="polite" className="px-1 text-xs font-semibold text-muted">
                {t(
                  `Showing ${visibleLaranganRules.length} of ${LARANGAN_RULES.length} prohibitions`,
                  `Memaparkan ${visibleLaranganRules.length} daripada ${LARANGAN_RULES.length} larangan`,
                )}
              </p>
              {visibleLaranganRules.map((rule) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  highlighted={highlightedRuleId === rule.id}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB C — Travel Logistics */}
      {tab === 'logistics' && <LogisticsTab />}

      <GuardrailNote>
        {t(
          'All Shafi’i rulings are aligned with Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji references and remain available offline.',
          'Semua hukum Mazhab Syafi’i diselaraskan dengan rujukan Pejabat Mufti Wilayah Persekutuan & Lembaga Tabung Haji serta boleh dicapai luar talian.',
        )}
      </GuardrailNote>
    </div>
  );
}
