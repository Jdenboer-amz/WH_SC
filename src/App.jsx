import { useState, useCallback, useRef } from "react";

// ─────────────────────────────────────────────
//  DATA
// ─────────────────────────────────────────────
const DEFAULT_CATEGORIES = [
  {
    id: "sla",
    label: "SLA Compliance",
    description: "On-time shipping & SLA adherence",
    weight: 40,
    subcategories: [
      { id: "ontime",       label: "On-Time Shipping Rate",  score: null },
      { id: "sla_breach",   label: "SLA Breach Response",    score: null },
      { id: "order_accuracy", label: "Order Accuracy",       score: null },
    ],
  },
  {
    id: "cleanliness",
    label: "Facility Cleanliness",
    description: "General cleanliness & organization of the location",
    weight: 20,
    subcategories: [
      { id: "floor",   label: "Floor & Aisles",     score: null },
      { id: "storage", label: "Storage & Racking",  score: null },
      { id: "safety",  label: "Safety Compliance",  score: null },
    ],
  },
  {
    id: "communication",
    label: "Communication & Accessibility",
    description: "Ease of contact & responsiveness",
    weight: 20,
    subcategories: [
      { id: "reachability",  label: "Reachability (calls/email)", score: null },
      { id: "response_time", label: "Response Time",              score: null },
      { id: "escalation",    label: "Escalation Path Clarity",    score: null },
    ],
  },
  {
    id: "support",
    label: "Support, Pricing & Location",
    description: "Willingness to support, competitive pricing, and strategic location",
    weight: 20,
    subcategories: [
      { id: "willingness", label: "Willingness to Support",   score: null },
      { id: "pricing",     label: "Pricing Competitiveness",  score: null },
      { id: "location",    label: "Location / Proximity",     score: null },
    ],
  },
];

const SLA_THRESHOLD = 98;

// ─────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────
function getRating(pct) {
  if (pct === null || pct === undefined)
    return { label: "—", color: "#94a3b8", bg: "#1e293b", text: "#94a3b8", hex: null };
  if (pct < 25)
    return { label: "RED",    color: "#ef4444", bg: "#450a0a", text: "#fca5a5", hex: "#ef4444" };
  if (pct <= 75)
    return { label: "YELLOW", color: "#eab308", bg: "#422006", text: "#fde047", hex: "#eab308" };
  return   { label: "GREEN",  color: "#22c55e", bg: "#052e16", text: "#86efac", hex: "#22c55e" };
}

function hex2rgb(hex) {
  if (!hex) return [148, 163, 184];
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// ─────────────────────────────────────────────
//  PDF BUILDER  (pure jsPDF, no html2canvas)
// ─────────────────────────────────────────────
function buildPDF({ warehouseName, auditorName, auditDate, notes, weightedScore, catScores, slaCompliant }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, margin = 18;
  let y = 0;

  // Header band
  doc.setFillColor(2, 6, 23);   doc.rect(0, 0, W, 42, "F");
  doc.setFillColor(249,115,22); doc.rect(0, 0, 5, 42, "F");
  doc.setFont("helvetica","bold"); doc.setFontSize(22);
  doc.setTextColor(248,250,252);
  doc.text("WAREHOUSE SCORECARD", margin + 3, 16);
  doc.setFontSize(9); doc.setFont("helvetica","normal");
  doc.setTextColor(249,115,22);
  doc.text("PERFORMANCE & SLA AUDIT REPORT", margin + 3, 23);
  doc.setTextColor(148,163,184); doc.setFontSize(8);
  [`Warehouse: ${warehouseName || "—"}`, `Auditor: ${auditorName || "—"}`, `Date: ${auditDate || "—"}`]
    .forEach((m, i) => doc.text(m, margin + 3 + i * 62, 33));
  y = 50;

  // Overall score box
  const or = getRating(weightedScore);
  const [rr,rg,rb] = hex2rgb(or.hex);
  doc.setFillColor(rr,rg,rb);
  doc.roundedRect(margin, y, W - margin * 2, 22, 3, 3, "F");
  doc.setFont("helvetica","bold"); doc.setFontSize(13); doc.setTextColor(2,6,23);
  doc.text(
    weightedScore !== null
      ? `${weightedScore.toFixed(1)}%  —  OVERALL RATING: ${or.label}`
      : "OVERALL RATING: INCOMPLETE",
    W / 2, y + 9, { align: "center" }
  );
  doc.setFontSize(8); doc.setFont("helvetica","normal");
  doc.text(
    slaCompliant === null  ? "SLA: Not yet scored"
    : slaCompliant         ? `SLA COMPLIANT (>= ${SLA_THRESHOLD}%)`
                           : `SLA NON-COMPLIANT — requires ${SLA_THRESHOLD}%+`,
    W / 2, y + 16, { align: "center" }
  );
  y += 29;

  // Category breakdown header
  doc.setFont("helvetica","bold"); doc.setFontSize(9);
  doc.setTextColor(249,115,22);
  doc.text("CATEGORY BREAKDOWN", margin, y);
  y += 5;

  catScores.forEach((cat) => {
    if (y > H - 50) { doc.addPage(); y = 20; }
    const cr = getRating(cat.pct);
    const [cr2,cg2,cb2] = hex2rgb(cr.hex);

    // Category row
    doc.setFillColor(15,23,42); doc.roundedRect(margin, y, W - margin*2, 8, 2, 2, "F");
    doc.setFillColor(cr2,cg2,cb2); doc.rect(margin, y, 3, 8, "F");
    doc.setFont("helvetica","bold"); doc.setFontSize(9); doc.setTextColor(241,245,249);
    doc.text(cat.label, margin + 6, y + 5.5);
    doc.setTextColor(cr2,cg2,cb2);
    doc.text(cat.pct !== null ? `${cat.pct.toFixed(0)}%  ${cr.label}` : "— Not scored", W - margin - 2, y + 5.5, { align: "right" });
    doc.setTextColor(100,116,139); doc.setFontSize(7);
    doc.text(`Weight: ${cat.weight}%`, margin + 6, y + 5.5);
    y += 9;

    // Subcategory rows
    cat.subcategories.forEach((sub) => {
      doc.setFillColor(30,41,59); doc.rect(margin + 4, y, W - margin*2 - 4, 6, "F");
      doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(148,163,184);
      doc.text(sub.label, margin + 8, y + 4.2);
      const subPct  = sub.score !== null ? sub.score * 10 : null;
      const subR    = getRating(subPct);
      const [sr,sg,sb] = hex2rgb(subR.hex);
      doc.setTextColor(sr,sg,sb);
      doc.text(sub.score !== null ? `${sub.score}/10` : "—", W - margin - 3, y + 4.2, { align: "right" });
      // mini progress bar
      const barX = W - margin - 40, barW = 22;
      doc.setFillColor(30,41,59); doc.rect(barX, y + 1.5, barW, 2.5, "F");
      if (sub.score !== null) {
        doc.setFillColor(sr,sg,sb); doc.rect(barX, y + 1.5, barW * (sub.score / 10), 2.5, "F");
      }
      y += 7;
    });
    y += 4;
  });

  // Rating legend
  if (y > H - 30) { doc.addPage(); y = 20; }
  doc.setFillColor(15,23,42); doc.roundedRect(margin, y, W - margin*2, 18, 2, 2, "F");
  doc.setFont("helvetica","bold"); doc.setFontSize(8); doc.setTextColor(71,85,105);
  doc.text("RATING SCALE", margin + 4, y + 5);
  [
    { label:"RED",    desc:"< 25%",  hex:"#ef4444" },
    { label:"YELLOW", desc:"25–75%", hex:"#eab308" },
    { label:"GREEN",  desc:"> 75%",  hex:"#22c55e" },
  ].forEach(({ label, desc, hex }, i) => {
    const [lr,lg2,lb] = hex2rgb(hex);
    const lx = margin + 4 + i * 55;
    doc.setFillColor(lr,lg2,lb); doc.circle(lx + 2, y + 12, 1.5, "F");
    doc.setTextColor(lr,lg2,lb); doc.setFont("helvetica","bold"); doc.setFontSize(8);
    doc.text(label, lx + 5, y + 12.5);
    doc.setTextColor(100,116,139); doc.setFont("helvetica","normal");
    doc.text(desc, lx + 18, y + 12.5);
  });
  y += 24;

  // Notes
  if (notes && notes.trim()) {
    if (y > H - 40) { doc.addPage(); y = 20; }
    doc.setFont("helvetica","bold"); doc.setFontSize(8); doc.setTextColor(249,115,22);
    doc.text("AUDIT NOTES", margin, y); y += 5;
    doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(148,163,184);
    const lines = doc.splitTextToSize(notes, W - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * 4.5 + 4;
  }

  // Footer
  doc.setFillColor(2,6,23); doc.rect(0, H - 12, W, 12, "F");
  doc.setFont("helvetica","normal"); doc.setFontSize(7); doc.setTextColor(71,85,105);
  doc.text(`Generated ${new Date().toLocaleString()} · Warehouse Scorecard System`, margin, H - 5);
  doc.setTextColor(249,115,22);
  doc.text(`SLA Compliance Minimum: ${SLA_THRESHOLD}%`, W - margin, H - 5, { align: "right" });

  return doc;
}

// ─────────────────────────────────────────────
//  SUB-COMPONENTS
// ─────────────────────────────────────────────
function ScoreButton({ value, selected, onChange }) {
  return (
    <button
      onClick={() => onChange(value === selected ? null : value)}
      style={{
        width: 34, height: 34, borderRadius: 6,
        border: selected ? "2px solid #f97316" : "1px solid #334155",
        background: selected ? "#f97316" : "#0f172a",
        color: selected ? "#fff" : "#64748b",
        fontWeight: selected ? 700 : 400,
        fontSize: 13, cursor: "pointer",
        transition: "all 0.15s",
        fontFamily: "monospace",
      }}
    >
      {value}
    </button>
  );
}

function CategoryBlock({ cat, onChange, onWeightChange }) {
  const scores = cat.subcategories.map((s) => s.score).filter((s) => s !== null);
  const rawPct = scores.length > 0
    ? (scores.reduce((a, b) => a + b, 0) / (scores.length * 10)) * 100
    : null;
  const rating = getRating(rawPct);
  const progress = scores.length / cat.subcategories.length;

  return (
    <div style={{
      background: "#0f172a", border: `1px solid #1e293b`,
      borderRadius: 12, padding: "20px 24px",
      display: "flex", flexDirection: "column", gap: 16,
      position: "relative", overflow: "hidden",
    }}>
      {/* left accent */}
      <div style={{ position:"absolute", top:0, left:0, width:4, height:"100%", background: rating.color, borderRadius:"12px 0 0 12px", transition:"background 0.4s" }} />

      {/* header row */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", paddingLeft:8, gap:12 }}>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:"monospace", fontSize:10, color:"#f97316", letterSpacing:2, marginBottom:4, textTransform:"uppercase" }}>Category</div>
          <div style={{ fontSize:17, fontWeight:700, color:"#f1f5f9" }}>{cat.label}</div>
          <div style={{ fontSize:12, color:"#475569", marginTop:2 }}>{cat.description}</div>
          {/* progress dots */}
          <div style={{ display:"flex", gap:4, marginTop:8 }}>
            {cat.subcategories.map((s) => (
              <div key={s.id} style={{ width:6, height:6, borderRadius:"50%", background: s.score !== null ? rating.color : "#1e293b", transition:"background 0.3s" }} />
            ))}
            <span style={{ fontSize:10, color:"#475569", fontFamily:"monospace", marginLeft:4 }}>
              {scores.length}/{cat.subcategories.length} scored
            </span>
          </div>
        </div>

        <div style={{ textAlign:"right", flexShrink:0 }}>
          <div style={{ padding:"4px 12px", borderRadius:6, background: rating.bg, color: rating.text, fontSize:13, fontWeight:700, fontFamily:"monospace", letterSpacing:1, border:`1px solid ${rating.color}44`, whiteSpace:"nowrap" }}>
            {rawPct !== null ? `${rawPct.toFixed(0)}%` : "—"} · {rating.label}
          </div>
          <div style={{ marginTop:8, display:"flex", alignItems:"center", gap:6, justifyContent:"flex-end" }}>
            <span style={{ fontSize:10, color:"#475569", fontFamily:"monospace" }}>WEIGHT</span>
            <input
              type="number" min={0} max={100} value={cat.weight}
              onChange={(e) => onWeightChange(cat.id, Number(e.target.value))}
              style={{ width:52, padding:"3px 6px", background:"#1e293b", border:"1px solid #334155", borderRadius:4, color:"#f97316", fontSize:13, fontFamily:"monospace", textAlign:"center", outline:"none" }}
            />
            <span style={{ fontSize:10, color:"#475569", fontFamily:"monospace" }}>%</span>
          </div>
        </div>
      </div>

      {/* subcategory rows */}
      <div style={{ display:"flex", flexDirection:"column", gap:14, paddingLeft:8 }}>
        {cat.subcategories.map((sub) => (
          <div key={sub.id}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7 }}>
              <span style={{ fontSize:13, color:"#94a3b8" }}>{sub.label}</span>
              <span style={{ fontSize:12, color: sub.score !== null ? "#f97316" : "#334155", fontFamily:"monospace" }}>
                {sub.score !== null ? `${sub.score}/10` : "tap to score"}
              </span>
            </div>
            <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
              {[1,2,3,4,5,6,7,8,9,10].map((v) => (
                <ScoreButton key={v} value={v} selected={sub.score === v}
                  onChange={(val) => onChange(cat.id, sub.id, val)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
//  MAIN APP
// ─────────────────────────────────────────────
export default function WarehouseScorecard() {
  const [categories,    setCategories]    = useState(DEFAULT_CATEGORIES);
  const [warehouseName, setWarehouseName] = useState("");
  const [auditorName,   setAuditorName]   = useState("");
  const [auditDate,     setAuditDate]     = useState(new Date().toISOString().split("T")[0]);
  const [notes,         setNotes]         = useState("");
  const [email,         setEmail]         = useState("");
  const [pdfStatus,     setPdfStatus]     = useState(null); // null | "generating" | "done" | "error"
  const scriptRef = useRef(false);

  // lazy-load jsPDF once
  const ensureJsPDF = () => new Promise((resolve, reject) => {
    if (window.jspdf) { resolve(); return; }
    if (scriptRef.current) {
      const t = setInterval(() => { if (window.jspdf) { clearInterval(t); resolve(); } }, 80);
      return;
    }
    scriptRef.current = true;
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });

  // ── Scoring helpers ──
  const handleScore = useCallback((catId, subId, val) => {
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : {
        ...c, subcategories: c.subcategories.map((s) =>
          s.id !== subId ? s : { ...s, score: val }
        ),
      }
    ));
  }, []);

  const handleWeight = useCallback((catId, val) => {
    setCategories((prev) => prev.map((c) => c.id !== catId ? c : { ...c, weight: val }));
  }, []);

  const handleReset = () => {
    if (!window.confirm("Reset the entire scorecard? This cannot be undone.")) return;
    setCategories(DEFAULT_CATEGORIES.map((c) => ({ ...c, subcategories: c.subcategories.map((s) => ({ ...s, score: null })) })));
    setWarehouseName(""); setAuditorName(""); setNotes(""); setEmail("");
    setAuditDate(new Date().toISOString().split("T")[0]);
    setPdfStatus(null);
  };

  // ── Computed scores ──
  const totalWeight = categories.reduce((a, c) => a + c.weight, 0);
  const catScores   = categories.map((cat) => {
    const scores = cat.subcategories.map((s) => s.score).filter((s) => s !== null);
    const pct    = scores.length > 0
      ? (scores.reduce((a, b) => a + b, 0) / (scores.length * 10)) * 100
      : null;
    return { ...cat, pct };
  });
  const allFilled     = catScores.every((c) => c.pct !== null);
  const weightedScore = allFilled && totalWeight > 0
    ? catScores.reduce((acc, c) => acc + (c.pct ?? 0) * (c.weight / totalWeight), 0)
    : null;
  const overallRating = getRating(weightedScore);
  const slaCat        = catScores.find((c) => c.id === "sla");
  const slaCompliant  = slaCat?.pct !== null ? slaCat.pct >= SLA_THRESHOLD : null;
  const weightSum     = categories.reduce((a, c) => a + c.weight, 0);
  const totalScored   = catScores.reduce((a, c) => a + c.subcategories.filter((s) => s.score !== null).length, 0);
  const totalSubs     = catScores.reduce((a, c) => a + c.subcategories.length, 0);
  const pctComplete   = Math.round((totalScored / totalSubs) * 100);

  const getPdfData = () => ({ warehouseName, auditorName, auditDate, notes, weightedScore, catScores, slaCompliant });

  const filename = () =>
    `warehouse-scorecard-${(warehouseName || "audit").replace(/\s+/g, "-").toLowerCase()}-${auditDate}.pdf`;

  const handleDownload = async () => {
    setPdfStatus("generating");
    try {
      await ensureJsPDF();
      buildPDF(getPdfData()).save(filename());
      setPdfStatus("done");
      setTimeout(() => setPdfStatus(null), 3500);
    } catch (e) {
      console.error(e); setPdfStatus("error");
    }
  };

  const handleEmailSend = async () => {
    if (!email || !email.includes("@")) {
      alert("Please enter a valid email address before sending.");
      return;
    }
    setPdfStatus("generating");
    try {
      await ensureJsPDF();
      const doc = buildPDF(getPdfData());
      doc.save(filename()); // download locally too
      const subject = encodeURIComponent(`Warehouse Scorecard – ${warehouseName || "Audit"} – ${auditDate}`);
      const body    = encodeURIComponent(
        `Hi,\n\nPlease find attached the Warehouse Scorecard for ${warehouseName || "this location"} (${auditDate}).\n\n` +
        `Overall Score: ${weightedScore !== null ? weightedScore.toFixed(1)+"%" : "Incomplete"} — ${overallRating.label}\n` +
        `SLA Status: ${slaCompliant === null ? "Not scored" : slaCompliant ? "COMPLIANT" : "NON-COMPLIANT"}\n\n` +
        `The PDF has been saved to your device — please attach it to this email.\n\nRegards,\n${auditorName || "Auditor"}`
      );
      window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");
      setPdfStatus("done");
      setTimeout(() => setPdfStatus(null), 4000);
    } catch(e) {
      console.error(e); setPdfStatus("error");
    }
  };

  // ── Styles ──
  const inputStyle = {
    width:"100%", padding:"9px 11px", background:"#020617",
    border:"1px solid #334155", borderRadius:6,
    color:"#e2e8f0", fontSize:13,
    boxSizing:"border-box", outline:"none",
  };

  return (
    <div style={{ minHeight:"100vh", background:"#020617", color:"#f1f5f9", padding:"32px 16px", fontFamily:"system-ui, sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ maxWidth:860, margin:"0 auto 28px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:"#f97316", boxShadow:"0 0 8px #f97316" }} />
          <span style={{ fontFamily:"monospace", fontSize:10, letterSpacing:3, color:"#f97316", textTransform:"uppercase" }}>
            Warehouse Scorecard System
          </span>
        </div>
        <h1 style={{ fontSize:32, fontWeight:800, margin:"0 0 6px", lineHeight:1.15 }}>
          Performance &amp; <span style={{ color:"#f97316" }}>SLA Audit</span>
        </h1>
        <p style={{ color:"#475569", fontSize:13 }}>
          Score each subcategory 1–10. Weights are editable. SLA compliance requires ≥{SLA_THRESHOLD}%.
        </p>

        {/* Progress bar */}
        <div style={{ marginTop:16, background:"#1e293b", borderRadius:99, height:6, overflow:"hidden" }}>
          <div style={{ width:`${pctComplete}%`, height:"100%", background: pctComplete === 100 ? "#22c55e" : "#f97316", transition:"width 0.4s", borderRadius:99 }} />
        </div>
        <div style={{ fontSize:11, color:"#475569", fontFamily:"monospace", marginTop:5 }}>
          {totalScored}/{totalSubs} subcategories scored ({pctComplete}% complete)
        </div>
      </div>

      <div style={{ maxWidth:860, margin:"0 auto", display:"flex", flexDirection:"column", gap:18 }}>

        {/* ── Audit Details ── */}
        <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:"20px 22px" }}>
          <div style={{ fontFamily:"monospace", fontSize:10, color:"#f97316", letterSpacing:2, textTransform:"uppercase", marginBottom:14 }}>Audit Details</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px,1fr))", gap:14 }}>
            {[
              { label:"Warehouse Name", val:warehouseName, set:setWarehouseName, placeholder:"e.g. Toronto East DC" },
              { label:"Auditor Name",   val:auditorName,   set:setAuditorName,   placeholder:"e.g. Sarah Chen" },
              { label:"Audit Date",     val:auditDate,     set:setAuditDate,     type:"date" },
            ].map(({ label, val, set, placeholder, type }) => (
              <div key={label}>
                <label style={{ display:"block", fontSize:10, color:"#475569", fontFamily:"monospace", marginBottom:6, textTransform:"uppercase", letterSpacing:1 }}>{label}</label>
                <input type={type||"text"} value={val} onChange={(e) => set(e.target.value)} placeholder={placeholder} style={inputStyle} />
              </div>
            ))}
          </div>
        </div>

        {/* ── Weight warning ── */}
        {weightSum !== 100 && (
          <div style={{ background:"#422006", border:"1px solid #f97316", borderRadius:8, padding:"10px 16px", fontSize:13, color:"#fed7aa", fontFamily:"monospace" }}>
            ⚠ Category weights sum to <strong>{weightSum}%</strong> — adjust them to total 100% for an accurate overall score.
          </div>
        )}

        {/* ── Categories ── */}
        {categories.map((cat) => (
          <CategoryBlock key={cat.id} cat={cat} onChange={handleScore} onWeightChange={handleWeight} />
        ))}

        {/* ── Notes ── */}
        <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:"20px 22px" }}>
          <label style={{ display:"block", fontFamily:"monospace", fontSize:10, color:"#f97316", letterSpacing:2, textTransform:"uppercase", marginBottom:10 }}>Audit Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4}
            placeholder="Add context, observations, or action items..."
            style={{ ...inputStyle, resize:"vertical" }} />
        </div>

        {/* ── Overall Score ── */}
        <div style={{
          background: overallRating.bg || "#0f172a",
          border:`2px solid ${overallRating.color}`,
          borderRadius:16, padding:"26px 28px",
          display:"flex", alignItems:"center", justifyContent:"space-between",
          gap:24, flexWrap:"wrap",
          boxShadow:`0 0 40px ${overallRating.color}22`,
          transition:"all 0.4s",
        }}>
          <div>
            <div style={{ fontFamily:"monospace", fontSize:10, color:overallRating.color, letterSpacing:2, textTransform:"uppercase", marginBottom:8 }}>
              Overall Warehouse Rating
            </div>
            <div style={{ fontSize:52, fontWeight:800, color:overallRating.color, lineHeight:1 }}>
              {weightedScore !== null ? `${weightedScore.toFixed(1)}%` : "—"}
            </div>
            <div style={{ fontSize:20, fontWeight:700, color:overallRating.text, marginTop:4 }}>
              {overallRating.label}
              {weightedScore !== null && (overallRating.label === "GREEN" ? " ✓" : overallRating.label === "YELLOW" ? " △" : " ✗")}
            </div>
            {!allFilled && (
              <div style={{ fontSize:12, color:"#64748b", marginTop:6, fontFamily:"monospace" }}>
                Score all subcategories to unlock the final rating.
              </div>
            )}
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:10, minWidth:250 }}>
            {catScores.map((c) => {
              const r = getRating(c.pct);
              return (
                <div key={c.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:12, color:"#94a3b8", flex:1 }}>{c.label}</span>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:80, height:6, background:"#1e293b", borderRadius:99, overflow:"hidden" }}>
                      <div style={{ width:`${c.pct ?? 0}%`, height:"100%", background:r.color, transition:"width 0.4s", borderRadius:99 }} />
                    </div>
                    <span style={{ fontSize:12, color:r.color, fontFamily:"monospace", minWidth:34, textAlign:"right" }}>
                      {c.pct !== null ? `${c.pct.toFixed(0)}%` : "—"}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* SLA badge */}
            <div style={{
              marginTop:4, padding:"8px 12px", borderRadius:8,
              background: slaCompliant === null ? "#1e293b" : slaCompliant ? "#052e16" : "#450a0a",
              border:`1px solid ${slaCompliant === null ? "#334155" : slaCompliant ? "#22c55e" : "#ef4444"}`,
              fontSize:12, fontFamily:"monospace",
              color: slaCompliant === null ? "#475569" : slaCompliant ? "#86efac" : "#fca5a5",
            }}>
              {slaCompliant === null  ? "SLA: Score the SLA category to check compliance"
               : slaCompliant         ? `✓ SLA COMPLIANT (≥ ${SLA_THRESHOLD}%)`
                                      : `✗ SLA NON-COMPLIANT — requires ${SLA_THRESHOLD}%+`}
            </div>
          </div>
        </div>

        {/* ── Export Panel ── */}
        <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:"22px" }}>
          <div style={{ fontFamily:"monospace", fontSize:10, color:"#f97316", letterSpacing:2, textTransform:"uppercase", marginBottom:16 }}>Export Scorecard</div>

          <div style={{ display:"flex", gap:16, flexWrap:"wrap", alignItems:"flex-end" }}>
            {/* Download */}
            <div>
              <label style={{ display:"block", fontSize:10, color:"#475569", fontFamily:"monospace", marginBottom:6, textTransform:"uppercase", letterSpacing:1 }}>Download PDF</label>
              <button onClick={handleDownload} disabled={pdfStatus === "generating"}
                style={{
                  padding:"10px 22px",
                  background: pdfStatus === "done" ? "#052e16" : "#f97316",
                  border:`1px solid ${pdfStatus === "done" ? "#22c55e" : "#f97316"}`,
                  borderRadius:8,
                  color: pdfStatus === "done" ? "#86efac" : "#020617",
                  fontSize:13, fontWeight:700, cursor:"pointer",
                  fontFamily:"monospace", letterSpacing:1, whiteSpace:"nowrap",
                  transition:"all 0.2s",
                  opacity: pdfStatus === "generating" ? 0.6 : 1,
                }}>
                {pdfStatus === "generating" ? "⏳ Generating…" : pdfStatus === "done" ? "✓ Downloaded!" : "⬇ Download PDF"}
              </button>
            </div>

            <div style={{ alignSelf:"stretch", width:1, background:"#1e293b" }} />

            {/* Email */}
            <div style={{ flex:1, minWidth:220 }}>
              <label style={{ display:"block", fontSize:10, color:"#475569", fontFamily:"monospace", marginBottom:6, textTransform:"uppercase", letterSpacing:1 }}>Send to Email</label>
              <div style={{ display:"flex", gap:8 }}>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="auditor@company.com" style={{ ...inputStyle, flex:1 }} />
                <button onClick={handleEmailSend} disabled={pdfStatus === "generating" || !email}
                  style={{
                    padding:"10px 18px",
                    background: email ? "#1e40af" : "#1e293b",
                    border:`1px solid ${email ? "#3b82f6" : "#334155"}`,
                    borderRadius:8,
                    color: email ? "#bfdbfe" : "#475569",
                    fontSize:13, fontWeight:700,
                    cursor: email ? "pointer" : "not-allowed",
                    fontFamily:"monospace", letterSpacing:1, whiteSpace:"nowrap",
                    transition:"all 0.2s",
                  }}>
                  ✉ Send
                </button>
              </div>
              <p style={{ fontSize:11, color:"#334155", marginTop:6, fontFamily:"monospace" }}>
                Downloads PDF + opens your mail app with a pre-filled message.
              </p>
            </div>
          </div>

          {pdfStatus === "error" && (
            <div style={{ marginTop:12, padding:"8px 14px", background:"#450a0a", borderRadius:6, color:"#fca5a5", fontSize:12, fontFamily:"monospace" }}>
              ✗ PDF generation failed. Check your browser console and try again.
            </div>
          )}
        </div>

        {/* ── Legend ── */}
        <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:"16px 22px" }}>
          <div style={{ fontFamily:"monospace", fontSize:10, color:"#475569", letterSpacing:2, textTransform:"uppercase", marginBottom:12 }}>Rating Scale</div>
          <div style={{ display:"flex", gap:16, flexWrap:"wrap" }}>
            {[
              { label:"RED",    desc:"< 25%",  color:"#ef4444", bg:"#450a0a" },
              { label:"YELLOW", desc:"25–75%", color:"#eab308", bg:"#422006" },
              { label:"GREEN",  desc:"> 75%",  color:"#22c55e", bg:"#052e16" },
            ].map(({ label, desc, color, bg }) => (
              <div key={label} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 14px", borderRadius:6, background:bg, border:`1px solid ${color}44` }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:color }} />
                <span style={{ color, fontFamily:"monospace", fontSize:12, fontWeight:700 }}>{label}</span>
                <span style={{ color:"#475569", fontSize:12 }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Reset ── */}
        <div style={{ display:"flex", justifyContent:"flex-end", paddingBottom:32 }}>
          <button onClick={handleReset}
            style={{ padding:"10px 24px", background:"transparent", border:"1px solid #334155", borderRadius:8, color:"#64748b", fontSize:13, cursor:"pointer", fontFamily:"monospace", letterSpacing:1 }}
            onMouseOver={(e) => { e.target.style.borderColor="#ef4444"; e.target.style.color="#ef4444"; }}
            onMouseOut={(e)  => { e.target.style.borderColor="#334155"; e.target.style.color="#64748b"; }}>
            RESET SCORECARD
          </button>
        </div>

      </div>
    </div>
  );
}
