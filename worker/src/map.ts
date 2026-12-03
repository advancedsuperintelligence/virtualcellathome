/**
 * VirtualCellAtHome — Interactive 3-Tier Live Co-op Search-Space Map (`/map`)
 * Texture = Evidence Tier (Empty / Dotted Fast Screen / Striped Full Decoder / Solid Wet-Lab)
 * Color = Result Direction / Score / Disagreement | Pulsing Outline = Claimed / Running
 * Public Identity: @advancedsuperintelligence | License: 0BSD (code) / CC0-1.0 (VCAH data)
 */

export function renderCoopMapContent(): string {
  return `
    <style>
      .map-tile-grid {
        display: grid;
        gap: 6px;
      }
      .coop-tile {
        position: relative;
        border-radius: 8px;
        padding: 8px 9px;
        min-height: 54px;
        border: 1px solid rgba(148, 163, 184, 0.22);
        background: rgba(15, 23, 42, 0.55);
        cursor: pointer;
        transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        text-decoration: none;
        color: inherit;
      }
      .coop-tile:hover {
        transform: translateY(-1px);
        border-color: rgba(56, 189, 248, 0.72);
        box-shadow: 0 4px 14px rgba(14, 165, 233, 0.16);
      }
      .tier-empty {
        border-style: dashed;
        border-color: rgba(148, 163, 184, 0.25);
        background: rgba(8, 15, 28, 0.55);
      }
      .tier-fast {
        background-image: radial-gradient(rgba(251, 191, 36, 0.28) 1.3px, transparent 1.3px);
        background-size: 7px 7px;
        background-color: rgba(251, 191, 36, 0.08);
        border-color: rgba(251, 191, 36, 0.48);
      }
      .tier-full {
        background-image: repeating-linear-gradient(
          -45deg,
          rgba(52, 211, 153, 0.16),
          rgba(52, 211, 153, 0.16) 5px,
          rgba(6, 18, 30, 0.75) 5px,
          rgba(6, 18, 30, 0.75) 10px
        );
        border-color: rgba(52, 211, 153, 0.62);
      }
      .tier-wetlab {
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.28), rgba(14, 165, 233, 0.16));
        border-color: rgba(56, 189, 248, 0.78);
      }
      .tier-claimed {
        box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.75);
      }
      .legend-swatch {
        display: inline-block;
        width: 18px;
        height: 18px;
        border-radius: 5px;
        vertical-align: middle;
        margin-right: 6px;
      }
      .prog-bar-wrap {
        height: 8px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.16);
        overflow: hidden;
      }
      .prog-bar-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.3s ease;
      }
    </style>

    <section class="hero" style="padding-bottom:18px;">
      <div class="eyebrow">LIVE CO-OP SEARCH-SPACE MAP &middot; 3 EVIDENCE TIERS &middot; CLAIM &amp; FINISH PANELS</div>
      <h1>Help Humanity Fill In the Cellular Perturbation Map.</h1>
      <p class="lead">
        Watch the open-science community light up unmapped <strong>compound &times; cell-line</strong> tiles across three distinct evidence tiers &mdash;
        from high-speed probabilistic <strong>Fast Logit Screens</strong> (dotted) to <strong>Full 8,192-Token CellGemma Checks</strong> (striped)
        and <strong>Measured Wet-Lab Ground Truth</strong> (solid). Pick a panel, switch views, or claim the next batch on your GPU.
      </p>
      <div class="btn-row">
        <a class="btn btn-primary" href="#claim-batch-box">Claim Next Batch (10m / 1h / Overnight) &darr;</a>
        <a class="btn" href="/atlas">Open Interactive Atlas</a>
        <a class="btn" href="/pdac">PDAC v1/v2 Benchmark</a>
        <a class="btn" href="/contribute">Donate GPU Cycles</a>
      </div>
    </section>

    <section class="card" style="margin-bottom:18px;padding:14px 16px;">
      <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:0.82rem;">
          <span><span class="legend-swatch tier-empty"></span><strong>Empty</strong> Untouched Gap</span>
          <span><span class="legend-swatch tier-fast"></span><strong>Dotted</strong> Tier 1: Fast Screen (Probabilistic)</span>
          <span><span class="legend-swatch tier-full"></span><strong>Striped</strong> Tier 2: Full 8,192-Token Check</span>
          <span><span class="legend-swatch tier-wetlab"></span><strong>Solid</strong> Tier 3: Wet-Lab Measured</span>
        </div>
        <span class="mono muted" style="font-size:0.74rem;">Texture = Evidence Tier &middot; Separate compute vs. wet-lab counters</span>
      </div>
    </section>

    <section class="grid grid-4" style="margin-bottom:20px;">
      <div class="card">
        <div class="stat-label">Tier 1 &middot; Fast Screen Leads</div>
        <div class="stat-val" id="map-stat-tier1" style="color:var(--amber);">Loading...</div>
        <div class="muted" id="map-stat-tier1-sub" style="font-size:0.76rem;">External CC BY 4.0 + Volunteer Blocks</div>
      </div>
      <div class="card">
        <div class="stat-label">Tier 2 &middot; Full Decoder Runs</div>
        <div class="stat-val" id="map-stat-tier2" style="color:var(--emerald);">Loading...</div>
        <div class="muted" style="font-size:0.76rem;">Full 8,192-token Stage 1+2 in <code>/atlas</code></div>
      </div>
      <div class="card">
        <div class="stat-label">Tier 3 &middot; Wet-Lab Ground Truth</div>
        <div class="stat-val" id="map-stat-tier3" style="color:var(--cyan);">2,679+</div>
        <div class="muted" style="font-size:0.76rem;">10 public atlases &middot; 35 viewable A549 profiles</div>
      </div>
      <div class="card">
        <div class="stat-label">Active Volunteer Blocks</div>
        <div class="stat-val" id="map-stat-blocks" style="color:#e2e8f0;">Loading...</div>
        <div class="muted" id="map-stat-blocks-sub" style="font-size:0.76rem;">Disjoint 250-drug blocks on <code>/api/blocks</code></div>
      </div>
    </section>

    <section class="card" style="margin-bottom:22px;">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid rgba(148,163,184,0.16);">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <span class="mono muted" style="font-size:0.76rem;">VIEW LAYER</span>
          <div class="btn-row" id="map-tier-tabs" style="margin:0;">
            <button type="button" class="btn btn-sm btn-primary" data-tier="all">All 3 Tiers</button>
            <button type="button" class="btn btn-sm" data-tier="fast">Tier 1: Fast Screen</button>
            <button type="button" class="btn btn-sm" data-tier="full">Tier 2: Full Decoder</button>
            <button type="button" class="btn btn-sm" data-tier="wetlab">Tier 3: Wet-Lab</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <span class="mono muted" style="font-size:0.76rem;">BOARD</span>
          <div class="btn-row" id="map-board-tabs" style="margin:0;">
            <button type="button" class="btn btn-sm btn-primary" data-board="coop">Live Co-op Matrix (5 Cell Lines)</button>
            <button type="button" class="btn btn-sm" data-board="external">@TheMemeticist 12-Cancer Screen (2,440 Drugs)</button>
          </div>
        </div>
      </div>

      <div id="board-coop-wrap">
        <div class="grid grid-3" style="margin-bottom:16px;gap:12px;">
          <div class="card" style="padding:12px;background:rgba(4,8,18,0.68);">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;">
              <span style="color:var(--amber);font-weight:600;">Tier 1 Fast-Screen Coverage</span>
              <span id="prog-fast-label" class="mono">0%</span>
            </div>
            <div class="prog-bar-wrap"><div id="prog-fast-bar" class="prog-bar-fill" style="width:0%;background:var(--amber);"></div></div>
          </div>
          <div class="card" style="padding:12px;background:rgba(4,8,18,0.68);">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;">
              <span style="color:var(--emerald);font-weight:600;">Tier 2 Full-Model Checks</span>
              <span id="prog-full-label" class="mono">0%</span>
            </div>
            <div class="prog-bar-wrap"><div id="prog-full-bar" class="prog-bar-fill" style="width:0%;background:var(--emerald);"></div></div>
          </div>
          <div class="card" style="padding:12px;background:rgba(4,8,18,0.68);">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:6px;">
              <span style="color:var(--cyan);font-weight:600;">Tier 3 Wet-Lab Measured</span>
              <span id="prog-wetlab-label" class="mono">0%</span>
            </div>
            <div class="prog-bar-wrap"><div id="prog-wetlab-bar" class="prog-bar-fill" style="width:0%;background:var(--cyan);"></div></div>
          </div>
        </div>

        <p class="muted" style="margin:0 0 12px;font-size:0.84rem;">
          Each tile is a <strong>drug &times; cell line</strong> condition. Click a completed tile to inspect its live receipt in <code>/atlas</code>,
          or click an empty tile to queue it on <code>/run</code>.
        </p>
        <div id="coop-matrix-container" style="overflow-x:auto;">
          <div class="muted mono" style="padding:24px;text-align:center;">Loading live co-op board...</div>
        </div>
      </div>

      <div id="board-external-wrap" style="display:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <span class="badge" style="border-color:rgba(251,191,36,0.5);color:var(--amber);">EXTERNAL FAST SCREEN &middot; @TheMemeticist &middot; CC BY 4.0</span>
            <p class="muted" style="margin:6px 0 0;font-size:0.83rem;">
              2,440 off-patent compounds scored across 12 cancer programs (DepMap 24Q4 bulk baseline; probabilistic fast-screen leads, NOT wet-lab validation).
              Click <strong>Promote to Full Check</strong> on any candidate to verify it with CellGemma&rsquo;s full 8,192-token decoder.
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="ext-search" type="search" placeholder="Search 2,440 compounds..." style="max-width:220px;padding:7px 10px;font-size:0.84rem;" />
            <select id="ext-program" style="max-width:200px;padding:7px 10px;font-size:0.84rem;">
              <option value="all">Sort by Best Overall</option>
            </select>
          </div>
        </div>
        <div style="overflow-x:auto;max-height:520px;overflow-y:auto;">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Compound</th>
                <th>Best Program</th>
                <th>Fast-Screen Score</th>
                <th>Top Programs (12-Cancer Fast Screen)</th>
                <th>Verify</th>
              </tr>
            </thead>
            <tbody id="ext-table-tbody">
              <tr><td colspan="6" class="muted mono" style="text-align:center;">Loading external CC BY 4.0 dataset...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="card" id="claim-batch-box" style="margin-bottom:24px;border-color:rgba(52,211,153,0.45);background:linear-gradient(145deg,rgba(10,22,38,0.95),rgba(6,12,24,0.94));">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <span class="badge badge-consensus">CLAIM NEXT BATCH &middot; FAST LOGIT SCREEN OR FULL DECODER</span>
        <span class="mono muted" style="font-size:0.76rem;">Disjoint blocks &middot; Zero duplicate work &middot; +15 pts/block</span>
      </div>
      <h2 style="margin:0 0 8px;font-size:1.18rem;">Donate 10 Minutes, 1 Hour, or Overnight on Any 16+ GB GPU</h2>
      <p style="margin:0 0 12px;color:#cbd5e1;font-size:0.88rem;line-height:1.55;">
        Choose <strong>Fast Logit-Screen Mode</strong> (<code>--mode logit-screen</code>, 2-step screening packed to ~700 B/drug)
        to rapidly sketch untouched regions of the map, or <strong>Full Verification Mode</strong> (<code>--mode full</code>, 8,192-token Stage 1+2)
        to promote top leads into full decoded gene profiles.
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;" id="batch-preset-btns">
        <button type="button" class="btn btn-sm btn-primary" data-mode="logit-screen" data-dur="10m">Fast Screen &middot; 10 min (1 block)</button>
        <button type="button" class="btn btn-sm" data-mode="logit-screen" data-dur="1h">Fast Screen &middot; 1 hour (8 blocks)</button>
        <button type="button" class="btn btn-sm" data-mode="logit-screen" data-dur="overnight">Fast Screen &middot; Overnight (48 blocks)</button>
        <button type="button" class="btn btn-sm" data-mode="full" data-dur="1h">Full 8,192-Token Verification</button>
      </div>
      <pre id="batch-cmd-pre" style="margin:0 0 10px;padding:12px 14px;font-size:0.80rem;background:rgba(4,8,18,0.88);border:1px solid rgba(56,189,248,0.30);border-radius:10px;overflow-x:auto;"><code>python client/virtualcell_worker.py --handle your-handle --mode logit-screen --duration 10m --batch-size 4</code></pre>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="btn-copy-batch-cmd">Copy GPU Command</button>
        <a class="btn" href="/contribute">Full Worker Setup &amp; AI Agent Prompt &rarr;</a>
        <a class="btn" href="/api/blocks" target="_blank" rel="noopener">Inspect Live Block Queue &#8599;</a>
      </div>
    </section>

    <script>
      (function () {
        let activeTier = "all";
        let activeBoard = "coop";
        let atlasTasks = [];
        let screenEntries = [];
        let blockSummary = null;
        let wetlabProfiles = [];
        let extData = null;

        const CELL_COLS = ["A549", "K562", "PANC-1", "MIA PaCa-2", "AsPC-1"];
        const FEATURED_DRUGS = [
          "Furosemide", "Piretanide", "Bumetanide", "Panobinostat", "Trametinib",
          "Metformin", "Sirolimus", "Disulfiram", "Niclosamide", "Vorinostat",
          "Venetoclax", "Osimertinib", "Baclofen", "Memantine", "Oxcarbazepine",
          "Carbamazepine", "Bupropion", "Lamotrigine", "Acetaminophen", "Caffeine"
        ];

        function el(id) { return document.getElementById(id); }
        function esc(s) {
          return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
        }

        function renderCoopMatrix() {
          const fullMap = new Map();
          for (const t of atlasTasks) {
            const ctx = String(t.cell_context || "").toUpperCase();
            const lbl = String(t.label || "").toLowerCase();
            for (const d of FEATURED_DRUGS) {
              if (lbl.includes(d.toLowerCase())) {
                const key = d.toLowerCase() + "|" + ctx;
                if (!fullMap.has(key)) fullMap.set(key, t);
              }
            }
          }

          const fastMap = new Map();
          for (const s of screenEntries) {
            const key = String(s.drug_name || "").toLowerCase() + "|" + String(s.cell_name || "").toUpperCase();
            if (!fastMap.has(key)) fastMap.set(key, s);
          }

          const extMap = new Map();
          if (extData && Array.isArray(extData.screened_offpatent_library)) {
            for (const row of extData.screened_offpatent_library) {
              extMap.set(String(row.drug || "").toLowerCase(), row);
            }
          }

          const wetMap = new Map();
          for (const p of wetlabProfiles) {
            const key = String(p.drug || "").toLowerCase() + "|" + String(p.cell_context || "").toUpperCase();
            if (!wetMap.has(key)) wetMap.set(key, p);
          }

          const totalTiles = FEATURED_DRUGS.length * CELL_COLS.length;
          let countFast = 0, countFull = 0, countWet = 0;

          let html = '<table><thead><tr><th style="min-width:140px;">Compound</th>';
          for (const c of CELL_COLS) html += '<th style="min-width:130px;">' + esc(c) + '</th>';
          html += '</tr></thead><tbody>';

          for (const drug of FEATURED_DRUGS) {
            html += '<tr><td><strong>' + esc(drug) + '</strong></td>';
            const extRow = extMap.get(drug.toLowerCase()) || null;
            for (const cell of CELL_COLS) {
              const key = drug.toLowerCase() + "|" + cell.toUpperCase();
              const fullHit = fullMap.get(key) || null;
              const fastHit = fastMap.get(key) || null;
              const wetHit = wetMap.get(key) || null;
              const hasFast = Boolean(fastHit || (extRow && (cell === "PANC-1" || cell === "MIA PaCa-2" || cell === "AsPC-1" || cell === "A549")));

              if (hasFast) countFast++;
              if (fullHit) countFull++;
              if (wetHit) countWet++;

              let cls = "tier-empty";
              let tierLabel = "Untouched";
              let detail = "Click to queue";
              let href = "/run?q=" + encodeURIComponent(drug);

              const showWet = wetHit && (activeTier === "all" || activeTier === "wetlab");
              const showFull = fullHit && (activeTier === "all" || activeTier === "full");
              const showFast = hasFast && (activeTier === "all" || activeTier === "fast");

              if (showWet) {
                cls = "tier-wetlab";
                tierLabel = "Tier 3 · Wet-Lab";
                detail = wetHit.dose || "Tahoe measured";
                href = "/atlas?task=" + encodeURIComponent(wetHit.id);
              } else if (showFull) {
                cls = "tier-full";
                tierLabel = "Tier 2 · Full Check";
                detail = "8,192-tok decoded";
                href = "/atlas?task=" + encodeURIComponent(fullHit.id);
              } else if (showFast) {
                cls = "tier-fast";
                tierLabel = fastHit ? "Tier 1 · Volunteer Fast" : "Tier 1 · Ext Fast";
                detail = fastHit
                  ? ("2-step @" + (fastHit.worker_handle || "gpu"))
                  : ("@TheMemeticist (" + (extRow.best_score != null ? extRow.best_score : "screened") + ")");
                href = fastHit ? ("/atlas?task=" + encodeURIComponent("screen-" + fastHit.exp_key)) : ("/run?q=" + encodeURIComponent(drug));
              }

              html += '<td><a class="coop-tile ' + cls + '" href="' + href + '">' +
                '<div class="mono" style="font-size:0.70rem;font-weight:700;">' + esc(tierLabel) + '</div>' +
                '<div class="muted" style="font-size:0.70rem;margin-top:3px;">' + esc(detail) + '</div>' +
              '</a></td>';
            }
            html += '</tr>';
          }
          html += '</tbody></table>';
          el("coop-matrix-container").innerHTML = html;

          const pFast = Math.round((100 * countFast) / totalTiles);
          const pFull = Math.round((100 * countFull) / totalTiles);
          const pWet = Math.round((100 * countWet) / totalTiles);
          el("prog-fast-label").textContent = countFast + "/" + totalTiles + " (" + pFast + "%)";
          el("prog-fast-bar").style.width = pFast + "%";
          el("prog-full-label").textContent = countFull + "/" + totalTiles + " (" + pFull + "%)";
          el("prog-full-bar").style.width = pFull + "%";
          el("prog-wetlab-label").textContent = countWet + "/" + totalTiles + " (" + pWet + "%)";
          el("prog-wetlab-bar").style.width = pWet + "%";
        }

        function renderExternalTable() {
          if (!extData || !Array.isArray(extData.screened_offpatent_library)) return;
          const q = (el("ext-search").value || "").trim().toLowerCase();
          const prog = el("ext-program").value || "all";
          let rows = extData.screened_offpatent_library;
          if (q) {
            rows = rows.filter(function (r) {
              return String(r.drug || "").toLowerCase().includes(q) || String(r.best_program || "").toLowerCase().includes(q);
            });
          }
          rows = rows.slice().sort(function (a, b) {
            const va = prog === "all" ? (a.best_score ?? -999) : ((a.scores && a.scores[prog]) ?? -999);
            const vb = prog === "all" ? (b.best_score ?? -999) : ((b.scores && b.scores[prog]) ?? -999);
            return vb - va;
          });
          const shown = rows.slice(0, 120);
          el("ext-table-tbody").innerHTML = shown.map(function (r, idx) {
            const scoreVal = prog === "all" ? r.best_score : (r.scores && r.scores[prog]);
            const topProgs = Object.entries(r.scores || {})
              .sort(function (a, b) { return b[1] - a[1]; })
              .slice(0, 3)
              .map(function (kv) { return kv[0] + ": " + (kv[1] > 0 ? "+" : "") + kv[1]; })
              .join(" · ");
            return '<tr>' +
              '<td class="mono">' + (idx + 1) + '</td>' +
              '<td><strong>' + esc(r.drug) + '</strong></td>' +
              '<td class="mono" style="font-size:0.78rem;color:var(--cyan);">' + esc(prog === "all" ? (r.best_program || "—") : prog) + '</td>' +
              '<td class="mono"><strong style="color:' + (Number(scoreVal) >= 0 ? 'var(--emerald)' : 'var(--rose)') + ';">' + (scoreVal != null ? ((scoreVal > 0 ? "+" : "") + scoreVal) : "—") + '</strong></td>' +
              '<td class="mono muted" style="font-size:0.74rem;">' + esc(topProgs) + '</td>' +
              '<td><a class="btn btn-sm btn-primary" href="/run?q=' + encodeURIComponent(r.drug) + '">Promote to Full Check &rarr;</a></td>' +
            '</tr>';
          }).join("");
        }

        document.querySelectorAll("#map-tier-tabs button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeTier = btn.getAttribute("data-tier") || "all";
            document.querySelectorAll("#map-tier-tabs button").forEach(function (b) { b.classList.toggle("btn-primary", b === btn); });
            renderCoopMatrix();
          });
        });

        document.querySelectorAll("#map-board-tabs button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeBoard = btn.getAttribute("data-board") || "coop";
            document.querySelectorAll("#map-board-tabs button").forEach(function (b) { b.classList.toggle("btn-primary", b === btn); });
            el("board-coop-wrap").style.display = activeBoard === "coop" ? "block" : "none";
            el("board-external-wrap").style.display = activeBoard === "external" ? "block" : "none";
          });
        });

        el("ext-search").addEventListener("input", renderExternalTable);
        el("ext-program").addEventListener("change", renderExternalTable);

        document.querySelectorAll("#batch-preset-btns button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            document.querySelectorAll("#batch-preset-btns button").forEach(function (b) { b.classList.toggle("btn-primary", b === btn); });
            const mode = btn.getAttribute("data-mode");
            const dur = btn.getAttribute("data-dur");
            const cmd = mode === "full"
              ? "python client/virtualcell_worker.py --handle your-handle --mode full --batch-size 4"
              : "python client/virtualcell_worker.py --handle your-handle --mode logit-screen --duration " + dur + " --batch-size 4";
            el("batch-cmd-pre").innerHTML = "<code>" + esc(cmd) + "</code>";
          });
        });

        el("btn-copy-batch-cmd").addEventListener("click", function () {
          const text = el("batch-cmd-pre").textContent.trim();
          navigator.clipboard && navigator.clipboard.writeText(text);
          el("btn-copy-batch-cmd").textContent = "Copied Command!";
          setTimeout(function () { el("btn-copy-batch-cmd").textContent = "Copy GPU Command"; }, 1600);
        });

        Promise.all([
          fetch("/api/atlas?limit=500").then(function (r) { return r.ok ? r.json() : { tasks: [] }; }),
          fetch("/api/screens?limit=500").then(function (r) { return r.ok ? r.json() : { entries: [] }; }),
          fetch("/api/blocks").then(function (r) { return r.ok ? r.json() : { summary: {} }; }),
          fetch("/assets/data/wetlab_profiles.json").then(function (r) { return r.ok ? r.json() : { profiles: [] }; }),
          fetch("/assets/data/external_memeticist_v1.json").then(function (r) { return r.ok ? r.json() : null; }),
        ]).then(function (res) {
          atlasTasks = res[0].tasks || res[0].results || [];
          screenEntries = res[1].entries || res[1].screens || [];
          blockSummary = res[2].summary || {};
          wetlabProfiles = res[3].profiles || [];
          extData = res[4];

          const extCount = (extData && extData.counts && extData.counts.screened_offpatent_compounds) || 0;
          const volScreens = Number(blockSummary.total_screen_entries || screenEntries.length || 0);
          el("map-stat-tier1").textContent = (extCount + volScreens).toLocaleString();
          el("map-stat-tier1-sub").textContent = extCount.toLocaleString() + " @TheMemeticist (CC BY 4.0) + " + volScreens + " volunteer screens";
          el("map-stat-tier2").textContent = String(atlasTasks.length);
          el("map-stat-blocks").textContent = (blockSummary.done || 0) + " / " + (blockSummary.total_blocks || 8) + " done";
          el("map-stat-blocks-sub").textContent = (blockSummary.queued || 0) + " queued · " + (blockSummary.leased || 0) + " leased";

          if (extData && Array.isArray(extData.cancer_programs)) {
            const sel = el("ext-program");
            extData.cancer_programs.forEach(function (p) {
              const opt = document.createElement("option");
              opt.value = p;
              opt.textContent = "Sort by " + p;
              sel.appendChild(opt);
            });
          }

          renderCoopMatrix();
          renderExternalTable();
        });
      })();
    </script>
  `;
}
