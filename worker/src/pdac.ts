/**
 * VirtualCellAtHome — Pre-Registered ADULT_PDAC 3-Drug × 3-Line Benchmark Panel (`/pdac`)
 * Compares @TheMemeticist's published Stage-1 fast-screen ranking (CC BY 4.0, DepMap 24Q4 bulk)
 * against full 8,192-token CellGemma ExpressionDecoder runs on verified Tahoe-100M plate5 DMSO_TF
 * single-cell baselines, plus labeled retrospective Tahoe plate5 Furosemide 0.5 uM measurements.
 *
 * Public Identity: @advancedsuperintelligence | License: 0BSD (code) / CC0-1.0 (data)
 */

export function renderPdacPanelContent(): string {
  return `
    <section class="hero" style="padding-bottom:18px;">
      <div class="eyebrow">PRE-REGISTERED BENCHMARK PANEL &middot; ADULT_PDAC &middot; 0.5 &micro;M &middot; CELLGEMMA E4B</div>
      <h1>PDAC 3-Drug Loop-Diuretic Benchmark Panel.</h1>
      <p class="lead">
        Full 8,192-token <strong>CellGemma</strong> predictions for <strong>Furosemide</strong>, <strong>Piretanide</strong>, and
        <strong>Bumetanide</strong> at <code>0.5 &micro;M</code> (plus matched <code>DMSO 0.0 &micro;M</code> model controls) across
        <strong>PANC-1 (ACH-000164)</strong>, <strong>MIA PaCa-2 (ACH-000601)</strong>, and <strong>AsPC-1 (ACH-000222)</strong> —
        compared under distinct labels against published fast-screen scores and retrospective Tahoe-100M plate5 measurements.
      </p>
      <div class="btn-row">
        <a class="btn btn-primary" href="/atlas">Open Interactive Atlas &rarr;</a>
        <a class="btn" href="/run">Queue Custom Experiment</a>
        <a class="btn" href="/api/pdac" target="_blank" rel="noopener">Download Panel JSON (GET /api/pdac) &#8599;</a>
      </div>
    </section>

    <section class="card" style="margin-bottom:20px;border-color:rgba(251,191,36,0.42);background:rgba(251,191,36,0.04);">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <span class="badge" style="border-color:rgba(251,191,36,0.55);color:var(--amber);">PROSPECTIVE VALIDATION STATUS &middot; AWAITING INDEPENDENT MEASUREMENTS</span>
        <span id="pdac-updated-at" class="mono muted" style="font-size:0.76rem;">Loading /assets/data/pdac_panel.json...</span>
      </div>
      <p style="margin:0;color:#e2e8f0;font-size:0.88rem;line-height:1.58;">
        <strong>Independent validation status:</strong> <em>Awaiting independent measurements</em> (upstream exposure duration is unspecified;
        any prospective wet-lab timepoint must be recorded before testing).
        <strong>Cross-baseline disclosure:</strong> the published fast screen (<code>@TheMemeticist</code>, CC BY 4.0) used
        <strong>Broad DepMap 24Q4 bulk RNA</strong>, whereas this full CellGemma arm uses <strong>Tahoe-100M plate5 single-cell DMSO_TF baselines</strong>
        matched to CellGemma&rsquo;s Tahoe <code>ExpressionDecoder</code>. Tahoe plate5 <code>Furosemide 0.5 &micro;M</code> profiles are shown strictly as a
        <strong>labeled retrospective reference</strong> (in-training dataset, NOT independent validation).
      </p>
    </section>

    <div class="section-title">
      <span>1. Three-Line Drug Ranking Comparison (Published Fast Screen vs. Full Decoder vs. Baseline)</span>
      <span class="mono muted" style="font-size:0.78rem;">Distinct scales &mdash; never conflated</span>
    </div>

    <section class="card" style="margin-bottom:22px;overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Compound (0.5 &micro;M)</th>
            <th>Published Fast-Screen Mean<br/><span class="muted" style="font-weight:400;font-size:0.72rem;">ADULT_PDAC (DepMap bulk, CC BY 4.0)</span></th>
            <th>Blind K=1000 Seed<br/><span class="muted" style="font-weight:400;font-size:0.72rem;">PANC-1 / MIA PaCa-2 / AsPC-1</span></th>
            <th>Full Decoder 3-Line Mean<br/><span class="muted" style="font-weight:400;font-size:0.72rem;">Control-subtracted ADULT_PDAC LFC</span></th>
            <th>Tied No-Effect Baseline</th>
            <th>Retrospective Tahoe Plate5 (0.5 &micro;M)</th>
            <th>Independent Validation</th>
          </tr>
        </thead>
        <tbody id="pdac-summary-tbody">
          <tr><td colspan="7" class="muted mono" style="text-align:center;">Loading panel summary...</td></tr>
        </tbody>
      </table>
    </section>

    <div class="section-title">
      <span>2. All 9 Drug Runs + 3 Matched DMSO Controls (Individual Atlas Receipts)</span>
      <span id="pdac-completion-meta" class="mono muted" style="font-size:0.80rem;">Loading job status...</span>
    </div>

    <section class="card" style="margin-bottom:22px;overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Cell Line (DepMap)</th>
            <th>Treatment &amp; Dose</th>
            <th>Job State</th>
            <th>Control-Subtracted PDAC Score</th>
            <th>Signature Coverage</th>
            <th>Pinned Baseline ID &amp; Digest</th>
            <th>Atlas Receipt</th>
          </tr>
        </thead>
        <tbody id="pdac-runs-tbody">
          <tr><td colspan="7" class="muted mono" style="text-align:center;">Loading runs...</td></tr>
        </tbody>
      </table>
    </section>

    <section class="grid grid-2" style="margin-bottom:22px;">
      <div class="card">
        <span class="badge badge-consensus" style="margin-bottom:8px;">FROZEN SCORING RULE (PRE-REGISTERED)</span>
        <h3 style="margin:0 0 8px;font-size:1.02rem;">ADULT_PDAC 29-Gene Control-Subtracted Score</h3>
        <p style="margin:0 0 10px;color:#cbd5e1;font-size:0.84rem;line-height:1.55;">
          Using the exact 29-gene <code>ADULT_PDAC</code> signature from <code>fast_screen_provenance.json</code>
          (<code>7</code> up, <code>7</code> down, <code>14</code> stress, <code>1</code> escape) and last-write-wins decoded <code>predicted_lfc</code>:
        </p>
        <pre style="margin:0 0 10px;padding:8px 10px;font-size:0.76rem;background:rgba(4,8,18,0.85);border:1px solid rgba(148,163,184,0.22);border-radius:8px;overflow-x:auto;"><code>delta(g) = LFC_drug(g) - LFC_DMSO_control(g)
score = mean(delta_up) - mean(delta_dn)
      - 0.35 * max(0, mean(delta_stress))
      - 0.35 * max(0, mean(delta_escape))</code></pre>
        <p class="muted" style="margin:0;font-size:0.80rem;">
          Unreported genes contribute <code>0.0</code> with exact <code>reported / 29</code> coverage shown on every row.
          Pairs within <code>&plusmn;0.05</code> are declared tied.
        </p>
      </div>

      <div class="card">
        <span class="badge" style="margin-bottom:8px;border-color:rgba(56,189,248,0.5);color:var(--cyan);">VERIFIED PER-LINE BASELINE PROVENANCE &amp; ATTRIBUTION</span>
        <h3 style="margin:0 0 8px;font-size:1.02rem;">Pinned Tahoe-100M Plate5 Controls + CC BY 4.0 Source</h3>
        <div id="pdac-baselines-list" class="mono" style="font-size:0.76rem;color:#cbd5e1;display:grid;gap:6px;margin-bottom:10px;">
          Loading baseline provenance...
        </div>
        <p class="muted" style="margin:0;font-size:0.79rem;line-height:1.48;">
          Published fast-screen scores &amp; ADULT_PDAC signature: <strong>@TheMemeticist</strong>,
          <a href="https://github.com/TheMemeticist/cellgemma-open-repurposing/tree/123ef84d2f61d9c6745c63e0a42d991414bb0a34" target="_blank" rel="noopener">CellGemma Open Repurposing</a>
          (commit <code>123ef84d</code>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).
          Cell identities verified against Broad DepMap 24Q4 <code>Model.csv</code> (<code>ACH-000601 = MIA PaCa-2</code>).
        </p>
      </div>
    </section>

    <script>
      (function () {
        function el(id) { return document.getElementById(id); }
        function esc(s) {
          return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
        }
        function fmtNum(v, digits) {
          if (v == null || !Number.isFinite(Number(v))) return "—";
          const n = Number(v);
          return (n > 0 ? "+" : "") + n.toFixed(digits == null ? 3 : digits);
        }

        fetch("/assets/data/pdac_panel.json")
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (data) {
            el("pdac-updated-at").textContent =
              "Panel Rev: " + (data.panel_version || "v1") + " · Frozen: " + (data.scoring_frozen_at || "—") +
              " · GPU Elapsed: " + (data.gpu_elapsed_sec != null ? (data.gpu_elapsed_sec + "s") : "pending");

            const summary = Array.isArray(data.drug_summary) ? data.drug_summary : [];
            el("pdac-summary-tbody").innerHTML = summary.map(function (d) {
              const retro = d.retrospective_tahoe_plate5;
              const retroHtml = retro && retro.available
                ? '<span class="badge" style="border-color:rgba(56,189,248,0.5);color:var(--cyan);">Retrospective Tahoe Plate5</span>' +
                  '<div class="mono muted" style="font-size:0.74rem;margin-top:4px;">3-line mean: <strong>' + fmtNum(retro.three_line_mean_score, 3) + '</strong> (' + esc(retro.note || "in-training ref") + ')</div>'
                : '<span class="muted mono" style="font-size:0.76rem;">Unconfirmed in Tahoe plate5</span>';
              const blindStr = d.blind_k1000_by_line
                ? Object.entries(d.blind_k1000_by_line).map(function (kv) { return kv[0] + ": " + (kv[1] != null ? kv[1] : "unreported"); }).join(" · ")
                : "Unreported in source";
              return '<tr>' +
                '<td><strong>' + esc(d.compound) + '</strong><div class="mono muted" style="font-size:0.74rem;">CID ' + esc(d.pubchem_cid) + ' · ' + esc(d.dose_uM) + ' &micro;M</div></td>' +
                '<td class="mono"><strong>' + fmtNum(d.published_stage1_mean, 3) + '</strong><div class="muted" style="font-size:0.72rem;">Rank #' + esc(d.published_rank) + ' (per-line unreported)</div></td>' +
                '<td class="mono" style="font-size:0.76rem;">' + esc(blindStr) + '</td>' +
                '<td class="mono">' + (d.full_decoder_three_line_mean != null
                  ? '<strong style="color:var(--emerald);">' + fmtNum(d.full_decoder_three_line_mean, 4) + '</strong><div class="muted" style="font-size:0.72rem;">' + esc(d.full_decoder_rank_label || "") + '</div>'
                  : '<span class="muted">Pending completed runs</span>') + '</td>' +
                '<td class="mono muted">0.000 (tied no-effect)</td>' +
                '<td>' + retroHtml + '</td>' +
                '<td><span class="badge" style="border-color:rgba(251,191,36,0.5);color:var(--amber);">Awaiting independent measurements</span></td>' +
              '</tr>';
            }).join("");

            const runs = Array.isArray(data.runs) ? data.runs : [];
            const doneCount = runs.filter(function (r) { return r.status === "published" || r.status === "completed"; }).length;
            el("pdac-completion-meta").textContent = doneCount + " / " + runs.length + " runs completed (9 drugs + 3 DMSO controls)";

            el("pdac-runs-tbody").innerHTML = runs.map(function (r) {
              const isDone = r.status === "published" || r.status === "completed";
              const statusBadge = isDone
                ? '<span class="badge badge-consensus">Published</span>'
                : '<span class="badge" style="border-color:rgba(251,191,36,0.5);color:var(--amber);">' + esc(r.status || "queued") + '</span>';
              const linkHtml = isDone && r.task_id
                ? '<a class="btn btn-sm btn-primary" href="/atlas?task=' + encodeURIComponent(r.task_id) + '">Inspect Atlas &rarr;</a>'
                : '<span class="mono muted" style="font-size:0.75rem;">' + esc(r.task_id || "pending") + '</span>';
              return '<tr>' +
                '<td><strong>' + esc(r.cell_context) + '</strong><div class="mono muted" style="font-size:0.73rem;">' + esc(r.depmap_id) + '</div></td>' +
                '<td><strong>' + esc(r.compound) + '</strong> <span class="mono muted">(' + esc(r.dose) + ')</span>' +
                  (r.is_control ? ' <span class="badge" style="font-size:0.66rem;">Control</span>' : '') +
                  (r.is_retrospective_tahoe_overlap ? ' <span class="badge" style="font-size:0.66rem;border-color:rgba(56,189,248,0.5);color:var(--cyan);">Tahoe plate5 ref</span>' : '') +
                '</td>' +
                '<td>' + statusBadge + (r.consensus_at ? '<div class="mono muted" style="font-size:0.70rem;margin-top:3px;">' + esc(r.consensus_at) + '</div>' : '') + '</td>' +
                '<td class="mono">' + (r.is_control ? '<span class="muted">0.0000 (anchor)</span>' : fmtNum(r.control_subtracted_pdac_score, 4)) + '</td>' +
                '<td class="mono">' + (r.signature_reported_genes != null ? (r.signature_reported_genes + ' / 29') : '—') + '</td>' +
                '<td class="mono" style="font-size:0.74rem;">' + esc(r.baseline_id) + '<div class="muted">' + esc(String(r.baseline_sha256 || "").slice(0, 16)) + '&hellip;</div></td>' +
                '<td>' + linkHtml + '</td>' +
              '</tr>';
            }).join("");

            const baselines = Array.isArray(data.baselines) ? data.baselines : [];
            el("pdac-baselines-list").innerHTML = baselines.map(function (b) {
              return '<div><strong>' + esc(b.cell_context) + ' (' + esc(b.depmap_id) + ')</strong>: ' +
                '<a href="' + esc(b.asset) + '" target="_blank" rel="noopener">' + esc(b.baseline_id) + '</a> ' +
                '(<code>' + esc(String(b.baseline_sha256 || "").slice(0, 12)) + '</code>, ' + esc(b.n_cells_used) + ' plate5 DMSO_TF cells)</div>';
            }).join("");
          })
          .catch(function (err) {
            el("pdac-updated-at").textContent = "Failed to load pdac_panel.json: " + String(err);
          });
      })();
    </script>
  `;
}
