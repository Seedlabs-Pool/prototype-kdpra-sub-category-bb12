import React, { useState } from "react";

/* ================= domain constants & mock data ================= */

const THRESHOLD = -2.99; // OECD TG 442C kDPRA prediction model: log kmax >= -2.99 -> 1A
const BASE_PRICE = 3850;

type Call = "1A" | "1B";

interface Timepoint {
  t: number;
  d: number;
}

interface Sample {
  id: string;
  name: string;
  sector: string;
  logKmax: number;
  days: number;
  series: Timepoint[];
  note: string;
}

const SAMPLES: Sample[] = [
  {
    id: "afc-092",
    name: "AFC-092 · allyl cyclohexylpropionate",
    sector: "Fragrance & flavours",
    logKmax: -3.58,
    days: 12,
    series: [
      { t: 5, d: 6 },
      { t: 15, d: 11 },
      { t: 30, d: 16 },
      { t: 60, d: 23 },
      { t: 120, d: 31 },
    ],
    note: "Slow-reacting ester. The 1B call supports a 1.0% concentration limit for the finished fragrance oil instead of the conservative 0.1% default applied when no sub-category is on file.",
  },
  {
    id: "trz-214",
    name: "TRZ-214 · triazole intermediate",
    sector: "Crop protection",
    logKmax: -2.71,
    days: 15,
    series: [
      { t: 5, d: 34 },
      { t: 15, d: 52 },
      { t: 30, d: 66 },
      { t: 60, d: 81 },
      { t: 120, d: 92 },
    ],
    note: "Rapid cysteine adduction consistent with 1A. The 0.1% limit now applies across the whole formulation set, so the client re-baselined mixture labels in the same notification cycle.",
  },
  {
    id: "mit-14",
    name: "MIT-14 · methylisothiazolinone preservative",
    sector: "Specialty chemicals",
    logKmax: -2.12,
    days: 7,
    series: [
      { t: 5, d: 58 },
      { t: 15, d: 76 },
      { t: 30, d: 86 },
      { t: 60, d: 94 },
      { t: 120, d: 98 },
    ],
    note: "Near-complete depletion inside the first timepoint window. Reported as 1A with the full kinetic table included so the reviewing authority can re-derive the fit independently.",
  },
  {
    id: "lim-ox",
    name: "LIM-OX · oxidised d-limonene fraction",
    sector: "Fragrance & flavours",
    logKmax: -3.05,
    days: 9,
    series: [
      { t: 5, d: 12 },
      { t: 15, d: 21 },
      { t: 30, d: 30 },
      { t: 60, d: 41 },
      { t: 120, d: 55 },
    ],
    note: "Only 0.06 log units below the threshold. The confirmatory duplicate ran automatically at no extra cost and the combined fit was reported with an explicit borderline uncertainty statement.",
  },
  {
    id: "epx-3",
    name: "EPX-3 · C12 glycidyl ether diluent",
    sector: "Dyes & coatings",
    logKmax: -2.88,
    days: 11,
    series: [
      { t: 5, d: 27 },
      { t: 15, d: 44 },
      { t: 30, d: 58 },
      { t: 60, d: 74 },
      { t: 120, d: 88 },
    ],
    note: "Epoxide chemistry reacts quickly with the cysteine thiol; the call landed just inside 1A and set the 0.1% limit for the client's industrial coating line.",
  },
  {
    id: "blu-19",
    name: "BLU-19 · reactive dye precursor",
    sector: "Dyes & coatings",
    logKmax: -3.94,
    days: 13,
    series: [
      { t: 5, d: 4 },
      { t: 15, d: 7 },
      { t: 30, d: 10 },
      { t: 60, d: 15 },
      { t: 120, d: 21 },
    ],
    note: "Low but measurable reactivity. A clean 1B with a wide margin to the threshold, letting the client keep the mixture label at the 1.0% limit without further testing.",
  },
];

const SECTORS = [
  "All sectors",
  "Crop protection",
  "Fragrance & flavours",
  "Specialty chemicals",
  "Dyes & coatings",
];

const PROBLEMS = [
  {
    icon: "target" as const,
    title: "The sub-category drives the label",
    text: "Under CLP, Skin Sens. 1A carries a 0.1% generic concentration limit versus 1.0% for 1B. Without a call on file, formulators default to the conservative 0.1% and over-label mixtures across the entire portfolio.",
  },
  {
    icon: "leaf" as const,
    title: "No animals, no waiting",
    text: "The local lymph node assay takes weeks and uses mice. The kinetic DPRA is in chemico: a synthetic cysteine peptide, HPLC quantification and a kinetic fit — OECD-adopted and accepted in CLP dossiers.",
  },
  {
    icon: "doc" as const,
    title: "One number, many dossiers",
    text: "The same log kmax feeds CLP notifications, REACH registrations and GHS-aligned safety data sheets in every market. One study closes the sub-category question globally.",
  },
];

const STEPS = [
  {
    day: "Day 0",
    title: "Scoping & pre-screen",
    text: "We confirm solubility in the assay medium, lock the test concentration and check for co-elution with the cysteine peak before anything is committed.",
  },
  {
    day: "Days 1–3",
    title: "Kinetic run",
    text: "Your test item is incubated with cysteine peptide and quenched at five timepoints; residual peptide is quantified by HPLC-UV in triplicate.",
  },
  {
    day: "Day 3",
    title: "Kinetic fit",
    text: "Depletion curves are fitted and kmax derived, with TG 442C acceptance criteria — calibration, reference controls, CV limits — verified run by run.",
  },
  {
    day: "Day 4",
    title: "The call",
    text: "log kmax is compared with the −2.99 threshold. Borderline results (±0.1 log units) trigger a confirmatory duplicate at no extra cost.",
  },
  {
    day: "Day 5",
    title: "Report pack",
    text: "GLP report, CLP label lines, the concentration-limit table and an IUCLID-ready summary your regulatory team can paste straight into the dossier.",
  },
];

const TURNAROUND = {
  standard: { label: "Standard", days: "15 working days", mult: 1 },
  expedited: { label: "Expedited", days: "7 working days", mult: 1.4 },
  priority: { label: "Priority", days: "3 working days", mult: 1.9 },
} as const;
type SpeedKey = keyof typeof TURNAROUND;

const ADDONS = [
  {
    id: "glp",
    label: "GLP report pack",
    price: 450,
    desc: "Full GLP-compliant report with raw chromatograms and audit trail.",
  },
  {
    id: "iuclid",
    label: "IUCLID / CLP dossier section",
    price: 600,
    desc: "Pre-formatted endpoint record and label lines ready to upload.",
  },
  {
    id: "expert",
    label: "Signed expert statement",
    price: 750,
    desc: "Toxicologist-signed rationale for authority queries and audits.",
  },
];

const FAQS = [
  {
    q: "We already classify the substance as Cat 1 — why do we need kDPRA?",
    a: "Because the sub-category, not the category, sets the rules downstream. Under CLP, Skin Sens. 1A carries a 0.1% generic concentration limit versus 1.0% for 1B, so the call decides whether your mixtures carry H317 at trace levels. Agrochemical and fragrance dossiers increasingly request the sub-category explicitly.",
  },
  {
    q: "Is the kDPRA accepted by regulators?",
    a: "The kinetic DPRA was added to OECD Test Guideline 442C in 2023 and is the standard in chemico follow-up for sub-categorisation of already-classified sensitisers. We deliver GLP-compliant reports formatted for CLP notifications and REACH submissions, with the raw kinetics included so reviewers can re-derive the call themselves.",
  },
  {
    q: "What happens if the result is borderline?",
    a: "Within ±0.1 log units of the −2.99 threshold we automatically run a confirmatory duplicate and report the combined fit with an explicit uncertainty statement — at no extra cost. You will never receive a bare number with no context.",
  },
  {
    q: "How much sample do you need, and in what form?",
    a: "Two grams is enough. We pre-screen solubility in the assay medium and flag co-elution with the cysteine peak before the run starts. If the item is not workable we tell you on day zero, not day five.",
  },
  {
    q: "Can you batch a portfolio of substances?",
    a: "Yes — multi-substance programmes run on a shared plate layout with common reference controls, which is where the volume discounts come from. Send the list and we return a staggered schedule with per-substance delivery dates.",
  },
];

/* ================= helpers ================= */

function callFor(logKmax: number): Call {
  return logKmax >= THRESHOLD ? "1A" : "1B";
}

function sclFor(call: Call): string {
  return call === "1A" ? "0.1%" : "1.0%";
}

function sciParts(log10Value: number): { a: string; b: number } {
  const b = Math.floor(log10Value);
  const a = Math.pow(10, log10Value - b);
  return { a: a.toFixed(2), b };
}

function euro(n: number): string {
  return "€" + Math.round(n).toLocaleString("en-US");
}

/* ================= icons & marks ================= */

type IconName =
  | "beaker"
  | "check"
  | "clock"
  | "doc"
  | "arrow"
  | "chevron"
  | "leaf"
  | "target"
  | "shield"
  | "plus"
  | "minus";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
  };
  switch (name) {
    case "check":
      return (
        <svg {...common}>
          <path d="M4 12.5l5 5L20 6.5" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      );
    case "beaker":
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v5.2L4.9 17.4a2 2 0 0 0 1.8 3.1h10.6a2 2 0 0 0 1.8-3.1L14 8.2V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case "doc":
      return (
        <svg {...common}>
          <path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
          <path d="M14 3v4h4" />
          <path d="M9.5 12h5M9.5 15.5h5" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...common}>
          <path d="M4 12h15" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...common}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      );
    case "leaf":
      return (
        <svg {...common}>
          <path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14z" />
          <path d="M5 19c3.5-6 7.5-10 14-14" />
        </svg>
      );
    case "target":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3l7 3v6c0 4.8-3.4 7.8-7 9-3.6-1.2-7-4.2-7-9V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "minus":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
        </svg>
      );
    default:
      return null;
  }
}

function LogoMark() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 48 48"
      role="img"
      aria-label="kDPRA logo: a hexagon containing a peptide bond motif"
    >
      <polygon
        points="24,3 43,14 43,34 24,45 5,34 5,14"
        fill="none"
        stroke="#0E7C6B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="16.5" cy="24" r="3.6" fill="#0E7C6B" />
      <circle cx="31.5" cy="24" r="3.6" fill="#B45309" />
      <line x1="20.4" y1="24" x2="27.6" y2="24" stroke="#0F1F1B" strokeWidth="2.6" />
    </svg>
  );
}

function Ghs07({ size = 62, label }: { size?: number; label: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label}>
      <polygon
        points="50,4 96,50 50,96 4,50"
        fill="#FFFFFF"
        stroke="#C8102E"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect x="45.5" y="24" width="9" height="36" rx="4" fill="#101010" />
      <circle cx="50" cy="73" r="5.5" fill="#101010" />
    </svg>
  );
}

/* ================= shared UI pieces ================= */

function ResultCard({ sample }: { sample: Sample }) {
  const call = callFor(sample.logKmax);
  const { a, b } = sciParts(sample.logKmax);
  return (
    <div className="card result-card">
      <div className="rc-head">
        <div>
          <p className="rc-label">Result card</p>
          <h3 className="rc-name">{sample.name}</h3>
          <p className="rc-sector">{sample.sector}</p>
        </div>
        <span className={"badge " + (call === "1A" ? "badge-1a" : "badge-1b")}>
          Skin Sens. {call}
        </span>
      </div>
      <div className="rc-metrics">
        <div className="rc-metric">
          <span className="rc-m-label">
            log k<sub>max</sub>
          </span>
          <span className="rc-m-value">{sample.logKmax.toFixed(2)}</span>
        </div>
        <div className="rc-metric">
          <span className="rc-m-label">
            k<sub>max</sub> (L·mol⁻¹·min⁻¹)
          </span>
          <span className="rc-m-value">
            {a}×10<sup>{b}</sup>
          </span>
        </div>
        <div className="rc-metric">
          <span className="rc-m-label">CLP generic SCL</span>
          <span className="rc-m-value">{sclFor(call)}</span>
        </div>
      </div>
      <div className="label-preview">
        <Ghs07 label="GHS07 exclamation-mark pictogram" />
        <div>
          <p className="lp-line lp-strong">Warning</p>
          <p className="lp-line">Skin Sens. {call}, H317</p>
          <p className="lp-line lp-muted">May cause allergic skin reaction</p>
        </div>
      </div>
    </div>
  );
}

function DepletionChart({ sample }: { sample: Sample }) {
  const W = 520;
  const H = 280;
  const pad = { l: 48, r: 18, t: 18, b: 46 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (t: number) => pad.l + (t / 120) * iw;
  const y = (d: number) => pad.t + ih - (d / 100) * ih;
  const pts: Timepoint[] = [{ t: 0, d: 0 }, ...sample.series];
  const path = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.d).toFixed(1)}`)
    .join(" ");
  const grid = [0, 25, 50, 75, 100];
  const ticks = [0, 30, 60, 90, 120];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Cysteine peptide depletion over time for ${sample.name}`}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      {grid.map((g) => (
        <g key={"g" + g}>
          <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="#E3EBE7" strokeWidth="1" />
          <text x={pad.l - 8} y={y(g) + 4} textAnchor="end" fontSize="12" fill="#54685F">
            {g}
          </text>
        </g>
      ))}
      {ticks.map((t) => (
        <g key={"t" + t}>
          <line x1={x(t)} x2={x(t)} y1={pad.t} y2={pad.t + ih} stroke="#EEF4F1" strokeWidth="1" />
          <text x={x(t)} y={H - pad.b + 20} textAnchor="middle" fontSize="12" fill="#54685F">
            {t}
          </text>
        </g>
      ))}
      <text x={pad.l + iw / 2} y={H - 8} textAnchor="middle" fontSize="12.5" fill="#54685F">
        Incubation time (minutes)
      </text>
      <text
        x={14}
        y={pad.t + ih / 2}
        textAnchor="middle"
        fontSize="12.5"
        fill="#54685F"
        transform={`rotate(-90 14 ${pad.t + ih / 2})`}
      >
        Peptide depletion (%)
      </text>
      <path d={path} fill="none" stroke="#0E7C6B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={"p" + i} cx={x(p.t)} cy={y(p.d)} r={4} fill="#FFFFFF" stroke="#0E7C6B" strokeWidth="2" />
      ))}
    </svg>
  );
}

/* ================= sections ================= */

function Header() {
  return (
    <header className="site-head">
      <div className="wrap head-inner">
        <a href="#top" className="brand" aria-label="kDPRA Sub-Category Service — back to top">
          <LogoMark />
          <span className="brand-text">
            <span className="brand-name">kDPRA Sub-Category Service</span>
            <span className="brand-tag">Kinetic DPRA · 1A/1B potency calls</span>
          </span>
        </a>
        <nav className="head-nav" aria-label="Sections">
          <a href="#service">Why it matters</a>
          <a href="#simulator">Potency caller</a>
          <a href="#results">Results</a>
          <a href="#quote">Quote</a>
        </nav>
        <a className="btn btn-primary btn-sm" href="#contact">
          Book a scoping call
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">kDPRA Sub-Category Service · OECD TG 442C</p>
          <h1>Your substance is a sensitiser. Now settle 1A or 1B — in five working days.</h1>
          <p className="lede">
            We run the kinetic DPRA on your already-classified Cat 1 substances and turn a
            single log kmax value into a defensible potency call — with CLP label lines and
            concentration limits your regulatory team can file as-is.
          </p>
          <div className="hero-actions">
            <a href="#contact" className="btn btn-primary" data-cta="hero-primary-cta">
              Book a 20-minute scoping call <Icon name="arrow" size={18} />
            </a>
            <a href="#simulator" className="btn btn-ghost">
              Try the potency caller
            </a>
          </div>
          <ul className="chips">
            <li>
              <Icon name="beaker" size={16} /> In chemico — no animals
            </li>
            <li>
              <Icon name="doc" size={16} /> OECD TG 442C (2023)
            </li>
            <li>
              <Icon name="shield" size={16} /> GLP-compliant reports
            </li>
            <li>
              <Icon name="clock" size={16} /> 5 working days standard
            </li>
          </ul>
        </div>
        <div className="hero-visual">
          <ResultCard sample={SAMPLES[1]} />
          <p className="hero-caption">Example result card — triazole intermediate, delivered in 15 working days.</p>
        </div>
      </div>
    </section>
  );
}

function Problem() {
  return (
    <section id="service" className="alt">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">Why the sub-category matters</p>
          <h2>Cat 1 is only half the answer</h2>
          <p>
            The 1A/1B call decides concentration limits, label lines and dossier acceptability
            — and getting it no longer requires a single animal or a six-week wait.
          </p>
        </div>
        <div className="grid-3">
          {PROBLEMS.map((p) => (
            <article className="card" key={p.title}>
              <span className="icon-dot">
                <Icon name={p.icon} size={22} />
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Simulator() {
  const [logKmax, setLogKmax] = useState(-3.1);
  const call = callFor(logKmax);
  const dist = Math.abs(logKmax - THRESHOLD);
  const borderline = dist <= 0.1;
  const { a, b } = sciParts(logKmax);
  const min = -5;
  const max = -1;
  const span = max - min;
  const leftPct = Math.min(100, Math.max(0, ((logKmax - min) / span) * 100));
  const thrPct = ((THRESHOLD - min) / span) * 100;

  const presets = [
    { label: "Slow ester (−3.60)", value: -3.6 },
    { label: "Borderline (−3.02)", value: -3.02 },
    { label: "Rapid electrophile (−2.30)", value: -2.3 },
  ];

  return (
    <section id="simulator">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">Interactive</p>
          <h2>Potency caller — see how the call is made</h2>
          <p>
            Drag log kmax and watch the sub-category, label preview and concentration limit
            update. This is the same prediction model we apply to your data: log kmax at or
            above −2.99 is called 1A (strong); below it, 1B (moderate).
          </p>
        </div>
        <div className="sim-grid">
          <div className="card">
            <div className="field-row">
              <label htmlFor="logkmax" className="field-label">
                log k<sub>max</sub> of your substance
              </label>
              <output htmlFor="logkmax" className="mono-out">
                {logKmax.toFixed(2)}
              </output>
            </div>
            <input
              id="logkmax"
              type="range"
              min={-5}
              max={-1}
              step={0.01}
              value={logKmax}
              onChange={(e) => setLogKmax(parseFloat(e.target.value))}
              aria-valuetext={logKmax.toFixed(2) + " log units, sub-category " + call}
            />
            <div className="gauge">
              <div className="gauge-track">
                <div className="zone-1b" style={{ width: thrPct + "%" }} />
                <div className="zone-1a" style={{ width: 100 - thrPct + "%" }} />
              </div>
              <div className="gauge-thr" style={{ left: thrPct + "%" }} title="Threshold log kmax = −2.99" />
              <div className="gauge-pin" style={{ left: leftPct + "%" }} />
            </div>
            <div className="gauge-legend">
              <span className="legend-1b">1B · moderate</span>
              <span className="legend-thr">threshold −2.99</span>
              <span className="legend-1a">1A · strong</span>
            </div>
            <div className="gauge-scale">
              <span>−5.0</span>
              <span>−4.0</span>
              <span>−3.0</span>
              <span>−2.0</span>
              <span>−1.0</span>
            </div>
            <div className="presets">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="filter-btn"
                  aria-pressed={Math.abs(logKmax - p.value) < 0.005}
                  onClick={() => setLogKmax(p.value)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="fineprint">
              k<sub>max</sub> = {a}×10<sup>{b}</sup> L·mol⁻¹·min⁻¹ · distance from threshold: {dist.toFixed(2)} log units
            </p>
          </div>
          <div className="card sim-out">
            <div className="sim-out-head">
              <div>
                <p className="rc-label">Sub-category call</p>
                <p className="sim-call">Skin Sens. {call}</p>
                <p className="sim-sub">{call === "1A" ? "Strong sensitiser" : "Moderate sensitiser"}</p>
              </div>
              <span className={"badge " + (call === "1A" ? "badge-1a" : "badge-1b")}>{call}</span>
            </div>
            <div className="label-preview">
              <Ghs07 label="GHS07 exclamation-mark pictogram" size={56} />
              <div>
                <p className="lp-line lp-strong">Warning</p>
                <p className="lp-line">Skin Sens. {call}, H317</p>
                <p className="lp-line lp-muted">May cause allergic skin reaction</p>
              </div>
            </div>
            <div className="scl-box">
              <p className="scl-line">
                Generic concentration limit in mixtures: <strong>{sclFor(call)}</strong>
              </p>
              <p className="scl-note">
                {call === "1A"
                  ? "Mixtures containing ≥ 0.1% of the substance must carry H317 — the conservative default."
                  : "Mixtures only carry H317 at ≥ 1.0%, keeping low-level formulations unlabelled."}
              </p>
            </div>
            {borderline ? (
              <p className="borderline">
                <Icon name="clock" size={16} /> Borderline: within 0.1 log units of the threshold —
                we run the confirmatory duplicate automatically, at no extra cost.
              </p>
            ) : (
              <p className="clear">
                <Icon name="check" size={16} /> Clear call with {dist.toFixed(2)} log units of margin —
                reported with the full kinetic table for reviewer re-derivation.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Process() {
  return (
    <section id="process" className="alt">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">How it works</p>
          <h2>From sample to filed call in five working days</h2>
          <p>Every step is fixed-scope and scheduled, so your dossier date never depends on a queue.</p>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li className="step card" key={s.title}>
              <span className="step-num" aria-hidden="true">
                {i + 1}
              </span>
              <p className="day">{s.day}</p>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Results() {
  const [sector, setSector] = useState("All sectors");
  const [selectedId, setSelectedId] = useState(SAMPLES[1].id);
  const visible = sector === "All sectors" ? SAMPLES : SAMPLES.filter((s) => s.sector === sector);
  const current = visible.find((s) => s.id === selectedId) ?? visible[0];

  return (
    <section id="results">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">From the bench</p>
          <h2>Recent calls across client portfolios</h2>
          <p>
            Illustrative results from agrochemical, fragrance, specialty and coatings
            programmes. Select a substance to see the kinetics behind the call.
          </p>
        </div>
        <div className="filters" role="group" aria-label="Filter results by sector">
          {SECTORS.map((s) => (
            <button
              key={s}
              type="button"
              className="filter-btn"
              aria-pressed={sector === s}
              onClick={() => setSector(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="sample-grid">
          {visible.map((s) => {
            const call = callFor(s.logKmax);
            return (
              <button
                key={s.id}
                type="button"
                className="sample-btn"
                aria-pressed={current.id === s.id}
                onClick={() => setSelectedId(s.id)}
              >
                <span className="sample-top">
                  <span className="sample-name">{s.name}</span>
                  <span className={"badge " + (call === "1A" ? "badge-1a" : "badge-1b")}>{call}</span>
                </span>
                <span className="sample-meta">
                  {s.sector} · log k<sub>max</sub> {s.logKmax.toFixed(2)} · {s.days} WD
                </span>
                <span className="sample-hint">View kinetics</span>
              </button>
            );
          })}
        </div>
        {current && (
          <div className="detail">
            <div className="card">
              <h3 className="chart-title">Cysteine peptide depletion over time</h3>
              <DepletionChart sample={current} />
            </div>
            <div>
              <ResultCard sample={current} />
              <p className="detail-note">{current.note}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Quote() {
  const [count, setCount] = useState(3);
  const [speed, setSpeed] = useState<SpeedKey>("standard");
  const [addons, setAddons] = useState<string[]>([]);

  const subtotal = BASE_PRICE * count;
  const discRate = count >= 10 ? 0.18 : count >= 5 ? 0.1 : 0;
  const discAmount = subtotal * discRate;
  const afterDisc = subtotal - discAmount;
  const speedAmount = afterDisc * (TURNAROUND[speed].mult - 1);
  const addonTotal = ADDONS.filter((x) => addons.includes(x.id)).reduce((s, x) => s + x.price, 0);
  const total = afterDisc + speedAmount + addonTotal;

  const toggleAddon = (id: string) =>
    setAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <section id="quote" className="alt">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">Plan &amp; budget</p>
          <h2>Build an indicative quote</h2>
          <p>Volume discounts apply automatically from five substances. Formal quote follows within one working day.</p>
        </div>
        <div className="quote-grid">
          <div className="card">
            <div className="field-row">
              <span className="field-label" id="count-label">
                Substances in the batch
              </span>
              <div className="stepper" role="group" aria-labelledby="count-label">
                <button
                  type="button"
                  onClick={() => setCount((c) => Math.max(1, c - 1))}
                  disabled={count <= 1}
                  aria-label="Remove one substance"
                >
                  <Icon name="minus" size={18} />
                </button>
                <span className="count" aria-live="polite">
                  {count}
                </span>
                <button
                  type="button"
                  onClick={() => setCount((c) => Math.min(12, c + 1))}
                  disabled={count >= 12}
                  aria-label="Add one substance"
                >
                  <Icon name="plus" size={18} />
                </button>
              </div>
            </div>
            <fieldset className="fs">
              <legend>Turnaround</legend>
              {(Object.keys(TURNAROUND) as SpeedKey[]).map((k) => (
                <label className="option" key={k}>
                  <input
                    type="radio"
                    name="turnaround"
                    value={k}
                    checked={speed === k}
                    onChange={() => setSpeed(k)}
                  />
                  <span>
                    <strong>{TURNAROUND[k].label}</strong> — {TURNAROUND[k].days}
                    {TURNAROUND[k].mult > 1 ? ` (+${Math.round((TURNAROUND[k].mult - 1) * 100)}%)` : ""}
                  </span>
                </label>
              ))}
            </fieldset>
            <fieldset className="fs">
              <legend>Report add-ons</legend>
              {ADDONS.map((x) => (
                <label className="option" key={x.id}>
                  <input
                    type="checkbox"
                    checked={addons.includes(x.id)}
                    onChange={() => toggleAddon(x.id)}
                  />
                  <span>
                    <strong>{x.label}</strong> — {euro(x.price)}
                    <br />
                    <span className="option-desc">{x.desc}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </div>
          <div className="card summary">
            <h3 className="summary-title">Indicative estimate</h3>
            <div className="summary-row">
              <span>
                {count} substance{count > 1 ? "s" : ""} × {euro(BASE_PRICE)}
              </span>
              <span>{euro(subtotal)}</span>
            </div>
            {discRate > 0 && (
              <div className="summary-row disc">
                <span>Volume discount ({Math.round(discRate * 100)}%)</span>
                <span>−{euro(discAmount)}</span>
              </div>
            )}
            {speedAmount > 0 && (
              <div className="summary-row">
                <span>{TURNAROUND[speed].label} turnaround</span>
                <span>+{euro(speedAmount)}</span>
              </div>
            )}
            {ADDONS.filter((x) => addons.includes(x.id)).map((x) => (
              <div className="summary-row" key={x.id}>
                <span>{x.label}</span>
                <span>+{euro(x.price)}</span>
              </div>
            ))}
            <div className="total">
              <span>Total (excl. VAT)</span>
              <strong>{euro(total)}</strong>
            </div>
            <p className="per-sub">
              ≈ {euro(total / count)} per substance · {TURNAROUND[speed].days.toLowerCase()}
            </p>
            <a href="#contact" className="btn btn-primary btn-block" data-cta="quote-cta">
              Request a formal quote <Icon name="arrow" size={18} />
            </a>
            <p className="fineprint">Indicative only — no commitment. Formal quote within one working day.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">FAQ</p>
          <h2>Questions regulatory teams ask us</h2>
        </div>
        <div className="faq">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div className="faq-item" key={f.q}>
                <h3 className="faq-h">
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={isOpen}
                    aria-controls={"faq-a-" + i}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    {f.q}
                    <span className={isOpen ? "chev open" : "chev"}>
                      <Icon name="chevron" size={18} />
                    </span>
                  </button>
                </h3>
                <div id={"faq-a-" + i} className="faq-a" hidden={!isOpen}>
                  {f.a}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <section id="contact" className="alt">
      <div className="wrap">
        <div className="section-head">
          <p className="kicker">Get started</p>
          <h2>Book your scoping call</h2>
          <p>Send the substance list — or just the problem — and we will come back with a schedule.</p>
        </div>
        <div className="contact-grid">
          <div className="card">
            {sent ? (
              <div className="sent">
                <span className="icon-dot">
                  <Icon name="check" size={22} />
                </span>
                <h3>Request received</h3>
                <p>
                  We will reply within one working day with a scoping slot, a per-substance
                  schedule and an indicative quote.
                </p>
                <button type="button" className="btn btn-ghost" onClick={() => setSent(false)}>
                  Send another request
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="c-name">Name</label>
                    <input id="c-name" name="name" type="text" required autoComplete="name" />
                  </div>
                  <div className="field">
                    <label htmlFor="c-company">Company</label>
                    <input id="c-company" name="company" type="text" required autoComplete="organization" />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="c-email">Work email</label>
                  <input id="c-email" name="email" type="email" required autoComplete="email" />
                </div>
                <div className="field">
                  <label htmlFor="c-scope">Substances in scope</label>
                  <select id="c-scope" name="scope" defaultValue="3-5">
                    <option value="1-2">1–2 substances</option>
                    <option value="3-5">3–5 substances</option>
                    <option value="6-10">6–10 substances</option>
                    <option value="10+">More than 10 (portfolio programme)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="c-msg">What do you need the call for?</label>
                  <textarea
                    id="c-msg"
                    name="message"
                    rows={4}
                    placeholder="e.g. CLP notification for three fragrance ingredients already classified Cat 1; need 1A/1B before the Q3 dossier deadline."
                  />
                </div>
                <button type="submit" className="btn btn-primary" data-cta="contact-submit">
                  Send scoping request <Icon name="arrow" size={18} />
                </button>
              </form>
            )}
          </div>
          <aside className="card next-card">
            <h3>What happens next</h3>
            <ol className="next-list">
              <li>
                <strong>Within 1 working day</strong> — a reply with a scoping slot and any
                solubility questions answered up front.
              </li>
              <li>
                <strong>20-minute call</strong> — we review the substance list, deadlines and
                whether kDPRA is the right tool for each item.
              </li>
              <li>
                <strong>Formal quote &amp; schedule</strong> — fixed price, fixed dates, GLP
                report pack included in the plan you choose.
              </li>
            </ol>
            <div className="contact-meta">
              <p>
                <Icon name="doc" size={16} /> subcat@kdpra-lab.example
              </p>
              <p>
                <Icon name="clock" size={16} /> Mon–Fri, 08:00–18:00 CET
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="wrap foot-grid">
        <a href="#top" className="brand brand-foot" aria-label="kDPRA Sub-Category Service — back to top">
          <LogoMark />
          <span className="brand-text">
            <span className="brand-name">kDPRA Sub-Category Service</span>
            <span className="brand-tag">Kinetic DPRA · 1A/1B potency calls</span>
          </span>
        </a>
        <p className="foot-note">
          Prototype demonstration. Result data, prices and turnaround times shown are
          illustrative mock content and do not constitute a regulatory opinion or a binding
          offer. In chemico skin sensitisation potency testing to OECD Test Guideline 442C.
        </p>
      </div>
    </footer>
  );
}

/* ================= styles ================= */

const css = `
:root{
  --ink:#0F1F1B;
  --body:#2C3E38;
  --muted:#54685F;
  --teal:#0E7C6B;
  --teal-dark:#0A5A4E;
  --teal-soft:#E3F0EC;
  --amber:#B45309;
  --red:#B42318;
  --red-soft:#FCEBE9;
  --line:#DCE5E1;
  --bg:#F5F8F6;
  --card:#FFFFFF;
  --radius:16px;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
html,body,#root{margin:0}
body{
  font-family:"Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;
  color:var(--body);background:var(--bg);font-size:16px;line-height:1.55;
  -webkit-font-smoothing:antialiased;
}
.app{min-height:100vh;display:flex;flex-direction:column}
main{flex:1}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
section{padding:64px 0}
section[id]{scroll-margin-top:84px}
section.alt{background:var(--card);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
h1,h2,h3{color:var(--ink);letter-spacing:-0.01em}
h2{font-size:clamp(24px,3vw,32px);margin:10px 0 12px}
h3{margin:0 0 8px}
p{margin:0 0 10px}

/* header */
.site-head{position:sticky;top:0;z-index:30;background:rgba(255,255,255,0.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.head-inner{display:flex;align-items:center;gap:18px;flex-wrap:wrap;min-height:72px;padding-top:8px;padding-bottom:8px}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);margin-right:auto;min-width:0}
.brand-text{display:flex;flex-direction:column;line-height:1.25;min-width:0}
.brand-name{font-weight:700;font-size:17px;white-space:nowrap}
.brand-tag{font-size:13px;color:var(--muted);white-space:nowrap}
.head-nav{display:flex;gap:22px}
.head-nav a{color:var(--body);text-decoration:none;font-size:15px;font-weight:500}
.head-nav a:hover{color:var(--teal-dark);text-decoration:underline}
@media (max-width:880px){.head-nav{display:none}}
@media (max-width:430px){.brand-tag{display:none}.brand-name{font-size:15.5px}}

/* buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:999px;padding:13px 24px;font-size:16px;font-weight:600;border:1.5px solid transparent;cursor:pointer;text-decoration:none;transition:background .15s ease,color .15s ease,border-color .15s ease}
.btn-primary{background:var(--teal);color:#fff}
.btn-primary:hover{background:var(--teal-dark)}
.btn-ghost{background:transparent;color:var(--teal-dark);border-color:var(--teal)}
.btn-ghost:hover{background:var(--teal-soft)}
.btn-sm{padding:9px 16px;font-size:15px}
.btn-block{width:100%;margin-top:14px}
.btn:focus-visible,a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid var(--amber);outline-offset:2px}

/* hero */
.hero{padding:64px 0 72px;background:linear-gradient(180deg,#FFFFFF 0%,var(--bg) 100%)}
.hero-grid{display:grid;grid-template-columns:1.15fr 0.85fr;gap:48px;align-items:center}
@media (max-width:920px){.hero-grid{grid-template-columns:1fr;gap:32px}}
.eyebrow{color:var(--teal-dark);font-weight:700;font-size:13.5px;letter-spacing:0.1em;text-transform:uppercase;margin:0}
h1{font-size:clamp(30px,4.6vw,46px);line-height:1.08;margin:14px 0 16px;letter-spacing:-0.02em}
.lede{font-size:18px;max-width:58ch}
.hero-actions{display:flex;gap:14px;flex-wrap:wrap;margin:26px 0 22px}
.chips{display:flex;flex-wrap:wrap;gap:10px;list-style:none;padding:0;margin:0}
.chips li{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--body);background:#fff;border:1px solid var(--line);border-radius:999px;padding:7px 13px}
.chips svg{color:var(--teal)}
.hero-caption{font-size:13.5px;color:var(--muted);margin:10px 2px 0}

/* section heads */
.section-head{max-width:740px;margin-bottom:36px}
.kicker{color:var(--teal-dark);font-weight:700;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;margin:0}
.section-head p{font-size:17px;color:var(--muted)}

/* cards */
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:24px;box-shadow:0 1px 2px rgba(15,31,27,0.05)}
.grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.grid-3 .card p{font-size:15.5px}
.icon-dot{width:42px;height:42px;border-radius:12px;background:var(--teal-soft);color:var(--teal-dark);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px}

/* badges */
.badge{display:inline-flex;align-items:center;font-weight:700;border-radius:999px;padding:6px 12px;font-size:14px;white-space:nowrap}
.badge-1a{background:var(--red-soft);color:#8E1B12;border:1.5px solid #D8938B}
.badge-1b{background:var(--teal-soft);color:#08483E;border:1.5px solid #8FC7BB}

/* result card */
.result-card{padding:22px}
.rc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap}
.rc-label{font-size:12.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--amber);margin:0 0 4px}
.rc-name{font-size:18px;margin:0 0 2px}
.rc-sector{font-size:14px;color:var(--muted);margin:0}
.rc-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}
@media (max-width:420px){.rc-metrics{grid-template-columns:1fr 1fr}}
@media (max-width:360px){.rc-metrics{grid-template-columns:1fr}}
.rc-metric{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}
.rc-m-label{font-size:12.5px;color:var(--muted)}
.rc-m-value{font-size:19px;font-weight:700;color:var(--ink)}
.label-preview{display:flex;gap:16px;align-items:center;background:var(--bg);border:1px dashed #C6D4CE;border-radius:12px;padding:14px 16px}
.lp-line{margin:0;font-size:15px}
.lp-strong{font-weight:700;color:var(--ink)}
.lp-muted{color:var(--muted);font-size:14px}

/* simulator */
.sim-grid{display:grid;grid-template-columns:1.1fr 0.9fr;gap:24px;align-items:start}
@media (max-width:920px){.sim-grid{grid-template-columns:1fr}}
.field-row{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:10px}
.field-label{font-size:15.5px;font-weight:600;color:var(--ink)}
.mono-out{font-size:20px;font-weight:700;color:var(--teal-dark);font-variant-numeric:tabular-nums}
input[type="range"]{width:100%;accent-color:var(--teal);margin:6px 0 18px}
.gauge{position:relative;margin:6px 0}
.gauge-track{height:14px;border-radius:999px;overflow:hidden;display:flex}
.zone-1b{background:#8CC3B7;height:100%}
.zone-1a{background:#E8A9A2;height:100%}
.gauge-thr{position:absolute;top:-10px;bottom:-10px;width:0;border-left:2px dashed var(--amber);transform:translateX(-50%)}
.gauge-pin{position:absolute;top:-7px;width:4px;height:28px;background:var(--ink);border-radius:3px;transform:translateX(-50%);box-shadow:0 0 0 2px #fff}
.gauge-legend{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;font-weight:600;margin-top:8px}
.legend-1b{color:#08483E}
.legend-1a{color:#8E1B12}
.legend-thr{color:var(--amber);font-weight:500}
.gauge-scale{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted);margin-top:4px}
.presets{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 6px}
.fineprint{font-size:13.5px;color:var(--muted);margin:10px 0 0}
.sim-out-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:16px}
.sim-call{font-size:30px;font-weight:700;color:var(--ink);margin:0;line-height:1.15}
.sim-sub{font-size:15px;color:var(--muted);margin:2px 0 0}
.scl-box{background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-top:16px}
.scl-line{margin:0;font-size:15.5px}
.scl-note{margin:6px 0 0;font-size:14px;color:var(--muted)}
.borderline,.clear{display:flex;gap:8px;align-items:flex-start;font-size:14.5px;border-radius:12px;padding:12px 14px;margin-top:14px}
.borderline{background:#FDF1E3;color:#7A3A06;border:1px solid #F0D3B2}
.clear{background:var(--teal-soft);color:#08483E;border:1px solid #BFE0D8}
.borderline svg,.clear svg{flex-shrink:0;margin-top:2px}

/* process */
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px;list-style:none;padding:0;margin:0;counter-reset:step}
.step{position:relative}
.step-num{width:34px;height:34px;border-radius:50%;background:var(--ink);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:15px;margin-bottom:12px}
.step .day{font-size:12.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--amber);margin:0}
.step h3{font-size:17px;margin:6px 0 6px}
.step p{font-size:15px;margin:0}

/* results */
.filters{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:22px}
.filter-btn{border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 15px;font-size:14.5px;cursor:pointer;color:var(--body);font-weight:500;font-family:inherit}
.filter-btn:hover{border-color:var(--teal)}
.filter-btn[aria-pressed="true"]{background:var(--ink);color:#fff;border-color:var(--ink)}
.sample-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.sample-btn{font-family:inherit;text-align:left;cursor:pointer;border:1px solid var(--line);background:#fff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:8px;color:var(--body)}
.sample-btn:hover{border-color:var(--teal)}
.sample-btn[aria-pressed="true"]{border-color:var(--teal);box-shadow:0 0 0 2px rgba(14,124,107,0.2)}
.sample-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.sample-name{font-weight:600;color:var(--ink);font-size:15.5px}
.sample-meta{font-size:14px;color:var(--muted)}
.sample-hint{font-size:13.5px;color:var(--teal-dark);font-weight:600}
.detail{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px;align-items:start}
@media (max-width:920px){.detail{grid-template-columns:1fr}}
.chart-title{font-size:17px;margin:0 0 12px}
.detail-note{font-size:15px;color:var(--body);background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-top:16px}

/* quote */
.quote-grid{display:grid;grid-template-columns:1.05fr 0.95fr;gap:24px;align-items:start}
@media (max-width:920px){.quote-grid{grid-template-columns:1fr}}
.stepper{display:inline-flex;align-items:center;gap:14px}
.stepper button{width:40px;height:40px;border-radius:50%;border:1.5px solid var(--teal);background:#fff;color:var(--teal-dark);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-family:inherit}
.stepper button:hover:not(:disabled){background:var(--teal-soft)}
.stepper button:disabled{opacity:0.4;cursor:not-allowed}
.count{font-size:22px;font-weight:700;color:var(--ink);min-width:32px;text-align:center;font-variant-numeric:tabular-nums}
.fs{border:none;padding:0;margin:22px 0 0}
.fs legend{font-size:15.5px;font-weight:600;color:var(--ink);padding:0;margin-bottom:10px}
.option{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);border-radius:12px;margin-bottom:10px;cursor:pointer;background:#fff;font-size:15px}
.option:hover{border-color:var(--teal)}
.option input{margin-top:3px;accent-color:var(--teal);width:16px;height:16px;flex-shrink:0}
.option-desc{font-size:13.5px;color:var(--muted)}
.summary-title{font-size:18px;margin:0 0 14px}
.summary-row{display:flex;justify-content:space-between;gap:16px;font-size:15px;padding:7px 0;border-bottom:1px dashed var(--line)}
.summary-row.disc{color:#08483E}
.total{display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-top:2px solid var(--ink);margin-top:12px;padding-top:12px;font-size:16px;font-weight:600;color:var(--ink)}
.total strong{font-size:30px}
.per-sub{font-size:14.5px;color:var(--muted);margin:8px 0 0}

/* faq */
.faq{max-width:800px}
.faq-h{margin:0}
.faq-item{border:1px solid var(--line);border-radius:14px;background:#fff;margin-bottom:12px;overflow:hidden}
.faq-q{width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 18px;background:none;border:none;cursor:pointer;font-size:16.5px;font-weight:600;color:var(--ink);text-align:left;font-family:inherit}
.faq-q:hover{color:var(--teal-dark)}
.chev{display:inline-flex;transition:transform 0.2s ease;color:var(--teal-dark);flex-shrink:0}
.chev.open{transform:rotate(180deg)}
.faq-a{padding:0 18px 16px;font-size:15.5px;color:var(--body)}

/* contact */
.contact-grid{display:grid;grid-template-columns:1fr 0.8fr;gap:28px;align-items:start}
@media (max-width:920px){.contact-grid{grid-template-columns:1fr}}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
@media (max-width:560px){.form-grid{grid-template-columns:1fr}}
.field{display:flex;flex-direction:column;gap:6px;margin-bottom:16px}
.field label{font-size:14.5px;font-weight:600;color:var(--ink)}
.field input,.field select,.field textarea{border:1px solid var(--line);border-radius:10px;padding:11px 13px;font-size:15.5px;font-family:inherit;background:#fff;color:var(--body);width:100%}
.field textarea{resize:vertical}
.sent{text-align:center;padding:12px 4px}
.sent h3{font-size:22px;margin:6px 0 10px}
.sent p{font-size:15.5px;max-width:44ch;margin:0 auto 18px}
.next-card h3{font-size:18px}
.next-list{list-style:none;padding:0;margin:0 0 18px;display:flex;flex-direction:column;gap:14px}
.next-list li{font-size:15px;padding-left:34px;position:relative;color:var(--body)}
.next-list li::before{content:"";position:absolute;left:0;top:2px;width:22px;height:22px;border-radius:50%;background:var(--teal-soft);color:var(--teal-dark);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700}
.contact-meta{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:14px}
.contact-meta p{display:flex;align-items:center;gap:8px;margin:0;font-size:14.5px;color:var(--muted)}
.contact-meta svg{color:var(--teal)}

/* footer */
footer{background:var(--ink);padding:40px 0;margin-top:8px}
.foot-grid{display:flex;flex-wrap:wrap;gap:28px;justify-content:space-between;align-items:center}
.brand-foot .brand-name{color:#fff}
.brand-foot .brand-tag{color:#9FB3AB}
.foot-note{font-size:13.5px;color:#9FB3AB;max-width:62ch;margin:0}
`;

/* ================= app ================= */

export default function App() {
  return (
    <div className="app">
      <style>{css}</style>
      <Header />
      <main>
        <Hero />
        <Problem />
        <Simulator />
        <Process />
        <Results />
        <Quote />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
