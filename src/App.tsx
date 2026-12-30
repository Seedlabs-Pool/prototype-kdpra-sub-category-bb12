import React, { useState } from "react";

/* ---------------- constants & helpers ---------------- */

const THRESHOLD = -2.99;

const SUP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};
const sup = (n: number) => String(n).split("").map((c) => SUP[c] ?? c).join("");

function sci(v: number): string {
  if (!isFinite(v) || v <= 0) return "—";
  const e = Math.floor(Math.log10(v));
  const m = v / Math.pow(10, e);
  return `${m.toFixed(2)} × 10${sup(e)}`;
}

function addWorkingDays(days: number): string {
  const d = new Date();
  let n = 0;
  while (n < days) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w !== 0 && w !== 6) n++;
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const money = (n: number) => "€" + Math.round(n).toLocaleString("en-GB");
const fmt = (v: number) => (v < 0 ? "−" + Math.abs(v).toFixed(2) : v.toFixed(2));
const dep24 = (logkmax: number) =>
  100 * (1 - Math.exp(-0.5 * Math.pow(10, logkmax) * 1440));

type TaKey = "standard" | "expedited" | "priority";
const TA: Record<TaKey, { label: string; days: number; mult: number; blurb: string }> = {
  standard: { label: "Standard", days: 15, mult: 1, blurb: "15 working days" },
  expedited: { label: "Expedited", days: 7, mult: 1.55, blurb: "7 working days" },
  priority: { label: "Priority", days: 3, mult: 2.4, blurb: "3 working days" },
};

/* ---------------- mock domain data ---------------- */

type Result = {
  id: string;
  sector: string;
  substance: string;
  depletion: number;
  logkmax: number;
  turnaround: string;
  note?: string;
};

const SECTORS = ["All", "Agroscience", "Fragrance & Flavour", "Specialty Chemistry", "Dyes & Pigments"];

const RESULTS: Result[] = [
  { id: "kD-2411", sector: "Agroscience", substance: "Triazine intermediate (masked)", depletion: 71, logkmax: -1.42, turnaround: "5 WD" },
  { id: "kD-2408", sector: "Fragrance & Flavour", substance: "Allyl fragrance material", depletion: 38, logkmax: -3.35, turnaround: "5 WD" },
  { id: "kD-2405", sector: "Specialty Chemistry", substance: "Isothiazolinone preservative", depletion: 89, logkmax: -0.87, turnaround: "3 WD", note: "Priority slot" },
  { id: "kD-2402", sector: "Dyes & Pigments", substance: "Reactive dye precursor", depletion: 41, logkmax: -3.12, turnaround: "5 WD" },
  { id: "kD-2399", sector: "Agroscience", substance: "Aromatic amine metabolite", depletion: 55, logkmax: -2.86, turnaround: "7 WD", note: "Borderline — repeat included" },
  { id: "kD-2394", sector: "Fragrance & Flavour", substance: "Cinnamic derivative (masked)", depletion: 22, logkmax: -4.21, turnaround: "5 WD" },
];

const STEPS = [
  { n: 1, day: "Day 0", title: "Scoping & protocol lock", text: "Share structure, solubility and existing Cat 1 data. Protocol and fixed quote within 24 h." },
  { n: 2, day: "Day 1", title: "Test-item characterisation", text: "Vehicle screen, peptide compatibility and stability check before anything enters the plate." },
  { n: 3, day: "Days 2–3", title: "kDPRA run", text: "Cysteine peptide, five exposure timepoints in triplicate, cinnamaldehyde reference control." },
  { n: 4, day: "Day 4", title: "Kinetic fit & QC", text: "Second-order fit to kmax; acceptance criteria and residuals reviewed by the study director." },
  { n: 5, day: "Day 5", title: "Call & report pack", text: "1A/1B call, CLP SCL impact note, IUCLID-ready report and expert sign-off." },
];

const FAQ = [
  {
    q: "Is the kDPRA accepted for CLP sub-categorisation?",
    a: "Yes — the kinetic DPRA is included in OECD Test Guideline 442C (2023) and is the recognised in chemico route for sub-categorising substances already classified as skin sensitisers. Our reports map every endpoint to the guideline's acceptance criteria so they slot straight into a CLP notification or a weight-of-evidence assessment.",
  },
  {
    q: "What happens if my substance sits near the threshold?",
    a: "Calls within ±0.30 log units of −2.99 are treated as borderline: we repeat the run free of charge, review solubility and fit residuals, and — where needed — set the call in a documented weight-of-evidence context alongside your existing data.",
  },
  {
    q: "Can you handle poorly soluble or multi-constituent substances?",
    a: "Yes. A vehicle screen (acetonitrile, phosphate buffer and co-solvent options) is part of every study. For UVCBs and multi-constituents we report apparent kinetics with a clear caveat and flag when a defined-approach alternative would be more defensible.",
  },
  {
    q: "How does the 1A/1B call change our labels?",
    a: "Both sub-categories carry GHS07 and H317, but under EU CLP the generic mixture concentration limit is 0.1% for 1A versus 1.0% for 1B. A 1A call can therefore pull finished mixtures into classification — we deliver an SCL impact note with every report.",
  },
];

const PRESETS = [
  { label: "Preservative (fast reactor)", v: -0.87 },
  { label: "Borderline amine", v: -2.86 },
  { label: "Allyl fragrance", v: -3.35 },
  { label: "Weak metabolite", v: -4.21 },
];

/* ---------------- small UI pieces ---------------- */

function Icon({ name, size = 18, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  const paths: Record<string, React.ReactNode> = {
    check: <path d="M20 6L9 17l-5-5" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    flask: <path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3" />,
    tag: <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 3 12.2V5a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6l7 7a2 2 0 0 1 0 2.8zM7.5 7.5h.01" />,
    scale: <path d="M12 3v18M5 7l7-2 7 2M3 13l2-6 2 6a2.5 2.5 0 0 1-4 0zM17 13l2-6 2 6a2.5 2.5 0 0 1-4 0zM8 21h8" />,
    shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />,
    clock: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3" />,
    doc: <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5M9 13h6M9 17h6" />,
    chevron: <path d="M6 9l6 6 6-6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 2.5 35 11v18L20 37.5 5 29V11z" fill="none" stroke="#0E6E62" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M12 26c4-1 5-10 8-12 3-2 5 2 8 4" fill="none" stroke="#0E6E62" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="26" r="2.4" fill="#0E6E62" />
      <circle cx="28" cy="18" r="2.4" fill="#C2570F" />
    </svg>
  );
}

function GhsDiamond({ size = 78 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="GHS07 exclamation-mark pictogram">
      <path d="M50 3 97 50 50 97 3 50z" fill="#ffffff" stroke="#C8102E" strokeWidth="5" strokeLinejoin="round" />
      <path d="M50 26v34" stroke="#111111" strokeWidth="7" strokeLinecap="round" />
      <circle cx="50" cy="74" r="4.5" fill="#111111" />
    </svg>
  );
}

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div style={{ maxWidth: 740, marginBottom: 42 }}>
      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#0E6E62", marginBottom: 10 }}>{kicker}</div>
      <h2 style={{ fontSize: "clamp(24px, 3.4vw, 32px)", lineHeight: 1.18, letterSpacing: -0.3, margin: 0, color: "#10231F", fontWeight: 800 }}>{title}</h2>
      {sub ? <p style={{ fontSize: 17, lineHeight: 1.6, color: "#4A5D55", marginTop: 14, marginBottom: 0 }}>{sub}</p> : null}
    </div>
  );
}

function CallBadge({ logkmax, big }: { logkmax: number; big?: boolean }) {
  const is1A = logkmax >= THRESHOLD;
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 8, width: "fit-content",
        background: is1A ? "#FBEAE9" : "#E4F2EE",
        color: is1A ? "#9B1C14" : "#0B5D53",
        border: `1px solid ${is1A ? "#EFC7C2" : "#C4E0D9"}`,
        borderRadius: 999,
        padding: big ? "10px 18px" : "5px 12px",
        fontSize: big ? 17 : 14,
        fontWeight: 700,
      }}
    >
      {is1A ? "Sub-category 1A · strong" : "Sub-category 1B · moderate"}
    </span>
  );
}

function KineticChart({ logkmax }: { logkmax: number }) {
  const W = 620, H = 244, L = 48, R = 16, T = 20, B = 38;
  const pw = W - L - R, ph = H - T - B;
  const kEff = 0.5 * Math.pow(10, logkmax);
  const dep = (min: number) => 100 * (1 - Math.exp(-kEff * min));
  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * 1440;
    const x = L + (t / 1440) * pw;
    const y = T + ph - (dep(t) / 100) * ph;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const d = dep(1440);
  const is1A = logkmax >= THRESHOLD;
  const stroke = is1A ? "#B3261E" : "#0E6E62";
  const dotY = T + ph - (d / 100) * ph;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={`Illustrative cysteine peptide depletion curve for log kmax ${fmt(logkmax)}, reaching ${d.toFixed(0)} percent at 24 hours`}>
      <text x={L} y={12} fontSize={12} fill="#5B6E66">cysteine depletion (%)</text>
      {[0, 25, 50, 75, 100].map((g) => {
        const y = T + ph - (g / 100) * ph;
        return (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y} y2={y} stroke="#E3EBE8" strokeWidth={1} />
            <text x={L - 8} y={y + 4} textAnchor="end" fontSize={12} fill="#5B6E66">{g}</text>
          </g>
        );
      })}
      {[0, 6, 12, 18, 24].map((h) => {
        const x = L + (h / 24) * pw;
        return (
          <g key={h}>
            <line x1={x} x2={x} y1={T} y2={T + ph} stroke="#E3EBE8" strokeWidth={1} />
            <text x={x} y={H - 16} textAnchor="middle" fontSize={12} fill="#5B6E66">{h === 0 ? "0 h" : `${h} h`}</text>
          </g>
        );
      })}
      <text x={W - R} y={H - 2} textAnchor="end" fontSize={12} fill="#5B6E66">exposure time</text>
      <polyline points={pts.join(" ")} fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
      <circle cx={L + pw} cy={dotY} r={5} fill={stroke} />
      <text x={L + pw - 10} y={Math.max(T + 14, dotY - 12)} textAnchor="end" fontSize={13} fontWeight={700} fill={stroke}>
        {d.toFixed(0)}% at 24 h
      </text>
    </svg>
  );
}

/* ---------------- main app ---------------- */

export default function App() {
  const [logkmax, setLogkmax] = useState(-2.86);
  const [filter, setFilter] = useState("All");
  const [count, setCount] = useState(3);
  const [turnaround, setTurnaround] = useState<TaKey>("standard");
  const [clpPack, setClpPack] = useState(true);
  const [dossier, setDossier] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sent, setSent] = useState(false);

  const is1A = logkmax >= THRESHOLD;
  const borderline = Math.abs(logkmax - THRESHOLD) <= 0.3;
  const pos = ((logkmax + 5) / 5) * 100;

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const base = 2400 * count * TA[turnaround].mult;
  const discRate = count >= 10 ? 0.15 : count >= 5 ? 0.1 : 0;
  const discAmt = base * discRate;
  const addons = (clpPack ? 450 : 0) * count + (dossier ? 900 : 0) * count;
  const total = base - discAmt + addons;

  const shown = RESULTS.filter((r) => filter === "All" || r.sector === filter);

  return (
    <div>
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        section[id] { scroll-margin-top: 78px; }
        body { margin: 0; background: #F6F8F7; color: #10231F; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; font-size: 16px; line-height: 1.55; -webkit-font-smoothing: antialiased; }
        .wrap { max-width: 1120px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }
        .card { background: #fff; border: 1px solid #E3EBE8; border-radius: 18px; }
        .btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; border-radius: 12px; padding: 13px 22px; font-size: 16px; font-weight: 700; cursor: pointer; border: 1px solid transparent; font-family: inherit; text-decoration: none; transition: background .15s ease, border-color .15s ease; }
        .btnPrimary { background: #0E6E62; color: #fff; box-shadow: 0 10px 24px rgba(14,110,98,.25); }
        .btnPrimary:hover { background: #0B5A50; }
        .btnGhost { background: transparent; color: #0E6E62; border-color: #B9D6CF; }
        .btnGhost:hover { border-color: #0E6E62; }
        .btnLight { background: #fff; color: #0F2E29; }
        .btnLight:hover { background: #E8F3EF; }
        .navLink { color: #35493F; text-decoration: none; font-size: 15px; font-weight: 600; }
        .navLink:hover { color: #0E6E62; text-decoration: underline; }
        .chip { border: 1px solid #CFDED9; background: #fff; color: #35493F; border-radius: 999px; padding: 8px 16px; font-size: 15px; font-weight: 600; cursor: pointer; font-family: inherit; }
        .chip:hover { border-color: #0E6E62; }
        .chip:disabled { opacity: .45; cursor: not-allowed; }
        .chipOn { background: #0E6E62; border-color: #0E6E62; color: #fff; }
        .heroGrid { display: grid; grid-template-columns: minmax(0,1.08fr) minmax(0,.92fr); gap: 48px; align-items: center; }
        .twoCol { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 26px; align-items: stretch; }
        .grid3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 22px; }
        .gridAuto { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 18px; }
        .stepsGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 18px; }
        .navLinks { display: none; align-items: center; gap: 22px; }
        @media (min-width: 820px) { .navLinks { display: flex; } }
        @media (max-width: 920px) { .heroGrid, .twoCol { grid-template-columns: minmax(0, 1fr); gap: 30px; } }
        input[type="range"] { accent-color: #0E6E62; width: 100%; margin: 0; }
        input[type="checkbox"] { accent-color: #0E6E62; width: 18px; height: 18px; flex: none; margin: 0; }
        .field { width: 100%; border: 1px solid #CFDED9; border-radius: 10px; padding: 11px 13px; font-size: 15px; font-family: inherit; color: #10231F; background: #fff; }
        .field:focus { outline: 2px solid #0E6E62; outline-offset: 1px; border-color: #0E6E62; }
      `}</style>

      {/* ---------- header ---------- */}
      <header style={{ position: "sticky", top: 0, zIndex: 30, background: "rgba(255,255,255,.94)", backdropFilter: "blur(10px)", borderBottom: "1px solid #E3EBE8" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", paddingTop: 12, paddingBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11, marginRight: "auto", minWidth: 0 }}>
            <Logo />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 17, letterSpacing: -0.2, color: "#10231F", lineHeight: 1.2 }}>kDPRA Sub-Category Service</div>
              <div style={{ fontSize: 12.5, color: "#4A5D55", marginTop: 2 }}>OECD TG 442C kinetic DPRA · 1A/1B potency calls</div>
            </div>
          </div>
          <nav className="navLinks" aria-label="Sections">
            {["service", "tool", "results", "process", "quote"].map((id) => (
              <a key={id} className="navLink" href={`#${id}`}>
                {id === "service" ? "Service" : id === "tool" ? "Potency tool" : id === "results" ? "Results" : id === "process" ? "Process" : "Quote"}
              </a>
            ))}
          </nav>
          <button className="btn btnGhost" style={{ padding: "9px 16px", fontSize: 15 }} onClick={() => go("quote")}>
            Get a quote
          </button>
        </div>
      </header>

      {/* ---------- hero ---------- */}
      <section style={{ background: "linear-gradient(160deg, #0F2E29 0%, #123B34 100%)", color: "#fff" }}>
        <div className="wrap heroGrid" style={{ paddingTop: 72, paddingBottom: 72 }}>
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: "#8FD9C8", border: "1px solid rgba(143,217,200,.4)", padding: "6px 12px", borderRadius: 999, background: "rgba(143,217,200,.08)" }}>
              <Icon name="flask" size={15} /> kDPRA Sub-Category Service
            </div>
            <h1 style={{ fontSize: "clamp(30px, 5vw, 46px)", lineHeight: 1.12, letterSpacing: -0.5, margin: "20px 0 16px", fontWeight: 800 }}>
              Settle 1A vs 1B in five working days.
            </h1>
            <p style={{ fontSize: 18, lineHeight: 1.6, color: "#CFE6E0", maxWidth: 560, margin: 0 }}>
              A GLP kinetic DPRA service that turns already-classified skin sensitisers into confident CLP sub-category calls — no new animal data, dossier-ready in five working days.
            </p>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 30 }}>
              <button className="btn btnPrimary" data-cta="book-scoping-call" onClick={() => go("quote")}>
                Book a 20-min scoping call <Icon name="arrow" size={17} />
              </button>
              <a className="btn btnGhost" href="#tool" style={{ color: "#8FD9C8", borderColor: "rgba(143,217,200,.5)" }}>
                Try the potency caller
              </a>
            </div>
            <ul style={{ display: "flex", gap: 22, flexWrap: "wrap", marginTop: 34, padding: 0, marginInline: 0, listStyle: "none", color: "#A9CEC5", fontSize: 15 }}>
              {[
                { t: "GLP-compliant laboratory", i: "shield" },
                { t: "IUCLID-ready reports", i: "doc" },
                { t: "Borderline repeats included", i: "check" },
              ].map((x) => (
                <li key={x.t} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name={x.i} size={16} color="#8FD9C8" /> {x.t}
                </li>
              ))}
            </ul>
          </div>

          <div className="card" style={{ padding: 26, border: "none", boxShadow: "0 30px 70px rgba(3,24,20,.45)" }}>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#0E6E62" }}>The decision rule</div>
            <p style={{ fontSize: 15.5, color: "#4A5D55", lineHeight: 1.55, marginTop: 8, marginBottom: 18 }}>
              kDPRA fits peptide-depletion kinetics across five exposure times and reports log kmax. One threshold splits the sub-categories:
            </p>
            <div style={{ position: "relative", paddingTop: 10 }}>
              <div style={{ display: "flex", height: 12, borderRadius: 999, overflow: "hidden" }}>
                <div style={{ flex: 40.2, background: "#0E6E62" }} />
                <div style={{ flex: 59.8, background: "#B3261E" }} />
              </div>
              <div style={{ position: "absolute", top: 2, left: "40.2%", width: 3, height: 28, background: "#10231F", borderRadius: 2, transform: "translateX(-1.5px)" }} />
              <div style={{ position: "relative", height: 18, marginTop: 8 }}>
                <span style={{ position: "absolute", left: 0, fontSize: 13, color: "#5B6E66" }}>−5</span>
                <span style={{ position: "absolute", left: "40.2%", transform: "translateX(-50%)", fontSize: 13, fontWeight: 700, color: "#10231F", whiteSpace: "nowrap" }}>−2.99</span>
                <span style={{ position: "absolute", right: 0, fontSize: 13, color: "#5B6E66" }}>0</span>
              </div>
              <div style={{ display: "flex", fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
                <span style={{ color: "#0B5D53", width: "40.2%" }}>1B zone</span>
                <span style={{ color: "#9B1C14" }}>1A zone</span>
              </div>
            </div>
            <div style={{ marginTop: 20, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, background: "#FBEAE9" }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: "#B3261E", flex: "none" }} />
                <span style={{ fontSize: 15, color: "#10231F" }}><strong>log kmax ≥ −2.99</strong> → Category 1A · strong sensitiser</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, background: "#E4F2EE" }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: "#0E6E62", flex: "none" }} />
                <span style={{ fontSize: 15, color: "#10231F" }}><strong>log kmax &lt; −2.99</strong> → Category 1B · moderate sensitiser</span>
              </div>
            </div>
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px dashed #D8E4E0", fontSize: 13.5, color: "#5B6E66" }}>
              Prediction model per OECD TG 442C (2023). Cysteine peptide, five exposure timepoints, cinnamaldehyde reference control.
            </div>
          </div>
        </div>
      </section>

      {/* ---------- stats strip ---------- */}
      <section style={{ background: "#fff", borderBottom: "1px solid #E3EBE8" }}>
        <div className="wrap gridAuto" style={{ paddingTop: 26, paddingBottom: 26 }}>
          {[
            { v: "5 WD", l: "standard turnaround to a signed, sub-categorised report" },
            { v: "−2.99", l: "log kmax decision threshold that splits 1A from 1B" },
            { v: "0", l: "new animal studies — fully in chemico, cysteine peptide only" },
            { v: "0.1% vs 1.0%", l: "EU CLP mixture concentration limit for 1A vs 1B" },
          ].map((s) => (
            <div key={s.l}>
              <div style={{ fontSize: 25, fontWeight: 800, color: "#0E6E62", letterSpacing: -0.5 }}>{s.v}</div>
              <div style={{ fontSize: 15, color: "#4A5D55", marginTop: 4, lineHeight: 1.45 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- why it matters ---------- */}
      <section id="service" style={{ padding: "72px 0" }}>
        <div className="wrap">
          <SectionHead
            kicker="Why the sub-category matters"
            title="Classified Cat 1 is only half the answer."
            sub="Agroscience, fragrance, specialty chemical and dye portfolios all face the same cliff: the sub-category drives concentration limits, mixture classification and dossier defensibility."
          />
          <div className="grid3">
            {[
              {
                i: "tag",
                t: "The label hinges on it",
                b: "Under EU CLP, a 1A call drops the generic mixture concentration limit from 1.0% to 0.1% — quietly reclassifying finished formulations across an entire portfolio.",
              },
              {
                i: "scale",
                t: "In vivo is no longer the default",
                b: "Regulators expect defined approaches first. kDPRA is the OECD-adopted in chemico route to sub-categorise sensitisers without commissioning new animal data.",
              },
              {
                i: "shield",
                t: "Borderline calls are costly to get wrong",
                b: "Within ±0.30 log of the threshold we run a confirmatory repeat and a documented weight-of-evidence review before any call leaves the laboratory.",
              },
            ].map((c) => (
              <div key={c.t} className="card" style={{ padding: 24 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: "#E4F2EE", display: "flex", alignItems: "center", justifyContent: "center", color: "#0E6E62", marginBottom: 16 }}>
                  <Icon name={c.i} size={21} />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px", color: "#10231F" }}>{c.t}</h3>
                <p style={{ fontSize: 15.5, color: "#4A5D55", lineHeight: 1.6, margin: 0 }}>{c.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- interactive tool ---------- */}
      <section id="tool" style={{ background: "#EFF5F2", padding: "72px 0", borderTop: "1px solid #E3EBE8", borderBottom: "1px solid #E3EBE8" }}>
        <div className="wrap">
          <SectionHead
            kicker="Interactive prototype"
            title="Make the call before you book the lab."
            sub="Drag log kmax to any value and watch the sub-category, the GHS label and the downstream concentration-limit impact update live. This is the same decision rule our study directors apply."
          />
          <div className="twoCol">
            <div className="card" style={{ padding: 26 }}>
              <label htmlFor="logkmax-slider" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, fontSize: 15.5, fontWeight: 700, color: "#10231F" }}>
                log kmax (kDPRA prediction model)
                <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 16, fontWeight: 700, color: is1A ? "#9B1C14" : "#0B5D53", background: is1A ? "#FBEAE9" : "#E4F2EE", borderRadius: 8, padding: "4px 10px" }}>
                  {fmt(logkmax)}
                </span>
              </label>
              <div style={{ marginTop: 18 }}>
                <input
                  id="logkmax-slider"
                  type="range"
                  min={-5}
                  max={0}
                  step={0.01}
                  value={logkmax}
                  onChange={(e) => setLogkmax(parseFloat(e.target.value))}
                  aria-valuetext={fmt(logkmax)}
                />
                <div style={{ position: "relative", height: 20, marginTop: 8 }}>
                  <span style={{ position: "absolute", left: 0, fontSize: 13, color: "#5B6E66" }}>−5</span>
                  <span style={{ position: "absolute", left: "40.2%", transform: "translateX(-50%)", fontSize: 13, fontWeight: 700, color: "#10231F", whiteSpace: "nowrap" }}>threshold −2.99</span>
                  <span style={{ position: "absolute", right: 0, fontSize: 13, color: "#5B6E66" }}>0</span>
                </div>
                <div style={{ position: "relative", marginTop: 6 }}>
                  <div style={{ display: "flex", height: 8, borderRadius: 999, overflow: "hidden", opacity: 0.9 }}>
                    <div style={{ flex: 40.2, background: "#0E6E62" }} />
                    <div style={{ flex: 59.8, background: "#B3261E" }} />
                  </div>
                  <div style={{ position: "absolute", top: -5, left: `${pos}%`, width: 14, height: 14, borderRadius: 999, background: "#10231F", border: "3px solid #fff", boxShadow: "0 1px 4px rgba(16,35,31,.4)", transform: "translateX(-50%)" }} />
                </div>
              </div>

              <div style={{ marginTop: 26 }}>
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: "#5B6E66", marginBottom: 10 }}>Load a case</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {PRESETS.map((p) => (
                    <button key={p.label} className="chip" onClick={() => setLogkmax(p.v)} style={{ fontSize: 14, padding: "7px 13px" }}>
                      {p.label} ({fmt(p.v)})
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 24, display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15.5, padding: "11px 14px", background: "#F6F8F7", borderRadius: 12 }}>
                  <span style={{ color: "#4A5D55" }}>kmax</span>
                  <span style={{ fontWeight: 700, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{sci(Math.pow(10, logkmax))}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15.5, padding: "11px 14px", background: "#F6F8F7", borderRadius: 12 }}>
                  <span style={{ color: "#4A5D55" }}>Illustrative 24 h cysteine depletion</span>
                  <span style={{ fontWeight: 700 }}>{dep24(logkmax).toFixed(0)}%</span>
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: 26, display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#0E6E62" }}>Regulatory readout</div>
              <CallBadge logkmax={logkmax} big />
              <div style={{ display: "flex", gap: 16, alignItems: "center", padding: 16, border: "1px solid #E3EBE8", borderRadius: 14, background: "#FBFDFC" }}>
                <GhsDiamond />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: "#10231F" }}>GHS07 · Warning</div>
                  <div style={{ fontSize: 15, color: "#4A5D55", marginTop: 4, lineHeight: 1.5 }}>
                    H317 — May cause allergic skin reaction
                    <br />
                    EU CLP: Skin Sens. 1{is1A ? "A" : "B"}
                  </div>
                </div>
              </div>
              <div style={{ padding: 16, borderRadius: 14, background: is1A ? "#FBEAE9" : "#E4F2EE" }}>
                <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: is1A ? "#9B1C14" : "#0B5D53" }}>Mixture SCL (EU CLP)</div>
                <div style={{ fontSize: 19, fontWeight: 800, color: "#10231F", marginTop: 6 }}>
                  {is1A ? "≥ 0.1% triggers H317" : "≥ 1.0% triggers H317"}
                </div>
                <div style={{ fontSize: 14.5, color: "#4A5D55", marginTop: 6, lineHeight: 1.5 }}>
                  {is1A
                    ? "A 1A call tightens the limit tenfold — finished formulations across the portfolio may re-classify."
                    : "A 1B call keeps the generic limit at 1.0% — most finished formulations stay out of scope."}
                </div>
              </div>
              {borderline ? (
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: 14, borderRadius: 14, background: "#FDF3E3", border: "1px solid #EAD3A8", fontSize: 14.5, color: "#6B4A10", lineHeight: 1.5 }}>
                  <span style={{ marginTop: 1, color: "#B45309", flex: "none" }}><Icon name="shield" size={18} /></span>
                  <span><strong>Borderline zone</strong> (within ±0.30 log of −2.99). A confirmatory repeat and weight-of-evidence review are included at no extra cost.</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="card" style={{ padding: 26, marginTop: 26 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "baseline" }}>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#10231F" }}>Illustrative depletion kinetics</h3>
              <span style={{ fontSize: 14, color: "#5B6E66" }}>cysteine peptide · 5:1 test-item ratio · first-order fit</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <KineticChart logkmax={logkmax} />
            </div>
            <p style={{ fontSize: 15, color: "#4A5D55", lineHeight: 1.6, margin: "14px 0 0" }}>
              Curves saturate in the 1A zone: fast reactors deplete peptide within hours, which is exactly what kmax captures — and why the kinetic readout separates potency better than a single endpoint timepoint.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- results ---------- */}
      <section id="results" style={{ padding: "72px 0" }}>
        <div className="wrap">
          <SectionHead
            kicker="Recent calls"
            title="Six calls, five working days each."
            sub="Masked examples across agroscience, fragrance, specialty chemistry and dyes — the sectors this service was built for."
          />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {SECTORS.map((s) => (
              <button key={s} className={"chip " + (filter === s ? "chipOn" : "")} aria-pressed={filter === s} onClick={() => setFilter(s)}>
                {s}
              </button>
            ))}
          </div>
          <div className="gridAuto">
            {shown.map((r) => (
              <div key={r.id} className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13.5, color: "#5B6E66", fontWeight: 600 }}>{r.id}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#0B5D53", background: "#E4F2EE", borderRadius: 999, padding: "4px 10px", whiteSpace: "nowrap" }}>{r.sector}</span>
                </div>
                <div style={{ fontSize: 17, fontWeight: 700, color: "#10231F", lineHeight: 1.3 }}>{r.substance}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div style={{ background: "#F6F8F7", borderRadius: 12, padding: "10px 12px" }}>
                    <div style={{ fontSize: 13, color: "#5B6E66" }}>Cys depletion</div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: "#10231F" }}>{r.depletion}%</div>
                  </div>
                  <div style={{ background: "#F6F8F7", borderRadius: 12, padding: "10px 12px" }}>
                    <div style={{ fontSize: 13, color: "#5B6E66" }}>log kmax</div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: "#10231F" }}>{fmt(r.logkmax)}</div>
                  </div>
                </div>
                <CallBadge logkmax={r.logkmax} />
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#5B6E66", marginTop: "auto", flexWrap: "wrap" }}>
                  <Icon name="clock" size={15} /> {r.turnaround}
                  {r.note ? <span style={{ color: "#B45309", fontWeight: 600 }}>· {r.note}</span> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- process ---------- */}
      <section id="process" style={{ background: "#EFF5F2", padding: "72px 0", borderTop: "1px solid #E3EBE8", borderBottom: "1px solid #E3EBE8" }}>
        <div className="wrap">
          <SectionHead kicker="How it works" title="From structure to signed sub-category in five days." />
          <div className="stepsGrid">
            {STEPS.map((s) => (
              <div key={s.n} className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 34, height: 34, borderRadius: 999, background: "#0E6E62", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, flex: "none" }}>{s.n}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#C2570F", textTransform: "uppercase", letterSpacing: 0.6 }}>{s.day}</span>
                </div>
                <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "14px 0 6px", color: "#10231F" }}>{s.title}</h3>
                <p style={{ fontSize: 15, color: "#4A5D55", lineHeight: 1.55, margin: 0 }}>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- quote builder ---------- */}
      <section id="quote" style={{ padding: "72px 0" }}>
        <div className="wrap">
          <SectionHead
            kicker="Scope & pricing"
            title="Price your sub-categorisation programme."
            sub="Indicative, transparent pricing — the formal quote is fixed within 24 h of the scoping call. All studies run GLP; borderline repeats are on us."
          />
          <div className="twoCol">
            <div className="card" style={{ padding: 26, display: "grid", gap: 24 }}>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: "#10231F", marginBottom: 12 }}>Substances in scope</div>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <button className="chip" aria-label="Remove one substance" onClick={() => setCount(Math.max(1, count - 1))} disabled={count <= 1} style={{ padding: "10px 13px", lineHeight: 0 }}>
                    <Icon name="minus" size={16} />
                  </button>
                  <div style={{ minWidth: 120, textAlign: "center" }}>
                    <div style={{ fontSize: 26, fontWeight: 800, color: "#10231F", lineHeight: 1.1 }}>{count}</div>
                    <div style={{ fontSize: 14, color: "#5B6E66" }}>substance{count > 1 ? "s" : ""}</div>
                  </div>
                  <button className="chip" aria-label="Add one substance" onClick={() => setCount(Math.min(12, count + 1))} disabled={count >= 12} style={{ padding: "10px 13px", lineHeight: 0 }}>
                    <Icon name="plus" size={16} />
                  </button>
                  <span style={{ fontSize: 14, color: "#5B6E66" }}>5+ saves 10% · 10+ saves 15%</span>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: "#10231F", marginBottom: 12 }}>Turnaround</div>
                <div role="group" aria-label="Turnaround tier" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                  {(Object.keys(TA) as TaKey[]).map((k) => (
                    <button
                      key={k}
                      className={"chip " + (turnaround === k ? "chipOn" : "")}
                      aria-pressed={turnaround === k}
                      onClick={() => setTurnaround(k)}
                      style={{ textAlign: "left", padding: "12px 14px", borderRadius: 12 }}
                    >
                      <span style={{ display: "block", fontWeight: 700 }}>{TA[k].label}</span>
                      <span style={{ display: "block", fontSize: 13.5, marginTop: 2, color: turnaround === k ? "#CFE9E3" : "#5B6E66" }}>{TA[k].blurb}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: "#10231F", marginBottom: 12 }}>Report add-ons</div>
                <div style={{ display: "grid", gap: 10 }}>
                  <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", padding: "12px 14px", border: "1px solid #E3EBE8", borderRadius: 12, background: "#FBFDFC" }}>
                    <input type="checkbox" checked={clpPack} onChange={(e) => setClpPack(e.target.checked)} style={{ marginTop: 2 }} />
                    <span>
                      <span style={{ fontWeight: 700, fontSize: 15.5, color: "#10231F" }}>CLP notification pack · +€450 / substance</span>
                      <span style={{ display: "block", fontSize: 14.5, color: "#5B6E66", marginTop: 2, lineHeight: 1.5 }}>SCL impact note and a notification-ready sub-category summary.</span>
                    </span>
                  </label>
                  <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", padding: "12px 14px", border: "1px solid #E3EBE8", borderRadius: 12, background: "#FBFDFC" }}>
                    <input type="checkbox" checked={dossier} onChange={(e) => setDossier(e.target.checked)} style={{ marginTop: 2 }} />
                    <span>
                      <span style={{ fontWeight: 700, fontSize: 15.5, color: "#10231F" }}>Dossier annex · +€900 / substance</span>
                      <span style={{ display: "block", fontSize: 14.5, color: "#5B6E66", marginTop: 2, lineHeight: 1.5 }}>IUCLID export and full study report formatted for REACH or PPP submissions.</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div style={{ background: "#0F2E29", borderRadius: 18, padding: 26, color: "#fff", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#8FD9C8" }}>Your indicative quote</div>
              {[
                { l: `kDPRA study, GLP × ${count}`, v: money(2400 * TA[turnaround].mult * count) },
                { l: `Turnaround · ${TA[turnaround].label}`, v: TA[turnaround].mult === 1 ? "included" : `× ${TA[turnaround].mult}` },
                ...(discAmt > 0 ? [{ l: `Volume discount (${count >= 10 ? "15" : "10"}% off)`, v: "− " + money(discAmt) }] : []),
                ...(clpPack ? [{ l: `CLP notification pack × ${count}`, v: "+ " + money(450 * count) }] : []),
                ...(dossier ? [{ l: `Dossier annex × ${count}`, v: "+ " + money(900 * count) }] : []),
              ].map((row) => (
                <div key={row.l} style={{ display: "flex", justifyContent: "space-between", gap: 14, fontSize: 15.5, color: "#CFE6E0", borderBottom: "1px solid rgba(207,230,224,.18)", paddingBottom: 12 }}>
                  <span>{row.l}</span>
                  <span style={{ fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>{row.v}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 14, marginTop: 4 }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Total (excl. VAT)</span>
                <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: -0.5 }}>{money(total)}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 15, color: "#CFE6E0" }}>
                <Icon name="clock" size={16} color="#8FD9C8" /> Signed report by <strong style={{ color: "#fff" }}>{addWorkingDays(TA[turnaround].days)}</strong>
              </div>
              <button className="btn btnLight" data-cta="request-quote" onClick={() => go("contact")} style={{ marginTop: 8 }}>
                Request this quote <Icon name="arrow" size={17} />
              </button>
              <div style={{ fontSize: 13.5, color: "#A9CEC5", lineHeight: 1.5 }}>Indicative pricing for this prototype — the formal quote is fixed after scoping and never changes mid-study.</div>
            </div>
          </div>

          {/* ---------- contact form ---------- */}
          <div id="contact" className="card" style={{ padding: 26, marginTop: 26 }}>
            {sent ? (
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: 18, borderRadius: 14, background: "#E4F2EE", border: "1px solid #C4E0D9" }}>
                <span style={{ color: "#0B5D53", flex: "none", marginTop: 2 }}><Icon name="check" size={22} /></span>
                <span style={{ fontSize: 15.5, color: "#0B5D53", lineHeight: 1.6 }}>
                  <strong>Scope received.</strong> A study director will reply within one working day with a locked protocol, a formal quote and a slot on the GLP schedule.
                </span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <h3 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800, color: "#10231F" }}>Send this scope to a study director</h3>
                <p style={{ margin: "0 0 20px", fontSize: 15.5, color: "#4A5D55" }}>We reply within one working day — with a protocol, a fixed quote and the next available plate slot.</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                  <label style={{ display: "grid", gap: 6, fontSize: 14.5, fontWeight: 600, color: "#35493F" }}>
                    Full name
                    <input className="field" type="text" name="name" autoComplete="name" required />
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 14.5, fontWeight: 600, color: "#35493F" }}>
                    Company
                    <input className="field" type="text" name="company" autoComplete="organization" required />
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 14.5, fontWeight: 600, color: "#35493F" }}>
                    Work email
                    <input className="field" type="email" name="email" autoComplete="email" required />
                  </label>
                </div>
                <label style={{ display: "grid", gap: 6, fontSize: 14.5, fontWeight: 600, color: "#35493F", marginTop: 14 }}>
                  What are you sub-categorising? (optional)
                  <textarea className="field" name="notes" rows={3} placeholder="e.g. 4 agro intermediates already classified Cat 1, CLP notifications due in Q3" />
                </label>
                <button className="btn btnPrimary" type="submit" style={{ marginTop: 18 }}>
                  Send scope request <Icon name="arrow" size={17} />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ---------- faq ---------- */}
      <section id="faq" style={{ background: "#EFF5F2", padding: "72px 0", borderTop: "1px solid #E3EBE8" }}>
        <div className="wrap" style={{ maxWidth: 820 }}>
          <SectionHead kicker="Questions" title="What regulatory teams ask us first." />
          <div style={{ display: "grid", gap: 12 }}>
            {FAQ.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q} className="card" style={{ padding: 0, overflow: "hidden" }}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14,
                      background: "transparent", border: "none", cursor: "pointer", padding: "18px 20px",
                      fontSize: 16.5, fontWeight: 700, color: "#10231F", textAlign: "left", fontFamily: "inherit",
                    }}
                  >
                    {f.q}
                    <span style={{ color: "#0E6E62", flex: "none", transform: open ? "rotate(180deg)" : "none", transition: "transform .15s ease", display: "inline-flex" }}>
                      <Icon name="chevron" size={19} />
                    </span>
                  </button>
                  {open ? (
                    <div style={{ padding: "0 20px 18px", fontSize: 15.5, color: "#4A5D55", lineHeight: 1.65 }}>{f.a}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- footer ---------- */}
      <footer style={{ background: "#0F2E29", color: "#A9CEC5", padding: "44px 0 36px" }}>
        <div className="wrap">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <Logo />
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#fff" }}>kDPRA Sub-Category Service</div>
                <div style={{ fontSize: 13.5, color: "#A9CEC5", marginTop: 2 }}>1A/1B potency calls for already-classified sensitisers</div>
              </div>
            </div>
            <nav style={{ display: "flex", flexWrap: "wrap", gap: 18 }} aria-label="Footer">
              {["service", "tool", "results", "process", "quote"].map((id) => (
                <a key={id} href={`#${id}`} style={{ color: "#CFE6E0", textDecoration: "none", fontSize: 15, fontWeight: 600 }}>
                  {id === "service" ? "Service" : id === "tool" ? "Potency tool" : id === "results" ? "Results" : id === "process" ? "Process" : "Quote"}
                </a>
              ))}
            </nav>
          </div>
          <div style={{ marginTop: 26, paddingTop: 20, borderTop: "1px solid rgba(207,230,224,.18)", fontSize: 13.5, lineHeight: 1.6 }}>
            Prototype demonstration — all substances, results, prices and dates are illustrative. OECD TG 442C (2023) and EU CLP are referenced for context only and do not constitute regulatory advice.
          </div>
        </div>
      </footer>
    </div>
  );
}
