import React, { useEffect, useState } from "react";

/* ------------------------------------------------------------------ */
/*  kDPRA Sub-Category Service — interactive prototype                 */
/*  1A/1B potency calls for already-classified skin sensitisers       */
/* ------------------------------------------------------------------ */

/* ------------------------- domain constants ------------------------ */

const THRESHOLD = -2.99; // OECD TG 442C kDPRA decision boundary (log kmax)
type Call = "1A" | "1B";

const callOf = (logKmax: number): Call => (logKmax >= THRESHOLD ? "1A" : "1B");
const sclOf = (c: Call) => (c === "1A" ? "≥ 0.1%" : "≥ 1.0%");

const eur = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const DEMO_SUBSTANCES = [
  { name: "Benzisothiazolin-3-one", hint: "Preservative biocide", logKmax: -0.86 },
  { name: "Dithiocarbamate accelerator", hint: "Crop protection", logKmax: -1.22 },
  { name: "Allyl cyclohexylpropionate", hint: "Fragrance ingredient", logKmax: -1.74 },
  { name: "Phthalic anhydride", hint: "Industrial intermediate", logKmax: -2.31 },
  { name: "Fragrance aldehyde FCA-112", hint: "Near the boundary", logKmax: -2.88 },
  { name: "Farnesol", hint: "Fragrance ingredient", logKmax: -3.18 },
  { name: "Chlorotriazine intermediate", hint: "Crop protection", logKmax: -3.62 },
];

const SEGMENTS = ["Fragrance & Flavour", "Crop Protection", "Industrial & Specialty"];

type ResultRow = { name: string; cas: string; segment: string; logKmax: number; ci: number };

const RESULTS: ResultRow[] = [
  { name: "Benzisothiazolin-3-one (BIT)", cas: "CAS 2634-33-5", segment: "Industrial & Specialty", logKmax: -0.86, ci: 0.07 },
  { name: "Dithiocarbamate accelerator DX-42", cas: "Project code DX-42", segment: "Crop Protection", logKmax: -1.22, ci: 0.08 },
  { name: "Allyl cyclohexylpropionate", cas: "CAS 2705-89-1", segment: "Fragrance & Flavour", logKmax: -1.74, ci: 0.09 },
  { name: "Phthalic anhydride", cas: "CAS 85-44-9", segment: "Industrial & Specialty", logKmax: -2.31, ci: 0.12 },
  { name: "Fragrance aldehyde FCA-112", cas: "Project code FCA-112", segment: "Fragrance & Flavour", logKmax: -2.88, ci: 0.18 },
  { name: "Farnesol", cas: "CAS 4602-84-0", segment: "Fragrance & Flavour", logKmax: -3.18, ci: 0.14 },
  { name: "Chlorotriazine intermediate CP-2174", cas: "Project code CP-2174", segment: "Crop Protection", logKmax: -3.62, ci: 0.21 },
  { name: "Epoxidised oil impurity ELO-7", cas: "Project code ELO-7", segment: "Industrial & Specialty", logKmax: -4.12, ci: 0.33 },
];

/* ----------------------------- styles ------------------------------ */

const css = `
:root{
  --ink:#0b2b26; --ink-soft:#3f5b57; --paper:#f4f7f6; --card:#ffffff; --line:#dfe8e5;
  --primary:#0e7569; --primary-deep:#0a4f47; --primary-soft:#ddf0ec;
  --accent:#f5a524; --accent-ink:#241703;
  --cat1a:#9e1b1b; --cat1a-soft:#fde8e6; --cat1b:#0a5a50; --cat1b-soft:#ddf0ec;
  --radius:16px;
  --shadow:0 1px 2px rgba(11,43,38,.06), 0 10px 28px rgba(11,43,38,.08);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:88px}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;background:var(--paper);color:var(--ink);font-size:16px;line-height:1.6;-webkit-font-smoothing:antialiased}
.wrap{max-width:1120px;margin:0 auto;padding:0 20px}
section{padding:64px 0}
h1,h2,h3{line-height:1.2;margin:0}
p{margin:0}
button{font-family:inherit}
.eyebrow{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--primary);margin:0 0 10px}
h2{font-size:clamp(24px,3.4vw,32px);letter-spacing:-.01em}
.section-head{max-width:660px;margin-bottom:36px}
.section-lead{margin-top:12px;color:var(--ink-soft);font-size:17px}

/* header */
.site-header{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.header-inner{display:flex;align-items:center;gap:24px;min-height:68px}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);min-width:0}
.brand-text{display:flex;flex-direction:column;min-width:0}
.brand-name{font-weight:700;font-size:16px;letter-spacing:-.01em;white-space:nowrap}
.brand-tag{font-size:12.5px;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.site-nav{display:flex;gap:22px;margin-left:auto}
.site-nav a{color:var(--ink-soft);text-decoration:none;font-size:15px;font-weight:500}
.site-nav a:hover{color:var(--primary)}

/* buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;font-weight:600;font-size:16px;padding:13px 22px;text-decoration:none;border:1.5px solid transparent;cursor:pointer;transition:transform .12s ease,background .12s ease,border-color .12s ease}
.btn:active{transform:translateY(1px)}
.btn-accent{background:var(--accent);color:var(--accent-ink);border-color:#c07f0f}
.btn-accent:hover{background:#ffb946}
.btn-primary{background:var(--primary);color:#fff;border-color:var(--primary-deep)}
.btn-primary:hover{background:#0c655b}
.btn-ghost{background:transparent;color:#eafaf7;border-color:#3c6f68}
.btn-ghost:hover{border-color:#7fd4c6;color:#fff}
.btn-sm{padding:9px 16px;font-size:15px;border-radius:10px}

/* hero */
.hero{background:radial-gradient(1100px 520px at 85% -10%, #123f38 0%, #0b2b26 55%);color:#eafaf7;padding:72px 0 80px}
.hero-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:48px;align-items:center}
h1{font-size:clamp(30px,4.6vw,46px);letter-spacing:-.02em;color:#fff}
.hero-lead{margin-top:18px;font-size:17.5px;color:#c8e2dc;max-width:560px}
.hero-actions{display:flex;flex-wrap:wrap;gap:14px;margin-top:30px}
.hero-trust{list-style:none;display:flex;flex-wrap:wrap;gap:10px 22px;padding:0;margin:30px 0 0}
.hero-trust li{display:flex;align-items:center;gap:8px;font-size:14.5px;color:#a9cfc9}
.hero-card{background:#fff;color:var(--ink);border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.6)}
.hc-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.hc-kicker{font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft)}
.hc-status{font-size:12.5px;font-weight:600;color:#0a5a50;background:var(--primary-soft);padding:3px 10px;border-radius:999px}
.hc-sub{margin-top:12px;font-size:19px;font-weight:700}
.hc-cas{font-size:13.5px;color:var(--ink-soft);margin-top:2px}
.hc-main{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:16px 0 6px}
.hc-metric{font-size:13px;color:var(--ink-soft);font-weight:600}
.hc-value{font-size:30px;font-weight:750;letter-spacing:-.02em}
.hc-value span{font-size:15px;color:var(--ink-soft);font-weight:500}
.hc-ghs{display:flex;gap:14px;align-items:center;margin-top:14px;padding-top:14px;border-top:1px dashed var(--line);font-size:14.5px;color:var(--ink-soft)}
.hc-ghs strong{color:var(--ink)}
.hc-scl{margin-top:14px;font-size:14.5px;color:var(--ink-soft);background:var(--paper);border-radius:12px;padding:10px 12px}
.hc-scl strong{color:var(--ink)}

/* badges & cards */
.badge{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:700;padding:6px 12px;border-radius:999px;white-space:nowrap}
.badge-1a{background:var(--cat1a-soft);color:var(--cat1a)}
.badge-1b{background:var(--cat1b-soft);color:var(--cat1b)}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
.grid-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.why-card{padding:24px}
.why-card h3{font-size:18px;margin-bottom:10px;display:flex;align-items:center;gap:11px}
.why-card p{color:var(--ink-soft);font-size:15.5px}
.icon-tile{width:38px;height:38px;border-radius:11px;background:var(--primary-soft);color:var(--primary-deep);display:inline-flex;align-items:center;justify-content:center;flex:none}

/* process */
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
.step{padding:20px;border-radius:14px;background:var(--card);border:1px solid var(--line)}
.step-num{width:30px;height:30px;border-radius:999px;background:var(--primary);color:#fff;font-weight:700;font-size:14.5px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}
.step h3{font-size:16.5px;margin-bottom:6px}
.step p{font-size:14.5px;color:var(--ink-soft)}
.step-when{font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);margin-top:12px}

/* simulator */
.sim{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:24px;align-items:start}
.sim-controls{padding:24px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:8px 14px;font-size:13.5px;font-weight:600;color:var(--ink-soft);cursor:pointer;transition:.12s}
.chip:hover{border-color:var(--primary);color:var(--primary-deep)}
.chip[aria-pressed="true"]{background:var(--primary);border-color:var(--primary-deep);color:#fff}
.slider-block{margin-top:24px}
.slider-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.slider-head label{font-size:15px;font-weight:700}
.slider-val{font-size:22px;font-weight:750;font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--primary);height:34px;margin:8px 0 2px}
.slider-ends{display:flex;justify-content:space-between;font-size:13px;color:var(--ink-soft)}
.sim-note{margin-top:20px;font-size:14px;color:var(--ink-soft);background:var(--paper);border-radius:12px;padding:12px 14px}
.sim-result{padding:24px}
.sr-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}
.sr-sub{font-size:18px;font-weight:700}
.sr-hint{font-size:13.5px;color:var(--ink-soft);margin-top:2px}
.sr-call{display:flex;gap:16px;align-items:center;margin-top:18px;padding:16px;border-radius:14px;border:1.5px solid}
.sr-call-1a{background:var(--cat1a-soft);border-color:#f3c7c3}
.sr-call-1b{background:var(--cat1b-soft);border-color:#bfe3dc}
.sr-call-title{font-size:12.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
.sr-call-big{font-size:27px;font-weight:800;letter-spacing:-.01em;line-height:1.15}
.sr-call-desc{font-size:14.5px;margin-top:2px}
.sr-report{margin-top:14px;font-size:14.5px;color:var(--ink-soft)}
.sr-report strong{color:var(--ink)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:18px}
.fact{background:var(--paper);border-radius:12px;padding:12px 14px;margin:0}
.fact dt{font-size:12.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-soft)}
.fact dd{margin:4px 0 0;font-size:16.5px;font-weight:650;font-variant-numeric:tabular-nums}
.margin-note{margin-top:16px;display:flex;gap:10px;align-items:flex-start;font-size:14.5px;border-radius:12px;padding:12px 14px}
.margin-ok{background:var(--primary-soft);color:var(--primary-deep)}
.margin-warn{background:#fdf1dc;color:#7a4a08}
.chart-wrap{margin-top:18px}
.legend{display:flex;flex-wrap:wrap;gap:16px;font-size:13.5px;color:var(--ink-soft);margin-top:8px}
.legend span{display:inline-flex;align-items:center;gap:7px}
.swatch{width:18px;height:4px;border-radius:2px;display:inline-block}

/* results table */
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:var(--radius);background:#fff;box-shadow:var(--shadow)}
table{border-collapse:collapse;width:100%;min-width:780px;font-size:15px}
th,td{text-align:left;padding:13px 16px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-soft);background:#f8fbfa;white-space:nowrap}
tbody tr:last-child td{border-bottom:none}
td{font-variant-numeric:tabular-nums}
.sub-name{font-weight:650}
.sub-cas{display:block;font-size:13px;color:var(--ink-soft);font-weight:400;margin-top:2px}
.ci{color:var(--ink-soft);font-size:13px}
.flag{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;color:#7a4a08;background:#fdf1dc;padding:3px 9px;border-radius:999px;margin-top:6px}
.table-note{margin-top:14px;font-size:13.5px;color:var(--ink-soft)}

/* quote */
.quote{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:24px;align-items:start}
.quote-config{padding:24px}
.q-label{font-size:15px;font-weight:700;margin-bottom:10px;display:block}
.qblock{margin-bottom:26px}
.qblock:last-child{margin-bottom:0}
.stepper{display:flex;align-items:center;gap:14px}
.stepper button{width:42px;height:42px;border-radius:12px;border:1.5px solid var(--line);background:#fff;font-size:22px;font-weight:700;color:var(--primary-deep);cursor:pointer;display:flex;align-items:center;justify-content:center}
.stepper button:hover{border-color:var(--primary)}
.stepper button:disabled{opacity:.4;cursor:not-allowed}
.stepper-val{font-size:26px;font-weight:750;min-width:40px;text-align:center;font-variant-numeric:tabular-nums}
.stepper-hint{font-size:14px;color:var(--ink-soft)}
.ta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.ta-opt{border:1.5px solid var(--line);border-radius:12px;background:#fff;padding:12px;text-align:left;cursor:pointer}
.ta-opt[aria-pressed="true"]{border-color:var(--primary);background:var(--primary-soft)}
.ta-opt strong{display:block;font-size:15px;color:var(--ink)}
.ta-opt span{font-size:13px;color:var(--ink-soft);display:block}
.ta-opt em{font-style:normal;font-size:12.5px;font-weight:700;color:var(--primary-deep)}
.addon{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px dashed var(--line)}
.addon:last-child{border-bottom:none}
.addon input{width:17px;height:17px;margin-top:3px;accent-color:var(--primary)}
.addon label{font-size:15px;color:var(--ink)}
.addon-sub{display:block;font-size:12.5px;color:var(--ink-soft)}
.addon-price{margin-left:auto;font-size:14px;color:var(--ink-soft);white-space:nowrap;font-variant-numeric:tabular-nums}
.quote-summary{padding:24px;position:sticky;top:92px}
.qs-title{font-size:18px;font-weight:750}
.qs-line{display:flex;justify-content:space-between;gap:12px;font-size:15px;padding:6px 0;color:var(--ink-soft)}
.qs-line strong{color:var(--ink)}
.qs-total{display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid var(--ink);margin-top:12px;padding-top:14px}
.qs-total .amt{font-size:30px;font-weight:800;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.qs-note{font-size:13px;color:var(--ink-soft);margin-top:10px}
.qs-cta{margin-top:16px;width:100%}
.qs-days{display:inline-flex;align-items:center;gap:8px;margin-top:14px;font-size:14.5px;color:var(--primary-deep);background:var(--primary-soft);border-radius:10px;padding:8px 12px}
.qs-inc{list-style:none;padding:0;margin:16px 0 0}
.qs-inc li{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--ink-soft);padding:3px 0}

/* faq */
.faq{max-width:780px}
.faq-item{border:1px solid var(--line);border-radius:14px;background:#fff;margin-bottom:10px;overflow:hidden}
.faq-q{width:100%;display:flex;justify-content:space-between;align-items:center;gap:14px;padding:16px 18px;background:none;border:none;font-size:16.5px;font-weight:650;color:var(--ink);cursor:pointer;text-align:left}
.faq-q:hover{color:var(--primary-deep)}
.faq-a{padding:0 18px 18px;color:var(--ink-soft);font-size:15.5px}
.chev{transition:transform .18s ease;flex:none}
.faq-q[aria-expanded="true"] .chev{transform:rotate(180deg)}

/* contact */
.contact-card{background:var(--ink);color:#eafaf7;border-radius:20px;padding:clamp(24px,4vw,48px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px}
.contact-card h2{color:#fff}
.contact-card .eyebrow{color:#7fd4c6}
.contact-lead{margin-top:14px;color:#c8e2dc;font-size:16.5px}
.contact-meta{margin-top:22px;font-size:14.5px;color:#a9cfc9;display:flex;flex-wrap:wrap;gap:8px 20px}
.contact-meta span{display:inline-flex;align-items:center;gap:7px}
.form-grid{display:grid;gap:14px}
.field label{display:block;font-size:14px;font-weight:600;margin-bottom:6px;color:#dcefeb}
.field input,.field select,.field textarea{width:100%;background:#fff;color:var(--ink);border:1.5px solid transparent;border-radius:11px;padding:11px 13px;font-size:15.5px;font-family:inherit}
.field textarea{min-height:110px;resize:vertical}
.field input:focus,.field select:focus,.field textarea:focus{outline:2.5px solid var(--accent);outline-offset:1px}
.form-error{color:#ffb08a;font-size:14px}
.form-success{background:#0f3833;border:1px solid #2f5a53;border-radius:14px;padding:22px}
.form-success h3{color:#fff;font-size:19px;display:flex;align-items:center;gap:10px}
.form-success p{color:#c8e2dc;margin-top:10px;font-size:15.5px}

/* footer */
.site-footer{border-top:1px solid var(--line);padding:28px 0;color:var(--ink-soft);font-size:14px}
.footer-inner{display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;align-items:center}

@media (max-width:960px){
  .hero-grid{grid-template-columns:1fr;gap:36px}
  .sim{grid-template-columns:1fr}
  .quote{grid-template-columns:1fr}
  .quote-summary{position:static}
  .contact-card{grid-template-columns:1fr}
}
@media (max-width:760px){
  .site-nav{display:none}
}
@media (max-width:540px){
  .brand-tag{display:none}
  .header-inner{gap:14px}
  section{padding:52px 0}
  .hero{padding:56px 0 64px}
}
@media (max-width:430px){
  .header-cta{display:none}
}
`;

/* ------------------------------ icons ------------------------------ */

function CheckIcon({ color = "#0e7569", size = 16 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M2.5 8.5l3.5 3.5 7-8" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowDownIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 2v11M3.5 9L8 13.5 12.5 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="chev" width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 5.5V10l3 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DocCheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M5 2h7l3 3v13H5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M7.5 10.5l2 2 3.5-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FlaskIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M7.5 2h5M8.5 2v6L3.6 17a1.8 1.8 0 0 0 1.6 2.6h9.6A1.8 1.8 0 0 0 16.4 17L11.5 8V2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 14.5h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function PercentIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <line x1="15.5" y1="4.5" x2="4.5" y2="15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="6.5" cy="6.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="13.5" cy="13.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function LogoMark() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="#0e7569" stroke="#0a4f47" strokeWidth="1" />
      <path d="M9 29.5C17 29.5 19 12.5 31.5 11" fill="none" stroke="#eafaf7" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31.5" cy="11" r="3.6" fill="#f5a524" stroke="#0a4f47" strokeWidth="1" />
    </svg>
  );
}

function Ghs07({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="GHS07 exclamation-mark pictogram">
      <polygon points="32,3 61,32 32,61 3,32" fill="#ffffff" stroke="#c62a21" strokeWidth="4" />
      <rect x="29.2" y="15" width="5.6" height="24" rx="2.8" fill="#101010" />
      <circle cx="32" cy="46.5" r="3.4" fill="#101010" />
    </svg>
  );
}

/* --------------------------- data visuals -------------------------- */

function DecisionAxis({ value }: { value: number }) {
  const min = -5;
  const max = -0.5;
  const W = 420;
  const H = 92;
  const pad = 16;
  const span = W - pad * 2;
  const x = (v: number) => pad + ((v - min) / (max - min)) * span;
  const thrX = x(THRESHOLD);
  const vx = x(Math.min(Math.max(value, min), max));
  const lx = Math.min(Math.max(vx, 58), W - 58);
  const barY = 44;
  const barH = 18;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
      aria-label={`log kmax ${value.toFixed(2)}; the 1A/1B boundary sits at minus 2.99`}>
      <rect x={pad} y={barY} width={thrX - pad} height={barH} rx="5" fill="#ddf0ec" />
      <rect x={thrX} y={barY} width={W - pad - thrX} height={barH} rx="5" fill="#fde8e6" />
      <text x={(pad + thrX) / 2} y={barY + 13} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0a5a50">1B</text>
      <text x={(thrX + W - pad) / 2} y={barY + 13} textAnchor="middle" fontSize="12" fontWeight="700" fill="#9e1b1b">1A</text>
      <line x1={thrX} y1={barY - 8} x2={thrX} y2={barY + barH + 8} stroke="#0b2b26" strokeWidth="2" strokeDasharray="4 3" />
      <text x={thrX} y={barY + barH + 24} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0b2b26">boundary −2.99</text>
      <line x1={vx} y1={16} x2={vx} y2={barY} stroke="#0e7569" strokeWidth="2" />
      <circle cx={vx} cy={barY + barH / 2} r="7.5" fill="#0e7569" stroke="#fff" strokeWidth="2" />
      <text x={lx} y={12} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#0a4f47">log kmax {value.toFixed(2)}</text>
      <text x={pad} y={barY + barH + 24} textAnchor="start" fontSize="11" fill="#3f5b57">−5.0</text>
      <text x={W - pad} y={barY + barH + 24} textAnchor="end" fontSize="11" fill="#3f5b57">−0.5</text>
    </svg>
  );
}

function DepletionChart({ logKmax }: { logKmax: number }) {
  const W = 460;
  const H = 250;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 40;
  const tMax = 120;
  const k = Math.pow(10, logKmax);
  const kThr = Math.pow(10, THRESHOLD);
  const dep = (kk: number, t: number) => 100 * (1 - Math.exp(-kk * t));
  const X = (t: number) => padL + (t / tMax) * (W - padL - padR);
  const Y = (d: number) => padT + (1 - d / 100) * (H - padT - padB);
  const pathFor = (kk: number) => {
    let d = "";
    for (let i = 0; i <= 60; i++) {
      const t = (i / 60) * tMax;
      d += `${i === 0 ? "M" : " L"}${X(t).toFixed(1)} ${Y(dep(kk, t)).toFixed(1)}`;
    }
    return d;
  };
  const endDep = dep(k, tMax);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
      aria-label={`Cysteine peptide depletion over 120 minutes for log kmax ${logKmax.toFixed(2)}: final depletion ${endDep.toFixed(1)} percent`}>
      {[0, 25, 50, 75, 100].map((d) => (
        <g key={d}>
          <line x1={padL} x2={W - padR} y1={Y(d)} y2={Y(d)} stroke="#e6eeeb" strokeWidth="1" />
          <text x={padL - 8} y={Y(d) + 4} textAnchor="end" fontSize="11.5" fill="#3f5b57">{d}</text>
        </g>
      ))}
      {[0, 30, 60, 90, 120].map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={Y(0)} y2={Y(0) + 5} stroke="#9db5b0" strokeWidth="1" />
          <text x={X(t)} y={Y(0) + 20} textAnchor="middle" fontSize="11.5" fill="#3f5b57">{t}</text>
        </g>
      ))}
      <text x={(padL + W - padR) / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#3f5b57" fontWeight="600">Incubation time (min)</text>
      <text transform={`translate(14 ${(padT + H - padB) / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#3f5b57" fontWeight="600">Peptide depletion (%)</text>
      <path d={pathFor(kThr)} fill="none" stroke="#8aa39e" strokeWidth="2" strokeDasharray="6 5" />
      <path d={pathFor(k)} fill="none" stroke="#0e7569" strokeWidth="3" strokeLinecap="round" />
      <circle cx={X(tMax)} cy={Y(endDep)} r="4.5" fill="#0e7569" stroke="#fff" strokeWidth="1.5" />
      <text x={X(tMax) - 8} y={Y(endDep) - 10} textAnchor="end" fontSize="12" fontWeight="700" fill="#0a4f47">{endDep.toFixed(1)}%</text>
    </svg>
  );
}

/* ---------------------------- sections ----------------------------- */

function SectionHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <div className="section-head">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {lead ? <p className="section-lead">{lead}</p> : null}
    </div>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a href="#top" className="brand" aria-label="kDPRA Sub-Category Service — back to top">
          <LogoMark />
          <span className="brand-text">
            <span className="brand-name">kDPRA Sub-Category Service</span>
            <span className="brand-tag">1A/1B potency calls for classified sensitisers</span>
          </span>
        </a>
        <nav className="site-nav" aria-label="Sections">
          <a href="#service">Service</a>
          <a href="#tool">Potency caller</a>
          <a href="#results">Results</a>
          <a href="#quote">Quote</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="btn btn-primary btn-sm header-cta" href="#contact" data-cta="header-book-call">Book a call</a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="wrap hero-grid">
        <div>
          <p className="eyebrow">OECD TG 442C · kinetic DPRA · GLP</p>
          <h1>Settle 1A vs 1B without a single animal.</h1>
          <p className="hero-lead">
            You already know it is a skin sensitiser. Our kDPRA sub-category service turns that
            Category 1 call into a defensible 1A or 1B potency call in 15 working days — GLP data,
            IUCLID-ready, fixed price per substance.
          </p>
          <div className="hero-actions">
            <a className="btn btn-accent" href="#contact" data-cta="hero-book-call">Book a 20-min scoping call</a>
            <a className="btn btn-ghost" href="#tool">Try the potency caller <ArrowDownIcon /></a>
          </div>
          <ul className="hero-trust">
            <li><CheckIcon color="#8fe3d3" /> Animal-free, in chemico</li>
            <li><CheckIcon color="#8fe3d3" /> EU CLP &amp; UN GHS aligned</li>
            <li><CheckIcon color="#8fe3d3" /> From €2,400 per substance</li>
            <li><CheckIcon color="#8fe3d3" /> Near-boundary repeats free</li>
          </ul>
        </div>
        <aside className="hero-card" aria-label="Example kDPRA potency call report">
          <div className="hc-top">
            <span className="hc-kicker">Latest call · batch K-2417</span>
            <span className="hc-status">Report issued</span>
          </div>
          <div className="hc-sub">Benzisothiazolin-3-one (BIT)</div>
          <div className="hc-cas">CAS 2634-33-5 · cysteine peptide · 6 time points · triplicate</div>
          <div className="hc-main">
            <div>
              <div className="hc-metric">log k<sub>max</sub> (95% CI)</div>
              <div className="hc-value">−0.86 <span>± 0.07</span></div>
            </div>
            <span className="badge badge-1a">Skin Sens. 1A</span>
          </div>
          <DecisionAxis value={-0.86} />
          <div className="hc-ghs">
            <Ghs07 size={52} />
            <div>
              <strong>GHS07 · Warning</strong><br />
              H317: May cause allergic skin reaction
            </div>
          </div>
          <div className="hc-scl">
            EU CLP generic SCL <strong>≥ 0.1%</strong> — mixtures above this level must carry the
            sensitisation label.
          </div>
        </aside>
      </div>
    </section>
  );
}

function WhySection() {
  const cards = [
    {
      icon: <DocCheckIcon />,
      title: "A bare Cat 1 invites questions",
      body: "Under EU CLP, ECHA expects sub-categorisation wherever the data allow it. Submitting a dossier with an un-sub-categorised sensitiser is the fastest route to a compliance query and a stalled registration.",
    },
    {
      icon: <FlaskIcon />,
      title: "The only animal-free 1A/1B call",
      body: "kDPRA is the one in chemico method inside OECD TG 442C that separates strong from moderate sensitisers. No local lymph node assay, no guinea pig maximisation study, no waiver argument to defend.",
    },
    {
      icon: <PercentIcon />,
      title: "0.1% vs 1.0% cascades everywhere",
      body: "The sub-category sets the generic concentration limit, which decides whether the mixtures across your portfolio carry H317. One number moves hundreds of downstream labels and safety data sheets.",
    },
  ];
  return (
    <section id="service">
      <div className="wrap">
        <SectionHead
          eyebrow="Why the sub-category matters"
          title="Category 1 was the answer. 1A or 1B is the question."
          lead="Agrochemical actives, preservatives, fragrance ingredients — once a substance is classified as a sensitiser, the potency sub-category drives concentration limits, labelling and dossier acceptance."
        />
        <div className="grid-3">
          {cards.map((c) => (
            <div className="card why-card" key={c.title}>
              <h3><span className="icon-tile">{c.icon}</span>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  const steps = [
    { when: "Day 0", title: "Scoping call & protocol lock", body: "We confirm solubility, select the vehicle and peptide, and fix the test concentration before anything ships." },
    { when: "Day 1–2", title: "Test item characterisation", body: "Purity, water content and stability in acetonitrile are verified so your kmax value is defensible." },
    { when: "Day 3–8", title: "kDPRA run", body: "Cysteine peptide, six incubation time points, triplicate UPLC-UV quantification at 220 nm." },
    { when: "Day 9–11", title: "Kinetic fit & QC", body: "kmax with 95% CI; calibration R² ≥ 0.99, replicate CV ≤ 15%, positive and negative controls in spec." },
    { when: "Day 12–15", title: "Sub-category call & pack", body: "Signed 1A/1B statement, IUCLID 7.4 export and an expert memo formatted for your CLP notification." },
  ];
  return (
    <section>
      <div className="wrap">
        <SectionHead
          eyebrow="How the service runs"
          title="Fifteen working days, substance to statement"
          lead="A single, transparent pipeline — you see every acceptance criterion and every raw chromatogram before the call is signed."
        />
        <div className="steps">
          {steps.map((s, i) => (
            <div className="step" key={s.title}>
              <div className="step-num">{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              <div className="step-when">{s.when}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SimulatorSection() {
  const [logKmax, setLogKmax] = useState(-2.31);
  const [sel, setSel] = useState<number | null>(3);
  const call = callOf(logKmax);
  const margin = Math.abs(logKmax - THRESHOLD);
  const k = Math.pow(10, logKmax);
  const exp = Math.floor(Math.log10(k));
  const man = k / Math.pow(10, exp);
  const current = sel !== null ? DEMO_SUBSTANCES[sel] : null;
  const callColor = call === "1A" ? "#7c1414" : "#0a5a50";

  return (
    <section id="tool">
      <div className="wrap">
        <SectionHead
          eyebrow="Interactive"
          title="Call 1A or 1B yourself"
          lead="Drag log kmax — the peptide-reactivity rate constant the kDPRA measures — and watch the sub-category, hazard labelling and concentration limits update exactly as our reporting pipeline produces them."
        />
        <div className="sim">
          <div className="card sim-controls">
            <span className="q-label">Pick a substance from a recent batch</span>
            <div className="chips">
              {DEMO_SUBSTANCES.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  className="chip"
                  aria-pressed={sel === i}
                  title={s.hint}
                  onClick={() => {
                    setSel(i);
                    setLogKmax(s.logKmax);
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <div className="slider-block">
              <div className="slider-head">
                <label htmlFor="logk-slider">Adjust log k<sub>max</sub></label>
                <span className="slider-val">{logKmax.toFixed(2)}</span>
              </div>
              <input
                id="logk-slider"
                type="range"
                min={-5}
                max={-0.5}
                step={0.01}
                value={logKmax}
                onChange={(e) => {
                  setLogKmax(parseFloat(e.target.value));
                  setSel(null);
                }}
              />
              <div className="slider-ends">
                <span>−5.0 · slow reactivity</span>
                <span>−0.5 · fast reactivity</span>
              </div>
            </div>
            <p className="sim-note">
              The OECD TG 442C kDPRA prediction model places the 1A/1B decision boundary at
              log kmax = −2.99. Everything on the right updates live against that boundary.
            </p>
          </div>

          <div className="card sim-result">
            <div className="sr-head">
              <div>
                <div className="sr-sub">{current ? current.name : "Your substance"}</div>
                <div className="sr-hint">
                  {current ? current.hint + " · measured in batch K-2417" : "Custom log kmax — paste your own value"}
                </div>
              </div>
              <span className={"badge badge-" + call.toLowerCase()}>Skin Sens. {call}</span>
            </div>

            <div className={"sr-call sr-call-" + call.toLowerCase()} aria-live="polite">
              <Ghs07 size={54} />
              <div>
                <div className="sr-call-title" style={{ color: callColor }}>Sub-category call</div>
                <div className="sr-call-big" style={{ color: callColor }}>Skin Sens. {call}</div>
                <div className="sr-call-desc" style={{ color: callColor }}>
                  {call === "1A" ? "Strong sensitiser — GHS07 · Warning · H317" : "Moderate sensitiser — GHS07 · Warning · H317"}
                </div>
              </div>
            </div>

            <p className="sr-report">
              Reported as <strong>Skin Sens. {call}, H317</strong> under EU CLP and UN GHS rev. 10.
            </p>

            <dl className="facts">
              <div className="fact">
                <dt>log k<sub>max</sub></dt>
                <dd>{logKmax.toFixed(2)}{current ? "" : ""}</dd>
              </div>
              <div className="fact">
                <dt>k<sub>max</sub> (L·mol⁻¹·min⁻¹)</dt>
                <dd>{man.toFixed(1)} × 10<sup>−{Math.abs(exp)}</sup></dd>
              </div>
              <div className="fact">
                <dt>EU CLP generic SCL</dt>
                <dd>{sclOf(call)}</dd>
              </div>
              <div className="fact">
                <dt>Mixture label trigger</dt>
                <dd>{call === "1A" ? "H317 at ≥ 0.1%" : "H317 at ≥ 1.0%"}</dd>
              </div>
            </dl>

            <div className={margin < 0.3 ? "margin-note margin-warn" : "margin-note margin-ok"}>
              {margin < 0.3
                ? `Only ${margin.toFixed(2)} log units from the −2.99 boundary. Our standard practice: a confirmatory repeat run, free of charge, before we sign the call.`
                : `${margin.toFixed(2)} log units clear of the −2.99 boundary — a robust, defensible call.`}
            </div>

            <div className="chart-wrap">
              <DepletionChart logKmax={logKmax} />
              <div className="legend">
                <span><span className="swatch" style={{ background: "#0e7569" }} />Your substance (k from log kmax {logKmax.toFixed(2)})</span>
                <span><span className="swatch" style={{ background: "#8aa39e" }} />Boundary substance (log kmax −2.99)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResultsSection() {
  const [seg, setSeg] = useState("All");
  const rows = RESULTS.filter((r) => seg === "All" || r.segment === seg);
  return (
    <section id="results">
      <div className="wrap">
        <SectionHead
          eyebrow="Batch K-2417"
          title="What a delivered call sheet looks like"
          lead="Every substance gets a log kmax with its 95% confidence interval, the sub-category call, the resulting EU concentration limit, and the margin to the decision boundary."
        />
        <div className="filters" role="group" aria-label="Filter results by segment">
          {["All", ...SEGMENTS].map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={seg === s} onClick={() => setSeg(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Substance</th>
                <th scope="col">Segment</th>
                <th scope="col">log kmax (95% CI)</th>
                <th scope="col">Sub-category</th>
                <th scope="col">EU SCL</th>
                <th scope="col">Margin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const call = callOf(r.logKmax);
                const margin = Math.abs(r.logKmax - THRESHOLD);
                return (
                  <tr key={r.name}>
                    <td>
                      <span className="sub-name">{r.name}</span>
                      <span className="sub-cas">{r.cas}</span>
                    </td>
                    <td>{r.segment}</td>
                    <td>
                      {r.logKmax.toFixed(2)} <span className="ci">± {r.ci.toFixed(2)}</span>
                      {margin < 0.3 && <span className="flag">near boundary — repeated</span>}
                    </td>
                    <td><span className={"badge badge-" + call.toLowerCase()}>Skin Sens. {call}</span></td>
                    <td>{sclOf(call)}</td>
                    <td>{margin.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          Illustrative prototype data, not measured results. Margins are given in log units from the
          −2.99 decision boundary; anything under 0.30 triggers a free confirmatory repeat.
        </p>
      </div>
    </section>
  );
}

const TURNAROUND = [
  { id: "standard", label: "Standard", days: "15 working days", mult: 1, note: "base price" },
  { id: "expedited", label: "Expedited", days: "7 working days", mult: 1.35, note: "+35%" },
  { id: "priority", label: "Priority", days: "3 working days", mult: 1.9, note: "+90%" },
];

const ADDONS = [
  { id: "iuclid", label: "IUCLID 7.4 dossier section", sub: "per substance", price: 600, per: "substance" as const },
  { id: "readacross", label: "Read-across justification memo", sub: "per project", price: 900, per: "project" as const },
  { id: "statement", label: "Signed expert statement for ECHA", sub: "per project", price: 750, per: "project" as const },
];

function QuoteSection({ onRequestQuote }: { onRequestQuote: (brief: string) => void }) {
  const [count, setCount] = useState(4);
  const [ta, setTa] = useState("expedited");
  const [addons, setAddons] = useState<string[]>(["iuclid"]);

  const chosenTa = TURNAROUND.find((t) => t.id === ta) || TURNAROUND[0];
  const disc = count >= 6 ? 0.85 : count >= 3 ? 0.9 : 1;
  const perSub = 2400 * chosenTa.mult * disc;
  const subTotal = perSub * count;
  const chosenAddons = ADDONS.filter((a) => addons.includes(a.id));
  const addonTotal = chosenAddons.reduce((s, a) => s + (a.per === "substance" ? a.price * count : a.price), 0);
  const total = subTotal + addonTotal;

  const toggleAddon = (id: string) =>
    setAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const requestQuote = () => {
    const addonTxt = chosenAddons.map((a) => a.label).join(", ");
    onRequestQuote(
      `Quote request — ${count} substance(s), ${chosenTa.label} turnaround (${chosenTa.days})` +
        (addonTxt ? `, add-ons: ${addonTxt}` : "") +
        `. Indicative total ${eur.format(total)}.`
    );
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="quote">
      <div className="wrap">
        <SectionHead
          eyebrow="Indicative pricing"
          title="Build your batch"
          lead="Fixed per-substance pricing with volume discounts. A firm quote is issued after the scoping call — once we have confirmed solubility, nothing changes mid-study."
        />
        <div className="quote">
          <div className="card quote-config">
            <div className="qblock">
              <span className="q-label">How many substances?</span>
              <div className="stepper">
                <button type="button" aria-label="Remove one substance" onClick={() => setCount((c) => Math.max(1, c - 1))} disabled={count <= 1}>−</button>
                <span className="stepper-val" aria-live="polite">{count}</span>
                <button type="button" aria-label="Add one substance" onClick={() => setCount((c) => Math.min(24, c + 1))} disabled={count >= 24}>+</button>
                <span className="stepper-hint">substances · 2 g of each, plus purity certificate</span>
              </div>
            </div>

            <div className="qblock">
              <span className="q-label" id="ta-label">Turnaround</span>
              <div className="ta-grid" role="group" aria-labelledby="ta-label">
                {TURNAROUND.map((t) => (
                  <button key={t.id} type="button" className="ta-opt" aria-pressed={ta === t.id} onClick={() => setTa(t.id)}>
                    <strong>{t.label}</strong>
                    <span>{t.days}</span>
                    <em>{t.note}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="qblock">
              <span className="q-label">Add-ons</span>
              {ADDONS.map((a) => (
                <div className="addon" key={a.id}>
                  <input type="checkbox" id={a.id} checked={addons.includes(a.id)} onChange={() => toggleAddon(a.id)} />
                  <label htmlFor={a.id}>
                    {a.label}
                    <span className="addon-sub">{a.sub}</span>
                  </label>
                  <span className="addon-price">{eur.format(a.price)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card quote-summary">
            <div className="qs-title">Indicative total</div>
            <div className="qs-line">
              <span>Substances × rate</span>
              <strong>{count} × {eur.format(perSub)}</strong>
            </div>
            <div className="qs-line">
              <span>Volume discount</span>
              <strong>{disc < 1 ? `−${Math.round((1 - disc) * 100)}%` : "—"}</strong>
            </div>
            <div className="qs-line">
              <span>Turnaround</span>
              <strong>{chosenTa.label} ({chosenTa.days})</strong>
            </div>
            {chosenAddons.map((a) => (
              <div className="qs-line" key={a.id}>
                <span>{a.label}</span>
                <strong>{eur.format(a.per === "substance" ? a.price * count : a.price)}</strong>
              </div>
            ))}
            <div className="qs-total">
              <span>Total</span>
              <span className="amt">{eur.format(total)}</span>
            </div>
            <div className="qs-days"><ClockIcon /> Report pack delivered in {chosenTa.days}</div>
            <ul className="qs-inc">
              <li><CheckIcon size={14} /> GLP report with raw chromatograms</li>
              <li><CheckIcon size={14} /> Signed 1A/1B sub-category statement</li>
              <li><CheckIcon size={14} /> Free repeat within 0.30 log units of the boundary</li>
              <li><CheckIcon size={14} /> 30-min review call with the study director</li>
            </ul>
            <button type="button" className="btn btn-primary qs-cta" onClick={requestQuote} data-cta="request-quote">
              Request this quote
            </button>
            <p className="qs-note">Indicative pricing for planning only. A fixed quote follows the scoping call.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  const items = [
    {
      q: "Is kDPRA accepted by regulators?",
      a: "The kinetic protocol is part of OECD TG 442C (2023 update) and is used under EU CLP and UN GHS to sub-categorise skin sensitisers. We deliver GLP-compliant reports with IUCLID-formatted summaries, ready to drop into your notification or registration dossier.",
    },
    {
      q: "Our substance is poorly soluble — can you still test it?",
      a: "We screen vehicles (acetonitrile, water/acetonitrile, isopropanol) during characterisation on day one. If no vehicle keeps the test item in solution at the required concentration, we tell you before you pay and propose an alternative weight-of-evidence route instead.",
    },
    {
      q: "How close to the boundary is too close?",
      a: "Within 0.30 log units of −2.99 we flag the call as near-boundary and repeat the run free of charge. If the repeat confirms the result, both runs are reported with a combined confidence interval; if not, we report the more conservative call.",
    },
    {
      q: "What do you need from us to start?",
      a: "Two grams of test item, a purity certificate, and your existing Category 1 data package for context. That is enough to lock a protocol on the scoping call and start the clock the same day.",
    },
    {
      q: "Do you handle UVCBs and multi-constituent substances?",
      a: "Yes. We run them with constituent-weighted interpretation and state the limitation explicitly in the report, so reviewers see exactly how the call was derived.",
    },
  ];
  return (
    <section id="faq">
      <div className="wrap">
        <SectionHead eyebrow="Questions" title="What sponsors usually ask first" />
        <div className="faq">
          {items.map((item, i) => (
            <div className="faq-item" key={item.q}>
              <button type="button" className="faq-q" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>{item.q}</span>
                <ChevronIcon />
              </button>
              {open === i && (
                <div className="faq-a">
                  <p>{item.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactSection({ prefill }: { prefill: string }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [segment, setSegment] = useState("Crop protection");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (prefill) {
      setMessage(prefill);
      setSent(false);
    }
  }, [prefill]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Please enter a valid work email so the study director can reply.");
      return;
    }
    setError("");
    setSent(true);
  };

  return (
    <section id="contact">
      <div className="wrap">
        <div className="contact-card">
          <div>
            <p className="eyebrow">Next step</p>
            <h2>Send us your Category 1 list.</h2>
            <p className="contact-lead">
              Paste your substances into the brief — or just tell us how many. A study director
              replies within one working day with a per-substance plan, solubility risks flagged,
              and a fixed quote.
            </p>
            <div className="contact-meta">
              <span><CheckIcon color="#8fe3d3" size={14} /> GLP facility · Cork, Ireland</span>
              <span><CheckIcon color="#8fe3d3" size={14} /> subcat@kdpra-labs.example</span>
              <span><CheckIcon color="#8fe3d3" size={14} /> Reply within 1 working day</span>
            </div>
          </div>
          <div>
            {sent ? (
              <div className="form-success" role="status">
                <h3>
                  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <circle cx="12" cy="12" r="10" fill="none" stroke="#8fe3d3" strokeWidth="2" />
                    <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#8fe3d3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Brief received — thank you.
                </h3>
                <p>
                  A study director will reply to {email} within one working day with a per-substance
                  plan and a fixed quote. Nothing is sent anywhere in this prototype — the brief stays
                  in your browser.
                </p>
                <button type="button" className="btn btn-ghost" style={{ marginTop: 18 }} onClick={() => setSent(false)}>
                  Send another brief
                </button>
              </div>
            ) : (
              <form className="form-grid" onSubmit={submit} noValidate>
                <div className="field">
                  <label htmlFor="c-email">Work email</label>
                  <input id="c-email" type="email" value={email} placeholder="name@company.com" onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="c-company">Company</label>
                  <input id="c-company" type="text" value={company} placeholder="e.g. Corteva Agriscience" onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="c-segment">Primary segment</label>
                  <select id="c-segment" value={segment} onChange={(e) => setSegment(e.target.value)}>
                    <option>Crop protection</option>
                    <option>Fragrance &amp; flavours</option>
                    <option>Industrial &amp; specialty chemicals</option>
                    <option>Regulatory consultancy</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="c-msg">Brief</label>
                  <textarea id="c-msg" value={message} placeholder="Substance names, CAS numbers, target dates…" onChange={(e) => setMessage(e.target.value)} />
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button type="submit" className="btn btn-accent" data-cta="send-brief">
                  Book a 20-min scoping call
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <span>kDPRA Sub-Category Service — Kinetic Peptide Assays Ltd.</span>
        <span>Illustrative data throughout · OECD TG 442C (2023) · EU CLP 1272/2008 · UN GHS rev. 10</span>
      </div>
    </footer>
  );
}

/* ------------------------------- app ------------------------------- */

export default function App() {
  const [brief, setBrief] = useState("");
  return (
    <>
      <style>{css}</style>
      <Header />
      <main>
        <Hero />
        <WhySection />
        <ProcessSection />
        <SimulatorSection />
        <ResultsSection />
        <QuoteSection onRequestQuote={setBrief} />
        <FaqSection />
        <ContactSection prefill={brief} />
      </main>
      <Footer />
    </>
  );
}
