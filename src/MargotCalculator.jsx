import { useState, useMemo, useEffect, useRef } from "react";

// ─── Animated Number Hook ───
function useAnimatedValue(target, duration = 350) {
  const [display, setDisplay] = useState(target);
  const ref = useRef({ current: target, raf: null, start: null, from: target });

  useEffect(() => {
    const r = ref.current;
    if (r.raf) cancelAnimationFrame(r.raf);
    r.from = r.current;
    r.start = null;
    const animate = (ts) => {
      if (!r.start) r.start = ts;
      const p = Math.min((ts - r.start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      r.current = r.from + (target - r.from) * ease;
      setDisplay(r.current);
      if (p < 1) r.raf = requestAnimationFrame(animate);
    };
    r.raf = requestAnimationFrame(animate);
    return () => { if (r.raf) cancelAnimationFrame(r.raf); };
  }, [target, duration]);

  return display;
}

// ─── Format Helpers ───
const fmt = (n, dec = 0) => {
  const abs = Math.abs(n);
  if (abs >= 1000) return (n < 0 ? "-" : "") + "$" + (abs / 1000).toFixed(abs >= 10000 ? (dec > 0 ? 1 : 0) : 1) + "K";
  return (n < 0 ? "-" : "") + "$" + abs.toFixed(dec);
};
const fmtFull = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(Math.round(n)).toLocaleString();
const fmtPct = (n) => n.toFixed(1) + "%";

// ─── AnimatedNum Component ───
function AnimatedNum({ value, formatter = fmtFull, style = {} }) {
  const anim = useAnimatedValue(value);
  return <span style={{ letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", ...style }}>{formatter(anim)}</span>;
}

// ─── Tooltip ───
function Tip({ text }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block", marginLeft: 6, cursor: "help" }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: 9, background: "#f0f0f2", color: "#86868b", fontSize: 11, fontWeight: 600 }}>i</span>
      {show && (
        <span style={{ position: "absolute", bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", background: "#1d1d1f", color: "#fff", padding: "8px 12px", borderRadius: 10, fontSize: 12, fontWeight: 400, lineHeight: 1.4, width: 220, textAlign: "center", zIndex: 99, pointerEvents: "none", boxShadow: "0 4px 16px rgba(0,0,0,0.18)" }}>
          {text}
        </span>
      )}
    </span>
  );
}

// ─── Slider ───
function Slider({ value, min, max, step, onChange, color = "#E8A0BF" }) {
  const pct = ((value - min) / (max - min)) * 100;
  const id = useRef("s" + Math.random().toString(36).slice(2, 8)).current;
  return (
    <div style={{ position: "relative", width: "100%", marginTop: 4 }}>
      <style>{`
        input[type=range]#${id} { -webkit-appearance: none; appearance: none; width: 100%; height: 6px; border-radius: 3px; outline: none; background: linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #d8d8dc ${pct}%, #d8d8dc 100%); }
        input[type=range]#${id}::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.15), 0 0 0 0.5px rgba(0,0,0,0.04); cursor: pointer; }
        input[type=range]#${id}::-moz-range-thumb { width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.15); border: none; cursor: pointer; }
      `}</style>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", cursor: "pointer" }} />
    </div>
  );
}

// ─── Waterfall Bar ───
function WaterfallRow({ label, amount, maxVal, isPositive, isTotal }) {
  const pct = Math.min(Math.abs(amount) / maxVal * 100, 100);
  const color = isTotal ? (amount >= 0 ? "#34c759" : "#ff3b30") : isPositive ? "#E8A0BF" : "#ff9500";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: isTotal ? "none" : "1px solid #f0f0f2" }}>
      <div style={{ width: 160, flexShrink: 0, fontSize: 13, fontWeight: isTotal ? 700 : 500, color: isTotal ? "#1d1d1f" : "#515154" }}>{label}</div>
      <div style={{ flex: 1, height: 20, background: "#e5e5e8", borderRadius: 4, overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.35s cubic-bezier(0.25,0.46,0.45,0.94)" }} />
      </div>
      <div style={{ width: 90, textAlign: "right", fontSize: 13, fontWeight: isTotal ? 700 : 500, color: isTotal ? (amount >= 0 ? "#34c759" : "#ff3b30") : "#1d1d1f", letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
        {isPositive || isTotal ? "" : "-"}{fmtFull(Math.abs(amount))}
      </div>
    </div>
  );
}

// ─── Expense Dropdown in Hero ───
function ExpenseDropdown({ calc, viewMode, concessionPct, foodCostPct, packagingPct, employees, parking, insurance, misc }) {
  const [open, setOpen] = useState(false);
  const dropRef = useRef(null);
  const m = viewMode === "monthly" ? 12 : 1;
  const vv = (n) => n / m;

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const items = [
    { label: `Concession Fee (${concessionPct.toFixed(1)}%)`, value: vv(calc.concession), color: "#E8A0BF" },
    { label: `Fruit & Food (${foodCostPct}%)`, value: vv(calc.foodCost), color: "#E8A0BF" },
    { label: `Packaging (${packagingPct}%)`, value: vv(calc.packaging), color: "#E8A0BF" },
    { label: `Employees (${employees})`, value: vv(calc.employeeCost), color: "#E8A0BF" },
    { label: "Parking", value: vv(parking), color: "#ff9500" },
    { label: "Insurance & MAPAQ", value: vv(insurance), color: "#ff9500" },
    { label: "Miscellaneous", value: vv(misc), color: "#ff9500" },
  ];

  return (
    <div style={{ position: "relative" }} ref={dropRef}>
      <div onClick={() => setOpen(!open)} style={{ cursor: "pointer", userSelect: "none" }}>
        <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(255,255,255,0.5)", marginBottom: 6, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
          Total Expenses
          <span style={{ fontSize: 8, transition: "transform 0.2s ease", display: "inline-block", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: "#ff9500", letterSpacing: "-0.03em" }}>
          <AnimatedNum value={vv(calc.totalExpenses)} />
        </div>
      </div>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 10px)", left: "50%", transform: "translateX(-50%)",
          background: "#2c2c2e", borderRadius: 14, padding: "14px 18px", minWidth: 260, zIndex: 50,
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.08)",
          animation: "fadeUp 0.2s ease-out both"
        }}>
          <div style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(255,255,255,0.35)", marginBottom: 10 }}>Expense Breakdown</div>
          {items.map((item, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: i < items.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontWeight: 500 }}>{item.label}</span>
              <span style={{ fontSize: 12, color: item.color, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginLeft: 12 }}>{fmtFull(Math.round(item.value))}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, marginTop: 6, borderTop: "1px solid rgba(255,255,255,0.12)" }}>
            <span style={{ fontSize: 12, color: "#fff", fontWeight: 700 }}>Total</span>
            <span style={{ fontSize: 13, color: "#ff9500", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{fmtFull(Math.round(vv(calc.totalExpenses)))}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════
// ─── MAIN COMPONENT ───
// ════════════════════════════════════════════
export default function MargotCalculator() {
  const [revenue, setRevenue] = useState(200000);
  const [activePreset, setActivePreset] = useState("base");

  const [concessionPct, setConcessionPct] = useState(20.7);
  const [foodCostPct, setFoodCostPct] = useState(14);
  const [packagingPct, setPackagingPct] = useState(2.5);
  const [employees, setEmployees] = useState(1);
  const [costPerEmployee, setCostPerEmployee] = useState(40000);

  const [parking, setParking] = useState(6000);
  const [insurance, setInsurance] = useState(3000);
  const [misc, setMisc] = useState(5000);

  const [viewMode, setViewMode] = useState("annual");

  const presets = {
    low: { revenue: 140000, employees: 1, label: "Conservative", sub: "$140K" },
    base: { revenue: 200000, employees: 2, label: "Base Case", sub: "$200K" },
    best: { revenue: 500000, employees: 4, label: "Best Case", sub: "$500K" },
  };

  const selectPreset = (key) => {
    setActivePreset(key);
    setRevenue(presets[key].revenue);
    setEmployees(presets[key].employees);
  };

  const handleRevenueSlider = (v) => {
    setRevenue(v);
    setActivePreset(null);
  };

  const calc = useMemo(() => {
    const concession = revenue * (concessionPct / 100);
    const foodCost = revenue * (foodCostPct / 100);
    const packaging = revenue * (packagingPct / 100);
    const employeeCost = employees * costPerEmployee;
    const totalVariable = concession + foodCost + packaging + employeeCost;
    const totalFixed = parking + insurance + misc;
    const totalExpenses = totalVariable + totalFixed;
    const netProfit = revenue - totalExpenses;
    const margin = revenue > 0 ? (netProfit / revenue) * 100 : 0;
    const breakEvenMultiplier = 1 - (concessionPct + foodCostPct + packagingPct) / 100;
    const fixedAndEmployees = employeeCost + totalFixed;
    const breakEven = breakEvenMultiplier > 0 ? fixedAndEmployees / breakEvenMultiplier : Infinity;
    return { concession, foodCost, packaging, employeeCost, totalVariable, totalFixed, totalExpenses, netProfit, margin, breakEven };
  }, [revenue, concessionPct, foodCostPct, packagingPct, employees, costPerEmployee, parking, insurance, misc]);

  const m = viewMode === "monthly" ? 12 : 1;
  const v = (n) => n / m;

  const card = { background: "#fff", borderRadius: 20, border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 0.5px 1px rgba(0,0,0,0.04)", padding: 28, marginBottom: 20 };
  const sectionLabel = { fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#86868b", marginBottom: 16 };

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", sans-serif', background: "#e2e2e5", minHeight: "100vh", color: "#1d1d1f", WebkitFontSmoothing: "antialiased" }}>
      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        .fadeUp { animation: fadeUp 0.5s ease-out both; }
        .fadeUp2 { animation: fadeUp 0.5s ease-out 0.08s both; }
        .fadeUp3 { animation: fadeUp 0.5s ease-out 0.16s both; }
        .fadeUp4 { animation: fadeUp 0.5s ease-out 0.24s both; }
        .metricHover { transition: transform 0.2s ease; }
        .metricHover:hover { transform: scale(1.02); }
      `}</style>

      <div style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 64px" }}>

        {/* ─── HEADER ─── */}
        <div className="fadeUp" style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 36, fontWeight: 700, color: "#E8A0BF", letterSpacing: "-0.04em", marginBottom: 2 }}>
            Margot <span style={{ fontWeight: 400 }}>bar à jus</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 500, color: "#86868b", marginBottom: 4 }}>Profitability Calculator — PVM Cathcart Food Court</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#1d1d1f", letterSpacing: "0.04em", marginBottom: 6 }}>Created by Group NXT</div>
          <div style={{ fontSize: 12, color: "#aeaeb2", maxWidth: 400, margin: "0 auto" }}>
            Adjust your revenue and costs to see real-time profitability. Built for Ally & Margot.
          </div>
        </div>

        {/* ─── SCENARIO BUTTONS ─── */}
        <div className="fadeUp2" style={{ display: "flex", gap: 10, marginBottom: 24, justifyContent: "center", flexWrap: "wrap" }}>
          {Object.entries(presets).map(([key, p]) => {
            const active = activePreset === key;
            return (
              <button key={key} onClick={() => selectPreset(key)}
                style={{ padding: "10px 22px", borderRadius: 12, border: active ? "1.5px solid #E8A0BF" : "1.5px solid #d1d1d6", background: active ? "#E8A0BF" : "#fff", color: active ? "#fff" : "#1d1d1f", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.2s ease", letterSpacing: "-0.01em" }}>
                {p.label} <span style={{ fontWeight: 400, opacity: 0.8 }}>({p.sub})</span>
              </button>
            );
          })}
        </div>

        {/* ─── REVENUE CARD ─── */}
        <div className="fadeUp2" style={card}>
          <div style={sectionLabel}>Revenue</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-0.04em", color: "#1d1d1f" }}>
              <AnimatedNum value={revenue} formatter={fmtFull} />
            </span>
            <span style={{ fontSize: 14, color: "#86868b", fontWeight: 500 }}>/year</span>
          </div>
          <Slider value={revenue} min={100000} max={600000} step={5000} onChange={handleRevenueSlider} color="#E8A0BF" />
          <div style={{ display: "flex", gap: 24, marginTop: 14, flexWrap: "wrap" }}>
            <div><span style={{ fontSize: 12, color: "#86868b" }}>Monthly </span><span style={{ fontSize: 14, fontWeight: 600 }}><AnimatedNum value={revenue / 12} /></span></div>
            <div><span style={{ fontSize: 12, color: "#86868b" }}>Daily </span><span style={{ fontSize: 14, fontWeight: 600 }}><AnimatedNum value={revenue / 365} /></span></div>
          </div>
          <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 8 }}>Total top-line sales before any expenses</div>
        </div>

        {/* ─── VIEW TOGGLE ─── */}
        <div className="fadeUp3" style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <div style={{ display: "flex", background: "#d5d5d9", borderRadius: 10, padding: 3 }}>
            {["annual", "monthly"].map(mode => (
              <button key={mode} onClick={() => setViewMode(mode)}
                style={{ padding: "7px 24px", borderRadius: 8, border: "none", background: viewMode === mode ? "#fff" : "transparent", color: viewMode === mode ? "#1d1d1f" : "#6e6e73", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.2s ease", boxShadow: viewMode === mode ? "0 1px 3px rgba(0,0,0,0.08)" : "none", textTransform: "capitalize" }}>
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* ─── HERO P&L SUMMARY ─── */}
        <div className="fadeUp3" style={{ background: "#1d1d1f", borderRadius: 20, padding: 32, marginBottom: 20, color: "#fff", overflow: "visible", position: "relative", zIndex: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 20 }}>
            {/* Revenue */}
            <div className="metricHover" style={{ flex: "1 1 140px", textAlign: "center" }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(255,255,255,0.5)", marginBottom: 6 }}>Revenue</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#E8A0BF", letterSpacing: "-0.03em" }}>
                <AnimatedNum value={v(revenue)} />
              </div>
            </div>

            {/* Total Expenses — CLICKABLE DROPDOWN */}
            <div className="metricHover" style={{ flex: "1 1 140px", textAlign: "center" }}>
              <ExpenseDropdown
                calc={calc} viewMode={viewMode}
                concessionPct={concessionPct} foodCostPct={foodCostPct} packagingPct={packagingPct}
                employees={employees} parking={parking} insurance={insurance} misc={misc}
              />
            </div>

            {/* Net Profit */}
            <div className="metricHover" style={{ flex: "1 1 140px", textAlign: "center" }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(255,255,255,0.5)", marginBottom: 6 }}>Net Profit</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: calc.netProfit >= 0 ? "#34c759" : "#ff3b30", letterSpacing: "-0.03em" }}>
                <AnimatedNum value={v(calc.netProfit)} />
              </div>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 32, marginTop: 20, paddingTop: 18, borderTop: "1px solid rgba(255,255,255,0.08)", flexWrap: "wrap" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Profit Margin</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: calc.margin >= 0 ? "#34c759" : "#ff3b30", marginTop: 4 }}>
                <AnimatedNum value={calc.margin} formatter={n => fmtPct(n)} />
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {viewMode === "monthly" ? "Monthly" : "Annual"} Take-Home
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: calc.netProfit >= 0 ? "#34c759" : "#ff3b30", marginTop: 4 }}>
                <AnimatedNum value={v(calc.netProfit)} />
              </div>
            </div>
          </div>
        </div>

        {/* ─── VARIABLE COSTS ─── */}
        <div className="fadeUp4" style={card}>
          <div style={sectionLabel}>Variable Costs <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>— scale with revenue</span></div>

          {/* Concession */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Concession Fee <Tip text="PVM Cathcart food court concession. Covers rent, common area, marketing, utilities — all bundled into one percentage." /></div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#E8A0BF" }}>{concessionPct.toFixed(1)}% — <AnimatedNum value={v(calc.concession)} /></div>
            </div>
            <Slider value={concessionPct} min={15} max={30} step={0.1} onChange={setConcessionPct} color="#E8A0BF" />
            <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 4 }}>Bundled concession agreement at PVM Cathcart food court</div>
          </div>

          {/* Food Cost */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Fruit & Food Cost <Tip text="Cost of raw ingredients — fruit, vegetables, supplements. Industry average for juice bars is 12-18%." /></div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#E8A0BF" }}>{foodCostPct.toFixed(1)}% — <AnimatedNum value={v(calc.foodCost)} /></div>
            </div>
            <Slider value={foodCostPct} min={8} max={25} step={0.5} onChange={setFoodCostPct} color="#E8A0BF" />
            <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 4 }}>Cost of raw ingredients — fruit, vegetables, supplements</div>
          </div>

          {/* Packaging */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Packaging <Tip text="Cups, lids, straws, bags, napkins. Typically 2-4% of revenue for a juice bar." /></div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#E8A0BF" }}>{packagingPct.toFixed(1)}% — <AnimatedNum value={v(calc.packaging)} /></div>
            </div>
            <Slider value={packagingPct} min={1} max={6} step={0.5} onChange={setPackagingPct} color="#E8A0BF" />
            <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 4 }}>Cups, lids, straws, bags, napkins</div>
          </div>

          {/* Employees */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Employees <Tip text="Full-time staff at 40hrs/week. Scale up as volume increases." /></div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#E8A0BF" }}><AnimatedNum value={v(calc.employeeCost)} /></div>
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 8, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 120px" }}>
                <div style={{ fontSize: 12, color: "#86868b", marginBottom: 2 }}>Headcount: <strong>{employees}</strong></div>
                <Slider value={employees} min={1} max={6} step={1} onChange={(val) => { setEmployees(val); setActivePreset(null); }} color="#E8A0BF" />
              </div>
              <div style={{ flex: "1 1 120px" }}>
                <div style={{ fontSize: 12, color: "#86868b", marginBottom: 2 }}>Avg cost/employee: <strong>{fmt(costPerEmployee)}</strong></div>
                <Slider value={costPerEmployee} min={18000} max={100000} step={1000} onChange={(val) => { setCostPerEmployee(val); setActivePreset(null); }} color="#E8A0BF" />
              </div>
            </div>
            <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 6 }}>{employees} employee{employees > 1 ? "s" : ""} × {fmt(costPerEmployee)} = {fmt(employees * costPerEmployee)} — Full-time staff at 40hrs/week</div>
          </div>
        </div>

        {/* ─── FIXED COSTS ─── */}
        <div className="fadeUp4" style={card}>
          <div style={sectionLabel}>Fixed Costs <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>— same regardless of revenue</span></div>

          {[
            { label: "Parking", value: parking, set: setParking, min: 0, max: 12000, step: 500, tip: "Downtown Montreal parking for staff.", sub: "Downtown Montreal parking for staff" },
            { label: "Insurance & MAPAQ", value: insurance, set: setInsurance, min: 0, max: 8000, step: 250, tip: "Business insurance + Quebec food handling license (MAPAQ).", sub: "Business insurance + Quebec food handling license" },
            { label: "Miscellaneous", value: misc, set: setMisc, min: 0, max: 15000, step: 500, tip: "Equipment maintenance, supplies, unexpected costs.", sub: "Equipment maintenance, supplies, unexpected costs" },
          ].map((item, i) => (
            <div key={i} style={{ marginBottom: i < 2 ? 24 : 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{item.label} <Tip text={item.tip} /></div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#ff9500" }}><AnimatedNum value={v(item.value)} /></div>
              </div>
              <Slider value={item.value} min={item.min} max={item.max} step={item.step} onChange={(val) => { item.set(val); setActivePreset(null); }} color="#ff9500" />
              <div style={{ fontSize: 12, color: "#aeaeb2", marginTop: 4 }}>{item.sub}</div>
            </div>
          ))}
        </div>

        {/* ─── P&L WATERFALL ─── */}
        <div style={card}>
          <div style={sectionLabel}>P&L Waterfall</div>
          <WaterfallRow label="Revenue" amount={v(revenue)} maxVal={v(revenue)} isPositive />
          <div style={{ ...sectionLabel, marginTop: 12, marginBottom: 8, fontSize: 10 }}>Variable Costs</div>
          <WaterfallRow label={`Concession (${concessionPct.toFixed(1)}%)`} amount={v(calc.concession)} maxVal={v(revenue)} />
          <WaterfallRow label={`Food & Fruit (${foodCostPct}%)`} amount={v(calc.foodCost)} maxVal={v(revenue)} />
          <WaterfallRow label={`Packaging (${packagingPct}%)`} amount={v(calc.packaging)} maxVal={v(revenue)} />
          <WaterfallRow label={`Employees (${employees})`} amount={v(calc.employeeCost)} maxVal={v(revenue)} />
          <div style={{ ...sectionLabel, marginTop: 12, marginBottom: 8, fontSize: 10 }}>Fixed Costs</div>
          <WaterfallRow label="Parking" amount={v(parking)} maxVal={v(revenue)} />
          <WaterfallRow label="Insurance & MAPAQ" amount={v(insurance)} maxVal={v(revenue)} />
          <WaterfallRow label="Miscellaneous" amount={v(misc)} maxVal={v(revenue)} />
          <div style={{ height: 1, background: "#1d1d1f", margin: "12px 0" }} />
          <WaterfallRow label="Net Profit" amount={v(calc.netProfit)} maxVal={v(revenue)} isTotal />
        </div>

        {/* ─── DAILY BREAKDOWN ─── */}
        <div style={{ ...card, background: "#f2f2f4" }}>
          <div style={sectionLabel}>Daily Breakdown</div>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
            {[
              { label: "Daily Revenue", value: revenue / 365, color: "#E8A0BF" },
              { label: "Daily Expenses", value: calc.totalExpenses / 365, color: "#ff9500" },
              { label: "Daily Profit", value: calc.netProfit / 365, color: calc.netProfit >= 0 ? "#34c759" : "#ff3b30" },
            ].map((item, i) => (
              <div key={i} className="metricHover" style={{ flex: "1 1 100px", textAlign: "center", padding: 16, background: "#fff", borderRadius: 14, border: "1px solid rgba(0,0,0,0.04)" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#86868b", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>{item.label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: item.color, letterSpacing: "-0.03em" }}>
                  <AnimatedNum value={item.value} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ─── BREAK-EVEN ─── */}
        <div style={{ ...card, border: `1.5px solid ${calc.breakEven <= revenue ? "#34c759" : "#ff9500"}`, background: calc.breakEven <= revenue ? "#f0faf3" : "#fffbf5" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 20 }}>{calc.breakEven <= revenue ? "✓" : "⚠"}</span>
            <div style={{ fontSize: 16, fontWeight: 700, color: "#1d1d1f" }}>Break-Even Point: <AnimatedNum value={calc.breakEven} />/year</div>
          </div>
          <div style={{ fontSize: 13, color: "#515154" }}>
            You need to sell at least <strong><AnimatedNum value={calc.breakEven / 365} /></strong>/day to cover all costs.
            {calc.breakEven <= revenue
              ? <span style={{ color: "#34c759", fontWeight: 600 }}> You're above break-even!</span>
              : <span style={{ color: "#ff3b30", fontWeight: 600 }}> Revenue is currently below break-even.</span>}
          </div>
        </div>

        {/* ─── PLAIN ENGLISH ─── */}
        <div style={card}>
          <div style={sectionLabel}>In Plain English</div>
          <div style={{ fontSize: 14, lineHeight: 1.75, color: "#515154" }}>
            At <strong style={{ color: "#1d1d1f" }}>{fmtFull(revenue)}</strong> annual revenue, Margot generates <strong>{fmtFull(Math.round(revenue / 12))}/month</strong> in sales.
            After the {concessionPct.toFixed(1)}% concession fee ({fmtFull(Math.round(calc.concession))}),
            food costs ({fmtFull(Math.round(calc.foodCost))}),
            packaging ({fmtFull(Math.round(calc.packaging))}),
            {employees} employee{employees > 1 ? "s" : ""} ({fmtFull(Math.round(calc.employeeCost))}),
            parking ({fmtFull(parking)}),
            insurance ({fmtFull(insurance)}),
            and miscellaneous ({fmtFull(misc)}),
            you're left with{" "}
            <strong style={{ color: calc.netProfit >= 0 ? "#34c759" : "#ff3b30" }}>
              {fmtFull(Math.round(calc.netProfit))} net profit
            </strong>.
          </div>
          <div style={{ marginTop: 16, padding: 16, borderRadius: 14, background: calc.netProfit >= 0 ? "#f0faf3" : "#fff5f5", fontSize: 15, fontWeight: 700, color: calc.netProfit >= 0 ? "#34c759" : "#ff3b30" }}>
            Bottom line: You take home {fmtFull(Math.round(calc.netProfit))}/year ({fmtFull(Math.round(calc.netProfit / 12))}/month) — a {fmtPct(calc.margin)} profit margin.
          </div>
        </div>

        {/* ─── PROFESSIONAL OPINION ─── */}
        <div style={{ ...card, background: "#1d1d1f", color: "#fff", border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ ...sectionLabel, color: "rgba(255,255,255,0.4)" }}>Professional Opinion</div>
          <div style={{ fontSize: 15, lineHeight: 1.8, color: "rgba(255,255,255,0.85)", fontWeight: 400 }}>
            The business shows <strong style={{ color: "#E8A0BF", fontWeight: 600 }}>moderate profitability</strong> under base-case assumptions. However, this is fundamentally a volume-driven model — the margin between a modest return and a compelling one is determined almost entirely by how much product moves through the counter each day.
          </div>
          <div style={{ fontSize: 15, lineHeight: 1.8, color: "rgba(255,255,255,0.85)", fontWeight: 400, marginTop: 12 }}>
            That makes <strong style={{ color: "#E8A0BF", fontWeight: 600 }}>marketing the single biggest lever</strong> in this business. Building strong brand awareness, driving consistent foot traffic, and creating genuine demand around the Margot brand will be the difference between operating at the base case and reaching the best-case scenario. The product and the location provide the foundation — but sustained, strategic marketing is what will unlock the upside.
          </div>
        </div>

        {/* ─── FOOTER ─── */}
        <div style={{ textAlign: "center", padding: "24px 0 0" }}>
          <div style={{ fontSize: 12, color: "#86868b", marginBottom: 6 }}>Margot Bar à Jus — PVM Cathcart Food Court, Montreal</div>
          <div style={{ fontSize: 11, color: "#aeaeb2", lineHeight: 1.5, maxWidth: 480, margin: "0 auto" }}>
            Calculator can make errors. For adjustments or modifications please contact M. Cherbaka or info@groupnxt.com
          </div>
        </div>
      </div>
    </div>
  );
}
