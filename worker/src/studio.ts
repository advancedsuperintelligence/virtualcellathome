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

export function renderStudioContent(home = false): string {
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
      .cg-stage-figure{margin:0 0 12px;background:#081522;border:1px solid #32475c;border-radius:14px;overflow:hidden;}
      #scene{width:100%;display:block;touch-action:pan-y;outline:none;}
      #scene:focus-visible{outline:3px solid #80dcff;}
      .cg-stage-caption{padding:9px 14px;border-top:1px solid #23384a;color:#becbda;font-size:0.78rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;}
      #cg-genes{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;}
      #cg-genes button{font:12.5px var(--mono);padding:5px 9px;border-radius:7px;background:#14283a;border:1px solid #42627a;color:#e5edf4;cursor:pointer;}
      #cg-genes button[aria-pressed="true"]{background:#22566b;border-color:#7cc6df;color:#fff;font-weight:700;}
      .lesson-intro{padding:clamp(10px,2.2vw,28px) 0 8px}.lesson-intro h1{margin:0;font-size:clamp(1.9rem,4.4vw,3.9rem);letter-spacing:-.045em;line-height:1.05}.lesson-intro p{color:var(--muted);margin:.55em 0}
      .cg-stage-figure{position:relative}#lesson-float{position:absolute;z-index:2;pointer-events:none;max-width:min(33ch,90%);padding:9px 12px;background:#0a1928f5;color:#ecf6fc;border:1px solid #7397ad;border-radius:8px;font-size:.85rem;line-height:1.4}.lesson-condition{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin:0 0 9px}.line-options{display:grid;max-height:170px;overflow:auto}.line-options button{text-align:left;padding:6px 10px;background:transparent;color:inherit;border:1px solid var(--border)}.lesson-panel{display:grid;grid-template-columns:minmax(170px,1fr) 2fr;gap:1rem;padding:1rem 0;margin-bottom:1rem;border-bottom:1px solid var(--border)}
      .lesson-panel nav,.lesson-links{display:flex;align-content:flex-start;gap:6px;flex-wrap:wrap}.lesson-panel button,.lesson-links button{font:inherit;color:inherit;background:transparent;border:1px solid var(--border);border-radius:7px;padding:.4em .7em;cursor:pointer}
      .lesson-panel button[aria-pressed="true"]{border-color:#54b9db}.lesson-panel p,#lesson-cell-description{margin:.25em 0 .45em;line-height:1.5}.lesson-links{align-items:center;gap:1em;margin:12px 0}
      #lesson-cell-description{max-width:46ch;font-size:.9rem}.studio-controls{align-items:flex-start}
      @media(max-width:640px){.lesson-panel{grid-template-columns:1fr}.lesson-panel nav{gap:4px}.studio-controls>div{max-width:100%}}
    </style>

    <header class="lesson-intro">
      <h1>What changes inside this cell?</h1>
      <p>Explore a saved CellGemma prediction. Point to the cell, molecule or gene bars, or choose a part below.</p>
    </header>
    <!-- FIRST VIEW: INTERACTIVE CELLGEMMA CANVAS STAGE (ADAPTED GOOGLE STUDIO RENDERER, APACHE-2.0) -->
    <section class="card" id="studio-canvas-stage" style="margin-bottom:18px;padding:14px;border-color:rgba(56,189,248,0.48);">
      <div class="lesson-condition"><span id="lesson-condition">Loading saved prediction…</span> <a href="#st-cell">Change cell or compound</a></div>
      <figure class="cg-stage-figure">
        <div id="lesson-float" hidden aria-hidden="true"></div>
        <canvas id="scene" tabindex="0" aria-label="Cell and molecule schematic. Use arrow keys to rotate 3D molecules. Hover or click proportional gene bars to inspect and pin. Gene buttons follow the diagram."></canvas>
        <figcaption class="cg-stage-caption">
          <span>Drag or use arrow keys to rotate 3D conformers (2D diagrams use flat projection). Hover or tap/click any proportional gene bar (shaft or tip) to pin its exact saved score.</span>
          <span class="mono" id="cg-mol-meta" style="font-size:0.72rem;color:#93c5fd;">Structure: lazy-loading by CID</span>
        </figcaption>
      </figure>
      <div class="lesson-panel">
        <nav aria-label="Explore the cell diagram">
          <button type="button" data-topic="cell">Starting cell</button>
          <button type="button" data-topic="drug">Molecule</button>
          <button type="button" data-topic="model">Model</button>
          <button type="button" data-topic="genes">Gene response</button>
        </nav>
        <div><strong id="lesson-title">Starting cell</strong><p id="lesson-text">Loading the selected starting profile…</p><a id="lesson-link" href="#st-cell">Choose a cell line</a></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <strong id="cg-heading" style="font-size:1.05rem;">Interactive CellGemma Canvas &middot; Baseline View</strong>
          <span class="badge badge-consensus" id="cg-mode-badge">SAVED RECEIPT REPLAY &middot; 0 GPU</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-sm btn-primary" id="cg-play">Replay prediction</button>
          <span role="group" aria-label="Evidence tier shown on canvas" style="display:inline-flex;gap:4px;">
            <button type="button" class="btn btn-sm" id="cg-tier-fast" aria-pressed="false">Speedrun</button>
            <button type="button" class="btn btn-sm" id="cg-tier-full" aria-pressed="false">Full decoder</button>
          </span>
          <select id="cg-full-version" aria-label="Full receipt version" style="display:none;width:auto;min-height:32px;padding:4px 30px 4px 10px;font-size:0.76rem;"></select>
          <button type="button" class="btn btn-sm" id="cg-export-csv" disabled>Export Recorded Genes (CSV)</button>
          <a class="btn btn-sm" id="cg-receipt-link" href="/map" target="_blank" rel="noopener" style="display:none;">Open source receipt &#8599;</a>
        </div>
      </div>
      <div id="cg-genes" role="group" aria-label="Top saved genes for keyboard and touch selection"></div>
      <div id="cg-detail" class="mono" aria-live="polite" style="font-size:0.82rem;color:#cbd5e1;margin-top:4px;">Select Replay prediction to reveal proportional gene bars.</div>
      <details id="cg-gene-table-wrap" style="margin-top:12px;">
        <summary style="cursor:pointer;font-weight:600;font-size:0.86rem;">All recorded genes &middot; <span id="cg-gene-count" class="mono muted">—</span></summary>
        <div style="display:flex;gap:8px;align-items:center;margin:10px 0;flex-wrap:wrap;">
          <input id="cg-gene-search" type="search" placeholder="Search genes (e.g. PLEC)" style="max-width:260px;" />
          <span class="mono muted" style="font-size:0.74rem;">Click a header to sort · click a row to pin</span>
        </div>
        <div style="max-height:360px;overflow:auto;border:1px solid var(--border);border-radius:10px;">
          <table>
            <thead><tr>
              <th data-sort="gene" style="cursor:pointer;">Gene</th><th data-sort="rank" style="cursor:pointer;">Direction / rank</th>
              <th data-sort="value" style="cursor:pointer;">Signed value</th><th>Control</th><th>Predicted</th>
            </tr></thead>
            <tbody id="cg-gene-table-body"></tbody>
          </table>
        </div>
      </details>
    </section>

    <!-- CONDITION SELECTOR BAR -->
    <section class="card" style="margin-bottom:16px;border-color:rgba(56,189,248,0.38);">
      <div class="studio-controls">
        <div>
          <label for="st-cell">Cell line</label>
          <select id="st-cell" style="min-width:175px;padding:7px 10px;font-size:0.86rem;">
            <optgroup label="Runnable Campaign Lines (Verified Baselines)">
              <option value="PANC-1">PANC-1 (ACH-000164)</option>
              <option value="MIA PaCa-2">MIA PaCa-2 (ACH-000601)</option>
              <option value="AsPC-1">AsPC-1 (ACH-000222)</option>
              <option value="A549">A549 (ACH-000681)</option>
              <option value="A-427">A-427 (ACH-000757 · baseline prepared)</option>
            </optgroup>
            <optgroup id="st-ref-lines-group" label="Catalog lines awaiting a starting profile"></optgroup>
          </select>
          <p id="lesson-cell-description"></p>
          <details id="line-browser"><summary>Explore cell lines before choosing</summary>
            <label for="line-search">Find a line by name or tissue</label><input id="line-search" type="search" placeholder="Name or tissue">
            <div class="line-options" id="line-options"></div><p id="line-preview">Point to or focus a name to learn about it. Select it to use that line.</p>
          </details>
        </div>
        <div>
          <label for="st-control">Starting profile</label>
          <select id="st-control" style="min-width:210px;padding:7px 10px;font-size:0.84rem;">
            <option value="tahoe-plate5-dmso-ach-000164-v2">Pooled PANC-1 Vehicle v2 (100 cells)</option>
          </select>
        </div>
        <div>
          <label for="st-drug">Compound</label>
          <input id="st-drug" type="text" value="${home ? "Furosemide" : "Caffeine"}" list="st-drug-list" placeholder="Search 448 compounds..." style="min-width:210px;padding:7px 10px;font-size:0.86rem;" />
          <datalist id="st-drug-list"></datalist>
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
      <div id="st-status-bar" class="mono muted" style="font-size:0.78rem;">Loading the selected condition…</div>
    </section>

    <div class="lesson-links"><a href="/map">Explore coverage</a><a href="/contribute">Contribute a GPU</a><button id="btn-copy-studio-link" type="button">Copy this view</button></div>
    <!-- MAIN STUDIO WORKBENCH (PATHWAY DETAILS + GAP/CONTRIBUTION FLOW BELOW) -->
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

    <footer class="muted" style="font-size:0.78rem;margin-bottom:20px;line-height:1.5;">
      <strong>Attribution &amp; License:</strong> Interactive cell membrane, nucleus, optical engine, 3D molecule, and gene-orb canvas routines adapted from
      <a href="https://huggingface.co/spaces/google/cellgemma/tree/328fef021e6f56f780da3a6f27a67b7c7a2c3d1d" target="_blank" rel="noopener noreferrer" style="color:var(--cyan);">Google&rsquo;s CellGemma Perturbation Studio</a>
      (<a href="/assets/studio/LICENSE" target="_blank" rel="noopener" style="color:var(--cyan);">Apache-2.0 LICENSE</a>). Saved replay uses zero GPU time and conveys no physical timing or spatial measurement.
    </footer>

    <script src="/assets/studio/optics.js"></script>
    <script>
      window.appState = { stageMode: "before" };
      window.isTransmitting = function () { return false; };
    </script>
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
        let studioCatalog = null;
        const structureByCidCache = new Map();
        let activeMolRecord = null; // { cid, name, geometry, structure } | null (NO FALLBACK_MOL!)

        const RUNNABLE_CONTROLS = {
          "PANC-1": [{ id: "tahoe-plate5-dmso-ach-000164-v2", label: "Pooled PANC-1 Vehicle v2 (100 cells · plate-5 DMSO_TF)", short: "PANC-1 pooled v2 (100c)" }],
          "MIA PaCa-2": [{ id: "tahoe-plate5-dmso-ach-000601-v2", label: "Pooled MIA PaCa-2 Vehicle v2 (40 cells · plate-5 DMSO_TF)", short: "MIA PaCa-2 pooled v2 (40c)" }],
          "AsPC-1": [{ id: "tahoe-plate5-dmso-ach-000222-v2", label: "Pooled AsPC-1 Vehicle v2 (40 cells · plate-5 DMSO_TF)", short: "AsPC-1 pooled v2 (40c)" }],
          "A549": [{ id: "tahoe-default-a549-v1", label: "Untreated A549 Cell #0 (Tahoe idx 0 · 95_006_105-lib_1873)", short: "Untreated A549 Cell #0" }],
          "A-427": [{ id: "tahoe-plate5-dmso-ach-000757-v2", label: "Pooled A-427 Vehicle v2 (40 cells · plate-5 DMSO_TF · baseline prepared / awaiting worker verification)", short: "A-427 pooled v2 (40c)", awaitingWorkerVerification: true }],
        };

        function cellStory(name) {
          const meta = studioCatalog && studioCatalog.tahoe_lines.find(l => l.name === name);
          const origin = meta ? meta.organ.toLowerCase() : (name === "A549" || name === "A-427" ? "lung" : "pancreas");
          const line = name + " is a lab-grown cell line from " + origin + " tissue. ";
          const profiles = RUNNABLE_CONTROLS[name];
          if (!profiles) return line + "Its catalog record is available. To predict a response, the worker needs a verified gene-expression profile from this line before treatment.";
          if (profiles[0].awaitingWorkerVerification && !(primaryState && primaryState.cell === name && (primaryState.fast || hasFullDecoded()))) {
            return line + "Its verified starting profile (" + profiles[0].short + ", tahoe-plate5-dmso-ach-000757-v2) is prepared and registered; awaiting first live worker verification receipt (0.5 uM Bisoprolol hemifumarate) before general run requests open.";
          }
          return line + "The reference for new runs is " + profiles[0].short + ". CellGemma uses starting gene activity and the chosen compound and dose to predict which genes may change.";
        }
        let pinnedTopic = "cell";
        let cgCellTargets=[];
        function showTopic(key) {
          const name = el("st-cell").value, drug = el("st-drug").value.trim();
          const stories = {
            cell: ["Starting cell",cellStory(name),"Choose a cell line","#st-cell"],
            control: ["Starting profile","This is the gene activity the prediction starts from. A549 uses a single untreated reference cell. The three pancreatic campaign profiles pool vehicle-treated cells.","Inspect the starting profile","#st-control"],
            drug: ["Molecule",drug + " is the selected compound. The diagram shows a chemical structure. Its position next to the cell is illustrative.","Choose a compound","#st-drug"],
            dose: ["Concentration","The selected dose is " + el("st-dose").value + " micromolar. Changing it looks for evidence at that specific concentration in this cell line.","Choose a dose","#st-dose"],
            model: ["CellGemma","The model reads a baseline, a chemical input and a concentration. Replaying loads stored predictions. A volunteer worker computes a new condition when a run is requested.","Read the model guide","/guide"],
            genes: ["Gene response","Select a bar to see its gene and exact value. A longer bar means a larger magnitude on the current scale. Fast screens use ranking scores. Full decoder runs estimate expression changes.","Inspect recorded genes","#cg-gene-table-wrap"],
            compare: ["Compare cell lines","Keep the compound and dose fixed and inspect a second line. Each cell line has its own starting profile.","Choose a comparison","#st-compare-cell"],
            evidence: ["Evidence","Switch between model outputs and available measurements. The receipt records the inputs and the method behind each result.","Explore evidence","#st-evidence-tabs"]
          };
          const row = stories[key]; el("lesson-title").textContent=row[0]; el("lesson-text").textContent=row[1];
          const link=el("lesson-link");link.textContent=row[2];link.href=row[3];
          document.querySelectorAll("[data-topic]").forEach(b => b.setAttribute("aria-pressed",String(b.dataset.topic===pinnedTopic)));
        }
        function bindTopic(node,key,pin) {
          if (!node) return;
          const preview=()=>showTopic(key), restore=()=>showTopic(pinnedTopic);
          node.addEventListener("pointerenter",preview);node.addEventListener("focusin",preview);
          node.addEventListener("pointerleave",restore);node.addEventListener("focusout",restore);
          if (pin) node.addEventListener("click",()=>{pinnedTopic=key;preview();});
        }
        document.querySelectorAll("[data-topic]").forEach(b=>bindTopic(b,b.dataset.topic,true));
        Object.entries({"st-cell":"cell","st-control":"control","st-drug":"drug","st-dose":"dose","st-compare-cell":"compare","cg-play":"model","cg-tier-fast":"evidence","cg-tier-full":"evidence","cg-export-csv":"genes","cg-full-version":"evidence","st-evidence-tabs":"evidence","cg-gene-table-wrap":"genes","cg-genes":"genes"}).forEach(([id,key])=>bindTopic(el(id),key,false));
        el("lesson-link").addEventListener("click",()=>{if(el("lesson-link").hash==="#cg-gene-table-wrap")el("cg-gene-table-wrap").open=true;});
        function renderLineChoices() {
          const box=el("line-options");box.replaceChildren();
          const term=el("line-search").value.trim().toLowerCase();
          const lines=studioCatalog && studioCatalog.tahoe_lines || [];
          for (const line of lines.filter(l=>(l.name+" "+l.organ).toLowerCase().includes(term))) {
            const b=document.createElement("button");b.type="button";b.textContent=line.name+" · "+line.organ;
            const preview=()=>{el("line-preview").textContent=cellStory(line.name);};
            b.addEventListener("pointerenter",preview);b.addEventListener("focus",preview);
            b.addEventListener("click",()=>{el("st-cell").value=line.name;el("line-browser").open=false;el("st-cell").focus();loadStudio();});
            box.append(b);
          }
          if (!box.childElementCount) box.textContent=studioCatalog ? "No matching lines." : "Loading cell catalog…";
        }
        el("line-search").addEventListener("input",renderLineChoices);
        el("line-browser").addEventListener("toggle",()=>{if(el("line-browser").open)renderLineChoices();});
        function syncControlDropdown(cellName) {
          const sel = el("st-control");
          if (!sel) return;
          const opts = RUNNABLE_CONTROLS[cellName];
          el("lesson-cell-description").textContent=cellStory(cellName);showTopic(pinnedTopic);
          if (opts && opts.length) {
            sel.innerHTML = opts.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>'; }).join("");
          } else {
            sel.innerHTML = '<option value="">Reference-only line (no runnable baseline asset yet)</option>';
          }
        }

        function findCatalogCompound(drugName) {
          if (!studioCatalog || !Array.isArray(studioCatalog.compounds)) return null;
          const q = String(drugName || "").trim().toLowerCase();
          return studioCatalog.compounds.find(function (c) { return String(c.name || "").trim().toLowerCase() === q; }) || null;
        }

        async function resolveActiveMolecule(drugName, fastRec) {
          const catEntry = findCatalogCompound(drugName);
          const cid = (fastRec && fastRec.pubchem_cid) ? Number(fastRec.pubchem_cid) : (catEntry ? Number(catEntry.cid) : null);
          if (!cid) {
            activeMolRecord = null;
            if (el("cg-mol-meta")) el("cg-mol-meta").textContent = "Structure: no cached CID geometry (no placeholder shown)";
            return;
          }
          if (structureByCidCache.has(cid)) {
            activeMolRecord = structureByCidCache.get(cid);
          } else {
            try {
              const r = await fetch("/assets/studio/structures/" + encodeURIComponent(cid) + ".json");
              if (r.ok) {
                const d = await r.json();
                structureByCidCache.set(cid, d);
                activeMolRecord = d;
              } else {
                activeMolRecord = null;
              }
            } catch (_) {
              activeMolRecord = null;
            }
          }
          if (el("cg-mol-meta")) {
            el("cg-mol-meta").textContent = activeMolRecord
              ? ("CID " + activeMolRecord.cid + " · " + activeMolRecord.geometry)
              : ("CID " + cid + " · no cached structure available");
          }
        }

        // Proportional gene-spokes geometry & hit testing (matches gene-spokes.mjs)
        function layoutSpokes(rows, opts) {
          if (!rows.length) return [];
          const max = opts.maximum != null ? opts.maximum : Math.max.apply(null, rows.map(function (r) { return Math.abs(r.value); }));
          return rows.map(function (row, i) {
            const angle = (i * 2 * Math.PI) / rows.length - Math.PI / 2;
            const dx = Math.cos(angle), dy = Math.sin(angle);
            const length = max > 0 ? (opts.span * Math.abs(row.value)) / max : 0;
            return {
              row: row,
              x1: opts.cx + opts.radius * dx,
              y1: opts.cy + opts.radius * dy,
              x2: opts.cx + (opts.radius + length) * dx,
              y2: opts.cy + (opts.radius + length) * dy,
              length: length,
            };
          });
        }
        function closestSpoke(bars, x, y, tolerance) {
          const tol = tolerance || 8;
          let best = null, bestDist = Infinity;
          for (let i = 0; i < bars.length; i++) {
            const bar = bars[i];
            const dx = bar.x2 - bar.x1, dy = bar.y2 - bar.y1;
            const t = Math.max(0, Math.min(1, ((x - bar.x1) * dx + (y - bar.y1) * dy) / (dx * dx + dy * dy || 1)));
            const d = Math.hypot(x - bar.x1 - t * dx, y - bar.y1 - t * dy);
            if (d <= tol && d < bestDist) { best = bar; bestDist = d; }
          }
          return best ? best.row : null;
        }

        const cgScene = el("scene");
        const cgCtx = cgScene ? cgScene.getContext("2d") : null;
        const cgReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
        let cgYaw = 0.54, cgPitch = 0.28, cgPinnedGene = "", cgHoverGene = "", cgStarted = 0, cgBars = [], cgMolBox = null, cgDrag = null;

        let canvasTierPref = "${home ? "full" : "auto"}"; // "auto" | "fast" | "full" — driven by the tier toggle and evidence tabs
        function hasFullDecoded() { return Boolean(primaryState.full && Array.isArray(primaryState.full.decoded_genes) && primaryState.full.decoded_genes.length); }
        function getActiveCanvasTier() {
          if (canvasTierPref === "full" && hasFullDecoded()) return "full";
          if (canvasTierPref === "fast" && primaryState.fast) return "fast";
          if (primaryState.fast) return "fast";
          if (hasFullDecoded()) return "full";
          return null;
        }
        function fullRowObj(g) {
          return { gene: String(g.gene || "").toUpperCase(), value: Number(g.predicted_lfc ?? g.lfc ?? 0), unit: primaryState.full.expression_units || "log1p_normalized_delta", tier: "full",
            isOfficialDec: primaryState.full.lfc_method === "official_expression_decoder", ctrl_expr: g.ctrl_expr, predicted_expr: g.predicted_expr, rank: g.rank, direction: g.direction };
        }
        function allRecordedRows() {
          const tier = getActiveCanvasTier();
          if (tier === "fast") {
            const f = primaryState.fast, m = new Map();
            normGeneList(f.compact_genes && f.compact_genes.pathway_markers).forEach(function (x) { m.set(x.gene, { gene: x.gene, value: x.score, unit: "2-step logit delta", tier: "fast", src: "pathway_markers" }); });
            normGeneList(f.compact_genes && f.compact_genes.top_up).forEach(function (x, i) { m.set(x.gene, { gene: x.gene, value: x.score, unit: "2-step logit delta", tier: "fast", src: "top_up", rank: i + 1, direction: "up" }); });
            normGeneList(f.compact_genes && f.compact_genes.top_down).forEach(function (x, i) { m.set(x.gene, { gene: x.gene, value: x.score, unit: "2-step logit delta", tier: "fast", src: "top_down", rank: i + 1, direction: "down" }); });
            return Array.from(m.values());
          }
          if (tier === "full") return (primaryState.full.decoded_genes || []).map(fullRowObj);
          return [];
        }
        let geneTableSort = { key: "abs", dir: -1 };
        function renderGeneTable() {
          const box = el("cg-gene-table-body");
          if (!box) return;
          const q = (el("cg-gene-search").value || "").trim().toUpperCase();
          let rows = allRecordedRows();
          el("cg-gene-count").textContent = rows.length + (getActiveCanvasTier() === "full" ? " decoded genes · log1p-normalized Δ" : " recorded genes · 2-step logit");
          if (q) rows = rows.filter(function (r) { return r.gene.indexOf(q) >= 0; });
          const k = geneTableSort.key, d = geneTableSort.dir;
          rows.sort(function (a, b) {
            if (k === "gene") return d * a.gene.localeCompare(b.gene);
            if (k === "rank") return d * (Number(a.rank ?? 1e9) - Number(b.rank ?? 1e9));
            if (k === "value") return d * (a.value - b.value);
            return d * (Math.abs(a.value) - Math.abs(b.value));
          });
          box.innerHTML = rows.slice(0, 400).map(function (r) {
            const col = r.value >= 0 ? "var(--up)" : "var(--down)";
            const extra = r.tier === "full"
              ? ('<td class="mono">' + (r.ctrl_expr != null ? Number(r.ctrl_expr).toFixed(4) : "—") + '</td><td class="mono">' + (r.predicted_expr != null ? Number(r.predicted_expr).toFixed(4) : "—") + '</td>')
              : ('<td class="mono muted" colspan="2">' + esc(r.src || "") + '</td>');
            return '<tr class="clickable-row" data-gene="' + esc(r.gene) + '" tabindex="0"><td><strong>' + esc(r.gene) + '</strong></td><td class="mono">' + esc(r.direction || (r.value >= 0 ? "up" : "down")) + (r.rank ? " #" + esc(r.rank) : "") + '</td><td class="mono" style="color:' + col + ';">' + cgSigned(r.value) + '</td>' + extra + '</tr>';
          }).join("") || '<tr><td colspan="5" class="muted">No matching genes.</td></tr>';
          const byGene = new Map(rows.map(function (r) { return [r.gene, r]; }));
          box.querySelectorAll("tr[data-gene]").forEach(function (tr) {
            const pick = function () { const r = byGene.get(tr.getAttribute("data-gene")); if (r) cgPinGene(r); };
            tr.addEventListener("click", pick);
            tr.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
          });
        }
        function syncTierControls() {
          const t = getActiveCanvasTier();
          const fb = el("cg-tier-fast"), ub = el("cg-tier-full");
          if (fb) { fb.disabled = !primaryState.fast; fb.classList.toggle("studio-tab-active", t === "fast"); fb.setAttribute("aria-pressed", String(t === "fast")); }
          if (ub) { ub.disabled = !hasFullDecoded(); ub.classList.toggle("studio-tab-active", t === "full"); ub.setAttribute("aria-pressed", String(t === "full")); }
          const vs = el("cg-full-version");
          const cands = primaryState.fullCandidates || [];
          if (vs) {
            vs.style.display = (t === "full" && cands.length > 1) ? "inline-block" : "none";
            vs.innerHTML = cands.map(function (c) { return '<option value="' + esc(c.id) + '"' + (primaryState.full && c.id === primaryState.full.id ? " selected" : "") + '>' + esc(c.id) + ' · ' + esc(c.baseline_id || "default baseline") + '</option>'; }).join("");
          }
          renderGeneTable();
        }
        function setCanvasTier(t) {
          canvasTierPref = t;
          cgSyncStage(window.appState.stageMode === "after" || true);
        }

        function cgGeneList() {
          const tier = getActiveCanvasTier();
          if (tier === "fast") {
            const up = normGeneList(primaryState.fast.compact_genes && primaryState.fast.compact_genes.top_up).slice(0, 6)
              .map(function (g) { return { gene: g.gene, value: g.score, unit: "2-step logit delta", tier: "fast" }; });
            const dn = normGeneList(primaryState.fast.compact_genes && primaryState.fast.compact_genes.top_down).slice(0, 6)
              .map(function (g) { return { gene: g.gene, value: g.score, unit: "2-step logit delta", tier: "fast" }; });
            return up.concat(dn);
          }
          if (tier === "full") {
            const dg = primaryState.full.decoded_genes || [];
            const isOfficialDec = primaryState.full.lfc_method === "official_expression_decoder";
            const unit = primaryState.full.expression_units || "log1p_normalized_delta";
            const up = dg.filter(function (g) { return String(g.direction || "").toLowerCase() === "up"; })
              .sort(function (a, b) { return Number(a.rank ?? 99999) - Number(b.rank ?? 99999); }).slice(0, 6)
              .map(fullRowObj);
            const dn = dg.filter(function (g) { return String(g.direction || "").toLowerCase() === "down"; })
              .sort(function (a, b) { return Number(a.rank ?? 99999) - Number(b.rank ?? 99999); }).slice(0, 6)
              .map(fullRowObj);
            return up.concat(dn);
          }
          return [];
        }

        function cgSigned(v) { return Number(v) > 0 ? ("+" + Number(v).toFixed(2)) : Number(v).toFixed(2); }
        function formatGeneDetail(g, isPinned) {
          const pinTag = isPinned ? "[PINNED] " : "[HOVER] ";
          if (g.tier === "full") {
            const pctPart = g.isOfficialDec ? (" (" + (Math.expm1(g.value) >= 0 ? "+" : "") + (100 * Math.expm1(g.value)).toFixed(1) + "% on 1+norm scale)") : "";
            const exprPart = (g.ctrl_expr != null && g.predicted_expr != null) ? (" · ctrl=" + Number(g.ctrl_expr).toFixed(3) + " -> pred=" + Number(g.predicted_expr).toFixed(3)) : "";
            const rankPart = g.rank != null ? (" · rank " + g.rank + " " + (g.direction || "")) : "";
            return pinTag + g.gene + rankPart + " · Δ " + (g.value >= 0 ? "+" : "") + Number(g.value).toFixed(4) + " " + g.unit + pctPart + exprPart + " · " + primaryState.cell + " · " + primaryState.drug + " · " + primaryState.dose + " µM · receipt " + (primaryState.full ? primaryState.full.id : "");
          }
          const f = primaryState.fast;
          return pinTag + g.gene + " · " + cgSigned(g.value) + " signed 2-step logit score · " + (f ? (f.cell_name + " · " + f.drug_name + " · " + f.dose_um + " µM · baseline=" + (f.baseline_id || "default")) : "");
        }

        function cgPinGene(g) {
          cgPinnedGene = g.gene;
          el("cg-detail").textContent = formatGeneDetail(g, true);
          const box = el("cg-genes");
          if (box) {
            Array.from(box.children).forEach(function (b) {
              b.setAttribute("aria-pressed", String(b.getAttribute("data-gene") === cgPinnedGene));
            });
          }
        }

        function exportRecordedGenesCsv() {
          const tier = getActiveCanvasTier();
          if (!tier) return;
          const lines = ["gene,value,unit,direction,source_tier,cell_line,compound,dose_um,receipt_id"];
          if (tier === "fast") {
            const f = primaryState.fast;
            const all = new Map();
            normGeneList(f.compact_genes && f.compact_genes.pathway_markers).forEach(function (x) { all.set(x.gene, x.score); });
            normGeneList(f.compact_genes && f.compact_genes.top_up).forEach(function (x) { all.set(x.gene, x.score); });
            normGeneList(f.compact_genes && f.compact_genes.top_down).forEach(function (x) { all.set(x.gene, x.score); });
            all.forEach(function (val, sym) {
              lines.push([sym, val, "2-step_logit_delta", val >= 0 ? "up" : "down", "tier1_fast_screen", f.cell_name, '"' + String(f.drug_name).replace(/"/g, '""') + '"', f.dose_um, f.exp_key].join(","));
            });
          } else {
            const full = primaryState.full;
            (full.decoded_genes || []).forEach(function (g) {
              const v = Number(g.predicted_lfc ?? g.lfc ?? 0);
              lines.push([g.gene, v, full.expression_units || "log1p_normalized_delta", g.direction || (v >= 0 ? "up" : "down"), "tier2_full_decoder", primaryState.cell, '"' + String(primaryState.drug).replace(/"/g, '""') + '"', primaryState.dose, full.id].join(","));
            });
          }
          const blob = new Blob([lines.join("\\n")], { type: "text/csv;charset=utf-8;" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "vcah_" + primaryState.cell + "_" + primaryState.drug.replace(/[^a-z0-9]+/gi, "_") + "_" + primaryState.dose + "uM.csv";
          a.click();
        }

        function cgSyncStage(after) {
          const tier = getActiveCanvasTier();
          const hasExact = Boolean(tier);
          const showAfter = Boolean(after && hasExact);
          window.appState.stageMode = showAfter ? "after" : "before";
          cgStarted = performance.now();
          cgPinnedGene = "";
          cgHoverGene = "";
          cgBars = [];

          const playBtn = el("cg-play");
          const csvBtn = el("cg-export-csv");
          const recLink = el("cg-receipt-link");
          const genesBox = el("cg-genes");
          genesBox.replaceChildren();

          if (!hasExact) {
            playBtn.disabled = true;
            playBtn.textContent = "No exact saved receipt";
            csvBtn.disabled = true;
            recLink.style.display = "none";
            el("cg-heading").textContent = "Baseline View · No exact receipt for " + primaryState.drug + " in " + primaryState.cell + " (" + primaryState.dose + " µM)";
            el("cg-detail").textContent = primaryState.fetchError
              ? primaryState.fetchError
              : "No exact saved Fast or Full receipt at " + primaryState.dose + " µM. Use the gap panel below to request it or switch to an available dose.";
            return;
          }

          syncTierControls();
          playBtn.disabled = false;
          csvBtn.disabled = false;
          playBtn.textContent = showAfter ? "Return to baseline" : "Replay prediction";
          recLink.href = tier === "fast"
            ? ("/screen/" + encodeURIComponent(primaryState.fast.exp_key))
            : ("/atlas?task=" + encodeURIComponent(primaryState.full.id));
          recLink.style.display = "inline-block";
          el("cg-heading").textContent = (showAfter ? "Predicted Response" : "Baseline View") + " · " + primaryState.drug + " in " + primaryState.cell + " (" + primaryState.dose + " µM · " + (tier === "fast" ? "Tier 1 Speedrun" : "Tier 2 Full Decoder") + ")";
          el("cg-detail").textContent = showAfter
            ? "Hover or click/tap any proportional gene bar (shaft or tip) or button above to pin its exact saved score."
            : "Click Replay prediction to animate proportional up/down gene bars (0 GPU time).";

          if (showAfter) {
            cgGeneList().forEach(function (g) {
              const b = document.createElement("button");
              b.type = "button";
              b.setAttribute("data-gene", g.gene);
              b.textContent = g.gene + " " + cgSigned(g.value);
              b.setAttribute("aria-pressed", "false");
              b.addEventListener("click", function () { cgPinGene(g); });
              genesBox.appendChild(b);
            });
          }
        }
        function cgCaption(x, y, title, color) {
          cgCtx.fillStyle = color;
          cgCtx.font = "600 14px system-ui, sans-serif";
          cgCtx.textAlign = "center";
          cgCtx.fillText(title, x, y);
        }
        function cgRender(time) {
          if (!cgCtx || typeof drawLivingCell !== "function") {
            requestAnimationFrame(cgRender);
            return;
          }
          const width = Math.max(300, cgScene.clientWidth || 960), mobile = width < 700;
          const W = mobile ? 400 : 1120, H = mobile ? 570 : 380;
          const scale = width / W, h = Math.round(scale * H), dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (cgScene.width !== Math.round(width * dpr) || cgScene.height !== Math.round(h * dpr)) {
            cgScene.width = Math.round(width * dpr);
            cgScene.height = Math.round(h * dpr);
            cgScene.style.height = h + "px";
          }
          cgCtx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
          cgCtx.clearRect(0, 0, W, H);
          const pal = THEMES.dark;
          drawAmbientGeodesicBackdrop(cgCtx, W, H, pal);
          const x = mobile ? 230 : 235, y = mobile ? 110 : 174, r = mobile ? 64 : 89;
          const outX = mobile ? 205 : 877, outY = mobile ? 431 : y;
          cgCellTargets = [{x:x,y:y,r:r,key:"cell"},{x:outX,y:outY,r:r,key:"genes"}];
          const phase = (cgReduced && cgReduced.matches) ? 0 : time * 0.0008;
          drawLivingCell(cgCtx, x, y, r, "untreated", phase, 1, pal);
          for (const p of BASELINE_PEARLS) {
            drawAtomSphere(cgCtx, x + Math.cos(p.a) * p.d * r, y + Math.sin(p.a) * p.d * r, 3.2, "#cbd5e1", "#64748b", "#1e293b");
          }
          const mx = mobile ? 75 : 93, my = mobile ? 86 : 119, mr = mobile ? 50 : 57;
          cgCellTargets.push({x:mx,y:my,r:mr,key:"drug"});
          cgMolBox = { x: mx, y: my, r: mr, scale: scale };
          cgCtx.beginPath();
          cgCtx.arc(mx, my, mr, 0, Math.PI * 2);
          cgCtx.fillStyle = "#0c1c33";
          cgCtx.fill();
          cgCtx.strokeStyle = "#498ee1";
          cgCtx.stroke();
          if (activeMolRecord && activeMolRecord.structure) {
            const is3d = String(activeMolRecord.geometry || "").toLowerCase().indexOf("3d") >= 0;
            draw3DMoleculeInside(cgCtx, mx, my, mr, activeMolRecord.structure, is3d ? cgYaw : 0, is3d ? cgPitch : 0, is3d);
            cgCaption(mx, my + mr + 20, (primaryState.drug || "Compound").slice(0, 22), "#93c5fd");
            cgCtx.fillStyle = "#94a3b8";
            cgCtx.font = "10.5px monospace";
            cgCtx.textAlign = "center";
            cgCtx.fillText(is3d ? "3D conformer" : "2D diagram (flat)", mx, my + mr + 34);
          } else {
            cgCtx.fillStyle = "#94a3b8";
            cgCtx.font = "600 11px system-ui, sans-serif";
            cgCtx.textAlign = "center";
            cgCtx.fillText("No cached", mx, my - 4);
            cgCtx.fillText("structure", mx, my + 12);
            cgCaption(mx, my + mr + 20, (primaryState.drug || "Compound").slice(0, 22), "#94a3b8");
          }
          const midX = mobile ? 203 : 557, midY = mobile ? 263 : y;
          cgCellTargets.push({x:midX,y:midY,r:mobile?60:76,key:"model"});
          const eng = getEngineBoxMetrics(W, H, midX, midY);
          drawCellGemmaEngine(cgCtx, eng, midX, midY, mobile ? midX - 112 : x + r + 8, mobile ? midX + 115 : outX - r - 40, r, time, pal);
          const tier = getActiveCanvasTier();
          const after = window.appState.stageMode === "after" && Boolean(tier);
          cgBars = [];
          if (after) {
            const reveal = (cgReduced && cgReduced.matches) ? 1 : Math.min(1, (time - cgStarted) / 450);
            drawLivingCell(cgCtx, outX, outY, r, "predicted", phase + 1.5, 1, pal);
            const gl = cgGeneList();
            const span = (mobile ? 46 : 58) * reveal;
            cgBars = layoutSpokes(gl, { cx: outX, cy: outY, radius: r + 2, span: Math.max(8, span) });
            const activeSym = cgHoverGene || cgPinnedGene;
            cgBars.forEach(function (bar) {
              const g = bar.row;
              const isAct = g.gene === activeSym;
              const isPos = g.value >= 0;
              cgCtx.beginPath();
              cgCtx.moveTo(bar.x1, bar.y1);
              cgCtx.lineTo(bar.x2, bar.y2);
              cgCtx.lineWidth = isAct ? 5.5 : 3.4;
              cgCtx.lineCap = "round";
              cgCtx.strokeStyle = isPos ? (isAct ? "#6ee7b7" : "#319e85") : (isAct ? "#fda4af" : "#b45d78");
              cgCtx.stroke();
              cgCtx.lineWidth = 1;
              if (isAct) {
                cgCtx.beginPath();
                cgCtx.arc(bar.x2, bar.y2, 11.5, 0, Math.PI * 2);
                cgCtx.strokeStyle = "#fff";
                cgCtx.lineWidth = 1.6;
                cgCtx.stroke();
                cgCtx.lineWidth = 1;
              }
              drawJewelOrb(cgCtx, bar.x2, bar.y2, isAct ? 8.5 : 6.8, isPos, isAct, pal, isPos ? "+" : "−");
            });
          } else {
            drawBlueprintPlaceholderCell(cgCtx, outX, outY, r, pal);
          }
          const ctrlInfo = RUNNABLE_CONTROLS[primaryState.cell] && RUNNABLE_CONTROLS[primaryState.cell][0];
          cgCaption(x, y + r + 32, ctrlInfo ? ctrlInfo.short : (primaryState.cell + " (reference)"), "#f8c869");
          cgCaption(outX, outY + r + 52, after ? ("Predicted (" + (tier === "fast" ? "Speedrun logits" : "Full log1p Δ") + ")") : (tier ? "Awaiting replay" : "No exact receipt"), "#71dfcc");
          requestAnimationFrame(cgRender);
        }
        if (cgScene) {
          function cgCoords(e) {
            const b = cgScene.getBoundingClientRect();
            const sc = (cgMolBox && cgMolBox.scale) || 1;
            return { x: (e.clientX - b.left) / sc, y: (e.clientY - b.top) / sc };
          }
          function handleLessonPoint(e) {
            if (!cgMolBox || cgDrag) return;
            const p=cgCoords(e);
            const region=cgCellTargets.find(q=>Math.hypot(q.x-p.x,q.y-p.y)<=q.r);
            const gene=closestSpoke(cgBars,p.x,p.y,12);
            const key=gene ? "genes" : region && region.key;
            if (e.type==="pointerdown" && key) pinnedTopic=key;
            const next=key||pinnedTopic;if(el("lesson-title").dataset.point!==next||e.type==="pointerdown"){showTopic(next);el("lesson-title").dataset.point=next;}
            const box=el("lesson-float");
            box.hidden=!key;
            if (key) {
              const value=gene ? formatGeneDetail(gene,false) : el("lesson-text").textContent;
              if (box.textContent!==value) box.textContent=value;
              const rect=cgScene.getBoundingClientRect();
              box.style.left=Math.max(4,Math.min(rect.width-box.offsetWidth-4,e.clientX-rect.left+10))+"px";
              const y=e.clientY-rect.top;
              box.style.top=(y+box.offsetHeight+20<rect.height ? y+16 : Math.max(4,y-box.offsetHeight-10))+"px";
            }
          }
          document.addEventListener("pointerdown",e=>{if(e.target!==cgScene)el("lesson-float").hidden=true;});
          document.addEventListener("keydown",e=>{if(e.key==="Escape")el("lesson-float").hidden=true;});
          cgScene.addEventListener("pointermove",handleLessonPoint);
          cgScene.addEventListener("pointerdown",handleLessonPoint);
          cgScene.addEventListener("pointerleave",(e)=>{if(e.pointerType==="touch")return;el("lesson-float").hidden=true;el("lesson-title").dataset.point="";showTopic(pinnedTopic);});
          cgScene.addEventListener("pointerdown", function (e) {
            if (!cgMolBox) return;
            const p = cgCoords(e);
            const is3d = activeMolRecord && String(activeMolRecord.geometry || "").toLowerCase().indexOf("3d") >= 0;
            if (is3d && Math.hypot(p.x - cgMolBox.x, p.y - cgMolBox.y) <= cgMolBox.r) {
              cgScene.setPointerCapture && cgScene.setPointerCapture(e.pointerId);
              cgDrag = { x: e.clientX, y: e.clientY };
              return;
            }
            const hit = closestSpoke(cgBars, p.x, p.y, 12);
            if (hit) cgPinGene(hit);
          });
          cgScene.addEventListener("pointermove", function (e) {
            if (cgDrag) {
              cgYaw += (e.clientX - cgDrag.x) * 0.015;
              cgPitch += (e.clientY - cgDrag.y) * 0.015;
              cgDrag = { x: e.clientX, y: e.clientY };
              return;
            }
            if (!cgMolBox) return;
            const p = cgCoords(e);
            const hit = closestSpoke(cgBars, p.x, p.y, 12);
            const is3d = activeMolRecord && String(activeMolRecord.geometry || "").toLowerCase().indexOf("3d") >= 0;
            const overMol = is3d && Math.hypot(p.x - cgMolBox.x, p.y - cgMolBox.y) <= cgMolBox.r;
            cgScene.style.cursor = hit ? "pointer" : (overMol ? "grab" : "default");
            if (e.pointerType === "mouse") {
              if (hit && hit.gene !== cgHoverGene) {
                cgHoverGene = hit.gene;
                el("cg-detail").textContent = formatGeneDetail(hit, false);
              } else if (!hit && cgHoverGene) {
                cgHoverGene = "";
                const pinned = cgGeneList().find(function (g) { return g.gene === cgPinnedGene; });
                if (pinned) el("cg-detail").textContent = formatGeneDetail(pinned, true);
              }
            }
          });
          cgScene.addEventListener("pointerleave", function () {
            cgHoverGene = "";
            const pinned = cgGeneList().find(function (g) { return g.gene === cgPinnedGene; });
            if (pinned) el("cg-detail").textContent = formatGeneDetail(pinned, true);
          });
          cgScene.addEventListener("pointerup", function () { cgDrag = null; });
          cgScene.addEventListener("pointercancel", function () { cgDrag = null; });
          cgScene.addEventListener("keydown", function (e) {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              if (e.key === "ArrowLeft") cgYaw -= 0.2;
              if (e.key === "ArrowRight") cgYaw += 0.2;
              if (e.key === "ArrowUp") cgPitch -= 0.2;
              if (e.key === "ArrowDown") cgPitch += 0.2;
            }
          });
        }
        el("cg-play").addEventListener("click", function () {
          cgSyncStage(window.appState.stageMode === "before");
        });
        el("cg-export-csv").addEventListener("click", exportRecordedGenesCsv);
        el("cg-tier-fast").addEventListener("click", function () { setCanvasTier("fast"); });
        el("cg-tier-full").addEventListener("click", function () { setCanvasTier("full"); });
        el("cg-gene-search").addEventListener("input", renderGeneTable);
        document.querySelectorAll("#cg-gene-table-wrap th[data-sort]").forEach(function (th) {
          th.addEventListener("click", function () {
            const k = th.getAttribute("data-sort");
            geneTableSort = { key: k, dir: geneTableSort.key === k ? -geneTableSort.dir : (k === "gene" || k === "rank" ? 1 : -1) };
            renderGeneTable();
          });
        });
        el("cg-full-version").addEventListener("change", function () {
          const id = el("cg-full-version").value;
          const c = (primaryState.fullCandidates || []).find(function (x) { return x.id === id; });
          if (c) { primaryState.full = c; canvasTierPref = "full"; cgSyncStage(true); renderEvidenceTabs(); }
        });
        fetch("/assets/studio/index.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (cat) {
          studioCatalog = cat;
          if (cat && Array.isArray(cat.compounds) && el("st-drug-list")) {
            el("st-drug-list").innerHTML = cat.compounds.map(function (c) {
              return '<option value="' + esc(c.name) + '">CID ' + esc(c.cid) + ' · ' + esc(c.geometry) + '</option>';
            }).join("");
          }
          if (cat && Array.isArray(cat.tahoe_lines) && el("st-ref-lines-group")) {
            const runnableSet = new Set(Object.keys(RUNNABLE_CONTROLS).map(n => n.toUpperCase()));
            el("st-ref-lines-group").innerHTML = cat.tahoe_lines
              .filter(function (l) { return !runnableSet.has(String(l.name || "").toUpperCase()); })
              .map(function (l) {
                return '<option value="' + esc(l.name) + '">' + esc(l.name) + ' (' + esc(l.organ || "Tahoe ref") + ' · starting profile needed)</option>';
              }).join("");
          }
          if(el("line-browser").open)renderLineChoices();
          if (delayedCell && Array.from(el("st-cell").options).some(o=>o.value===delayedCell)) { el("st-cell").value=delayedCell; delayedCell=null; loadStudio(); }
          else { syncControlDropdown(el("st-cell").value); resolveActiveMolecule(primaryState.drug, primaryState.fast); }
        }).catch(function () {
          if(delayedCell) el("st-status-bar").textContent="The catalog could not load. Refresh to look up this cell line.";
        });
        requestAnimationFrame(cgRender);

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
          const fullExactMetas = sameLineDrugFull.filter(function (t) { return sameDose(parseDoseUm(t.label), targetDose); });
          sameLineDrugFull.forEach(function (t) {
            const d = parseDoseUm(t.label);
            if (!sameDose(d, targetDose)) {
              relatedOtherDose.push({ tier: "Tier 2 Full", label: t.label, dose_um: d, url: "/atlas?task=" + encodeURIComponent(t.id), studioUrl: d != null ? ("/studio?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(drug) + "&dose=" + encodeURIComponent(d)) : null });
            }
          });
          // Fetch every exact-protocol full receipt (usually 1-2: e.g. v1 vs v2 baselines) so the visitor can pick a version.
          const fullCandidates = [];
          for (const m of fullExactMetas.slice(0, 6)) {
            try {
              const fr = await fetch("/api/atlas/" + encodeURIComponent(m.id));
              if (fr.ok) fullCandidates.push(await fr.json());
            } catch (_) {}
          }
          const fastBase = fastMatch && fastMatch.baseline_id ? fastMatch.baseline_id : null;
          let fullDetail = fullCandidates.find(function (c) { return fastBase && c.baseline_id === fastBase; })
            || fullCandidates[fullCandidates.length - 1] || null;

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

          return { cell, drug, dose: targetDose, fast: fastMatch, full: fullDetail, fullCandidates, wetlab: wetMatch, relatedOtherDose, fetchError: null };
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
          if (!RUNNABLE_CONTROLS[primaryState.cell] && !primaryState.fetchError) {
            gapBox.style.display="block";gapBox.replaceChildren();
            const msg=document.createElement("p");msg.textContent=cellStory(primaryState.cell);
            const link=document.createElement("a");link.textContent="Request support for this cell line";link.href="/feedback?category=dataset&context="+encodeURIComponent(primaryState.cell);
            gapBox.append(msg,link);
          } else if (RUNNABLE_CONTROLS[primaryState.cell] && RUNNABLE_CONTROLS[primaryState.cell][0].awaitingWorkerVerification && !fast && !primaryState.full && !primaryState.fetchError) {
            gapBox.style.display="block";gapBox.replaceChildren();
            const badge=document.createElement("span");badge.className="badge";badge.style.marginBottom="6px";badge.textContent="BASELINE PREPARED · AWAITING WORKER VERIFICATION";
            const msg=document.createElement("p");msg.textContent=cellStory(primaryState.cell);
            const link=document.createElement("a");link.textContent="Track A427-BREADTH-005 (#12) in the request queue";link.href="/bounties";
            gapBox.append(badge,msg,link);
          } else if (primaryState.fetchError) {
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

        let loadSequence=0;
        async function loadStudio() {
          const seq=++loadSequence;
          const cell = el("st-cell").value;
          const drug = el("st-drug").value.trim() || "Caffeine";
          const dose = Number(el("st-dose").value || 0.5);
          const cmpCell = el("st-compare-cell").value;

          const nextUrl = location.pathname + "?cell=" + encodeURIComponent(cell) + "&drug=" + encodeURIComponent(drug) + "&dose=" + encodeURIComponent(dose) + (cmpCell ? ("&compare=" + encodeURIComponent(cmpCell)) : "");
          if (window.history && window.history.replaceState) {
            if (location.pathname !== "/" || window.location.search || cell !== "PANC-1" || drug !== "Furosemide" || dose !== 0.5 || cmpCell) window.history.replaceState({}, "", nextUrl + (canvasTierPref === "auto" ? "" : "&tier=" + canvasTierPref));
          }

          syncControlDropdown(cell);
          el("st-status-bar").textContent = "Loading saved receipts for " + drug + " in " + cell + " (" + dose + " uM)... (0 GPU calls)";
          el("lesson-condition").textContent=cell+" · "+drug+" · "+dose+" µM · Loading saved evidence…";
          const state=await fetchConditionReceipts(cell, drug, dose);
          if(seq!==loadSequence)return;
          primaryState=state;
          await resolveActiveMolecule(primaryState.drug, primaryState.fast);
          compareState = (cmpCell && cmpCell !== cell) ? await fetchConditionReceipts(cmpCell, drug, dose) : null;

          el("st-status-bar").textContent =
            "Viewing: " + primaryState.drug + " in " + primaryState.cell + " (" + primaryState.dose + " uM) · " +
            "Fast=" + (primaryState.fast ? "SAVED" : "NONE") + " · Full=" + (primaryState.full ? "SAVED" : "NONE") + " · Wet-Lab=" + (primaryState.wetlab ? "MATCHED" : "NONE") +
            " · 0 GPU calls";

          if(seq!==loadSequence)return;
          const tier=getActiveCanvasTier();
          el("lesson-condition").textContent=cell+" · "+drug+" · "+dose+" µM · "+(state.fetchError ? "Could not load receipts" : tier ? "Saved model prediction" : state.wetlab ? "Experimental reference" : "No saved prediction");
          cgSyncStage(Boolean(tier));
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
            if ((activeEvidenceTab === "fast" && primaryState.fast) || (activeEvidenceTab === "full" && hasFullDecoded())) {
              canvasTierPref = activeEvidenceTab;
              cgSyncStage(true);
            }
            document.querySelectorAll("#st-evidence-tabs button").forEach(function (b) { b.classList.toggle("studio-tab-active", b === btn); });
            renderEvidenceTabs();
          });
        });

        // Hydrate from URL params (default: Caffeine in PANC-1 at 0.5 uM)
        const sp = new URLSearchParams(window.location.search);
        let delayedCell = null;
        if (sp.get("cell")) {
          if (Array.from(el("st-cell").options).some(o=>o.value===sp.get("cell"))) el("st-cell").value=sp.get("cell");
          else delayedCell=sp.get("cell");
        }
        if (sp.get("drug")) el("st-drug").value = sp.get("drug");
        if (sp.get("dose")) el("st-dose").value = sp.get("dose");
        if (sp.get("compare")) el("st-compare-cell").value = sp.get("compare");
        if (sp.get("tier") === "full" || sp.get("tier") === "fast") canvasTierPref = sp.get("tier");
        if (!delayedCell) loadStudio();
      })();
    </script>
  `;
}
