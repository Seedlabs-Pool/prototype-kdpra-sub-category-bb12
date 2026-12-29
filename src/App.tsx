import React, { useEffect, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Domain constants                                                    */
/* ------------------------------------------------------------------ */

const THRESHOLD = -2.99; // log kmax decision boundary, OECD TG 442C (2023) kDPRA prediction model
const SCALE_MIN = -5;
const SCALE_MAX = -0.5;
const BASE_PRICE = 1150; // indicative list price per substance, EUR

type Call = '1A' | '1B';

interface Preset {
  item: string;
  sector: string;
  logKmax: number;
}

const PRESETS: Preset[] = [
  { item: 'Allyl cyclohexylpropionate', sector: 'Fragrance ingredient', logKmax: -1.92 },
  { item: 'Hexyl cinnamal', sector: 'Fragrance ingredient', logKmax: -3.41 },
  { item: 'Trifloxystrobin metabolite T-2', sector: 'Crop protection', logKmax: -3.12 },
  { item: 'Benzisothiazolinone derivative', sector: 'Specialty chemicals', logKmax: -1.24 },
  { item: 'Epoxidised ester intermediate', sector: 'Industrial chemistry', logKmax: -2.05 },
];

interface Study {
  id: string;
  item: string;
  sector: string;
  logKmax: number;
  call: Call;
  days: number;
  tier: string;
}

const STUDIES: Study[] = [
  { id: 'KD-2417', item: 'Allyl cyclohexylpropionate', sector: 'Fragrance', logKmax: -1.92, call: '1A', days: 15, tier: 'Standard' },
  { id: 'KD-2418', item: 'Hexyl cinnamal', sector: 'Fragrance', logKmax: -3.41, call: '1B', days: 15, tier: 'Standard' },
  { id: 'KD-2421', item: 'Trifloxystrobin metabolite T-2', sector: 'Crop protection', logKmax: -3.12, call: '1B', days: 12, tier: 'Standard' },
  { id: 'KD-2422', item: 'Benzisothiazolinone derivative', sector: 'Specialty chemicals', logKmax: -1.24, call: '1A', days: 7, tier: 'Expedited' },
  { id: 'KD-2426', item: 'Reactive dye impurity R-16/2', sector: 'Dyes & pigments', logKmax: -3.87, call: '1B', days: 15, tier: 'Standard' },
  { id: 'KD-2429', item: 'Epoxidised ester intermediate', sector: 'Industrial chemistry', logKmax: -2.05, call: '1A', days: 4, tier: 'Priority' },
];

const TIERS = [
  { id: 'standard', label: 'Standard', detail: '15 working days', mult: 1 },
  { id: 'expedited', label: 'Expedited', detail: '7 working days', mult: 1.6 },
  { id: 'priority', label: 'Priority', detail: '4 working days', mult: 2.4 },
];

const ADDONS = [
  { id: 'memo', label: 'Regulatory sub-category memo (CLP-ready)', price: 450 },
  { id: 'iuclid', label: 'IUCLID 6 dossier insert', price: 300 },
  { id: 'readacross', label: 'Read-across assessment for structural analogues', price: 800 },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const kmaxOf = (logK: number) => Math.pow(10, logK);
const callOf = (logK: number): Call => (logK >= THRESHOLD ? '1A' : '1B');
const sclOf = (call: Call) => (call === '1A' ? '0.1%' : '1.0%');
const fmtLog = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`;

function fmtSci(v: number) {
  const exp = Math.floor(Math.log10(v));
  const mant = v / Math.pow(10, exp);
  return { mant: mant.toFixed(2), exp };
}

function fmtHalfLife(k: number) {
  const t = Math.LN2 / k;
  return t >= 100 ? `${Math.round(t).toLocaleString('en-US')} h` : `${t.toFixed(1)} h`;
}

const eur = (n: number) => `€${Math.round(n).toLocaleString('en-US')}`;

/* ------------------------------------------------------------------ */
/* Icons & marks (inline SVG only)                                     */
/* ------------------------------------------------------------------ */

const iconStyle = { width: 20, height: 20, flexShrink: 0 } as const;

function IconCheck() {
  return (
    <svg viewBox='0 0 24 24' fill='none' style={iconStyle} aria-hidden='true'>
      <path d='M4 12.5l5 5L20 6.5' stroke='currentColor' strokeWidth='2.4' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

function IconClock() {
  return (
    <svg viewBox='0 0 24 24' fill='none' style={iconStyle} aria-hidden='true'>
      <circle cx='12' cy='12' r='9' stroke='currentColor' strokeWidth='2' />
      <path d='M12 7v5l3.5 2' stroke='currentColor' strokeWidth='2' strokeLinecap='round' />
    </svg>
  );
}

function IconDoc() {
  return (
    <svg viewBox='0 0 24 24' fill='none' style={iconStyle} aria-hidden='true'>
      <path d='M7 3h7l4 4v14H7z' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' />
      <path d='M14 3v4h4' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' />
      <path d='M10 12h5M10 16h5' stroke='currentColor' strokeWidth='2' strokeLinecap='round' />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox='0 0 24 24' fill='none' style={iconStyle} aria-hidden='true'>
      <path d='M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z' stroke='currentColor' strokeWidth='2' strokeLinejoin='round' />
      <path d='M9 12l2 2 4-4' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

function GhsPictogram({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 100 100' role='img' aria-label='GHS07 exclamation-mark pictogram'>
      <path d='M50 3 L97 50 L50 97 L3 50 Z' fill='#C0272D' stroke='#8E1B20' strokeWidth='2' />
      <rect x='45.5' y='26' width='9' height='34' rx='4.5' fill='#fff' />
      <circle cx='50' cy='71' r='5.5' fill='#fff' />
    </svg>
  );
}

function Logo() {
  return (
    <svg width='38' height='38' viewBox='0 0 40 40' aria-hidden='true'>
      <rect x='1' y='1' width='38' height='38' rx='10' fill='#0E7C6B' />
      <path d='M8 12 C 18 12, 20 26, 33 29' stroke='#fff' strokeWidth='2.6' fill='none' strokeLinecap='round' />
      <circle cx='8' cy='12' r='2.4' fill='#fff' />
      <circle cx='20.5' cy='19' r='2.4' fill='#fff' />
      <circle cx='33' cy='29' r='2.4' fill='#fff' />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function SectionHead({ eyebrow, title, lede }: { eyebrow: string; title: string; lede: string }) {
  return (
    <div style={{ maxWidth: 760, marginBottom: 32 }}>
      <div className='eyebrow'>{eyebrow}</div>
      <h2 style={{ fontSize: 'clamp(24px, 3.4vw, 32px)', margin: '10px 0 12px' }}>{title}</h2>
      <p style={{ fontSize: 16.5, color: '#3B5A54' }}>{lede}</p>
    </div>
  );
}

function Header() {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: 'rgba(255,255,255,0.94)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid #DCE6E2',
      }}
    >
      <div className='wrap' style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '10px 20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 'auto', minWidth: 0 }}>
          <Logo />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#0B2B26', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              kDPRA Sub-Category Service
            </div>
            <div style={{ fontSize: 12.5, color: '#54706A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              OECD TG 442C kinetic DPRA · 1A/1B potency calls
            </div>
          </div>
        </div>
        <nav className='nav-links' style={{ display: 'flex', gap: 18, fontSize: 15 }} aria-label='Main navigation'>
          <a href='#service'>How it works</a>
          <a href='#tool'>Potency caller</a>
          <a href='#results'>Results</a>
          <a href='#quote'>Quote</a>
        </nav>
        <a className='btn btn-primary btn-sm' href='#contact'>
          Talk to a study director
        </a>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

function Hero({ onCta }: { onCta: () => void }) {
  const sample = PRESETS[3];
  const k = kmaxOf(sample.logKmax);
  const sci = fmtSci(k);
  return (
    <section style={{ background: 'linear-gradient(180deg, #E9F1EE 0%, #F4F7F6 100%)', borderBottom: '1px solid #E1EAE6' }}>
      <div className='wrap' style={{ padding: '64px 20px' }}>
        <div className='hero-grid'>
          <div>
            <span className='eyebrow'>In chemico · OECD TG 442C (2023) · No animals</span>
            <h1 style={{ fontSize: 'clamp(30px, 5vw, 46px)', margin: '18px 0 16px' }}>
              The Cat 1 call is done. The 1A vs 1B question isn’t.
            </h1>
            <p style={{ fontSize: 18, maxWidth: 560, color: '#2A4742' }}>
              We run the kinetic DPRA that turns an already-classified skin sensitiser into a defensible 1A or 1B
              sub-category — the single number that sets your CLP concentration limits and your customers’ mixture
              labels.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
              <button className='btn btn-primary' data-cta onClick={onCta}>
                Book a 20-minute scoping call
              </button>
              <a className='btn btn-ghost' href='#tool'>
                Try the potency caller
              </a>
            </div>
            <ul
              style={{
                listStyle: 'none',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px 22px',
                margin: '26px 0 0',
                padding: 0,
                color: '#3B5A54',
                fontSize: 15,
              }}
            >
              {['GLP study conduct', 'Standard 15-working-day turnaround', 'Packaged for CLP, UN GHS & PPP dossiers'].map((t) => (
                <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ color: '#0E7C6B', display: 'inline-flex' }}>
                    <IconCheck />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className='card' style={{ padding: 24, boxShadow: '0 12px 32px rgba(11,43,38,0.08)' }}>
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#54706A',
              }}
            >
              Latest sub-category call
            </div>
            <div style={{ marginTop: 14, display: 'flex', gap: 16, alignItems: 'center' }}>
              <GhsPictogram size={62} />
              <div>
                <div style={{ fontSize: 13, color: '#54706A', fontWeight: 600 }}>Sub-category</div>
                <div style={{ fontSize: 42, fontWeight: 800, lineHeight: 1.05, color: '#B42318' }}>1A</div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#B42318' }}>Strong sensitiser</div>
              </div>
            </div>
            <dl style={{ margin: '18px 0 0' }}>
              <div className='kv'>
                <dt>Test item</dt>
                <dd style={{ textAlign: 'right' }}>{sample.item}</dd>
              </div>
              <div className='kv'>
                <dt>Sector</dt>
                <dd>{sample.sector}</dd>
              </div>
              <div className='kv'>
                <dt>log kmax</dt>
                <dd>{fmtLog(sample.logKmax)}</dd>
              </div>
              <div className='kv'>
                <dt>kmax</dt>
                <dd>
                  {sci.mant} × 10<sup>{sci.exp < 0 ? `−${-sci.exp}` : sci.exp}</sup> h<sup>−1</sup>
                </dd>
              </div>
              <div className='kv'>
                <dt>CLP generic SCL</dt>
                <dd>0.1%</dd>
              </div>
              <div className='kv'>
                <dt>Turnaround</dt>
                <dd>Expedited · 7 wd</dd>
              </div>
            </dl>
            <p style={{ fontSize: 13, color: '#54706A', marginTop: 12 }}>
              Illustrative example — mock data for this prototype.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Why it matters                                                      */
/* ------------------------------------------------------------------ */

function ProblemSection() {
  const cards = [
    {
      icon: <IconDoc />,
      title: 'The label hinges on one decimal',
      text: 'Under CLP, a 1A call drops the generic concentration limit for H317 to 0.1%, while 1B stays at 1.0%. That single digit decides whether your customers must relabel whole formulation families.',
    },
    {
      icon: <IconShield />,
      title: 'In vivo re-testing is off the table',
      text: 'You cannot justify a new LLNA just to split 1A from 1B. The kinetic DPRA is the accepted in chemico route: peptide reactivity kinetics, no animals, and a prediction model published in OECD TG 442C.',
    },
    {
      icon: <IconClock />,
      title: 'Deadlines arrive stacked',
      text: 'CLP notification updates, plant-protection dossier revisions and formulator questionnaires tend to land in the same quarter. A four-day priority tier keeps all of them moving.',
    },
  ];
  return (
    <section id='why' style={{ padding: '64px 0' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='Why the sub-category matters'
          title='Classified Cat 1 is only half the answer'
          lede='Your substance is already a skin sensitiser. Regulators, formulators and downstream customers now ask the harder question: is it 1A or 1B?'
        />
        <div className='cards-3'>
          {cards.map((c) => (
            <div className='card' key={c.title}>
              <span
                style={{
                  display: 'inline-flex',
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#E7F2EF',
                  color: '#0A5D50',
                }}
              >
                {c.icon}
              </span>
              <h3 style={{ fontSize: 18, margin: '14px 0 8px' }}>{c.title}</h3>
              <p style={{ fontSize: 15.5, color: '#3B5A54' }}>{c.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

function HowItWorks() {
  const steps = [
    { n: 1, t: 'Scoping call', d: 'Day 0. We confirm the substance already carries a Cat 1 classification, check solubility in the peptide buffer, and fix the cysteine-only protocol.' },
    { n: 2, t: 'Characterisation', d: 'Stability and mass-balance checks on your sample, plus a feasibility pre-run so the main study never surprises you.' },
    { n: 3, t: 'kDPRA run', d: 'Cysteine peptide across five time points from 0.5 to 24 hours, in triplicate, with cinnamaldehyde as the positive control.' },
    { n: 4, t: 'Kinetic fit & QC', d: 'A mono-exponential fit yields kmax. Every TG 442C acceptance criterion is verified before any number leaves the lab.' },
    { n: 5, t: 'Call & pack', d: 'You get the 1A/1B call, log kmax, the CLP concentration-limit mapping and a memo formatted for your notification.' },
  ];
  const assurances = [
    'GLP-compliant facility with QA-audited reports',
    'OECD TG 442C (2023) prediction model, applied as published',
    'A named study director on every project',
    'Your data stays yours — no reuse, no reselling',
  ];
  return (
    <section id='service' style={{ padding: '64px 0', background: '#fff', borderTop: '1px solid #DCE6E2', borderBottom: '1px solid #DCE6E2' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='The service'
          title='From sample to sub-category in five steps'
          lede='One assay, one number, one defensible call. Here is exactly what happens between your sample arriving and the 1A/1B decision landing in your dossier.'
        />
        <div className='steps'>
          {steps.map((s) => (
            <div className='card' key={s.n} style={{ padding: 18 }}>
              <span
                style={{
                  display: 'inline-flex',
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#0B2B26',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                {s.n}
              </span>
              <h3 style={{ fontSize: 16.5, margin: '12px 0 6px' }}>{s.t}</h3>
              <p style={{ fontSize: 14.5, color: '#3B5A54' }}>{s.d}</p>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14, marginTop: 22 }}>
          {assurances.map((a) => (
            <div key={a} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15, color: '#2A4742' }}>
              <span style={{ color: '#0E7C6B', display: 'inline-flex', marginTop: 2 }}>
                <IconCheck />
              </span>
              {a}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive potency caller                                         */
/* ------------------------------------------------------------------ */

function PotencyTool() {
  const [logK, setLogK] = useState(-2.6);
  const call = callOf(logK);
  const k = kmaxOf(logK);
  const sci = fmtSci(k);
  const half = fmtHalfLife(k);
  const isA = call === '1A';
  const accent = isA ? '#B42318' : '#0E7C6B';
  const tint = isA ? '#FCE9E7' : '#E2F1EE';
  const tintText = isA ? '#8C1D13' : '#0A5D50';
  const pct = (v: number) => ((v - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;

  return (
    <section id='tool' style={{ padding: '64px 0' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='Interactive · Prediction model'
          title='See how the 1A/1B call is made'
          lede='Drag the peptide-reactivity rate constant to see how the kinetic DPRA model maps a log kmax value onto a sub-category, a hazard label and a CLP concentration limit.'
        />
        <div className='split'>
          <div className='card'>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#0B2B26' }}>Load a worked example</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              {PRESETS.map((p) => (
                <button
                  key={p.item}
                  className={Math.abs(p.logKmax - logK) < 0.005 ? 'chip on' : 'chip'}
                  onClick={() => setLogK(p.logKmax)}
                  title={`${p.sector} · log kmax ${fmtLog(p.logKmax)}`}
                >
                  {p.item}
                </button>
              ))}
            </div>

            <label
              htmlFor='logk-slider'
              style={{ display: 'block', marginTop: 24, fontWeight: 600, fontSize: 15, color: '#0B2B26' }}
            >
              log kmax — cysteine peptide reactivity rate constant
            </label>
            <div style={{ fontSize: 34, fontWeight: 800, color: '#0B2B26', marginTop: 4 }}>{fmtLog(logK)}</div>

            <div style={{ position: 'relative', height: 48, marginTop: 10 }}>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 24,
                  height: 10,
                  borderRadius: 6,
                  background: `linear-gradient(90deg, #0E7C6B 0%, #0E7C6B ${pct(THRESHOLD)}%, #B42318 ${pct(THRESHOLD)}%, #B42318 100%)`,
                  opacity: 0.9,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: `${pct(THRESHOLD)}%`,
                  top: 16,
                  width: 2,
                  height: 26,
                  background: '#0B2B26',
                  transform: 'translateX(-1px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: `${pct(THRESHOLD)}%`,
                  top: 0,
                  transform: 'translateX(-50%)',
                  fontSize: 11.5,
                  color: '#0B2B26',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                boundary −2.99
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: `${pct(logK)}%`,
                  top: 19,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: '#fff',
                  border: `3px solid ${accent}`,
                  transform: 'translateX(-50%)',
                  boxShadow: '0 1px 4px rgba(11,43,38,0.25)',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#54706A' }}>
              <span>1B · moderate reactivity</span>
              <span>1A · strong reactivity</span>
            </div>

            <input
              id='logk-slider'
              type='range'
              min={SCALE_MIN}
              max={SCALE_MAX}
              step={0.01}
              value={logK}
              onChange={(e) => setLogK(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#0E7C6B', marginTop: 12 }}
            />
            <p style={{ fontSize: 14, color: '#54706A', marginTop: 10 }}>
              Decision boundary: log kmax = −2.99. At or above the boundary the model calls sub-category 1A; below it,
              1B.
            </p>
          </div>

          <div className='card' style={{ borderTop: `4px solid ${accent}` }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <GhsPictogram size={64} />
              <div>
                <div style={{ fontSize: 13, color: '#54706A', fontWeight: 600 }}>Predicted sub-category</div>
                <div style={{ fontSize: 46, fontWeight: 800, lineHeight: 1.05, color: accent }}>{call}</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: accent }}>
                  {isA ? 'Strong sensitiser' : 'Moderate sensitiser'}
                </div>
              </div>
            </div>
            <dl style={{ margin: '18px 0 0' }}>
              <div className='kv'>
                <dt>log kmax</dt>
                <dd>{fmtLog(logK)}</dd>
              </div>
              <div className='kv'>
                <dt>kmax</dt>
                <dd>
                  {sci.mant} × 10<sup>{sci.exp < 0 ? `−${-sci.exp}` : sci.exp}</sup> h<sup>−1</sup>
                </dd>
              </div>
              <div className='kv'>
                <dt>Peptide depletion half-time</dt>
                <dd>{half}</dd>
              </div>
              <div className='kv'>
                <dt>Hazard statement</dt>
                <dd>H317 · Warning</dd>
              </div>
              <div className='kv'>
                <dt>CLP generic concentration limit</dt>
                <dd>{sclOf(call)}</dd>
              </div>
            </dl>
            <div style={{ marginTop: 16, background: tint, borderRadius: 12, padding: '12px 14px', fontSize: 14.5, color: tintText }}>
              {isA
                ? 'H317 must appear on mixtures containing ≥ 0.1% of this substance — check your customers’ formulations and safety data sheets.'
                : 'H317 is triggered in mixtures at ≥ 1.0% of this substance — most downstream formulations stay below the limit.'}
            </div>
            <p style={{ fontSize: 13.5, color: '#54706A', marginTop: 14 }}>
              Indicative output of the published prediction model. Regulatory use requires the full GLP study with TG
              442C acceptance criteria.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Results log                                                         */
/* ------------------------------------------------------------------ */

function ResultsSection() {
  const [filter, setFilter] = useState<'all' | Call>('all');
  const rows = STUDIES.filter((s) => filter === 'all' || s.call === filter);
  return (
    <section id='results' style={{ padding: '64px 0', background: '#fff', borderTop: '1px solid #DCE6E2', borderBottom: '1px solid #DCE6E2' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='Delivery record'
          title='What a results pack looks like'
          lede='Every call ships with the kinetic fit, the acceptance criteria and the concentration-limit mapping your regulatory team needs. Filter the mock delivery log below.'
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {(['all', '1A', '1B'] as const).map((f) => (
            <button
              key={f}
              className={filter === f ? 'chip on' : 'chip'}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
            >
              {f === 'all'
                ? `All studies (${STUDIES.length})`
                : `Sub-category ${f} (${STUDIES.filter((s) => s.call === f).length})`}
            </button>
          ))}
        </div>
        <div className='card' style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className='data' style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th>Study</th>
                  <th>Test item</th>
                  <th>Sector</th>
                  <th>log kmax</th>
                  <th>kmax (h<sup>−1</sup>)</th>
                  <th>Sub-category</th>
                  <th>Turnaround</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const sci = fmtSci(kmaxOf(s.logKmax));
                  return (
                    <tr key={s.id}>
                      <td style={{ whiteSpace: 'nowrap', color: '#54706A' }}>{s.id}</td>
                      <td style={{ fontWeight: 600, color: '#0B2B26' }}>{s.item}</td>
                      <td>{s.sector}</td>
                      <td>{fmtLog(s.logKmax)}</td>
                      <td>
                        {sci.mant} × 10<sup>{sci.exp < 0 ? `−${-sci.exp}` : sci.exp}</sup>
                      </td>
                      <td>
                        <span className={s.call === '1A' ? 'badge badge-1a' : 'badge badge-1b'}>{s.call}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {s.tier} · {s.days} wd
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <p style={{ fontSize: 14, color: '#54706A', marginTop: 12 }}>
          Mock delivery log for demonstration. wd = working days.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Quote builder                                                       */
/* ------------------------------------------------------------------ */

function QuoteBuilder({ onQuote }: { onQuote: (msg: string) => void }) {
  const [count, setCount] = useState(3);
  const [tierId, setTierId] = useState('standard');
  const [addons, setAddons] = useState<string[]>(['memo']);

  const tier = TIERS.find((t) => t.id === tierId) ?? TIERS[0];
  const disc = count <= 2 ? 0 : count <= 5 ? 0.1 : count <= 10 ? 0.18 : 0.25;
  const per = BASE_PRICE * (1 - disc);
  const base = per * count;
  const surcharge = base * (tier.mult - 1);
  const chosen = ADDONS.filter((a) => addons.includes(a.id));
  const addonTotal = chosen.reduce((s, a) => s + a.price, 0);
  const total = base + surcharge + addonTotal;

  const toggleAddon = (id: string) =>
    setAddons((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  const request = () => {
    const addonText = chosen.length ? ` Add-ons: ${chosen.map((a) => a.label).join('; ')}.` : '';
    onQuote(
      `We need 1A/1B sub-category calls for ${count} substance${count > 1 ? 's' : ''}, ${tier.label} turnaround (${tier.detail}).${addonText} Indicative estimate from your prototype: ${eur(total)}.`
    );
  };

  return (
    <section id='quote' style={{ padding: '64px 0' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='Scope & pricing'
          title='Build an indicative quote'
          lede='Pick how many already-classified sensitisers need calling, choose a turnaround tier, and add the regulatory extras your dossier needs.'
        />
        <div className='split'>
          <div className='card'>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700, color: '#0B2B26', fontSize: 16 }}>Substances needing a call</div>
                <div style={{ fontSize: 14, color: '#54706A' }}>Volume discounts from 3 substances</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button className='chip' aria-label='Remove one substance' onClick={() => setCount((c) => Math.max(1, c - 1))} disabled={count <= 1}>
                  −
                </button>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#0B2B26', minWidth: 28, textAlign: 'center' }}>{count}</span>
                <button className='chip' aria-label='Add one substance' onClick={() => setCount((c) => Math.min(24, c + 1))} disabled={count >= 24}>
                  +
                </button>
              </div>
            </div>

            <fieldset style={{ border: 'none', padding: 0, margin: '24px 0 0' }}>
              <legend style={{ fontWeight: 700, color: '#0B2B26', fontSize: 16, padding: 0 }}>Turnaround tier</legend>
              <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                {TIERS.map((t) => (
                  <label
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      border: `1px solid ${tierId === t.id ? '#0E7C6B' : '#DCE6E2'}`,
                      borderRadius: 10,
                      background: tierId === t.id ? '#E7F2EF' : '#fff',
                      cursor: 'pointer',
                      fontSize: 15,
                    }}
                  >
                    <input type='radio' name='tier' value={t.id} checked={tierId === t.id} onChange={() => setTierId(t.id)} />
                    <span style={{ fontWeight: 600, color: '#0B2B26' }}>{t.label}</span>
                    <span style={{ color: '#54706A' }}>{t.detail}</span>
                    {t.mult > 1 && (
                      <span style={{ marginLeft: 'auto', fontWeight: 700, color: '#0A5D50' }}>×{t.mult}</span>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset style={{ border: 'none', padding: 0, margin: '24px 0 0' }}>
              <legend style={{ fontWeight: 700, color: '#0B2B26', fontSize: 16, padding: 0 }}>Add-ons</legend>
              <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                {ADDONS.map((a) => (
                  <label key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 15, cursor: 'pointer' }}>
                    <input type='checkbox' checked={addons.includes(a.id)} onChange={() => toggleAddon(a.id)} style={{ marginTop: 4 }} />
                    <span>
                      {a.label} <span style={{ color: '#54706A' }}>+{eur(a.price)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className='card' style={{ display: 'flex', flexDirection: 'column', background: '#0B2B26', borderColor: '#0B2B26', color: '#E8F1EF' }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#8FD0C4' }}>
              Indicative estimate
            </div>
            <dl style={{ margin: '18px 0 0', flex: 1 }}>
              <div className='kv kv-dark'>
                <dt>{count} × kDPRA sub-category call</dt>
                <dd>{eur(per)} each</dd>
              </div>
              {disc > 0 && (
                <div className='kv kv-dark'>
                  <dt>Volume discount</dt>
                  <dd>−{Math.round(disc * 100)}%</dd>
                </div>
              )}
              {surcharge > 0 && (
                <div className='kv kv-dark'>
                  <dt>{tier.label} turnaround</dt>
                  <dd>+{eur(surcharge)}</dd>
                </div>
              )}
              {chosen.map((a) => (
                <div className='kv kv-dark' key={a.id}>
                  <dt>{a.label}</dt>
                  <dd>+{eur(a.price)}</dd>
                </div>
              ))}
            </dl>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 12,
                borderTop: '1px solid rgba(255,255,255,0.2)',
                paddingTop: 14,
                marginTop: 8,
              }}
            >
              <span style={{ fontSize: 15, fontWeight: 600 }}>Total</span>
              <span style={{ fontSize: 30, fontWeight: 800, color: '#fff' }}>{eur(total)}</span>
            </div>
            <button className='btn btn-primary' onClick={request} style={{ marginTop: 16, width: '100%' }}>
              Request this quote
            </button>
            <p style={{ fontSize: 13.5, color: '#9DBBB4', marginTop: 12 }}>
              Estimate only. The firm quote follows a free solubility and feasibility check on your samples.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

function ContactSection({ prefill }: { prefill: string }) {
  const [form, setForm] = useState({ name: '', company: '', email: '', message: '' });
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (prefill) setForm((f) => ({ ...f, message: prefill }));
  }, [prefill]);

  const update =
    (key: 'name' | 'company' | 'email' | 'message') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <section id='contact' style={{ padding: '64px 0', background: '#fff', borderTop: '1px solid #DCE6E2' }}>
      <div className='wrap'>
        <SectionHead
          eyebrow='Get started'
          title='Book your scoping call'
          lede='Tell us what already carries a Cat 1 classification and when you need the sub-category call. A study director replies within one working day.'
        />
        <div className='split'>
          <div className='card'>
            {sent ? (
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <span style={{ color: '#0E7C6B', display: 'inline-flex' }}>
                  <IconCheck />
                </span>
                <div>
                  <h3 style={{ fontSize: 20 }}>Request captured</h3>
                  <p style={{ marginTop: 8, fontSize: 15.5, color: '#3B5A54' }}>
                    This prototype does not transmit data. In the live service, your request goes straight to a study
                    director, who replies within one working day with a feasibility slot and a firm quote.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                  <div className='field'>
                    <label htmlFor='f-name'>Name</label>
                    <input id='f-name' required value={form.name} onChange={update('name')} placeholder='Dr. Elena Marsh' />
                  </div>
                  <div className='field'>
                    <label htmlFor='f-company'>Company</label>
                    <input id='f-company' required value={form.company} onChange={update('company')} placeholder='Regulatory affairs, agriscience' />
                  </div>
                </div>
                <div className='field'>
                  <label htmlFor='f-email'>Work email</label>
                  <input id='f-email' type='email' required value={form.email} onChange={update('email')} placeholder='elena.marsh@company.com' />
                </div>
                <div className='field'>
                  <label htmlFor='f-msg'>What needs a sub-category call?</label>
                  <textarea
                    id='f-msg'
                    required
                    rows={5}
                    value={form.message}
                    onChange={update('message')}
                    placeholder='Substance, current classification, and the deadline driving it…'
                  />
                </div>
                <button type='submit' className='btn btn-primary' data-cta='contact-submit'>
                  Send request to a study director
                </button>
                <p style={{ fontSize: 13.5, color: '#54706A' }}>Prototype only — nothing is sent or stored.</p>
              </form>
            )}
          </div>
          <div className='card' style={{ background: '#F0F6F4' }}>
            <h3 style={{ fontSize: 19 }}>What happens next</h3>
            <ol style={{ margin: '16px 0 0', paddingLeft: 20, display: 'grid', gap: 12, fontSize: 15.5, color: '#2A4742' }}>
              <li>
                <strong>Free feasibility check</strong> — solubility and stability on your samples, results within 48
                hours.
              </li>
              <li>
                <strong>Slot confirmed</strong> — your substances enter the next kDPRA run in the tier you chose.
              </li>
              <li>
                <strong>Call delivered</strong> — 1A/1B call, kinetic fit, acceptance criteria and the CLP limit
                mapping.
              </li>
            </ol>
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #DCE6E2', fontSize: 14.5, color: '#54706A' }}>
              Typical clients: regulatory affairs and product safety teams in crop protection, fragrance houses and
              specialty chemicals.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

function Footer() {
  return (
    <footer style={{ borderTop: '1px solid #DCE6E2', background: '#fff' }}>
      <div
        className='wrap'
        style={{
          padding: '28px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 14,
          color: '#54706A',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo />
          <span>kDPRA Sub-Category Service — interactive prototype</span>
        </div>
        <span>All study data is illustrative mock data, not real test items or results.</span>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const css = `
:root { --ink:#0B2B26; --body:#2A4742; --muted:#54706A; --line:#DCE6E2; --teal:#0E7C6B; --teal-dark:#0A5D50; --red:#B42318; --bg:#F4F7F6; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin:0; background:var(--bg); color:var(--body); font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; font-size:16px; line-height:1.6; -webkit-font-smoothing:antialiased; }
h1,h2,h3 { color:var(--ink); line-height:1.18; margin:0; font-weight:700; letter-spacing:-0.015em; }
p { margin:0; }
a { color:var(--teal-dark); }
.wrap { max-width:1100px; margin:0 auto; padding-left:20px; padding-right:20px; }
section { scroll-margin-top:86px; }
.eyebrow { font-size:12.5px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:var(--teal); }
.card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:22px; }
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; font:inherit; font-weight:600; font-size:16px; border-radius:10px; padding:12px 20px; cursor:pointer; border:1px solid transparent; text-decoration:none; transition:background .15s ease, border-color .15s ease; }
.btn-primary { background:var(--teal); color:#fff; }
.btn-primary:hover { background:var(--teal-dark); }
.btn-ghost { background:transparent; color:var(--teal-dark); border-color:var(--teal); }
.btn-ghost:hover { background:#E7F2EF; }
.btn-sm { padding:8px 14px; font-size:14.5px; border-radius:9px; }
.chip { font:inherit; font-size:13.5px; font-weight:600; padding:7px 12px; border-radius:999px; border:1px solid var(--line); background:#fff; color:var(--body); cursor:pointer; transition:all .15s ease; }
.chip:hover { border-color:var(--teal); color:var(--teal-dark); }
.chip.on { background:var(--teal); border-color:var(--teal); color:#fff; }
.chip:disabled { opacity:.45; cursor:default; }
.nav-links a { font-size:15px; font-weight:600; color:var(--body); text-decoration:none; }
.nav-links a:hover { color:var(--teal-dark); }
.hero-grid { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(300px,0.9fr); gap:44px; align-items:center; }
.split { display:grid; grid-template-columns:minmax(0,1fr) minmax(300px,1fr); gap:24px; align-items:stretch; }
.cards-3 { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:18px; }
.steps { display:grid; grid-template-columns:repeat(auto-fit,minmax(185px,1fr)); gap:14px; }
.kv { display:flex; justify-content:space-between; gap:16px; padding:9px 0; border-bottom:1px dashed var(--line); font-size:15px; }
.kv:last-of-type { border-bottom:none; }
.kv dt { color:var(--muted); }
.kv dd { margin:0; font-weight:600; color:var(--ink); text-align:right; }
.kv-dark { border-bottom-color:rgba(255,255,255,0.16); }
.kv-dark dt { color:#9DBBB4; }
.kv-dark dd { color:#F2F8F6; }
table.data { width:100%; border-collapse:collapse; font-size:15px; }
table.data th { text-align:left; font-size:12.5px; letter-spacing:0.06em; text-transform:uppercase; color:var(--muted); padding:12px; border-bottom:2px solid var(--line); white-space:nowrap; }
table.data td { padding:12px; border-bottom:1px solid var(--line); vertical-align:top; }
table.data tr:last-child td { border-bottom:none; }
.badge { display:inline-block; font-size:13px; font-weight:700; padding:3px 10px; border-radius:999px; }
.badge-1a { background:#FCE9E7; color:var(--red); }
.badge-1b { background:#E2F1EE; color:var(--teal-dark); }
.field { display:flex; flex-direction:column; gap:6px; }
.field label { font-size:14px; font-weight:600; color:var(--ink); }
.field input, .field textarea { font:inherit; font-size:15.5px; padding:10px 12px; border:1px solid var(--line); border-radius:9px; background:#fff; color:var(--body); width:100%; }
.field input:focus, .field textarea:focus { outline:2px solid var(--teal); outline-offset:1px; border-color:var(--teal); }
@media (max-width:920px) { .hero-grid, .split { grid-template-columns:1fr; } }
@media (max-width:719px) { .nav-links { display:none; } }
`;

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

export default function App() {
  const [prefill, setPrefill] = useState('');

  const goContact = () => {
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <style>{css}</style>
      <Header />
      <main>
        <Hero onCta={goContact} />
        <ProblemSection />
        <HowItWorks />
        <PotencyTool />
        <ResultsSection />
        <QuoteBuilder
          onQuote={(msg) => {
            setPrefill(msg);
            goContact();
          }}
        />
        <ContactSection prefill={prefill} />
      </main>
      <Footer />
    </>
  );
}
