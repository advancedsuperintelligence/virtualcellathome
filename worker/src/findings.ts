/**
 * VirtualCellAtHome — Interactive `/findings` ("What We Learned") Page Content
 * Loads `/assets/data/cohort_findings.json` client-side ($0 egress, 0 D1 queries).
 * Public Identity: @advancedsuperintelligence | License: 0BSD (code) / CC0-1.0 (data)
 */

export function renderFindingsContent(): string {
  return `
    <section class="hero" style="padding-bottom:18px;">
      <div class="eyebrow">COHORT ANALYSIS &middot; WHAT WE LEARNED &middot; ZERO-EGRESS CLIENT EXPLORER</div>
      <h1>What We Learned From the Published Atlas.</h1>
      <p class="lead">
        Cross-drug overlap analysis computed deterministically from published CellGemma runs using
        <strong>Stage-1 signed residual tokens</strong> (<code>+GENE</code> / <code>-GENE</code>) relative to the dataset mean-shift baseline.
        Explore how top-ranked drug pairs hold up across ranking depths (<code>K=10, 20, 40</code>) and after removing high-frequency panel background genes.
      </p>
      <div class="btn-row">
        <a class="btn btn-primary" href="/atlas">Open Interactive Atlas &rarr;</a>
        <a class="btn" href="/run">Run Follow-Up GPU Test</a>
        <a class="btn" href="/assets/data/cohort_findings.json" target="_blank" rel="noopener">Raw Findings JSON &#8599;</a>
      </div>
    </section>

    <section class="card" style="margin-bottom:20px;border-color:rgba(56,189,248,0.42);background:linear-gradient(145deg,rgba(10,22,38,0.95),rgba(6,12,24,0.94));">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <span class="badge badge-consensus">FEATURED COHORT FINDING &middot; STAGE-1 SIGNED RESIDUAL TOKENS</span>
        <span id="findings-generated-at" class="mono muted" style="font-size:0.76rem;">Loading /assets/data/cohort_findings.json...</span>
      </div>
      <h2 id="featured-headline" style="margin:0 0 10px;font-size:1.22rem;">
        In 64 A549 5 uM runs (2,016 pairs), structural analogs Oxcarbazepine &amp; Carbamazepine rank #1 after background filtering.
      </h2>
      <p id="featured-claim" style="margin:0 0 14px;color:#e2e8f0;font-size:0.93rem;line-height:1.58;">
        In 64 A549 5 uM runs (2,016 pairs), Memantine &amp; Baclofen share 25 of 40 top signed residual genes (5&times; the panel median of 5);
        after filtering &gt;=50% panel background genes, structural analogs Oxcarbazepine &amp; Carbamazepine rank #1 at K=20 (23/40 vs median 4)
        and K=40 (49/80 vs median 8). All counts measure overlap of Stage-1 signed residual tokens (<code>+GENE / -GENE</code>) relative to the dataset mean-shift baseline.
      </p>
      <div id="featured-active-note" class="mono" style="font-size:0.80rem;color:var(--cyan);padding:9px 12px;border-radius:9px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.24);">
        Loading active cohort sensitivity summary...
      </div>
    </section>

    <section class="grid grid-2" style="margin-bottom:20px;">
      <div class="card" style="border-color:rgba(251,191,36,0.40);background:rgba(251,191,36,0.04);">
        <span class="badge" style="margin-bottom:8px;border-color:rgba(251,191,36,0.5);color:var(--amber);">STRONGEST ALTERNATIVE EXPLANATION</span>
        <h3 style="margin:0 0 8px;font-size:1.04rem;">Winner&rsquo;s Curse, Sampling Variance &amp; Shared Stress</h3>
        <p style="margin:0 0 10px;color:#cbd5e1;font-size:0.88rem;line-height:1.55;">
          Scanning <strong>2,016 drug pairs</strong> creates multiple-testing selection pressure (winner&rsquo;s curse).
          Single-pass runs at <code>T=0.7</code> carry stochastic sampling variance, and unrelated compounds can co-activate generic
          ribosomal, mitochondrial, or iron-handling stress programs in A549.
        </p>
        <p style="margin:0;color:var(--amber);font-size:0.86rem;font-weight:600;">
          Predictions alone establish neither a shared mechanism nor a therapeutic effect.
        </p>
      </div>

      <div class="card" style="border-color:rgba(52,211,153,0.40);background:rgba(52,211,153,0.04);display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <span class="badge badge-consensus" style="margin-bottom:8px;">PROPOSED FOLLOW-UP GPU TEST</span>
          <h3 style="margin:0 0 8px;font-size:1.04rem;">Replicate Stability Check (~4&ndash;6 min on 1 RTX 4090)</h3>
          <p style="margin:0 0 12px;color:#cbd5e1;font-size:0.88rem;line-height:1.55;">
            <strong>~4&ndash;6 min on 1 RTX 4090:</strong> run independent <code>T=0.7</code> repeats of
            <strong>Baclofen</strong>, <strong>Memantine</strong>, <strong>Oxcarbazepine</strong>, <strong>Carbamazepine</strong>
            + <strong>1 median control pair</strong> to test whether overlap persists across draws.
          </p>
        </div>
        <div class="btn-row">
          <a class="btn btn-primary" href="/run">Queue Follow-Up Runs on /run &rarr;</a>
          <a class="btn" href="/atlas?task=custom-tahoe-a549-oxcarbazepine-5-um&amp;compare=custom-tahoe-a549-carbamazepine-5-um">Compare #1 Pair</a>
        </div>
      </div>
    </section>

    <div class="card" style="margin-bottom:22px;padding:12px 16px;border-color:rgba(148,163,184,0.32);background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
      <div>
        <strong style="color:#e2e8f0;font-size:0.88rem;">Honest Null-Cycle Rule:</strong>
        <span class="muted" style="font-size:0.86rem;">
          An analysis cycle is explicitly allowed to conclude: <em>&ldquo;No new finding survived the checks.&rdquo;</em>
        </span>
      </div>
      <span class="mono muted" style="font-size:0.75rem;">Pre-registered skepticism &middot; CC0-1.0</span>
    </div>

    <div class="section-title">
      <span>Interactive Sensitivity Workbench</span>
      <span id="workbench-cohort-meta" class="mono muted" style="font-size:0.80rem;">Loading cohorts...</span>
    </div>

    <section class="card" style="margin-bottom:22px;">
      <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid rgba(148,163,184,0.16);">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <span class="muted mono" style="font-size:0.78rem;">COHORT</span>
          <div class="btn-row" id="cohort-selector" style="margin:0;">
            <button type="button" class="btn btn-sm btn-primary" data-cohort="a549-5um">A549 &middot; 5 uM</button>
            <button type="button" class="btn btn-sm" data-cohort="a549-all">A549 &middot; All Doses</button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
          <span class="muted mono" style="font-size:0.78rem;">RANKING DEPTH</span>
          <div class="btn-row" id="k-selector" style="margin:0;">
            <button type="button" class="btn btn-sm" data-k="10">K = 10</button>
            <button type="button" class="btn btn-sm btn-primary" data-k="20">K = 20</button>
            <button type="button" class="btn btn-sm" data-k="40">K = 40</button>
          </div>
        </div>

        <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:0.86rem;color:#e2e8f0;user-select:none;">
          <input id="bg-filter-toggle" type="checkbox" checked style="width:16px;height:16px;accent-color:var(--emerald);cursor:pointer;" />
          <span>Exclude signed genes in &ge; 50% of runs</span>
        </label>
      </div>

      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:18px;">
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">Median</div>
          <div class="stat-val" id="stat-median" style="font-size:1.18rem;">&mdash;</div>
        </div>
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">Mean</div>
          <div class="stat-val" id="stat-mean" style="font-size:1.18rem;">&mdash;</div>
        </div>
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">p90</div>
          <div class="stat-val" id="stat-p90" style="font-size:1.18rem;color:var(--cyan);">&mdash;</div>
        </div>
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">p99</div>
          <div class="stat-val" id="stat-p99" style="font-size:1.18rem;color:var(--amber);">&mdash;</div>
        </div>
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">Max</div>
          <div class="stat-val" id="stat-max" style="font-size:1.18rem;color:var(--emerald);">&mdash;</div>
        </div>
        <div class="card" style="padding:10px 12px;background:rgba(4,8,18,0.68);">
          <div class="stat-label">BG Genes Removed</div>
          <div class="stat-val" id="stat-bg-removed" style="font-size:1.18rem;color:var(--rose);">&mdash;</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <h3 style="margin:0;font-size:1.02rem;">Top 15 Distinctive Pairs</h3>
        <span class="muted" style="font-size:0.80rem;">Click any pair row to inspect its exact shared <code>+UP</code> and <code>-DOWN</code> signed residual genes.</span>
      </div>

      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Drug A</th>
              <th>Drug B</th>
              <th>Shared Signed Genes</th>
              <th>vs. Median</th>
              <th>Up / Down Split</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="top-pairs-tbody">
            <tr><td colspan="7" class="muted mono" style="text-align:center;">Loading cohort findings...</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="section-title">
      <span>Panel-Wide Background Frequency Table (K=20)</span>
      <span class="muted" style="font-size:0.80rem;">Distinguish recurring panel background from drug-specific movers</span>
    </div>

    <section class="card" style="margin-bottom:24px;">
      <p class="muted" style="margin:0 0 12px;font-size:0.86rem;">
        Signed residual genes appearing in top-20 up or top-20 down lists across a high fraction of runs in the selected cohort.
        Genes at <strong>&ge; 50%</strong> (such as <code>-FTH1</code> at 60.9% in A549 5 uM) are removed when the background filter toggle is enabled.
      </p>
      <div style="overflow-x:auto;max-height:460px;overflow-y:auto;">
        <table>
          <thead>
            <tr>
              <th>Signed Token</th>
              <th>Gene</th>
              <th>Dir</th>
              <th>Runs</th>
              <th style="min-width:180px;">Panel Frequency</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody id="bg-freq-tbody">
            <tr><td colspan="6" class="muted mono" style="text-align:center;">Loading background frequencies...</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <script>
      (function () {
        let findingsData = null;
        let activeCohortId = "a549-5um";
        let activeK = 20;
        let activeFiltered = true;
        let expandedPairIdx = 0;

        function el(id) { return document.getElementById(id); }
        function esc(s) {
          return String(s == null ? "" : s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
        }

        function getActiveCohort() {
          if (!findingsData || !Array.isArray(findingsData.cohorts)) return null;
          return findingsData.cohorts.find(function (c) { return c.cohort_id === activeCohortId; }) || findingsData.cohorts[0] || null;
        }

        function getCutoffKey() {
          return "k" + activeK + "_" + (activeFiltered ? "filtered" : "raw");
        }

        function updateButtons() {
          document.querySelectorAll("#cohort-selector button").forEach(function (btn) {
            const isSel = btn.getAttribute("data-cohort") === activeCohortId;
            btn.classList.toggle("btn-primary", isSel);
          });
          document.querySelectorAll("#k-selector button").forEach(function (btn) {
            const isSel = Number(btn.getAttribute("data-k")) === activeK;
            btn.classList.toggle("btn-primary", isSel);
          });
          const cb = el("bg-filter-toggle");
          if (cb) cb.checked = activeFiltered;
        }

        function renderFeaturedSummary(cohort, cutoff) {
          if (!cohort || !cutoff) return;
          const top = Array.isArray(cutoff.top_pairs) && cutoff.top_pairs.length ? cutoff.top_pairs[0] : null;
          const k20Raw = cohort.cutoffs && cohort.cutoffs.k20_raw;
          const k20Filt = cohort.cutoffs && cohort.cutoffs.k20_filtered;
          const k40Filt = cohort.cutoffs && cohort.cutoffs.k40_filtered;
          const rawTop = k20Raw && k20Raw.top_pairs && k20Raw.top_pairs[0];
          const filt20Top = k20Filt && k20Filt.top_pairs && k20Filt.top_pairs[0];
          const filt40Top = k40Filt && k40Filt.top_pairs && k40Filt.top_pairs[0];

          const cohortShort = cohort.cohort_id === "a549-5um" ? "A549 5 uM" : "A549 All-Doses";
          if (rawTop && filt20Top && filt40Top) {
            el("featured-headline").textContent =
              "In " + cohort.n_runs + " " + cohortShort + " runs (" + Number(cohort.n_pairs).toLocaleString() + " pairs), " +
              filt20Top.drug_a + " & " + filt20Top.drug_b + " rank #1 after background filtering.";
            el("featured-claim").innerHTML =
              "In <strong>" + cohort.n_runs + " " + esc(cohortShort) + " runs</strong> (" + Number(cohort.n_pairs).toLocaleString() + " pairs), " +
              "<strong>" + esc(rawTop.drug_a) + " &amp; " + esc(rawTop.drug_b) + "</strong> share <strong>" + rawTop.shared_count + " of " + rawTop.possible_max + "</strong> top signed residual genes " +
              "(" + Number(rawTop.ratio_vs_median).toFixed(1).replace(/\\.0$/, "") + "&times; the panel median of " + k20Raw.median + "); " +
              "after filtering &ge;50% panel background genes, <strong>" + esc(filt20Top.drug_a) + " &amp; " + esc(filt20Top.drug_b) + "</strong> rank #1 at K=20 " +
              "(" + filt20Top.shared_count + "/" + filt20Top.possible_max + " vs median " + k20Filt.median + ") and K=40 " +
              "(" + filt40Top.shared_count + "/" + filt40Top.possible_max + " vs median " + k40Filt.median + "). " +
              "All comparisons use <strong>Stage-1 signed residual tokens</strong> (<code>+GENE / -GENE</code>) relative to the dataset mean-shift baseline.";
          }

          if (top) {
            const modeLabel = activeFiltered ? "Background-Filtered (>=50% removed)" : "Raw Unfiltered";
            el("featured-active-note").textContent =
              "Active view [" + cohortShort + " · K=" + activeK + " per direction · " + modeLabel + "]: #1 pair is " +
              top.drug_a + " + " + top.drug_b + " (" + top.shared_count + "/" + top.possible_max + " shared signed genes, " +
              Number(top.ratio_vs_median).toFixed(2) + "x median " + cutoff.median + ", " + cutoff.bg_genes_removed + " BG genes removed).";
          }
        }

        function renderWorkbench() {
          const cohort = getActiveCohort();
          if (!cohort) return;
          const cutoffKey = getCutoffKey();
          const cutoff = cohort.cutoffs && cohort.cutoffs[cutoffKey];
          if (!cutoff) return;

          updateButtons();
          renderFeaturedSummary(cohort, cutoff);

          el("workbench-cohort-meta").textContent =
            cohort.title + " · " + Number(cohort.n_pairs).toLocaleString() + " pairs";
          el("stat-median").textContent = String(cutoff.median);
          el("stat-mean").textContent = Number(cutoff.mean).toFixed(2);
          el("stat-p90").textContent = String(cutoff.p90);
          el("stat-p99").textContent = String(cutoff.p99);
          el("stat-max").textContent = String(cutoff.max);
          el("stat-bg-removed").textContent = String(cutoff.bg_genes_removed);

          const pairs = Array.isArray(cutoff.top_pairs) ? cutoff.top_pairs.slice(0, 15) : [];
          if (expandedPairIdx >= pairs.length) expandedPairIdx = -1;

          const tbody = el("top-pairs-tbody");
          if (!pairs.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="muted mono" style="text-align:center;">No pairs available for this cutoff.</td></tr>';
          } else {
            tbody.innerHTML = pairs.map(function (p, idx) {
              const isOpen = idx === expandedPairIdx;
              const cmpUrl = "/atlas?task=" + encodeURIComponent(p.task_a) + "&compare=" + encodeURIComponent(p.task_b);
              const upGenes = Array.isArray(p.shared_up) ? p.shared_up : [];
              const dnGenes = Array.isArray(p.shared_down) ? p.shared_down : [];
              const rowHtml =
                '<tr class="clickable-row pair-row" data-pair-idx="' + idx + '" style="' + (isOpen ? 'background:rgba(56,189,248,0.09);' : '') + '">' +
                  '<td class="mono">' + (idx + 1) + '</td>' +
                  '<td><strong>' + esc(p.drug_a) + '</strong><div class="muted mono" style="font-size:0.72rem;">' + esc(p.label_a) + '</div></td>' +
                  '<td><strong>' + esc(p.drug_b) + '</strong><div class="muted mono" style="font-size:0.72rem;">' + esc(p.label_b) + '</div></td>' +
                  '<td class="mono"><strong style="color:var(--emerald);">' + p.shared_count + '</strong> / ' + p.possible_max + '</td>' +
                  '<td class="mono" style="color:var(--cyan);">' + Number(p.ratio_vs_median).toFixed(2) + '&times;</td>' +
                  '<td class="mono"><span style="color:var(--emerald);">+' + upGenes.length + '</span> / <span style="color:var(--rose);">-' + dnGenes.length + '</span></td>' +
                  '<td><a class="btn btn-sm btn-primary" href="' + cmpUrl + '" onclick="event.stopPropagation();">Compare Side-by-Side &rarr;</a></td>' +
                '</tr>';

              if (!isOpen) return rowHtml;

              const upLinks = upGenes.length
                ? upGenes.map(function (g) {
                    return '<a class="badge badge-consensus mono" style="text-decoration:none;font-size:0.74rem;" href="/gene/' + encodeURIComponent(g) + '">+' + esc(g) + '</a>';
                  }).join(" ")
                : '<span class="muted">None</span>';
              const dnLinks = dnGenes.length
                ? dnGenes.map(function (g) {
                    return '<a class="badge badge-down mono" style="text-decoration:none;font-size:0.74rem;" href="/gene/' + encodeURIComponent(g) + '">-' + esc(g) + '</a>';
                  }).join(" ")
                : '<span class="muted">None</span>';

              const detailHtml =
                '<tr style="background:rgba(4,8,18,0.82);">' +
                  '<td colspan="7" style="padding:14px 16px;">' +
                    '<div style="display:grid;gap:10px;">' +
                      '<div>' +
                        '<div class="mono" style="font-size:0.75rem;color:var(--emerald);margin-bottom:6px;">CONTRIBUTING SHARED UP GENES (' + upGenes.length + ')</div>' +
                        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + upLinks + '</div>' +
                      '</div>' +
                      '<div>' +
                        '<div class="mono" style="font-size:0.75rem;color:var(--rose);margin-bottom:6px;">CONTRIBUTING SHARED DOWN GENES (' + dnGenes.length + ')</div>' +
                        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + dnLinks + '</div>' +
                      '</div>' +
                    '</div>' +
                  '</td>' +
                '</tr>';
              return rowHtml + detailHtml;
            }).join("");

            tbody.querySelectorAll("tr.pair-row").forEach(function (tr) {
              tr.addEventListener("click", function () {
                const idx = Number(tr.getAttribute("data-pair-idx"));
                expandedPairIdx = (expandedPairIdx === idx) ? -1 : idx;
                renderWorkbench();
              });
            });
          }

          renderBackgroundTable(cohort);
        }

        function renderBackgroundTable(cohort) {
          const rows = Array.isArray(cohort.background_k20) ? cohort.background_k20 : [];
          const tbody = el("bg-freq-tbody");
          if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="muted mono" style="text-align:center;">No background frequency data found.</td></tr>';
            return;
          }
          tbody.innerHTML = rows.map(function (r) {
            const pct = Number(r.pct || 0);
            const barColor = r.is_high_bg ? "var(--amber)" : (r.direction === "up" ? "var(--emerald)" : "var(--cyan)");
            const statusHtml = r.is_high_bg
              ? '<span class="badge" style="border-color:rgba(251,191,36,0.5);color:var(--amber);background:rgba(251,191,36,0.10);">Filtered at &ge;50%</span>'
              : (pct >= 35
                  ? '<span class="badge" style="border-color:rgba(56,189,248,0.4);color:var(--cyan);">Common (&ge;35%)</span>'
                  : '<span class="muted mono" style="font-size:0.76rem;">Background</span>');
            return (
              '<tr>' +
                '<td class="mono"><strong>' + esc(r.signed_gene) + '</strong></td>' +
                '<td><a class="mono" href="/gene/' + encodeURIComponent(r.gene) + '"><strong>' + esc(r.gene) + '</strong></a></td>' +
                '<td><span class="badge ' + (r.direction === "up" ? "badge-consensus" : "badge-down") + '">' + esc(String(r.direction || "").toUpperCase()) + '</span></td>' +
                '<td class="mono">' + r.count + ' / ' + r.total + '</td>' +
                '<td>' +
                  '<div style="display:flex;align-items:center;gap:8px;">' +
                    '<div style="flex:1;height:8px;border-radius:999px;background:rgba(148,163,184,0.16);overflow:hidden;">' +
                      '<div style="width:' + Math.min(100, pct).toFixed(1) + '%;height:100%;background:' + barColor + ';"></div>' +
                    '</div>' +
                    '<span class="mono" style="min-width:46px;text-align:right;font-size:0.80rem;">' + pct.toFixed(1) + '%</span>' +
                  '</div>' +
                '</td>' +
                '<td>' + statusHtml + '</td>' +
              '</tr>'
            );
          }).join("");
        }

        document.querySelectorAll("#cohort-selector button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeCohortId = btn.getAttribute("data-cohort") || "a549-5um";
            expandedPairIdx = 0;
            renderWorkbench();
          });
        });

        document.querySelectorAll("#k-selector button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeK = Number(btn.getAttribute("data-k") || 20);
            expandedPairIdx = 0;
            renderWorkbench();
          });
        });

        const bgToggle = el("bg-filter-toggle");
        if (bgToggle) {
          bgToggle.addEventListener("change", function () {
            activeFiltered = Boolean(bgToggle.checked);
            expandedPairIdx = 0;
            renderWorkbench();
          });
        }

        fetch("/assets/data/cohort_findings.json")
          .then(function (resp) {
            if (!resp.ok) throw new Error("HTTP " + resp.status);
            return resp.json();
          })
          .then(function (data) {
            findingsData = data;
            if (data && data.generated_at) {
              el("findings-generated-at").textContent = "Snapshot: " + data.generated_at + " · " + (data.schema || "vcah-cohort-findings-v1");
            }
            renderWorkbench();
          })
          .catch(function (err) {
            el("findings-generated-at").textContent = "Failed to load cohort_findings.json: " + String(err);
            el("top-pairs-tbody").innerHTML = '<tr><td colspan="7" class="muted mono" style="text-align:center;">Unable to load /assets/data/cohort_findings.json.</td></tr>';
            el("bg-freq-tbody").innerHTML = '<tr><td colspan="6" class="muted mono" style="text-align:center;">Unable to load /assets/data/cohort_findings.json.</td></tr>';
          });
      })();
    </script>
  `;
}
