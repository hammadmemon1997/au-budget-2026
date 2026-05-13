import { useState, useEffect, useRef } from "react";

/* ─── GOOGLE FONTS ──────────────────────────────────────────────────────────── */
const FontLink = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');

    * { box-sizing: border-box; }

    :root {
      --gold: #c9a227;
      --gold-light: #e8c84a;
      --gold-dim: rgba(201,162,39,0.15);
      --dark: #080c18;
      --surface: #0d1525;
      --surface2: #111d30;
      --green: #3ecf8e;
      --red: #f06060;
      --purple: #a07aff;
      --dim: #556070;
      --muted: #8899aa;
      --light: #dde8f0;
    }

    body { margin: 0; }

    input[type=range] {
      -webkit-appearance: none;
      width: 100%;
      height: 4px;
      background: rgba(255,255,255,0.08);
      border-radius: 2px;
      outline: none;
    }
    input[type=range]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 18px; height: 18px;
      border-radius: 50%;
      background: var(--gold);
      cursor: pointer;
      border: 3px solid var(--dark);
      box-shadow: 0 0 0 1px var(--gold);
      transition: transform 0.15s;
    }
    input[type=range]::-webkit-slider-thumb:hover { transform: scale(1.2); }
    input[type=range]::-moz-range-thumb {
      width: 18px; height: 18px;
      border-radius: 50%;
      background: var(--gold);
      cursor: pointer;
      border: 3px solid var(--dark);
    }

    .tab-btn { transition: all 0.2s ease; }
    .tab-btn:hover { opacity: 0.85; transform: translateY(-1px); }

    .scenario-btn { transition: all 0.15s ease; }
    .scenario-btn:hover { transform: translateY(-2px); }

    .action-btn { transition: all 0.2s ease; }
    .action-btn:hover { opacity: 0.8; }

    .pill-btn { transition: all 0.15s ease; }
    .pill-btn:hover { opacity: 0.85; }

    @keyframes fadeSlideIn {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .fade-in { animation: fadeSlideIn 0.35s ease both; }

    @keyframes pulseGold {
      0%,100% { box-shadow: 0 0 0 0 rgba(201,162,39,0.4); }
      50%      { box-shadow: 0 0 0 8px rgba(201,162,39,0); }
    }
    .pulse { animation: pulseGold 2s ease infinite; }

    @keyframes shimmer {
      0%   { background-position: -200% center; }
      100% { background-position: 200% center; }
    }
    .shimmer-text {
      background: linear-gradient(90deg, #c9a227 0%, #f0d060 40%, #c9a227 60%, #f0d060 100%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 3s linear infinite;
    }

    .check-custom { display: none; }
    .check-label {
      display: flex; align-items: center; gap: 10px;
      cursor: pointer; user-select: none;
    }
    .check-box {
      width: 18px; height: 18px; border-radius: 4px;
      border: 1.5px solid var(--dim);
      display: flex; align-items: center; justify-content: center;
      transition: all 0.15s; flex-shrink: 0;
      background: transparent;
    }
    .check-custom:checked + .check-label .check-box {
      background: var(--gold); border-color: var(--gold);
    }
    .check-tick { display: none; }
    .check-custom:checked + .check-label .check-tick { display: block; }

    .row-hover { transition: background 0.15s; }
    .row-hover:hover { background: rgba(255,255,255,0.025) !important; }

    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(201,162,39,0.3); border-radius: 2px; }
  `}</style>
);

/* ─── TAX LOGIC ─────────────────────────────────────────────────────────────── */
const BRACKETS = {
  "2025-26": [[0,18200,0],[18201,45000,.16],[45001,135000,.30],[135001,190000,.37],[190001,Infinity,.45]],
  "2026-27": [[0,18200,0],[18201,45000,.15],[45001,135000,.30],[135001,190000,.37],[190001,Infinity,.45]],
  "2027-28": [[0,18200,0],[18201,45000,.14],[45001,135000,.30],[135001,190000,.37],[190001,Infinity,.45]],
};

function calcIT(income, year) {
  let t = 0;
  for (const [mn,mx,r] of BRACKETS[year]) {
    if (income <= mn) break;
    t += (Math.min(income,mx) - mn) * r;
  }
  return Math.max(0, t);
}

function calcMedicare(gross) {
  if (gross <= 26000) return 0;
  if (gross <= 32500) return (gross - 26000) * 0.10;
  return gross * 0.02;
}

function calcLITO(ti) {
  if (ti <= 37500) return 700;
  if (ti <= 45000) return 700 - (ti - 37500) * 0.05;
  if (ti <= 66667) return Math.max(0, 325 - (ti - 45000) * 0.015);
  return 0;
}

function margRate(income, year = "2026-27") {
  for (let i = BRACKETS[year].length - 1; i >= 0; i--) {
    if (income >= BRACKETS[year][i][0]) return BRACKETS[year][i][2];
  }
  return 0;
}

// QA FIX: floor net tax at 0, cap take-home at gross
function netTax(gross, taxable, year, wato = 0) {
  const raw = Math.max(0, calcIT(taxable, year) - calcLITO(taxable)) + calcMedicare(gross);
  return Math.max(0, raw - wato);
}

// CGT old: 50% discount, marginal rate stacked on income
function cgtOld(gain, baseIncome, year = "2026-27") {
  const dg = gain * 0.5;
  return Math.max(0, calcIT(baseIncome + dg, year) - calcIT(baseIncome, year));
}

// CGT new: CPI-indexed real gain, 30% minimum
// QA FIX: correctly applies "at least 30%" not "greater of marginal and 30%"
// If marginal > 30%: pay marginal on real gain. If marginal < 30%: pay 30% minimum.
function cgtNew(gain, baseIncome, cpiRate, year = "2027-28") {
  const realGain = Math.max(0, gain * (1 - cpiRate));
  if (realGain === 0) return 0;
  const mr = margRate(baseIncome + realGain, year);
  // pay whichever is greater — marginal rate on real gain OR 30% flat minimum
  return realGain * Math.max(mr, 0.30);
}

const fmt = v => new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD",maximumFractionDigits:0}).format(v);
const fmtPct = (v, total) => total > 0 ? Math.min(100,(v/total*100)) : 0;
const clamp = (v, mn, mx) => Math.min(mx, Math.max(mn, v));

/* ─── ANIMATED NUMBER ───────────────────────────────────────────────────────── */
function AnimNum({ value, dur = 650, prefix = "", suffix = "" }) {
  const [disp, setDisp] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const start = prev.current, end = value;
    prev.current = value;
    if (start === end) return;
    const t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setDisp(Math.round(start + (end - start) * e));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]);
  // QA FIX: handle negative values correctly
  const abs = Math.abs(disp);
  const sign = disp < 0 ? "-" : "";
  return <>{sign}{prefix}{abs.toLocaleString("en-AU")}{suffix}</>;
}

/* ─── DESIGN TOKENS ─────────────────────────────────────────────────────────── */
const G = "#c9a227", GL = "#e8c84a", GD = "rgba(201,162,39,0.12)";
const DK = "#080c18", SU = "#0d1525", SU2 = "#111d30";
const GR = "#3ecf8e", RD = "#f06060", PU = "#a07aff";
const DIM = "#556070", MU = "#8899aa", LT = "#dde8f0";
const PL = "'Playfair Display', Georgia, serif";
const DM = "'DM Sans', system-ui, sans-serif";

/* ─── REUSABLE COMPONENTS ───────────────────────────────────────────────────── */
const Card = ({ children, style = {}, glow = false }) => (
  <div style={{
    background: SU2,
    border: `1px solid ${glow ? "rgba(201,162,39,0.35)" : "rgba(255,255,255,0.06)"}`,
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: glow ? "0 0 24px rgba(201,162,39,0.08), inset 0 1px 0 rgba(201,162,39,0.1)" : "0 2px 12px rgba(0,0,0,0.3)",
    ...style,
  }}>{children}</div>
);

const CardHead = ({ children, icon }) => (
  <div style={{
    padding: "12px 20px", display: "flex", alignItems: "center", gap: 8,
    borderBottom: "1px solid rgba(255,255,255,0.05)",
    background: "rgba(0,0,0,0.2)",
  }}>
    {icon && <span style={{ fontSize: 14 }}>{icon}</span>}
    <span style={{ fontSize: 10, letterSpacing: "2.5px", color: MU, textTransform: "uppercase", fontFamily: DM, fontWeight: 600 }}>
      {children}
    </span>
  </div>
);

const Badge = ({ children, color = G }) => (
  <span style={{
    display: "inline-block", fontSize: 9, letterSpacing: "1.5px", fontWeight: 700,
    padding: "3px 8px", borderRadius: 4, border: `1px solid ${color}`,
    color, fontFamily: DM, textTransform: "uppercase",
  }}>{children}</span>
);

const Divider = () => <div style={{ height: 1, background: "rgba(255,255,255,0.05)", margin: "0" }} />;

/* ─── DATA ──────────────────────────────────────────────────────────────────── */
const SCENARIOS = [
  { label: "Nurse",      income: 75000,  emoji: "🏥" },
  { label: "Teacher",    income: 85000,  emoji: "📚" },
  { label: "Tradie",     income: 95000,  emoji: "🔨" },
  { label: "Avg Worker", income: 70000,  emoji: "💼" },
  { label: "Sr Manager", income: 150000, emoji: "📊" },
];

const KEY_CHANGES = [
  { icon:"📉", title:"Tax Rate 16% → 15%",       detail:"Lowest bracket cut from 1 July 2026. Drops to 14% in 2027–28",             when:"Now",     color:GR },
  { icon:"🧾", title:"$1,000 Instant Deduction",  detail:"No receipts needed. 6.2M workers benefit, avg saving $205 per year",        when:"2026–27", color:G  },
  { icon:"💰", title:"$250 WATO Offset",           detail:"Permanent $250 offset for 13M Australian workers. Includes sole traders",   when:"2027–28", color:G  },
  { icon:"🏠", title:"Negative Gearing Reform",    detail:"New builds only from 1 July 2027. Properties before Budget night exempt",   when:"2027–28", color:RD },
  { icon:"📈", title:"CGT Overhaul",               detail:"50% discount → CPI indexation + 30% minimum tax from 1 July 2027",         when:"2027–28", color:RD },
  { icon:"🏭", title:"$20k Asset Write-Off",       detail:"Made permanent for small businesses under $10M turnover",                   when:"Now",     color:GR },
  { icon:"🏦", title:"2-Year Loss Carry-Back",     detail:"Permanent for companies up to $1B turnover. Benefit 85,000 businesses",     when:"2026–27", color:GR },
];

const GRANDFATHER_RULES = [
  { status:"✅ SAFE",       color:GR, desc:"Purchased before 7:30pm AEST 12 May 2026",     detail:"Pre-2027 gains protected by 50% discount. Post-2027 gains use new rules." },
  { status:"⚠️ TRANSITION", color:G,  desc:"Contract signed before Budget night, unsettled", detail:"Treated as pre-Budget purchase. Grandfathered rules apply in full."        },
  { status:"❌ NEW RULES",  color:RD, desc:"Established property/shares after 12 May 2026", detail:"Full new CGT from 1 July 2027: CPI indexation + 30% minimum tax."          },
  { status:"🏗️ CHOICE",    color:PU, desc:"New build residential properties",               detail:"Choose: 50% discount OR CPI indexation + 30% min. Pick the better."       },
];

/* ─── MAIN COMPONENT ────────────────────────────────────────────────────────── */
export default function BudgetCalc() {
  const [income,   setIncome]   = useState(90000);
  const [dedn,     setDedn]     = useState(true);
  const [hasProp,  setHasProp]  = useState(false);
  const [tab,      setTab]      = useState("income");

  // CGT state
  const [gain,     setGain]     = useState(200000);
  const [purch,    setPurch]    = useState("before"); // "before"|"after"
  const [cpi,      setCpi]      = useState(15);
  const [atype,    setAtype]    = useState("shares"); // "shares"|"property"|"newbuild"

  /* ── derived ── */
  const gross    = clamp(income || 0, 0, 500000);
  const taxable  = dedn ? Math.max(0, gross - 1000) : gross;

  const n2526 = netTax(gross, gross,    "2025-26", 0);
  const n2627 = netTax(gross, taxable,  "2026-27", 0);
  // QA FIX: WATO ($250) only kicks in for income earners, floor at 0
  const n2728 = netTax(gross, taxable,  "2027-28", gross > 0 ? 250 : 0);

  // QA FIX: guard against negative savings display
  const s2627 = Math.max(0, n2526 - n2627);
  const s2728 = Math.max(0, n2526 - n2728);
  const wkly  = s2627 > 0 ? Math.round(s2627 / 52) : 0;

  const effRate = (net, g) => g > 0 ? clamp((net / g) * 100, 0, 100).toFixed(1) : "0.0";

  /* ── CGT derived ── */
  const rawGain  = clamp(gain || 0, 0, 10000000);
  const cpiRate  = cpi / 100;

  const cgtA = cgtOld(rawGain, gross, "2026-27");
  // QA FIX: for newbuild, compare old (2027-28 brackets) vs new, pick better for investor
  const cgtB = atype === "newbuild"
    ? Math.min(cgtOld(rawGain, gross, "2027-28"), cgtNew(rawGain, gross, cpiRate))
    : cgtNew(rawGain, gross, cpiRate);

  const isGf  = purch === "before";
  // QA FIX: show actual payable (old if grandfathered), and diff only for post-budget
  const cgtPayable = isGf ? cgtA : cgtB;
  const cgtDiff    = cgtB - cgtA; // positive = worse under new rules

  const rows = [
    { year:"2025–26", net:n2526, take:gross-n2526, label:"Current year",              hi:false },
    { year:"2026–27", net:n2627, take:gross-n2627, label:"Tax cut + $1k deduction",   hi:true  },
    { year:"2027–28", net:n2728, take:gross-n2728, label:"Further cut + $250 WATO",   hi:false },
  ];

  /* ── render helpers ── */
  const TabBtn = ({ id, icon, label }) => (
    <button className="tab-btn" onClick={() => setTab(id)} style={{
      flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:6,
      padding:"11px 16px", borderRadius:10,
      background: tab===id ? G : "rgba(255,255,255,0.04)",
      color: tab===id ? DK : MU,
      border: `1px solid ${tab===id ? G : "rgba(255,255,255,0.07)"}`,
      fontFamily:DM, fontWeight: tab===id ? 700 : 400, fontSize:13, cursor:"pointer",
      boxShadow: tab===id ? `0 2px 16px rgba(201,162,39,0.25)` : "none",
    }}>
      <span>{icon}</span><span>{label}</span>
    </button>
  );

  return (
    <div style={{ minHeight:"100vh", background:DK, fontFamily:DM, color:LT, overflowX:"hidden" }}>
      <FontLink />

      {/* ── HERO HEADER ── */}
      <div style={{
        position:"relative", overflow:"hidden",
        background:`linear-gradient(160deg, #0d1a2e 0%, #0a1220 60%, ${DK} 100%)`,
        borderBottom:"1px solid rgba(201,162,39,0.2)",
        padding:"36px 20px 32px",
      }}>
        {/* Decorative grid */}
        <div style={{
          position:"absolute", inset:0, opacity:0.04,
          backgroundImage:"linear-gradient(rgba(201,162,39,1) 1px, transparent 1px), linear-gradient(90deg, rgba(201,162,39,1) 1px, transparent 1px)",
          backgroundSize:"40px 40px",
        }} />
        {/* Glow blob */}
        <div style={{
          position:"absolute", top:-40, left:"50%", transform:"translateX(-50%)",
          width:500, height:200, borderRadius:"50%",
          background:"radial-gradient(ellipse, rgba(201,162,39,0.12) 0%, transparent 70%)",
          pointerEvents:"none",
        }} />

        <div style={{ position:"relative", textAlign:"center", maxWidth:640, margin:"0 auto" }}>
          <div style={{
            display:"inline-flex", alignItems:"center", gap:8,
            background:"rgba(201,162,39,0.12)", border:"1px solid rgba(201,162,39,0.3)",
            borderRadius:20, padding:"5px 14px", marginBottom:16,
          }}>
            <span style={{ fontSize:14 }}>🇦🇺</span>
            <span style={{ fontSize:10, letterSpacing:"2.5px", color:G, fontWeight:700, textTransform:"uppercase" }}>
              Federal Budget 2026–27 · Announced 12 May 2026
            </span>
          </div>

          <h1 style={{
            margin:"0 0 10px", fontFamily:PL, fontWeight:600,
            fontSize:"clamp(24px,6vw,42px)", lineHeight:1.15,
            color:"#f0e8d0", letterSpacing:"-0.5px",
          }}>
            How Does This Budget<br/>
            <span className="shimmer-text">Affect You?</span>
          </h1>
          <p style={{ margin:0, color:MU, fontSize:13, letterSpacing:"0.3px", lineHeight:1.6 }}>
            Income tax savings · Capital gains tax comparison · Negative gearing rules
          </p>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ maxWidth:720, margin:"0 auto", padding:"24px 16px 40px" }}>

        {/* TABS */}
        <div style={{ display:"flex", gap:8, marginBottom:24 }}>
          <TabBtn id="income" icon="💼" label="Income Tax Calculator" />
          <TabBtn id="cgt"    icon="📈" label="CGT Comparison" />
        </div>

        {/* ══════════ INCOME TAB ══════════ */}
        {tab === "income" && (
          <div className="fade-in">

            {/* Scenario pills */}
            <div style={{ marginBottom:18 }}>
              <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", marginBottom:10, fontWeight:600 }}>
                Quick Scenarios
              </div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {SCENARIOS.map(s => {
                  const active = gross === s.income;
                  return (
                    <button key={s.label} className="scenario-btn" onClick={() => setIncome(s.income)} style={{
                      background: active ? G : "rgba(255,255,255,0.05)",
                      color: active ? DK : MU,
                      border: `1px solid ${active ? G : "rgba(255,255,255,0.08)"}`,
                      borderRadius:8, padding:"7px 14px", fontSize:12,
                      cursor:"pointer", fontFamily:DM, fontWeight: active ? 700 : 400,
                      boxShadow: active ? "0 2px 12px rgba(201,162,39,0.3)" : "none",
                    }}>
                      {s.emoji} {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Income input card */}
            <Card style={{ marginBottom:18 }} glow>
              <CardHead icon="✏️">Your Annual Taxable Income</CardHead>
              <div style={{ padding:"20px 20px 16px" }}>

                {/* Big input */}
                <div style={{ display:"flex", alignItems:"baseline", gap:6, marginBottom:14 }}>
                  <span style={{ fontFamily:PL, fontSize:28, color:G, fontWeight:400, lineHeight:1 }}>$</span>
                  <input type="number" value={income} min={0} max={500000} step={1000}
                    onChange={e => setIncome(Number(e.target.value))}
                    style={{
                      flex:1, background:"transparent", border:"none",
                      borderBottom:`2px solid ${G}`, color:LT,
                      fontFamily:PL, fontSize:32, fontWeight:400,
                      outline:"none", padding:"4px 0", width:"100%",
                    }} />
                </div>

                {/* Slider */}
                <input type="range" min={0} max={300000} step={1000}
                  value={Math.min(gross, 300000)}
                  onChange={e => setIncome(Number(e.target.value))}
                  style={{ marginBottom:4 }} />
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:DIM, marginBottom:16 }}>
                  <span>$0</span><span>$150k</span><span>$300k</span>
                </div>

                <Divider />
                <div style={{ paddingTop:16, display:"flex", flexWrap:"wrap", gap:20 }}>
                  {[
                    { id:"dedn", state:dedn,    set:setDedn,    label:"Claim $1,000 instant work deduction" },
                    { id:"prop", state:hasProp, set:setHasProp, label:"I own investment property" },
                  ].map(({ id, state, set, label }) => (
                    <div key={id} style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer" }}
                      onClick={() => set(!state)}>
                      <div style={{
                        width:18, height:18, borderRadius:4, flexShrink:0,
                        border:`1.5px solid ${state ? G : DIM}`,
                        background: state ? G : "transparent",
                        display:"flex", alignItems:"center", justifyContent:"center",
                        transition:"all 0.15s",
                      }}>
                        {state && <span style={{ fontSize:11, color:DK, fontWeight:900, lineHeight:1 }}>✓</span>}
                      </div>
                      <span style={{ fontSize:13, color: state ? LT : MU, fontWeight: state ? 500 : 400 }}>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Big savings hero — QA FIX: only show when income is taxable */}
            {gross > 18200 && s2627 > 0 && (
              <div className="pulse" style={{
                background:`linear-gradient(135deg, rgba(201,162,39,0.14) 0%, rgba(201,162,39,0.04) 100%)`,
                border:`1px solid rgba(201,162,39,0.4)`,
                borderRadius:12, padding:"28px 20px", marginBottom:18, textAlign:"center",
                position:"relative", overflow:"hidden",
              }}>
                <div style={{
                  position:"absolute", top:-30, right:-30, width:120, height:120,
                  borderRadius:"50%", background:"radial-gradient(circle, rgba(201,162,39,0.12), transparent 70%)",
                }} />
                <div style={{ fontSize:10, letterSpacing:"2.5px", color:MU, textTransform:"uppercase", marginBottom:10, fontWeight:600 }}>
                  Your Annual Tax Saving · 2026–27
                </div>
                <div style={{ fontFamily:PL, fontSize:"clamp(44px,10vw,68px)", color:G, lineHeight:1, fontWeight:600, marginBottom:8 }}>
                  +$<AnimNum value={Math.round(s2627)} />
                </div>
                <div style={{ fontSize:13, color:MU, lineHeight:1.8 }}>
                  ≈&nbsp;
                  <strong style={{ color:G }}>${wkly}/week</strong>
                  &nbsp;extra ·&nbsp;
                  <strong style={{ color:G }}>{Math.round(s2627 / 5.50)} coffees</strong>/yr ☕
                </div>
                {s2728 > s2627 && (
                  <div style={{
                    marginTop:14, paddingTop:14, borderTop:"1px solid rgba(201,162,39,0.2)",
                    fontSize:12, color:DIM,
                  }}>
                    By 2027–28: up to&nbsp;
                    <strong style={{ color:"#e0c870" }}>{fmt(Math.round(s2728))}</strong>
                    &nbsp;total annual saving
                  </div>
                )}
              </div>
            )}

            {/* Year-by-year table */}
            <Card style={{ marginBottom:18 }}>
              <CardHead icon="📅">Year-by-Year Comparison</CardHead>
              {rows.map((row, i) => {
                const barW = fmtPct(row.net, gross);
                // QA FIX: clamp take-home display to gross (WATO can't make you richer than income)
                const displayTake = Math.min(row.take, gross);
                return (
                  <div key={row.year}>
                    <div className="row-hover" style={{
                      padding:"16px 20px",
                      background: row.hi ? "rgba(201,162,39,0.05)" : "transparent",
                      display:"flex", alignItems:"center", gap:14,
                    }}>
                      {/* Year label */}
                      <div style={{ flex:"0 0 96px" }}>
                        <div style={{
                          fontFamily:PL, fontSize:15,
                          color: row.hi ? G : LT,
                          fontWeight: row.hi ? 700 : 400,
                        }}>{row.year}</div>
                        <div style={{ fontSize:10, color:DIM, marginTop:2 }}>{row.label}</div>
                      </div>

                      {/* Bar + rate */}
                      <div style={{ flex:1 }}>
                        <div style={{ height:6, background:"rgba(255,255,255,0.06)", borderRadius:3, overflow:"hidden", marginBottom:4 }}>
                          <div style={{
                            height:"100%", borderRadius:3, transition:"width 0.6s ease",
                            width:`${barW}%`,
                            background: row.hi
                              ? `linear-gradient(90deg, ${G}, ${GL})`
                              : "rgba(255,255,255,0.15)",
                          }} />
                        </div>
                        <div style={{ fontSize:10, color:DIM }}>{effRate(row.net,gross)}% effective rate</div>
                      </div>

                      {/* Values */}
                      <div style={{ textAlign:"right", flexShrink:0 }}>
                        <div style={{ fontSize:11, color:DIM, marginBottom:2 }}>Tax: {fmt(Math.round(row.net))}</div>
                        <div style={{ fontSize:14, fontWeight:600, color: row.hi ? G : MU }}>
                          {fmt(Math.round(displayTake))}
                        </div>
                        <div style={{ fontSize:10, color:DIM }}>take home</div>
                      </div>

                      {/* Badge */}
                      {row.hi && <Badge color={G}>New</Badge>}
                    </div>
                    {i < 2 && <Divider />}
                  </div>
                );
              })}

              {/* Saving summary row */}
              {s2627 > 0 && (
                <>
                  <Divider />
                  <div style={{ padding:"12px 20px", display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.15)" }}>
                    <span style={{ fontSize:11, color:DIM }}>Year-on-year saving (2025–26 → 2026–27)</span>
                    <span style={{ fontSize:13, color:GR, fontWeight:700 }}>+{fmt(Math.round(s2627))}/yr</span>
                  </div>
                </>
              )}
            </Card>

            {/* Key changes */}
            <Card style={{ marginBottom:18 }}>
              <CardHead icon="📋">Key 2026–27 Budget Changes</CardHead>
              {KEY_CHANGES.map((item, i) => (
                <div key={i}>
                  <div className="row-hover" style={{ padding:"13px 20px", display:"flex", gap:14, alignItems:"flex-start" }}>
                    <div style={{ fontSize:20, flexShrink:0, lineHeight:1.4 }}>{item.icon}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, color:LT, fontWeight:600, marginBottom:3 }}>{item.title}</div>
                      <div style={{ fontSize:11, color:MU, lineHeight:1.6 }}>{item.detail}</div>
                    </div>
                    <Badge color={item.color}>{item.when}</Badge>
                  </div>
                  {i < KEY_CHANGES.length - 1 && <Divider />}
                </div>
              ))}
            </Card>

            {/* Investment property warning */}
            {hasProp && (
              <div className="fade-in" style={{
                background:"rgba(240,96,96,0.07)", border:"1px solid rgba(240,96,96,0.25)",
                borderRadius:12, padding:"20px", marginBottom:18,
              }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
                  <span style={{ fontSize:18 }}>⚠️</span>
                  <span style={{ fontSize:13, color:RD, fontWeight:700, fontFamily:PL }}>Property Investor — Key Dates to Know</span>
                </div>
                <div style={{ fontSize:12, color:"#b08878", lineHeight:1.9 }}>
                  <strong style={{ color:"#d09080" }}>Grandfathered (safe):</strong> Properties purchased before 7:30pm AEST 12 May 2026 — existing negative gearing and CGT discount applies until sold.<br />
                  <strong style={{ color:"#d09080" }}>After Budget night:</strong> Losses from established residential properties only deductible against rental/property income from 1 July 2027. Cannot offset wages.<br />
                  <strong style={{ color:"#d09080" }}>CGT from 1 July 2027:</strong> 50% discount replaced with CPI indexation + 30% minimum tax. New builds retain choice of regime.
                </div>
                <button className="action-btn" onClick={() => setTab("cgt")} style={{
                  marginTop:14, background:"rgba(240,96,96,0.1)",
                  border:"1px solid rgba(240,96,96,0.35)", color:"#e09080",
                  borderRadius:8, padding:"9px 18px", fontSize:12,
                  cursor:"pointer", fontFamily:DM, fontWeight:600,
                }}>
                  → Open CGT Calculator
                </button>
              </div>
            )}

            {/* Small biz */}
            <div style={{
              background:"rgba(62,207,142,0.06)", border:"1px solid rgba(62,207,142,0.18)",
              borderRadius:12, padding:"18px", marginBottom:18,
            }}>
              <div style={{ fontSize:13, color:GR, fontWeight:700, marginBottom:12, fontFamily:PL }}>
                🏢 Small Business Wins
              </div>
              <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
                {[
                  { l:"$20k instant asset write-off", d:"Permanent from 1 July 2026" },
                  { l:"2-year loss carry-back",        d:"Up to 85,000 businesses" },
                  { l:"Startup loss refunds",          d:"From 2028–29, first 2 years" },
                ].map((item, i) => (
                  <div key={i} style={{
                    flex:"1 0 150px", background:"rgba(62,207,142,0.05)",
                    border:"1px solid rgba(62,207,142,0.12)", borderRadius:8, padding:"12px 14px",
                  }}>
                    <div style={{ fontSize:12, color:LT, fontWeight:600, marginBottom:3 }}>{item.l}</div>
                    <div style={{ fontSize:11, color:GR }}>{item.d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════ CGT TAB ══════════ */}
        {tab === "cgt" && (
          <div className="fade-in">

            {/* Info banner */}
            <div style={{
              background:`linear-gradient(135deg, rgba(201,162,39,0.1), rgba(201,162,39,0.04))`,
              border:`1px solid rgba(201,162,39,0.25)`, borderRadius:12,
              padding:"14px 18px", marginBottom:18,
              fontSize:12, color:"#b0a060", lineHeight:1.8,
            }}>
              <strong style={{ color:G }}>What changed:</strong> From 1 July 2027, the 50% CGT discount is replaced with CPI-indexed cost base + 30% minimum tax on real gains. New builds can choose either regime. Assets purchased before Budget night are grandfathered on pre-2027 gains.
            </div>

            {/* CGT inputs */}
            <Card style={{ marginBottom:18 }} glow>
              <CardHead icon="🔢">Your CGT Scenario</CardHead>
              <div style={{ padding:"20px", display:"flex", flexDirection:"column", gap:20 }}>

                {/* Income input */}
                <div>
                  <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>
                    Taxable Income (excl. capital gain)
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                    <span style={{ color:G, fontFamily:PL, fontSize:18 }}>$</span>
                    <input type="number" value={income} min={0} max={500000} step={1000}
                      onChange={e => setIncome(Number(e.target.value))}
                      style={{
                        flex:1, background:"rgba(255,255,255,0.04)",
                        border:`1px solid rgba(201,162,39,0.3)`,
                        borderRadius:8, color:LT, fontSize:18,
                        fontFamily:PL, outline:"none", padding:"8px 14px",
                      }} />
                  </div>
                  <div style={{ fontSize:11, color:DIM }}>
                    Marginal rate:&nbsp;
                    <strong style={{ color:G }}>{(margRate(gross,"2026-27")*100).toFixed(0)}%</strong>
                    &nbsp;·&nbsp;Medicare: <strong style={{ color:G }}>{fmt(Math.round(calcMedicare(gross)))}</strong>
                  </div>
                </div>

                <Divider />

                {/* Capital gain input */}
                <div>
                  <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>
                    Capital Gain (total gain on sale)
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ color:G, fontFamily:PL, fontSize:18 }}>$</span>
                    <input type="number" value={gain} min={0} max={5000000} step={10000}
                      onChange={e => setGain(Number(e.target.value))}
                      style={{
                        flex:1, background:"rgba(255,255,255,0.04)",
                        border:`1px solid rgba(201,162,39,0.3)`,
                        borderRadius:8, color:LT, fontSize:18,
                        fontFamily:PL, outline:"none", padding:"8px 14px",
                      }} />
                  </div>
                  <input type="range" min={0} max={1000000} step={10000}
                    value={Math.min(rawGain, 1000000)}
                    onChange={e => setGain(Number(e.target.value))}
                    style={{ marginTop:10 }} />
                </div>

                <Divider />

                {/* Asset type */}
                <div>
                  <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>Asset Type</div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                    {[
                      { val:"shares",   label:"📊 Shares / ETFs" },
                      { val:"property", label:"🏠 Established Property" },
                      { val:"newbuild", label:"🏗️ New Build" },
                    ].map(opt => {
                      const active = atype === opt.val;
                      return (
                        <button key={opt.val} className="pill-btn" onClick={() => setAtype(opt.val)} style={{
                          background: active ? G : "rgba(255,255,255,0.05)",
                          color: active ? DK : MU,
                          border:`1px solid ${active ? G : "rgba(255,255,255,0.08)"}`,
                          borderRadius:8, padding:"8px 16px", fontSize:12,
                          cursor:"pointer", fontFamily:DM, fontWeight: active ? 700 : 400,
                          boxShadow: active ? "0 2px 10px rgba(201,162,39,0.3)" : "none",
                        }}>{opt.label}</button>
                      );
                    })}
                  </div>
                  {atype === "newbuild" && (
                    <div style={{ fontSize:11, color:PU, marginTop:8 }}>
                      ✦ New builds: we'll show the better outcome (50% discount or CPI indexation)
                    </div>
                  )}
                </div>

                <Divider />

                {/* Purchase timing */}
                <div>
                  <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", fontWeight:600, marginBottom:10 }}>When Did / Will You Buy?</div>
                  <div style={{ display:"flex", gap:8 }}>
                    {[
                      { val:"before", label:"📅 Before 12 May 2026", sub:"Grandfathered", color:GR },
                      { val:"after",  label:"📅 After Budget Night",  sub:"New rules apply", color:RD },
                    ].map(opt => {
                      const active = purch === opt.val;
                      return (
                        <button key={opt.val} className="pill-btn" onClick={() => setPurch(opt.val)} style={{
                          flex:1, background: active ? `${opt.color}22` : "rgba(255,255,255,0.04)",
                          color: active ? opt.color : MU,
                          border:`1px solid ${active ? opt.color : "rgba(255,255,255,0.07)"}`,
                          borderRadius:8, padding:"10px 12px", fontSize:12,
                          cursor:"pointer", fontFamily:DM, textAlign:"center",
                          fontWeight: active ? 700 : 400,
                        }}>
                          <div>{opt.label}</div>
                          <div style={{ fontSize:10, opacity:0.7, marginTop:2 }}>{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Divider />

                {/* CPI slider */}
                <div>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
                    <div style={{ fontSize:10, letterSpacing:"2px", color:DIM, textTransform:"uppercase", fontWeight:600 }}>
                      Total CPI Inflation Over Hold Period
                    </div>
                    <span style={{ fontSize:18, color:G, fontFamily:PL, fontWeight:600 }}>{cpi}%</span>
                  </div>
                  <input type="range" min={5} max={50} step={1} value={cpi}
                    onChange={e => setCpi(Number(e.target.value))} />
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:DIM, marginTop:4 }}>
                    <span>5% · 2–3yr hold</span>
                    <span>~{(cpi/10).toFixed(1)}% avg/yr</span>
                    <span>50% · 20+ yr hold</span>
                  </div>
                  <div style={{ fontSize:11, color:DIM, marginTop:6 }}>
                    Higher inflation = smaller real gain = lower CGT under new rules. ATO will apply quarterly CPI indexation.
                  </div>
                </div>
              </div>
            </Card>

            {/* QA FIX: empty state when gain = 0 */}
            {rawGain === 0 && (
              <div style={{
                textAlign:"center", padding:"32px 20px", color:DIM, fontSize:13,
                border:"1px dashed rgba(255,255,255,0.08)", borderRadius:12,
              }}>
                Enter a capital gain above to see your CGT comparison
              </div>
            )}

            {rawGain > 0 && (
              <>
                {/* Big result hero */}
                <div style={{
                  background: isGf
                    ? "linear-gradient(135deg, rgba(62,207,142,0.1), rgba(62,207,142,0.03))"
                    : cgtDiff > 0
                      ? "linear-gradient(135deg, rgba(240,96,96,0.1), rgba(240,96,96,0.03))"
                      : "linear-gradient(135deg, rgba(62,207,142,0.1), rgba(62,207,142,0.03))",
                  border:`1px solid ${isGf ? "rgba(62,207,142,0.35)" : cgtDiff > 0 ? "rgba(240,96,96,0.35)" : "rgba(62,207,142,0.35)"}`,
                  borderRadius:12, padding:"28px 20px", marginBottom:18, textAlign:"center",
                }}>
                  {isGf ? (
                    <>
                      <div style={{ fontSize:10, letterSpacing:"2.5px", color:MU, textTransform:"uppercase", marginBottom:10 }}>
                        Your CGT · Grandfathered (Old Rules Apply)
                      </div>
                      <div style={{ fontFamily:PL, fontSize:"clamp(38px,9vw,60px)", color:GR, lineHeight:1, fontWeight:600 }}>
                        {fmt(Math.round(cgtA))}
                      </div>
                      <div style={{ fontSize:13, color:MU, marginTop:10 }}>
                        50% CGT discount applies · Pre-2027 gains are fully protected ✅
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize:10, letterSpacing:"2.5px", color:MU, textTransform:"uppercase", marginBottom:10 }}>
                        {cgtDiff > 0 ? "Extra CGT Under New Rules vs Old" : "CGT Saving Under New Rules (CPI Benefit)"}
                      </div>
                      <div style={{ fontFamily:PL, fontSize:"clamp(38px,9vw,60px)", color: cgtDiff > 0 ? RD : GR, lineHeight:1, fontWeight:600 }}>
                        {cgtDiff > 0 ? "+" : "-"}{fmt(Math.abs(Math.round(cgtDiff)))}
                      </div>
                      <div style={{ fontSize:13, color:MU, marginTop:10 }}>
                        {cgtDiff > 0
                          ? `You will pay ${fmt(Math.round(cgtDiff))} more CGT under new regime`
                          : `CPI indexation reduces your CGT by ${fmt(Math.abs(Math.round(cgtDiff)))} in this scenario`
                        }
                      </div>
                      <div style={{ marginTop:12, fontSize:12, color:DIM }}>
                        CGT payable: <strong style={{ color: cgtDiff > 0 ? RD : GR }}>{fmt(Math.round(cgtPayable))}</strong>
                        {" "}(vs old rules: {fmt(Math.round(cgtA))})
                      </div>
                    </>
                  )}
                </div>

                {/* Side by side */}
                <Card style={{ marginBottom:18 }}>
                  <CardHead icon="⚖️">Old Rules vs New Rules — Side by Side</CardHead>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr" }}>
                    {[
                      {
                        label:"Old Rules",
                        sub:"Pre-1 July 2027",
                        color:GR,
                        items:[
                          { k:"Total gain",       v:fmt(rawGain)              },
                          { k:"50% CGT discount", v:`−${fmt(rawGain*0.5)}`    },
                          { k:"Assessable gain",  v:fmt(rawGain*0.5)          },
                          { k:"Marginal rate",    v:`${(margRate(gross+rawGain*0.5,"2026-27")*100).toFixed(0)}%` },
                          { k:"CGT payable",      v:fmt(Math.round(cgtA)), bold:true },
                        ],
                      },
                      {
                        label: atype==="newbuild" ? "New Rules (Best Option)" : "New Rules",
                        sub:"From 1 July 2027",
                        color: cgtDiff > 0 ? RD : GR,
                        items:[
                          { k:"Total gain",                    v:fmt(rawGain) },
                          { k:`CPI reduction (${cpi}%)`,       v:`−${fmt(Math.round(rawGain*cpiRate))}` },
                          { k:"Real (indexed) gain",           v:fmt(Math.round(rawGain*(1-cpiRate))) },
                          { k:"Minimum tax rate",              v:"30%" },
                          { k:"CGT payable",                   v:fmt(Math.round(cgtB)), bold:true },
                        ],
                      },
                    ].map((col, ci) => (
                      <div key={ci} style={{
                        padding:"16px 18px",
                        borderRight: ci===0 ? "1px solid rgba(255,255,255,0.05)" : "none",
                        background: ci===0 ? "rgba(0,0,0,0.1)" : "transparent",
                      }}>
                        <div style={{ marginBottom:14 }}>
                          <div style={{ fontSize:12, color:col.color, fontWeight:700, fontFamily:PL }}>{col.label}</div>
                          <div style={{ fontSize:10, color:DIM }}>{col.sub}</div>
                        </div>
                        {col.items.map((item, ii) => (
                          <div key={ii} style={{
                            display:"flex", justifyContent:"space-between", alignItems:"center",
                            padding:"6px 0",
                            borderBottom: ii < col.items.length-1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                          }}>
                            <span style={{ fontSize:10, color:DIM }}>{item.k}</span>
                            <span style={{
                              fontSize: item.bold ? 15 : 11,
                              color: item.bold ? col.color : LT,
                              fontWeight: item.bold ? 700 : 400,
                              fontFamily: item.bold ? PL : DM,
                            }}>{item.v}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Visual bar */}
                  <Divider />
                  <div style={{ padding:"16px 20px" }}>
                    <div style={{ fontSize:10, color:DIM, letterSpacing:"1.5px", textTransform:"uppercase", marginBottom:12 }}>
                      CGT Payable — Visual Comparison
                    </div>
                    {[
                      { label:"Old rules", val:cgtA, color:GR },
                      { label:"New rules", val:cgtB, color: cgtDiff > 0 ? RD : GR },
                    ].map(bar => (
                      <div key={bar.label} style={{ display:"flex", gap:10, alignItems:"center", marginBottom:10 }}>
                        <div style={{ width:72, fontSize:11, color:MU }}>{bar.label}</div>
                        <div style={{ flex:1, height:10, background:"rgba(255,255,255,0.05)", borderRadius:5, overflow:"hidden" }}>
                          <div style={{
                            height:"100%", borderRadius:5,
                            background: bar.color,
                            width:`${fmtPct(bar.val, Math.max(cgtA, cgtB))}%`,
                            transition:"width 0.7s ease",
                            boxShadow:`0 0 8px ${bar.color}60`,
                          }} />
                        </div>
                        <div style={{ width:84, textAlign:"right", fontSize:12, color:bar.color, fontWeight:700 }}>
                          {fmt(Math.round(bar.val))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Grandfathering rules */}
                <Card style={{ marginBottom:18 }}>
                  <CardHead icon="🔒">Grandfathering Rules — What's Protected?</CardHead>
                  {GRANDFATHER_RULES.map((item, i) => (
                    <div key={i}>
                      <div className="row-hover" style={{ padding:"14px 20px", display:"flex", gap:14, alignItems:"flex-start" }}>
                        <div style={{
                          fontSize:10, color:item.color, fontWeight:700,
                          flexShrink:0, width:88, paddingTop:2, fontFamily:DM, letterSpacing:"0.5px",
                        }}>{item.status}</div>
                        <div>
                          <div style={{ fontSize:13, color:LT, fontWeight:600, marginBottom:3 }}>{item.desc}</div>
                          <div style={{ fontSize:11, color:MU, lineHeight:1.6 }}>{item.detail}</div>
                        </div>
                      </div>
                      {i < GRANDFATHER_RULES.length-1 && <Divider />}
                    </div>
                  ))}
                </Card>

                {/* Action list */}
                <div style={{
                  background:`linear-gradient(135deg, rgba(201,162,39,0.08), rgba(201,162,39,0.03))`,
                  border:`1px solid rgba(201,162,39,0.2)`,
                  borderRadius:12, padding:"20px", marginBottom:18,
                }}>
                  <div style={{ fontSize:13, color:G, fontWeight:700, marginBottom:14, fontFamily:PL }}>
                    💡 Action List — Before 1 July 2027
                  </div>
                  {[
                    "Consider realising existing gains before 1 July 2027 if the 50% discount gives a better outcome",
                    "Existing negatively geared properties are safe — grandfathered rules apply until you sell",
                    "New established property purchases after Budget night: budget for restricted negative gearing from 2027",
                    "Discretionary trust holders: plan your restructure before 30% minimum trust tax (from 1 July 2028)",
                    "New build investors: model both CGT regimes at sale time — you can choose whichever is lower",
                    "These measures are not yet legislated — seek a registered tax agent before taking action",
                  ].map((tip, i) => (
                    <div key={i} style={{ display:"flex", gap:12, marginBottom:10 }}>
                      <span style={{
                        color:G, flexShrink:0, fontFamily:PL, fontSize:14, fontWeight:600, lineHeight:1.5,
                      }}>{i+1}.</span>
                      <span style={{ fontSize:12, color:"#a09060", lineHeight:1.7 }}>{tip}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── FOOTER ── */}
        <div style={{
          textAlign:"center", paddingTop:24,
          borderTop:"1px solid rgba(255,255,255,0.05)",
          fontSize:11, color:DIM, lineHeight:2,
        }}>
          <div style={{ marginBottom:4 }}>
            Built by&nbsp;
            <strong style={{ color:MU }}>Digitwise Consulting</strong>
            &nbsp;·&nbsp;digitwiseconsulting.com.au
          </div>
          <div>Estimates only · Based on 2026–27 Federal Budget announced 12 May 2026</div>
          <div>Not financial advice · Consult a registered tax agent for personalised guidance</div>
          <div style={{ marginTop:8, color:"#2a3a4a", fontSize:10 }}>
            Sources: budget.gov.au · ATO · CA ANZ · CPA Australia · NAB Business
          </div>
        </div>

      </div>
    </div>
  );
}
