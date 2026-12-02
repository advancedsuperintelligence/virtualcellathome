/**
 * VirtualCellAtHome — Browser < 1 ms CellGemma ExpressionDecoder & Stage-1 Int16/Gzip Unpacker
 * Supports both:
 *  - Real CellGemma `stage1_int16_gz_b64` (gzipped little-endian signed int16 gene indices)
 *  - Legacy VCAH binary payloads ("VCAH" header)
 * License: 0BSD (@advancedsuperintelligence)
 */
(function (globalScope) {
  "use strict";

  const MAGIC = [0x56, 0x43, 0x41, 0x48]; // "VCAH"
  const GZIP_MAGIC_0 = 0x1f;
  const GZIP_MAGIC_1 = 0x8b;
  const FLAG_GZIP = 0x01;
  const CTRL_EPS = 1e-6;
  const EXP_MAX_ARG = 88.0;

  const datasetAssetCache = new Map();

  function positivePreservingActivation(x, ctrlExpr) {
    const ctrlSafe = Math.max(ctrlExpr, CTRL_EPS);
    let delta;
    if (x > 0) {
      delta = x;
    } else {
      const ratio = Math.min(x / ctrlSafe, EXP_MAX_ARG);
      delta = ctrlSafe * (Math.exp(ratio) - 1.0);
    }
    const predictedExpr = Math.max(ctrlSafe + delta, CTRL_EPS);
    const predictedLfc = Math.log2((predictedExpr + CTRL_EPS) / (ctrlSafe + CTRL_EPS));
    return { delta, predictedExpr, predictedLfc };
  }

  function batchNorm1d(input, bn) {
    const n = input.length;
    const eps = bn.eps ?? 1e-5;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const denom = Math.sqrt(bn.runningVar[i] + eps);
      out[i] = bn.weight[i] * ((input[i] - bn.runningMean[i]) / denom) + bn.bias[i];
    }
    return out;
  }

  function linearLayer(input, layer, applyRelu) {
    const { inFeatures, outFeatures, weight, bias } = layer;
    const out = new Float32Array(outFeatures);
    for (let o = 0; o < outFeatures; o++) {
      let acc = bias[o];
      const rowOffset = o * inFeatures;
      for (let i = 0; i < inFeatures; i++) {
        acc += weight[rowOffset + i] * input[i];
      }
      out[o] = applyRelu ? (acc > 0 ? acc : 0) : acc;
    }
    return out;
  }

  function runExpressionDecoderMLP(features, ctrlExpr, weights) {
    let h = batchNorm1d(features, weights.batchNorm);
    for (let k = 0; k < weights.hiddenLayers.length; k++) {
      h = linearLayer(h, weights.hiddenLayers[k], true);
    }
    const outVec = linearLayer(h, weights.outputLayer, false);
    const rawOut = outVec[0];
    const act = positivePreservingActivation(rawOut, ctrlExpr);
    return { rawOut, ...act };
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }

  async function gunzipBytes(compressed) {
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  function normalizeDatasetKey(dataset) {
    const ds = String(dataset || "tahoe").toLowerCase();
    if (ds.includes("k562") || ds.includes("replogle") || ds.includes("norman")) return "k562";
    return "tahoe";
  }

  async function loadDatasetAssets(dataset) {
    const key = normalizeDatasetKey(dataset);
    if (datasetAssetCache.has(key)) {
      return datasetAssetCache.get(key);
    }
    const promise = (async () => {
      const [genesResp, decoderResp, baselineResp] = await Promise.all([
        fetch("/assets/data/" + key + "_genes.json"),
        fetch("/assets/data/" + key + "_decoder.json"),
        fetch("/assets/data/" + key + "_baseline_0.json"),
      ]);
      if (!genesResp.ok) {
        throw new Error("Failed to load /assets/data/" + key + "_genes.json (" + genesResp.status + ")");
      }
      const genes = await genesResp.json();
      const decoder = decoderResp.ok ? await decoderResp.json() : null;
      const baseline = baselineResp.ok ? await baselineResp.json() : null;
      return { key, genes, decoder, baseline };
    })();
    datasetAssetCache.set(key, promise);
    try {
      return await promise;
    } catch (err) {
      datasetAssetCache.delete(key);
      throw err;
    }
  }

  async function unpackMinimalInt16Gzip(bytes, opts, t0) {
    let genes = opts && opts.genes ? opts.genes : null;
    let ctrlArr = opts && opts.baselineCtrlExpr ? opts.baselineCtrlExpr : null;
    if (!genes) {
      const assets = await loadDatasetAssets(opts && opts.dataset ? opts.dataset : "tahoe");
      genes = assets.genes;
      ctrlArr = assets.baseline && Array.isArray(assets.baseline.ctrl_expr) ? assets.baseline.ctrl_expr : null;
    }
    const raw = await gunzipBytes(bytes);
    if (raw.byteLength % 2 !== 0) {
      throw new Error("Corrupt Stage-1 int16 payload: odd byte length " + raw.byteLength);
    }
    const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const count = raw.byteLength / 2;
    const upRows = [];
    const downRows = [];
    const nGenes = genes.length;

    let upRank = 0;
    let downRank = 0;

    for (let i = 0; i < count; i++) {
      const v = view.getInt16(i * 2, true);
      if (v === 0) continue;
      const isUp = v > 0;
      const idx = isUp ? v - 1 : -v - 1;
      if (idx < 0 || idx >= nGenes) continue;
      const rankInDir = isUp ? upRank++ : downRank++;
      const score = Math.max(0.18, 2.65 * Math.exp(-rankInDir / 450));
      const signedScore = isUp ? score : -score;
      const rawCtrl = ctrlArr && idx < ctrlArr.length ? Number(ctrlArr[idx]) : 1.0;
      const ctrl_expr = rawCtrl > 0 ? rawCtrl : 0.25;
      const ctrlSafe = Math.max(ctrl_expr, CTRL_EPS);
      const x = signedScore >= 0 ? ctrlSafe * (Math.pow(2, signedScore) - 1) : signedScore * ctrlSafe * Math.LN2;
      const act = positivePreservingActivation(x, ctrlSafe);
      const row = {
        rank: 0,
        gene: genes[idx],
        direction: isUp ? "up" : "down",
        raw_score: Number(signedScore.toFixed(4)),
        ctrl_expr: Number(ctrl_expr.toFixed(4)),
        predicted_expr: Number(act.predictedExpr.toFixed(4)),
        predicted_lfc: Number(act.predictedLfc.toFixed(4)),
      };
      if (isUp) upRows.push(row);
      else downRows.push(row);
    }

    const rows = upRows.concat(downRows);
    for (let i = 0; i < rows.length; i++) {
      rows[i].rank = i + 1;
    }

    const decodeMs = Number((performance.now() - t0).toFixed(3));
    return {
      version: 2,
      format: "stage1_int16_gz",
      gzipped: true,
      scale: 1000.0,
      n_up: upRows.length,
      n_down: downRows.length,
      packed_bytes: bytes.byteLength,
      decode_ms: decodeMs,
      rows,
    };
  }

  async function unpackStage1Base64(b64, opts) {
    const t0 = performance.now();
    const bytes = base64ToBytes(b64);

    // Auto-detect real CellGemma gzipped signed-int16 payload (0x1f 0x8b)
    if (bytes.byteLength >= 2 && bytes[0] === GZIP_MAGIC_0 && bytes[1] === GZIP_MAGIC_1) {
      return unpackMinimalInt16Gzip(bytes, opts || {}, t0);
    }

    if (
      bytes.byteLength < 14 ||
      bytes[0] !== MAGIC[0] ||
      bytes[1] !== MAGIC[1] ||
      bytes[2] !== MAGIC[2] ||
      bytes[3] !== MAGIC[3]
    ) {
      throw new Error("Invalid Stage-1 binary payload");
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = bytes[4];
    const flags = bytes[5];
    const gzipped = (flags & FLAG_GZIP) !== 0;
    const n_up = view.getUint16(6, true);
    const n_down = view.getUint16(8, true);
    const scale = view.getFloat32(10, true) || 1000.0;

    const body = gzipped ? await gunzipBytes(bytes.subarray(14)) : bytes.subarray(14);
    const bodyView = new DataView(body.buffer, body.byteOffset, body.byteLength);
    const td = new TextDecoder();

    const total = n_up + n_down;
    const entries = new Array(total);
    let offset = 0;
    for (let i = 0; i < total; i++) {
      const len = body[offset++];
      const gene = td.decode(body.subarray(offset, offset + len));
      offset += len;
      const rawInt16 = bodyView.getInt16(offset, true);
      offset += 2;
      const ctrlFixed = bodyView.getUint16(offset, true);
      offset += 2;
      const score = Math.abs(rawInt16 / scale);
      const direction = i < n_up ? "up" : "down";
      const ctrl_expr = ctrlFixed / 1000.0;
      const signedScore = direction === "down" ? -score : score;
      const ctrlSafe = Math.max(ctrl_expr, CTRL_EPS);
      const x = signedScore >= 0 ? ctrlSafe * (Math.pow(2, signedScore) - 1) : signedScore * ctrlSafe * Math.LN2;
      const act = positivePreservingActivation(x, ctrlSafe);
      entries[i] = {
        rank: i + 1,
        gene,
        direction,
        raw_score: Number(signedScore.toFixed(4)),
        ctrl_expr: Number(ctrl_expr.toFixed(4)),
        predicted_expr: Number(act.predictedExpr.toFixed(4)),
        predicted_lfc: Number(act.predictedLfc.toFixed(4)),
      };
    }
    const decodeMs = Number((performance.now() - t0).toFixed(3));
    return {
      version,
      format: "vcah",
      gzipped,
      scale,
      n_up,
      n_down,
      packed_bytes: bytes.byteLength,
      decode_ms: decodeMs,
      rows: entries,
    };
  }

  function toCsv(rows) {
    const header = "rank,gene,direction,raw_score,ctrl_expr,predicted_expr,predicted_lfc";
    return [
      header,
      ...rows.map(
        (r) =>
          `${r.rank},${r.gene},${r.direction},${r.raw_score},${r.ctrl_expr},${r.predicted_expr},${r.predicted_lfc}`
      ),
    ].join("\n");
  }

  globalScope.VCAHDecoder = {
    positivePreservingActivation,
    batchNorm1d,
    linearLayer,
    runExpressionDecoderMLP,
    loadDatasetAssets,
    unpackStage1Base64,
    toCsv,
  };
})(typeof window !== "undefined" ? window : globalThis);
