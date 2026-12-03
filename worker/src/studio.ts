/**
 * VirtualCellAtHome — Native Interactive Cell Studio (/studio)
 * Receipt-backed interactive cell schematic, pathway/marker drilldown,
 * side-by-side line comparison, 3-tier evidence separation, and gap contribution flow.
 *
 * Credits:
 * - CellGemma model by Google DeepMind (https://huggingface.co/google/cellgemma-e4b)
 * - Standalone upstream reference: https://gemma.ai/models/cellgemma/demo/
 * - License: 0BSD (@advancedsuperintelligence)
 */

export function renderStudioContent(): string {
  return `
    <style>
      .studio-shell{display:grid;grid-template-columns:minmax(300px,1.1fr) minmax(320px,1fr);gap:16px;align-items:start;}
      @media(max-width:920px){.studio-shell{grid-template-columns:1fr;}}
      .studio-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:14px;}
      .studio-controls > div{display:flex;flex-direction:column;gap:4px;}
      .studio-controls label{font-size:0.74rem;color:#94a3b8;font-family:var(--mono);}
      .studio-svg-wrap{background:radial-gradient(circle at 50% 45%, rgba(14,165,233,0.12), rgba(2,6,23,0.92));border:1px solid rgba(56,189,248,0.28);border-radius:14px;padding:12px;position:relative;}
      .pw-node{cursor:pointer;transition:transform 0.14s ease, filter 0.14s ease;outline:none;}
      .pw-node:hover,.pw-node:focus{filter:brightness(1.25) drop-shadow(0 0 8px rgba(56,189,248,0.75));}
      .pw-node.pw-selected circle,.pw-node.pw-selected rect,.pw-node.pw-selected ellipse{stroke:#38bdf8;stroke-width:3.2;}
      .marker-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:8px;font-size:0.76rem;font-family:var(--mono);border:1px solid rgba(148,163,184,0.28);background:rgba(15,23,42,0.85);cursor:pointer;text-decoration:none;color:#e2e8f0;}
      .marker-pill:hover{border-color:#38bdf8;}
      .marker-up{border-color:rgba(52,211,153,0.55);color:#6ee7b7;}
      .marker-down{border-color:rgba(244,63,94,0.55);color:#fda4af;}
      .marker-missing{border-style:dashed;color:#94a3b8;opacity:0.78;}
      .studio-tab-active{background:rgba(56,189,248,0.22)!important;border-color:#38bdf8!important;color:#f8fafc!important;font-weight:700!important;}
    </style>

    <section class="hero" style="padding-bottom:14px;">
      <div class="eyebrow">NATIVE INTERACTIVE CELL STUDIO &middot; RECEIPT-BACKED &middot; ZERO GPU ON VIEW / REPLAY</div>
      <h1>VirtualCellAtHome Cell Studio</h1>
      <p class="lead" style="margin-bottom:10px;">
        Explore real saved CellGemma predictions through an interactive pathway schematic, inspect exact signed marker scores and units, compare cell lines side by side, or request missing conditions directly through the website queue.
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:0.80rem;">
        <span class="badge badge-consensus">Model Credit: Google DeepMind CellGemma</span>
        <a class="btn btn-sm" href="https://gemma.ai/models/cellgemma/demo/" target="_blank" rel="noopener noreferrer">Optional Reference: Google Standalone Demo &#8599;</a>
        <a class="btn btn-sm" href="/map">Live Co-op /map &rarr;</a>
        <button type="button" class="btn btn-sm" id="btn-copy-studio-link">Copy Shareable URL</button>
      </div>
    </section>

    <!-- CONDITION SELECTOR BAR -->
    <section class="card" style="margin-bottom:16px;border-color:rgba(56,189,248,0.38);">
      <div class="studio-controls">
        <div>
          <label for="st-cell">Cell Line (Campaign Context)</label>
          <select id="st-cell" style="min-width:155px;padding:7px 10px;font-size:0.86rem;">
            <option value="PANC-1">PANC-1 (ACH-000164)</option>
            <option value="MIA PaCa-2">MIA PaCa-2 (ACH-000601)</option>
            <option value="AsPC-1">AsPC-1 (ACH-000222)</option>
            <option value="A549">A549 (ACH-000681)</option>
          </select>
        </div>
        <div>
          <label for="st-drug">Compound Name</label>
          <input id="st-drug" type="text" value="Caffeine" list="st-drug-list" placeholder="e.g. Caffeine, Furosemide" style="min-width:190px;padding:7px 10px;font-size:0.86rem;" />
          <datalist id="st-drug-list">
            <option value="Caffeine"></option>
            <option value="Bisoprolol (hemifumarate)"></option>
            <option value="Furosemide"></option>
            <option value="Bumetanide"></option>
            <option value="Metformin"></option>
            <option value="Panobinostat"></option>
            <option value="Trametinib"></option>
            <option value="Sirolimus"></option>
            <option value="Vorinostat"></option>
            <option value="Disulfiram"></option>
          </datalist>
        </div>
        <div>
          <label for="st-dose">Dose (&mu;M)</label>
          <select id="st-dose" style="min-width:105px;padding:7px 10px;font-size:0.86rem;">
            <option value="0.5">0.5 &mu;M</option>
            <option value="0.05">0.05 &mu;M</option>
            <option value="5">5 &mu;M</option>
          </select>
        </div>
        <div>
          <label for="st-compare-cell">Side-by-Side Compare Line</label>
          <select id="st-compare-cell" style="min-width:165px;padding:7px 10px;font-size:0.86rem;">
            <option value="">None (Single View)</option>
            <option value="MIA PaCa-2">Compare: MIA PaCa-2</option>
            <option value="AsPC-1">Compare: AsPC-1</option>
            <option value="PANC-1">Compare: PANC-1</option>
            <option value="A549">Compare: A549</option>
          </select>
        </div>
        <div>
          <label>&nbsp;</label>
          <button type="button" class="btn btn-primary" id="btn-studio-load">Inspect Saved Receipts</button>
        </div>
      </div>
      <div id="st-status-bar" class="mono muted" style="font-size:0.78rem;">Loading Caffeine in PANC-1 at 0.5 uM (0 GPU calls)...</div>
    </section>

    <!-- MAIN STUDIO WORKBENCH -->
    <div class="studio-shell" style="margin-bottom:18px;">
      <!-- LEFT: INTERACTIVE ILLUSTRATIVE CELL SCHEMATIC -->
      <section class="card" style="padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <strong style="font-size:0.96rem;">Interactive Pathway Cell Schematic</strong>
          <span class="badge" style="border-color:rgba(148,163,184,0.45);color:#cbd5e1;font-size:0.68rem;">ILLUSTRATIVE SCHEMATIC &middot; NO SPATIAL MEASUREMENT</span>
        </div>
        <div class="studio-svg-wrap">
          <svg id="studio-cell-svg" viewBox="0 0 540 420" width="100%" role="img" aria-label="Illustrative cell pathway schematic (not a spatial measurement)">
            <!-- Plasma Membrane -->
            <ellipse cx="270" cy="210" rx="248" ry="188" fill="rgba(15,23,42,0.75)" stroke="rgba(56,189,248,0.42)" stroke-width="2.5" stroke-dasharray="6 4" />
            <text x="270" y="38" text-anchor="middle" fill="#64748b" font-size="10" font-family="monospace">PLASMA MEMBRANE (SCHEMATIC ONLY &mdash; TAP ANY PATHWAY)</text>
            <!-- Nucleus -->
            <ellipse cx="270" cy="210" rx="95" ry="74" fill="rgba(30,41,59,0.72)" stroke="rgba(148,163,184,0.35)" stroke-width="1.8" />
            <text x="270" y="214" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="monospace">NUCLEUS</text>
            <!-- 12 Interactive Pathway Nodes rendered dynamically -->
            <g id="studio-pathway-nodes"></g>
          </svg>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px;font-size:0.74rem;" class="mono muted">
          <span><span style="color:#34d399;">&#9679;</span> Positive score (activated) &middot; <span style="color:#fb7185;">&#9679;</span> Negative score (suppressed)</span>
          <span>Keyboard: Tab + Enter/Space</span>
        </div>
      </section>

      <!-- RIGHT: SELECTED PATHWAY DRILLDOWN & CONTRIBUTING MARKERS -->
      <section class="card" id="studio-inspector-card" style="padding:14px;">
        <div id="st-gap-banner" style="display:none;margin-bottom:12px;"></div>
        <div id="st-pathway-panel">
          <div class="muted mono" style="font-size:0.82rem;">Select any pathway on the cell schematic to inspect its contributing marker genes, exact signed values, and units.</div>
        </div>
      </section>
    </div>

    <!-- SIDE-BY-SIDE LINE COMPARISON PANEL -->
    <section class="card" id="st-compare-panel" style="display:none;margin-bottom:18px;border-color:rgba(56,189,248,0.42);"></section>

    <!-- 3-TIER EVIDENCE & SIGNATURE HONESTY TABS -->
    <section class="card" style="margin-bottom:24px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <div id="st-evidence-tabs" style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm studio-tab-active" data-etab="fast">Tier 1: Fast Speedrun Receipt</button>
          <button type="button" class="btn btn-sm" data-etab="full">Tier 2: Full 8,192-Tok Decoder</button>
          <button type="button" class="btn btn-sm" data-etab="wetlab">Tier 3: Wet-Lab Measured</button>
          <button type="button" class="btn btn-sm" data-etab="pdac29">ADULT_PDAC 29-Gene Coverage</button>
        </div>
        <span id="st-protocol-badge" class="mono muted" style="font-size:0.74rem;">Protocol: loading...</span>
      </div>
      <div id="st-evidence-body" style="font-size:0.84rem;">Loading saved evidence...</div>
    </section>

    <script>
      (function () {
        const el = (id) => document.getElementById(id);
        const esc = (s) => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

        const PATHWAYS = [
          { idx: 0, name: "Growth Engine", x: 270, y: 158, desc: "Proliferation & cell-cycle entry (MYC, MKI67, TOP2A, CCNA2, CCNB1, CDK2, CDK4, E2F1, PCNA, TYMS).", markers: ["MYC","MKI67","TOP2A","CCNA2","CCNB1","CDK2","CDK4","E2F1","PCNA","TYMS","BIRC5","AURKA","AURKB","MCM2","MCM6"] },
          { idx: 1, name: "Cell-Cycle Brakes", x: 210, y: 196, desc: "Checkpoint arrest & tumor-suppressor brakes (CDKN1A, CDKN1B, CDKN2A, TP53, RB1, BTG2, GADD45A, SFN).", markers: ["CDKN1A","CDKN1B","CDKN2A","TP53","RB1","BTG2","GADD45A","GADD45B","SFN","TP53INP1","MDM2","SESN1","SESN2"] },
          { idx: 2, name: "Apoptosis", x: 382, y: 278, desc: "Programmed cell death & mitochondrial outer-membrane permeabilization (BAX, BAK1, BBC3, BCL2L11, CASP3, FAS, PMAIP1).", markers: ["BAX","BAK1","BBC3","BCL2L11","CASP3","CASP8","FAS","PMAIP1","APAF1","BAD","BID","TNFRSF10B"] },
          { idx: 3, name: "ER Stress (UPR)", x: 148, y: 272, desc: "Unfolded protein response & ER chaperone folding load (HSPA5, DDIT3, ATF4, ATF6, XBP1, ERN1, HERPUD1, PDIA4).", markers: ["HSPA5","DDIT3","ATF4","ATF6","XBP1","ERN1","HERPUD1","PDIA4","PDIA3","CALR","CANX","DNAJB9","HSP90B1","HYOU1"] },
          { idx: 4, name: "Autophagy", x: 132, y: 192, desc: "Lysosomal recycling & autophagosome formation (MAP1LC3B, SQSTM1, ATG5, ATG7, BECN1, ULK1, WIPI1, LAMP1, TFEB).", markers: ["MAP1LC3B","SQSTM1","ATG5","ATG7","BECN1","ULK1","WIPI1","LAMP1","LAMP2","TFEB","BNIP3","GABARAPL1"] },
          { idx: 5, name: "DNA Repair", x: 332, y: 196, desc: "Double-strand break & nucleotide-excision repair (BRCA1, BRCA2, RAD51, PARP1, ATM, ATR, CHEK1, CHEK2, DDB2, XPC).", markers: ["BRCA1","BRCA2","RAD51","PARP1","ATM","ATR","CHEK1","CHEK2","DDB2","XPC","XRCC5","XRCC6","H2AX","RRM2B"] },
          { idx: 6, name: "Hypoxia / Glycolysis", x: 416, y: 186, desc: "Hypoxic adaptation & glycolytic flux (HIF1A, VEGFA, LDHA, HK2, ENO1, SLC2A1, PDK1, PFKP, PGK1, NDRG1, CA9).", markers: ["HIF1A","VEGFA","LDHA","HK2","ENO1","SLC2A1","PDK1","PFKP","PGK1","NDRG1","CA9","CA12","ALDOA","ADM","BNIP3"] },
          { idx: 7, name: "Inflammation / NF-kB", x: 175, y: 112, desc: "Pro-inflammatory cytokine & NF-kB signaling (NFKB1, NFKBIA, TNF, IL6, ICAM1, CXCL10, IER3, SERPINE1).", markers: ["NFKB1","NFKBIA","TNF","IL6","ICAM1","CXCL10","IER3","SERPINE1","FOS","JUN","EGR1"] },
          { idx: 8, name: "Immune Visibility", x: 365, y: 112, desc: "Antigen presentation & interferon signaling (HLA-A, HLA-B, HLA-C, B2M, TAP1, TAP2, STAT1, IRF1, ISG15, IFIT1, CD274).", markers: ["HLA-A","HLA-B","HLA-C","B2M","TAP1","TAP2","STAT1","IRF1","ISG15","IFIT1","IFIT2","IFIT3","MX1","OAS1","PSMB8","PSMB9","CD274","NLRC5"] },
          { idx: 9, name: "Chromatin / Epigenetics", x: 270, y: 258, desc: "Histone modification & chromatin remodeling (HDAC1, HDAC2, EZH2, KDM6A, SMARCA4, EP300, CREBBP, H2AC6, H2BC5).", markers: ["HDAC1","HDAC2","EZH2","KDM6A","SMARCA4","EP300","CREBBP","H2AC6","H2BC5","H1-0","H3-3B"] },
          { idx: 10, name: "MAPK / Signaling", x: 116, y: 330, desc: "RAS/RAF/MEK/ERK feedback & growth-factor signaling (DUSP4, DUSP6, SPRY2, SPRY4, ETV4, ETV5, FOSL1, PHLDA1, AREG).", markers: ["DUSP4","DUSP6","SPRY2","SPRY4","ETV4","ETV5","FOSL1","PHLDA1","AREG","EGR1"] },
          { idx: 11, name: "Metabolic Rewiring", x: 270, y: 344, desc: "Lipid synthesis, cholesterol & redox metabolism (FASN, SCD, HMGCR, ACLY, TXNIP, SAT1, GAPDH, PKM, TPI1).", markers: ["FASN","SCD","HMGCR","ACLY","TXNIP","SAT1","GAPDH","PKM","TPI1","LOX","PSAP"] },
        ];

        const ADULT_PDAC_29 = [
          "MKI67","TOP2A","CCNB1","CDK1","UBE2C","BIRC5","TYMS","PCNA","MCM2","RRM2",
          "CDKN1A","GADD45A","BTG2","TP53INP1","BBC3","BAX","PMAIP1","DDIT3","ATF4","HSPA5",
          "HLA-A","HLA-B","B2M","STAT1","IRF1","IFIT1","ISG15","CXCL10","MYC"
        ];

        let primaryState = { cell: "PANC-1", drug: "Caffeine", dose: 0.5, fast: null, full: null, wetlab: null, relatedOtherDose: [], fetchError: null };
        let compareState = null;
        let selectedPwIdx = 0;
        let activeEvidenceTab = "fast";
        let wetlabCache = null;

        function parseDoseUm(str) {
          if (str === null || str === undefined) return null;
          if (typeof str === "number" && Number.isFinite(str)) return str;
          const m = String(str).match(/([0-9]+(?:\\.[0-9]+)?)\\s*(?:u|µ|μ)?m\\b/i);
          return m ? Number(m[1]) : null;
        }

        function sameDose(a, b) {
          if (a === null || a === undefined || b === null || b === undefined) return false;
          const na = Number(a), nb = Number(b);
          return Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) < 1e-4;
        }

        function extractExactSingleDrug(label) {
          const s = String(label || "").trim();
          if (!s || s.indexOf("+") >= 0) return "";
          return s
            .replace(/\\s*\\([^)]*\\)\\s*/g, " ")
            .replace(/\\b[0-9]+(?:\\.[0-9]+)?\\s*(?:u|µ|μ)?m\\b/gi, "")
            .replace(/\\b(?:speedrun|v1|v2|tahoe|plate5|dmso|control)\\b/gi, "")
            .replace(/\\s+/g, " ")
            .trim()
            .toLowerCase();
        }

        function normGeneList(arr) {
          return (arr || []).map(function (item) {
            if (Array.isArray(item)) return { gene: String(item[0] || "").toUpperCase(), score: Number(item[1]) };
            return { gene: String((item && item.gene) || "").toUpperCase(), score: Number(item && item.score) };
          }).filter(function (x) { return x.gene; });
        }

        function buildMarkerMap(fastRec) {
          const m = new Map();
          if (!fastRec || !fastRec.compact_genes) return m;
          const cg = fastRec.compact_genes;
          normGeneList(cg.pathway_markers).forEach(function (x) { m.set(x.gene, { score: x.score, source: "pathway_markers" }); });
          normGeneList(cg.top_up).forEach(function (x) { m.set(x.gene, { score: x.score, source: "top_up" }); });
          normGeneList(cg.top_down).forEach(function (x) { m.set(x.gene, { score: x.score, source: "top_down" }); });
          return m;
        }

        async function fetchConditionReceipts(cell, drug, dose) {
          const targetDose = Number(dose);
          const targetDrug = String(drug || "").trim().toLowerCase();
          const targetCell = String(cell || "").trim().toUpperCase();
          const relatedOtherDose = [];

          let scJson, atlJson;
          try {
            const [scResp, atlResp] = await Promise.all([
              fetch("/api/screens?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(drug) + "&limit=100"),
              fetch("/api/atlas?limit=500"),
            ]);
            if (!scResp.ok || !atlResp.ok) {
              return { cell, drug, dose: targetDose, fast: null, full: null, wetlab: null, relatedOtherDose: [], fetchError: "Receipt API returned HTTP " + (!scResp.ok ? scResp.status : atlResp.status) + " — cannot verify gap; please retry." };
            }
            scJson = await scResp.json();
            atlJson = await atlResp.json();
          } catch (err) {
            return { cell, drug, dose: targetDose, fast: null, full: null, wetlab: null, relatedOtherDose: [], fetchError: "Network error loading receipts (" + String(err) + ") — cannot verify gap; please retry." };
          }

          if (!wetlabCache) {
            try {
              const wr = await fetch("/assets/data/wetlab_profiles.json");
              wetlabCache = wr.ok ? await wr.json() : { profiles: [] };
            } catch (_) {
              wetlabCache = { profiles: [] };
            }
          }

          // 1. Exact Fast Speedrun match (exact cell + exact canonical drug name + exact dose; NO fallback to entries[0]!)
          const sameLineDrugFast = (scJson.entries || []).filter(function (e) {
            return String(e.cell_name || "").trim().toUpperCase() === targetCell &&
                   String(e.drug_name || "").trim().toLowerCase() === targetDrug;
          });
          const fastMatch = sameLineDrugFast.find(function (e) { return sameDose(e.dose_um, targetDose); }) || null;
          sameLineDrugFast.forEach(function (e) {
            if (!sameDose(e.dose_um, targetDose)) {
              relatedOtherDose.push({ tier: "Tier 1 Fast", label: e.drug_name + " (" + e.dose_um + " uM)", dose_um: e.dose_um, url: "/screen/" + encodeURIComponent(e.exp_key), studioUrl: "/studio?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(e.drug_name) + "&dose=" + encodeURIComponent(e.dose_um) });
            }
          });

          // 2. Exact Full Decoder match (exact cell + exact single-drug name, no combos/substrings + exact parsed dose)
          const tasks = atlJson.tasks || atlJson.results || [];
          const sameLineDrugFull = tasks.filter(function (t) {
            return String(t.cell_context || "").trim().toUpperCase() === targetCell &&
                   extractExactSingleDrug(t.label) === targetDrug;
          });
          const fullMeta = sameLineDrugFull.find(function (t) { return sameDose(parseDoseUm(t.label), targetDose); }) || null;
          sameLineDrugFull.forEach(function (t) {
            const d = parseDoseUm(t.label);
            if (!sameDose(d, targetDose)) {
              relatedOtherDose.push({ tier: "Tier 2 Full", label: t.label, dose_um: d, url: "/atlas?task=" + encodeURIComponent(t.id), studioUrl: d != null ? ("/studio?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(drug) + "&dose=" + encodeURIComponent(d)) : null });
            }
          });
          let fullDetail = null;
          if (fullMeta) {
            const fr = await fetch("/api/atlas/" + encodeURIComponent(fullMeta.id));
            if (fr.ok) fullDetail = await fr.json();
          }

          // 3. Exact Wet-Lab match (exact cell + exact single-drug name + exact dose)
          const sameLineDrugWet = (wetlabCache.profiles || []).filter(function (p) {
            return String(p.cell_context || "").trim().toUpperCase() === targetCell &&
                   extractExactSingleDrug(p.label || p.perturbation_key) === targetDrug;
          });
          const wetMatch = sameLineDrugWet.find(function (p) { return sameDose(parseDoseUm(p.dose || p.label || p.perturbation_key), targetDose); }) || null;
          sameLineDrugWet.forEach(function (p) {
            const d = parseDoseUm(p.dose || p.label || p.perturbation_key);
            if (!sameDose(d, targetDose)) {
              relatedOtherDose.push({ tier: "Tier 3 Wet-Lab", label: p.label || p.perturbation_key, dose_um: d, url: "/atlas?task=" + encodeURIComponent(p.id), studioUrl: null });
            }
          });

          return { cell, drug, dose: targetDose, fast: fastMatch, full: fullDetail, wetlab: wetMatch, relatedOtherDose, fetchError: null };
        }

        function renderSchematic() {
          const fast = primaryState.fast;
          const pwScores = (fast && Array.isArray(fast.pathway_12)) ? fast.pathway_12 : [];
          const g = el("studio-pathway-nodes");
          g.innerHTML = PATHWAYS.map(function (pw) {
            const val = pwScores[pw.idx];
            const hasVal = val !== undefined && val !== null && Number.isFinite(Number(val));
            const num = hasVal ? Number(val) : 0;
            const fill = !hasVal
              ? "rgba(51,65,85,0.75)"
              : (num > 5 ? "rgba(16,185,129,0.34)" : (num < -5 ? "rgba(244,63,94,0.34)" : "rgba(148,163,184,0.28)"));
            const stroke = !hasVal ? "#64748b" : (num > 5 ? "#34d399" : (num < -5 ? "#fb7185" : "#94a3b8"));
            const sel = selectedPwIdx === pw.idx ? " pw-selected" : "";
            const scoreStr = hasVal ? ((num > 0 ? "+" : "") + num.toFixed(1)) : "N/A";
            return '<g class="pw-node' + sel + '" data-pw="' + pw.idx + '" tabindex="0" role="button" aria-label="' + esc(pw.name + ' score ' + scoreStr) + '">' +
              '<rect x="' + (pw.x - 58) + '" y="' + (pw.y - 20) + '" width="116" height="40" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6" />' +
              '<text x="' + pw.x + '" y="' + (pw.y - 3) + '" text-anchor="middle" fill="#f8fafc" font-size="10.2" font-weight="700" font-family="system-ui,sans-serif">' + esc(pw.name) + '</text>' +
              '<text x="' + pw.x + '" y="' + (pw.y + 12) + '" text-anchor="middle" fill="' + stroke + '" font-size="10" font-family="monospace">' + esc(scoreStr) + '</text>' +
            '</g>';
          }).join("");

          g.querySelectorAll(".pw-node").forEach(function (node) {
            function activate() {
              selectedPwIdx = Number(node.getAttribute("data-pw"));
              renderSchematic();
              renderPathwayInspector();
            }
            node.addEventListener("click", activate);
            node.addEventListener("keydown", function (ev) {
              if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); activate(); }
            });
          });
        }

        function renderPathwayInspector() {
          const pw = PATHWAYS[selectedPwIdx] || PATHWAYS[0];
          const fast = primaryState.fast;
          const gapBox = el("st-gap-banner");
          if (primaryState.fetchError) {
            gapBox.style.display = "block";
            gapBox.innerHTML =
              '<div class="card" style="border-color:rgba(244,63,94,0.55);background:rgba(244,63,94,0.08);padding:12px;">' +
                '<span class="badge" style="border-color:rgba(244,63,94,0.55);color:var(--rose);margin-bottom:6px;">LOAD ERROR (NOT A VERIFIED GAP)</span>' +
                '<div style="font-size:0.84rem;margin-bottom:8px;">' + esc(primaryState.fetchError) + '</div>' +
                '<button type="button" class="btn btn-sm btn-primary" id="btn-st-retry-load">Retry Loading Receipts</button>' +
              '</div>';
            const rbtn = el("btn-st-retry-load");
            if (rbtn) rbtn.addEventListener("click", loadStudio);
          } else if (!fast && !primaryState.full && !primaryState.wetlab) {
            const contribUrl = "/contribute?cell=" + encodeURIComponent(primaryState.cell) + "&drug=" + encodeURIComponent(primaryState.drug) + "&dose=" + encodeURIComponent(primaryState.dose);
            const relHtml = (primaryState.relatedOtherDose && primaryState.relatedOtherDose.length)
              ? '<div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.2);font-size:0.78rem;">' +
                  '<strong style="color:#cbd5e1;">Related Other-Dose Receipts (Not Counted as Exact Match):</strong><ul style="margin:4px 0 0;padding-left:18px;">' +
                  primaryState.relatedOtherDose.map(function (r) {
                    return '<li><span class="mono">' + esc(r.tier) + '</span>: ' + esc(r.label) + ' — <a href="' + esc(r.url) + '" style="color:var(--cyan);">Open Receipt</a>' + (r.studioUrl ? (' &middot; <a href="' + esc(r.studioUrl) + '" style="color:var(--emerald);">Switch Studio to ' + esc(r.dose_um) + ' &mu;M &rarr;</a>') : '') + '</li>';
                  }).join("") +
                  '</ul></div>'
              : '';
            gapBox.style.display = "block";
            gapBox.innerHTML =
              '<div class="card" style="border-color:rgba(251,191,36,0.55);background:rgba(251,191,36,0.08);padding:12px;">' +
                '<span class="badge badge-baseline" style="margin-bottom:6px;">EXACT-CONDITION GAP</span>' +
                '<h3 style="margin:0 0 6px;font-size:1.0rem;">No result in our atlas yet</h3>' +
                '<p class="muted" style="font-size:0.82rem;margin:0 0 10px;">No exact saved Fast, Full, or Wet-Lab receipt exists yet for <strong>' + esc(primaryState.drug) + '</strong> in <strong>' + esc(primaryState.cell) + '</strong> at <strong>' + esc(primaryState.dose) + ' &mu;M</strong>. Selecting or sharing saved data uses 0 GPU time; click below only if you want to submit work:</p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;" id="st-gap-actions">' +
                  '<button type="button" class="btn btn-sm btn-primary" id="btn-st-request-speedrun">Request Speedrun on Website Queue</button>' +
                  '<a class="btn btn-sm" href="' + contribUrl + '">Run this on my GPU &rarr;</a>' +
                '</div>' +
                '<div id="st-req-live-status" class="mono muted" style="font-size:0.76rem;margin-top:8px;"></div>' +
                relHtml +
              '</div>';
            const reqBtn = el("btn-st-request-speedrun");
            if (reqBtn) {
              reqBtn.addEventListener("click", submitStudioSpeedrunRequest);
            }
          } else {
            gapBox.style.display = "none";
          }

          const markerMap = buildMarkerMap(fast);
          const score = (fast && Array.isArray(fast.pathway_12) && fast.pathway_12[pw.idx] != null) ? Number(fast.pathway_12[pw.idx]) : null;
          const present = [];
          const omitted = [];
          pw.markers.forEach(function (sym) {
            if (markerMap.has(sym)) {
              const info = markerMap.get(sym);
              present.push({ gene: sym, score: info.score, source: info.source });
            } else {
              omitted.push(sym);
            }
          });
          present.sort(function (a, b) { return Math.abs(b.score) - Math.abs(a.score); });

          el("st-pathway-panel").innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
              '<h2 style="margin:0;font-size:1.10rem;">' + esc(pw.name) + '</h2>' +
              '<span class="mono" style="font-size:0.95rem;font-weight:700;color:' + (score == null ? "#94a3b8" : (score > 0 ? "var(--emerald)" : "var(--rose)")) + ';">' +
                (score == null ? "No saved score" : ((score > 0 ? "+" : "") + score.toFixed(1) + " / 100")) +
              '</span>' +
            '</div>' +
            '<p class="muted" style="font-size:0.83rem;margin:0 0 10px;">' + esc(pw.desc) + '</p>' +
            '<div class="mono muted" style="font-size:0.73rem;margin-bottom:8px;">Source units: 2-step logit difference (log P(+|g) - log P(-|g)) &middot; Present markers: ' + present.length + '/' + pw.markers.length + ' &middot; Omitted genes are unavailable in compact receipt (NOT measured zeros).</div>' +
            '<div style="font-weight:700;font-size:0.82rem;margin-bottom:6px;">Contributing Markers in Saved Receipt (' + present.length + '):</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' +
              (present.length ? present.map(function (m) {
                const cls = m.score > 0 ? "marker-up" : (m.score < 0 ? "marker-down" : "");
                const dir = m.score > 0 ? "↑ +" : (m.score < 0 ? "↓ " : "• ");
                return '<a class="marker-pill ' + cls + '" href="/gene/' + encodeURIComponent(m.gene) + '" title="Source field: ' + esc(m.source) + '">' + esc(m.gene) + ' ' + dir + m.score.toFixed(2) + '</a>';
              }).join("") : '<span class="muted" style="font-size:0.80rem;">No markers present in compact receipt for this pathway.</span>') +
            '</div>' +
            (omitted.length ? ('<div style="font-weight:700;font-size:0.78rem;color:#94a3b8;margin-bottom:4px;">Omitted from Compact Receipt (Unavailable, NOT Zero — ' + omitted.length + '):</div><div style="display:flex;flex-wrap:wrap;gap:5px;">' + omitted.map(function (sym) { return '<span class="marker-pill marker-missing">' + esc(sym) + ' (unavailable)</span>'; }).join("") + '</div>') : '');
        }

        function renderComparePanel() {
          const box = el("st-compare-panel");
          if (!compareState) { box.style.display = "none"; return; }
          box.style.display = "block";
          const a = primaryState;
          const b = compareState;
          if (a.fetchError || b.fetchError) {
            box.innerHTML = '<div class="mono" style="color:var(--rose);">Comparison unavailable due to load error: ' + esc(a.fetchError || b.fetchError) + '</div>';
            return;
          }
          const pwA = (a.fast && Array.isArray(a.fast.pathway_12)) ? a.fast.pathway_12 : [];
          const pwB = (b.fast && Array.isArray(b.fast.pathway_12)) ? b.fast.pathway_12 : [];
          const bothExact = Boolean(a.fast && b.fast);
          const rows = PATHWAYS.map(function (pw) {
            const va = pwA[pw.idx];
            const vb = pwB[pw.idx];
            const diff = (bothExact && va != null && vb != null) ? (Number(va) - Number(vb)).toFixed(1) : "—";
            return '<tr>' +
              '<td><strong>' + esc(pw.name) + '</strong></td>' +
              '<td class="mono">' + (a.fast && va != null ? ((Number(va) > 0 ? "+" : "") + Number(va).toFixed(1)) : "No exact receipt") + '</td>' +
              '<td class="mono">' + (b.fast && vb != null ? ((Number(vb) > 0 ? "+" : "") + Number(vb).toFixed(1)) : "No exact receipt") + '</td>' +
              '<td class="mono" style="color:var(--cyan);">' + diff + '</td>' +
            '</tr>';
          }).join("");
          box.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
              '<strong>Side-by-Side Line Comparison: ' + esc(a.drug) + ' (' + esc(a.dose) + ' &mu;M) — ' + esc(a.cell) + ' vs ' + esc(b.cell) + '</strong>' +
              '<span class="mono muted" style="font-size:0.74rem;">Saved receipts only &middot; 0 GPU time</span>' +
            '</div>' +
            '<div style="overflow-x:auto;"><table><thead><tr><th>Pathway</th><th>' + esc(a.cell) + (a.fast ? (' (' + esc(a.fast.baseline_id || "") + ')') : ' (none)') + '</th><th>' + esc(b.cell) + (b.fast ? (' (' + esc(b.fast.baseline_id || "") + ')') : ' (none)') + '</th><th>&Delta; (' + esc(a.cell) + ' - ' + esc(b.cell) + ')</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        }

        function renderEvidenceTabs() {
          const fast = primaryState.fast;
          const full = primaryState.full;
          const wet = primaryState.wetlab;
          el("st-protocol-badge").textContent = fast
            ? ("Fast: " + (fast.baseline_id || "default") + " · model=" + (fast.model_sha || "6212145e0131") + " · temp=N/A (direct logit)")
            : "No saved Fast receipt for this exact condition";

          const body = el("st-evidence-body");
          if (activeEvidenceTab === "fast") {
            if (!fast) {
              body.innerHTML = '<div class="muted">No saved Tier 1 Fast Speedrun receipt for ' + esc(primaryState.drug) + ' in ' + esc(primaryState.cell) + ' at ' + esc(primaryState.dose) + ' &mu;M.</div>';
              return;
            }
            const up = normGeneList(fast.compact_genes && fast.compact_genes.top_up).slice(0, 20);
            const dn = normGeneList(fast.compact_genes && fast.compact_genes.top_down).slice(0, 20);
            const mkCnt = normGeneList(fast.compact_genes && fast.compact_genes.pathway_markers).length;
            body.innerHTML =
              '<div class="mono muted" style="font-size:0.76rem;margin-bottom:10px;">' +
                '<strong>Tier 1 In Silico Fast Logit Screen</strong> &middot; Units: 2-step logit difference (log P(+|g) - log P(-|g)) &middot; Sampling temp: N/A (direct logit)<br/>' +
                'exp_key: ' + esc(fast.exp_key) + ' &middot; contributor: @' + esc(fast.worker_handle) + ' &middot; repeat_count: ' + esc(fast.repeat_count || 1) + '<br/>' +
                'baseline_id: ' + esc(fast.baseline_id || "unrecorded") + ' &middot; baseline_file_sha256: ' + esc((fast.baseline_file_sha256 || fast.baseline_sha256 || "unrecorded").slice(0, 16)) + '… &middot; markers: ' + mkCnt +
                ' &middot; <a href="/screen/' + encodeURIComponent(fast.exp_key) + '" style="color:var(--cyan);">Stable Public Receipt &rarr;</a>' +
                ' &middot; <a href="/api/screens/' + encodeURIComponent(fast.exp_key) + '" target="_blank" rel="noopener" style="color:var(--cyan);">JSON &#8599;</a>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">' +
                '<div><strong style="color:var(--emerald);">Top 20 Upregulated (of ' + normGeneList(fast.compact_genes && fast.compact_genes.top_up).length + ')</strong><table><thead><tr><th>#</th><th>Gene</th><th>Logit &Delta;</th></tr></thead><tbody>' + up.map(function (g, i) { return '<tr><td class="mono">' + (i + 1) + '</td><td><a href="/gene/' + encodeURIComponent(g.gene) + '" style="color:#e2e8f0;font-weight:700;">' + esc(g.gene) + '</a></td><td class="mono" style="color:var(--emerald);">+' + g.score.toFixed(2) + '</td></tr>'; }).join("") + '</tbody></table></div>' +
                '<div><strong style="color:var(--rose);">Top 20 Downregulated (of ' + normGeneList(fast.compact_genes && fast.compact_genes.top_down).length + ')</strong><table><thead><tr><th>#</th><th>Gene</th><th>Logit &Delta;</th></tr></thead><tbody>' + dn.map(function (g, i) { return '<tr><td class="mono">' + (i + 1) + '</td><td><a href="/gene/' + encodeURIComponent(g.gene) + '" style="color:#e2e8f0;font-weight:700;">' + esc(g.gene) + '</a></td><td class="mono" style="color:var(--rose);">' + g.score.toFixed(2) + '</td></tr>'; }).join("") + '</tbody></table></div>' +
              '</div>';
          } else if (activeEvidenceTab === "full") {
            if (!full) {
              body.innerHTML = '<div class="muted">No saved Tier 2 Full 8,192-Token Decoder receipt for ' + esc(primaryState.drug) + ' in ' + esc(primaryState.cell) + '. <a href="/run?q=' + encodeURIComponent(primaryState.drug) + '&dataset=tahoe&cell=' + encodeURIComponent(primaryState.cell) + '" style="color:var(--cyan);">Queue Full Decoder on /run &rarr;</a></div>';
              return;
            }
            body.innerHTML =
              '<div class="mono muted" style="font-size:0.78rem;margin-bottom:8px;">' +
                '<strong>Tier 2 Full 8,192-Token ExpressionDecoder</strong> &middot; Units: ' + esc(full.expression_units || "log1p_normalized_delta") + ' &middot; Sampling: T=0.7, 8,192-token budget<br/>' +
                'task_id: ' + esc(full.id) + ' &middot; baseline_id: ' + esc(full.baseline_id || "default") + ' &middot; decoder: ' + esc(full.decoder_id || full.dataset) +
              '</div>' +
              '<a class="btn btn-sm btn-primary" href="/atlas?task=' + encodeURIComponent(full.id) + '">Open Full Atlas Receipt &rarr;</a> ' +
              '<a class="btn btn-sm" href="/api/atlas/' + encodeURIComponent(full.id) + '" target="_blank" rel="noopener">Full JSON &#8599;</a>';
          } else if (activeEvidenceTab === "wetlab") {
            if (!wet) {
              body.innerHTML = '<div class="muted">No matched Tier 3 Wet-Lab ground-truth profile indexed for ' + esc(primaryState.drug) + ' in ' + esc(primaryState.cell) + '.</div>';
              return;
            }
            body.innerHTML =
              '<div class="mono" style="font-size:0.80rem;"><strong>Tier 3 Wet-Lab Reference:</strong> ' + esc(wet.label || wet.perturbation_key) + ' (' + esc(wet.dataset) + ') &middot; <a href="/atlas?task=' + encodeURIComponent(wet.id) + '" style="color:var(--cyan);">Inspect Measured Profile &rarr;</a></div>';
          } else {
            const m = buildMarkerMap(fast);
            const present = ADULT_PDAC_29.filter(function (g) { return m.has(g); });
            const missing = ADULT_PDAC_29.filter(function (g) { return !m.has(g); });
            body.innerHTML =
              '<div class="callout-box callout-amber" style="margin:0 0 10px;">' +
                '<strong>ADULT_PDAC 29-Gene Signature Coverage: ' + present.length + ' / 29 genes present in compact receipt.</strong> ' +
                (present.length < 29 ? 'Because ' + missing.length + ' signature genes were omitted during compact packing, a full 29-gene signature ranking is <strong>withheld</strong> here. Omitted genes are unavailable, NOT measured zeros.' : 'All 29 signature genes present.') +
              '</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                present.map(function (g) { const info = m.get(g); return '<span class="marker-pill ' + (info.score > 0 ? "marker-up" : "marker-down") + '">' + esc(g) + ' ' + (info.score > 0 ? "+" : "") + info.score.toFixed(2) + '</span>'; }).join("") +
                missing.map(function (g) { return '<span class="marker-pill marker-missing">' + esc(g) + ' (omitted)</span>'; }).join("") +
              '</div>';
          }
        }

        async function submitStudioSpeedrunRequest() {
          const btn = el("btn-st-request-speedrun");
          const st = el("st-req-live-status");
          btn.disabled = true;
          st.textContent = "Submitting explicit Speedrun request to /api/custom-task...";
          try {
            const r = await fetch("/api/custom-task", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                dataset: "tahoe",
                cell_context: primaryState.cell,
                mode: "single_drug",
                execution_tier: "logit_screen_v1",
                drug: primaryState.drug,
                dose: primaryState.dose + " uM",
              }),
            });
            const d = await r.json();
            if (!r.ok) {
              st.style.color = "var(--rose)";
              st.textContent = d.error || "Request failed";
              btn.disabled = false;
              return;
            }
            if (d.already_published) {
              st.style.color = "var(--emerald)";
              st.textContent = "Matching receipt already published! Reloading saved view...";
              loadStudio();
              return;
            }
            st.style.color = "var(--cyan)";
            st.textContent = "Queued (" + d.block_id + ") — watching live status until RTX 4090 worker publishes...";
            const poll = setInterval(async function () {
              try {
                const pr = await fetch(d.status_url);
                if (!pr.ok) return;
                const pd = await pr.json();
                const b = pd.block || {};
                st.textContent = "Request " + d.block_id + ": STATUS = " + String(b.status || "queued").toUpperCase() + (b.leased_by ? (" (claimed by @" + b.leased_by + ")") : "");
                if (b.status === "done" || (pd.receipts && pd.receipts.length > 0)) {
                  clearInterval(poll);
                  st.style.color = "var(--emerald)";
                  st.textContent = "Published! Populating Studio with new receipt...";
                  loadStudio();
                }
              } catch (_) {}
            }, 3500);
          } catch (err) {
            st.style.color = "var(--rose)";
            st.textContent = String(err);
            btn.disabled = false;
          }
        }

        async function loadStudio() {
          const cell = el("st-cell").value;
          const drug = el("st-drug").value.trim() || "Caffeine";
          const dose = Number(el("st-dose").value || 0.5);
          const cmpCell = el("st-compare-cell").value;

          const nextUrl = "/studio?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(drug) + "&dose=" + encodeURIComponent(dose) + (cmpCell ? ("&compare=" + encodeURIComponent(cmpCell)) : "");
          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, "", nextUrl);
          }

          el("st-status-bar").textContent = "Loading saved receipts for " + drug + " in " + cell + " (" + dose + " uM)... (0 GPU calls)";
          primaryState = await fetchConditionReceipts(cell, drug, dose);
          compareState = (cmpCell && cmpCell !== cell) ? await fetchConditionReceipts(cmpCell, drug, dose) : null;

          el("st-status-bar").textContent =
            "Viewing: " + primaryState.drug + " in " + primaryState.cell + " (" + primaryState.dose + " uM) · " +
            "Fast=" + (primaryState.fast ? "SAVED" : "NONE") + " · Full=" + (primaryState.full ? "SAVED" : "NONE") + " · Wet-Lab=" + (primaryState.wetlab ? "MATCHED" : "NONE") +
            " · 0 GPU calls";

          renderSchematic();
          renderPathwayInspector();
          renderComparePanel();
          renderEvidenceTabs();
        }

        el("btn-studio-load").addEventListener("click", loadStudio);
        el("st-cell").addEventListener("change", loadStudio);
        el("st-dose").addEventListener("change", loadStudio);
        el("st-compare-cell").addEventListener("change", loadStudio);
        el("btn-copy-studio-link").addEventListener("click", function () {
          navigator.clipboard && navigator.clipboard.writeText(window.location.href);
          el("btn-copy-studio-link").textContent = "Copied URL!";
          setTimeout(function () { el("btn-copy-studio-link").textContent = "Copy Shareable URL"; }, 1500);
        });
        document.querySelectorAll("#st-evidence-tabs button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeEvidenceTab = btn.getAttribute("data-etab") || "fast";
            document.querySelectorAll("#st-evidence-tabs button").forEach(function (b) { b.classList.toggle("studio-tab-active", b === btn); });
            renderEvidenceTabs();
          });
        });

        // Hydrate from URL params (default: Caffeine in PANC-1 at 0.5 uM)
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("cell")) el("st-cell").value = sp.get("cell");
        if (sp.get("drug")) el("st-drug").value = sp.get("drug");
        if (sp.get("dose")) el("st-dose").value = sp.get("dose");
        if (sp.get("compare")) el("st-compare-cell").value = sp.get("compare");
        loadStudio();
      })();
    </script>
  `;
}
