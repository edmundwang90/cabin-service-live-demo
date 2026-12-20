/*
 * Zero-dependency QR Code Encoder (ISO/IEC 18004, Versions 1–40, Byte mode)
 * Core encoder derived from toqr (MIT License):
 *   Copyright (c) Phil Pluckthun
 *   Copyright (c) 650 Industries, Inc. (aka Expo)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 256) x ^= 285;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  const gmul = (a, b) => (a > 0 && b > 0 ? EXP[LOG[a] + LOG[b]] : 0);
  const gpow = (a, b) => EXP[(b * LOG[a]) % 255];

  const genRS = (degree) => {
    const next = new Uint8Array(degree + 2);
    const poly = new Uint8Array(degree + 1);
    poly[0] = 1;
    for (let i = 0; i < degree; i++) {
      const rootVal = gpow(2, i);
      next.fill(0, 0, i + 2);
      for (let j = 0; j < i + 1; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], rootVal);
      }
      for (let j = 0; j < i + 2; j++) poly[j] = next[j];
    }
    return poly;
  };

  const encodeRS = (data, ecLen) => {
    const gen = genRS(ecLen);
    const buf = new Uint8Array(data.byteLength + gen.byteLength - 1);
    buf.set(data);
    for (let i = 0; i < data.byteLength; i++) {
      const coef = buf[i];
      if (coef) {
        for (let j = 1; j < gen.byteLength; j++) buf[i + j] ^= gmul(gen[j], coef);
      }
    }
    return buf.subarray(data.byteLength);
  };

  const TOTAL_WORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346, 404, 466, 532, 581, 655, 733, 815, 901, 991, 1085, 1156, 1258, 1364, 1474, 1588, 1706, 1828, 1921, 2051, 2185, 2323, 2465, 2611, 2761, 2876, 3034, 3196, 3362, 3532, 3706];
  const EC_WORDS = [[0,0,0,0],[10,7,17,13],[16,10,28,22],[26,15,44,36],[36,20,64,52],[48,26,88,72],[64,36,112,96],[72,40,130,108],[88,48,156,132],[110,60,192,160],[130,72,224,192],[150,80,264,224],[176,96,308,260],[198,104,352,288],[216,120,384,320],[240,132,432,360],[280,144,480,408],[308,168,532,448],[338,180,588,504],[364,196,650,546],[416,224,700,600],[442,224,750,644],[476,252,816,690],[504,270,900,750],[560,300,960,810],[588,312,1050,870],[644,336,1110,952],[700,360,1200,1020],[728,390,1260,1050],[784,420,1350,1140],[812,450,1440,1200],[868,480,1530,1290],[924,510,1620,1350],[980,540,1710,1440],[1036,570,1800,1530],[1064,570,1890,1590],[1120,600,1980,1680],[1204,630,2100,1770],[1260,660,2220,1860],[1316,720,2310,1950],[1372,750,2430,2040]];
  const BLOCKS = [[0,0,0,0],[1,1,1,1],[1,1,1,1],[1,1,2,2],[2,1,4,2],[2,1,4,4],[4,2,4,4],[4,2,5,6],[4,2,6,6],[5,2,8,8],[5,4,8,8],[5,4,11,8],[8,4,11,10],[9,4,16,12],[9,4,16,16],[10,6,18,12],[10,6,16,17],[11,6,19,16],[13,6,21,18],[14,7,25,21],[16,8,25,20],[17,8,25,23],[17,9,34,23],[18,9,30,25],[20,10,32,27],[21,12,35,29],[23,12,37,34],[25,12,40,34],[26,13,42,35],[28,14,45,38],[29,15,48,40],[31,16,51,43],[33,17,54,45],[35,18,57,48],[37,19,60,51],[38,19,63,53],[40,20,66,56],[43,21,70,59],[45,22,74,62],[47,24,77,65],[49,25,81,68]];
  const SIZES = [0, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61, 65, 69, 73, 77, 81, 85, 89, 93, 97, 101, 105, 109, 113, 117, 121, 125, 129, 133, 137, 141, 145, 149, 153, 157, 161, 165, 169, 173, 177];
  const ALIGN = [[],[],[4,16],[4,20],[4,24],[4,28],[4,32],[4,20,36],[4,22,40],[4,24,44],[4,26,48],[4,28,52],[4,30,56],[4,32,60],[4,24,44,64],[4,24,46,68],[4,24,48,72],[4,28,52,76],[4,28,54,80],[4,28,56,84],[4,32,60,88],[4,26,48,70,92],[4,24,48,72,96],[4,28,52,76,100],[4,26,52,78,104],[4,30,56,82,108],[4,28,56,84,112],[4,32,60,88,116],[4,24,48,72,96,120],[4,28,52,76,100,124],[4,24,50,76,102,128],[4,28,54,80,106,132],[4,32,58,84,110,136],[4,28,56,84,112,140],[4,32,60,88,116,144],[4,28,52,76,100,124,148],[4,22,48,74,100,126,152],[4,26,52,78,104,130,156],[4,30,56,82,108,134,160],[4,24,52,80,108,136,164],[4,28,56,84,112,140,168]];

  const EC_LEVEL = { M: 0, L: 1, H: 2, Q: 3 };

  const makeSegments = (bytes, ver, ec) => {
    const cap = TOTAL_WORDS[ver] - EC_WORDS[ver][ec];
    const out = new Uint8Array(cap);
    let carry = 0, pos = 0;
    if (ver > 9) {
      const len = bytes.byteLength & 65535;
      out[0] = 64 | ((len >>> 12) & 15);
      out[1] = (len >>> 4) & 255;
      carry = (len & 15) << 4;
      pos = 2;
    } else {
      const len = bytes.byteLength & 255;
      out[0] = 64 | ((len >>> 4) & 15);
      carry = (len & 15) << 4;
      pos = 1;
    }
    let i = 0;
    while (i + 1 < bytes.byteLength) {
      const pair = (bytes[i++] << 8) | bytes[i++];
      out[pos++] = carry | (pair >>> 12);
      out[pos++] = (pair >>> 4) & 255;
      carry = (pair << 4) & 240;
    }
    if (i < bytes.byteLength) {
      out[pos++] = carry | (bytes[i] >>> 4);
      carry = (bytes[i] << 4) & 240;
    }
    out[pos++] = carry;
    for (let p = 0; pos < cap; p++) out[pos++] = p & 1 ? 17 : 236;
    return out;
  };

  const getBestVersion = (bytes, ec) => {
    for (let v = 1; v <= 40; v++) {
      const avail = TOTAL_WORDS[v] - EC_WORDS[v][ec] - (v > 9 ? 3 : 2);
      if (avail >= bytes.byteLength) return v;
    }
    throw new RangeError('QR payload exceeds max capacity');
  };

  const encodeData = (data, ver, ec) => {
    const total = data.byteLength + EC_WORDS[ver][ec];
    const numBlocks = BLOCKS[ver][ec];
    const shortBlocks = numBlocks - (total % numBlocks);
    const shortLen = (data.byteLength / numBlocks) | 0;
    const ecLen = ((total / numBlocks) | 0) - shortLen;
    const dataTotal = data.byteLength;
    const out = new Uint8Array(total);
    for (let b = 0, offset = 0; b < numBlocks; b++) {
      const blockLen = b < shortBlocks ? shortLen : shortLen + 1;
      const rs = encodeRS(data.subarray(offset, offset + blockLen), ecLen);
      for (let j = 0; j < blockLen; j++) {
        out[j < shortLen ? j * numBlocks + b : shortLen * numBlocks + (b - shortBlocks)] = data[offset + j];
      }
      for (let j = 0; j < ecLen; j++) out[dataTotal + j * numBlocks + b] = rs[j];
      offset += blockLen;
    }
    return out;
  };

  const setSquare = (mat, size, row, col, sq) => {
    const end = (row + sq) * size;
    for (let r = row * size; r < end; r += size) mat.fill(1, r + col, r + col + sq);
  };

  const setPattern = (mat, size, row, col, sq) => {
    const base = row * size + col;
    for (let r = 0; r < sq; r++) {
      for (let c = 0; c < sq; c++) {
        const dc = c < sq - 1 - c ? c : sq - 1 - c;
        const dr = r < sq - 1 - r ? r : sq - 1 - r;
        mat[base + r * size + c] = (dc < dr ? dc : dr) !== 1 ? 1 : 0;
      }
    }
  };

  const writeFinderPatterns = (mat, mask, size) => {
    const edge = size - 7;
    setPattern(mat, size, 0, 0, 7);
    setPattern(mat, size, edge, 0, 7);
    setPattern(mat, size, 0, edge, 7);
    setSquare(mask, size, 0, 0, 8);
    setSquare(mask, size, edge - 1, 0, 8);
    setSquare(mask, size, 0, edge - 1, 8);
  };

  const writeAlignmentPatterns = (mat, mask, size, ver) => {
    const pts = ALIGN[ver];
    for (let i = 0; i < pts.length; i++) {
      const r = pts[i];
      for (let j = 0; j < pts.length; j++) {
        if ((i || j % (pts.length - 1)) && (j || i % (pts.length - 1))) {
          const c = pts[j];
          setPattern(mat, size, r, c, 5);
          setSquare(mask, size, r, c, 5);
        }
      }
    }
  };

  const writeTimingPatterns = (mat, mask, size) => {
    const end = size - 7;
    for (let i = 8; i < end; i++) {
      const vIdx = i * size + 6;
      if (!mask[vIdx]) { mask[vIdx] = 1; mat[vIdx] = (i + 1) % 2; }
      const hIdx = 6 * size + i;
      if (!mask[hIdx]) { mask[hIdx] = 1; mat[hIdx] = (i + 1) % 2; }
    }
  };

  const reserveFormatInfo = (mask, size) => {
    const edge = size - 8;
    mask[8 * size + 8] = 1;
    for (let i = 0; i < 8; i++) {
      mask[i * size + 8] = 1;
      mask[8 * size + i] = 1;
      mask[(edge + i) * size + 8] = 1;
      mask[8 * size + edge + i] = 1;
    }
  };

  const reserveVersionInfo = (mask, size, ver) => {
    if (ver >= 7) {
      const edge = size - 11;
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          mask[(edge + j) * size + i] = 1;
          mask[i * size + edge + j] = 1;
        }
      }
    }
  };

  const writeData = (mat, mask, size, words) => {
    let idx = 0, col = size - 1, dir = -1, bit = 7;
    while (idx < words.byteLength) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        for (let cOff = 0; cOff < 2; cOff++) {
          const x = col - cOff;
          const y = dir === -1 ? size - step - 1 : step;
          if (mask[y * size + x]) continue;
          mat[y * size + x] = (words[idx] >>> bit) & 1;
          if (bit-- === 0) {
            bit = 7;
            if (++idx >= words.byteLength) return;
          }
        }
      }
      dir = -dir;
      col -= 2;
    }
  };

  const xorMask = (mat, mask, size, pat) => {
    for (let r = 0, rowOff = 0; r < size; r++, rowOff += size) {
      for (let c = 0; c < size; c++) {
        const idx = rowOff + c;
        if (mask[idx]) continue;
        let flip = false;
        switch (pat) {
          case 0: flip = ((r + c) & 1) === 0; break;
          case 1: flip = (r & 1) === 0; break;
          case 2: flip = c % 3 === 0; break;
          case 3: flip = (r + c) % 3 === 0; break;
          case 4: flip = ((((r / 2) | 0) + ((c / 3) | 0)) & 1) === 0; break;
          case 5: flip = ((r * c) & 1) + ((r * c) % 3) === 0; break;
          case 6: flip = ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0; break;
          case 7: flip = ((((r * c) % 3) + ((r + c) & 1)) & 1) === 0; break;
        }
        if (flip) mat[idx] ^= 1;
      }
    }
  };

  const computePenalty = (mat, size) => {
    let pen = 0, dark = 0;
    for (let r = 0; r < size; r++) {
      let runH = 1, runV = 1, winH = 0, winV = 0;
      for (let c = 0; c < size; c++) {
        const h = r * size + c;
        const v = c * size + r;
        dark += mat[h];
        if (c > 0) {
          if (mat[h - 1] === mat[h]) runH++;
          else { if (runH >= 5) pen += runH - 2; runH = 1; }
          if (mat[v - size] === mat[v]) runV++;
          else { if (runV >= 5) pen += runV - 2; runV = 1; }
        }
        if (r < size - 1 && c < size - 1 && mat[h] === mat[h + 1] && mat[h] === mat[h + size] && mat[h] === mat[h + size + 1]) pen += 3;
        winH = ((winH << 1) & 2047) | mat[h];
        winV = ((winV << 1) & 2047) | mat[v];
        if (c >= 10) {
          if (winH === 1488 || winH === 93) pen += 40;
          if (winV === 1488 || winV === 93) pen += 40;
        }
      }
      if (runH >= 5) pen += runH - 2;
      if (runV >= 5) pen += runV - 2;
    }
    const pct = 100 * Math.abs(dark / mat.byteLength - 0.5);
    pen += 10 * Math.floor(pct / 5);
    return pen;
  };

  const applyBestPattern = (mat, mask, size) => {
    let bestPen = 0, bestPat = 0;
    const scratch = new Uint8Array(mat.byteLength);
    for (let pat = 0; pat <= 7; pat++) {
      scratch.set(mat);
      xorMask(scratch, mask, size, pat);
      const pen = computePenalty(scratch, size);
      if (pat === 0 || pen < bestPen) { bestPen = pen; bestPat = pat; }
    }
    xorMask(mat, mask, size, bestPat);
    return bestPat;
  };

  const encodeFormatInfo = (ec, pat) => {
    const data = ((ec << 3) | pat) << 10;
    let rem = data;
    for (let i = 0; i < 5; i++) if (rem & (1 << (14 - i))) rem ^= 1335 << (4 - i);
    return 21522 ^ (rem | data);
  };

  const writeFormatInfo = (mat, size, ec, pat) => {
    const fmt = encodeFormatInfo(ec, pat);
    let bit = 14;
    for (let i = 0; i < 6; i++) mat[8 * size + i] = (fmt >> bit--) & 1;
    mat[8 * size + 7] = (fmt >> bit--) & 1;
    mat[8 * size + 8] = (fmt >> bit--) & 1;
    mat[7 * size + 8] = (fmt >> bit--) & 1;
    for (let i = 0; i < 6; i++) mat[(5 - i) * size + 8] = (fmt >> bit--) & 1;
    bit = 14;
    for (let i = 0; i < 7; i++) mat[(size - 1 - i) * size + 8] = (fmt >> bit--) & 1;
    mat[(size - 8) * size + 8] = 1;
    for (let i = 0; i < 8; i++) mat[8 * size + size - 8 + i] = (fmt >> bit--) & 1;
  };

  const encodeVersionInfo = (ver) => {
    const data = ver << 12;
    let rem = data;
    for (let i = 0; i < 6; i++) if (rem & (1 << (17 - i))) rem ^= 7973 << (5 - i);
    return rem | data;
  };

  const writeVersionInfo = (mat, size, ver) => {
    if (ver >= 7) {
      const info = encodeVersionInfo(ver);
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          const b = (info >>> (3 * i + j)) & 1;
          mat[(size - 11 + j) * size + i] = b;
          mat[i * size + size - 11 + j] = b;
        }
      }
    }
  };

  const encoder = new TextEncoder();

  function encode(input, level) {
    const ec = typeof level === 'string' && level in EC_LEVEL ? EC_LEVEL[level] : (typeof level === 'number' ? level : EC_LEVEL.M);
    const bytes = typeof input === 'string' ? encoder.encode(input) : input;
    const ver = getBestVersion(bytes, ec);
    const segs = makeSegments(bytes, ver, ec);
    const words = encodeData(segs, ver, ec);
    const size = SIZES[ver];
    const mat = new Uint8Array(size * size);
    const mask = new Uint8Array(size * size);
    writeFinderPatterns(mat, mask, size);
    writeAlignmentPatterns(mat, mask, size, ver);
    writeTimingPatterns(mat, mask, size);
    reserveFormatInfo(mask, size);
    reserveVersionInfo(mask, size, ver);
    writeData(mat, mask, size, words);
    const pat = applyBestPattern(mat, mask, size);
    writeFormatInfo(mat, size, ec, pat);
    writeVersionInfo(mat, size, ver);
    return { size: size, modules: mat, version: ver };
  }

  function toSvgString(input, opts) {
    const o = opts || {};
    const margin = o.margin !== undefined ? o.margin : 4;
    const qr = encode(input, o.level || 'M');
    const total = qr.size + margin * 2;
    let path = '';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r * qr.size + c]) {
          path += 'M' + (c + margin) + ',' + (r + margin) + 'h1v1h-1z';
        }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges" role="img" aria-label="Cabin state sync QR code">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<path d="' + path + '" fill="#000000"/>' +
      '</svg>';
  }

  function renderToCanvas(canvas, input, opts) {
    const o = opts || {};
    const margin = o.margin !== undefined ? o.margin : 4;
    const scale = o.scale || 6;
    const qr = encode(input, o.level || 'M');
    const total = (qr.size + margin * 2) * scale;
    canvas.width = total;
    canvas.height = total;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, total, total);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r * qr.size + c]) {
          ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
        }
      }
    }
    return qr;
  }

  // ---------- Animated Fountain QR Codec (Systematic XOR + GF(2) RREF Solver) ----------
  function bytesToB64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    if (typeof btoa === 'function') {
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return Buffer.from(bytes).toString('base64url');
  }

  function b64UrlToBytes(b64) {
    if (typeof atob === 'function') {
      let std = b64.replace(/-/g, '+').replace(/_/g, '/');
      while (std.length % 4) std += '=';
      const bin = atob(std);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return Uint8Array.from(Buffer.from(b64, 'base64url'));
  }

  function fnv1a32(bytes) {
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createFountainEncoder(payloadBytes, opts) {
    const o = opts || {};
    const raw = payloadBytes instanceof Uint8Array ? payloadBytes : encoder.encode(String(payloadBytes));
    const totalLen = raw.byteLength;
    const targetBlock = o.blockSize || 95;
    // Cap K <= 30 so bitmasks fit safely inside 31-bit signed bitwise integers (covers 13+ KB / 400+ seats)
    const blockSize = Math.max(24, targetBlock, Math.ceil(totalLen / 30));
    const K = Math.max(1, Math.ceil(totalLen / blockSize));
    const hashInt = fnv1a32(raw);
    const msgId = hashInt.toString(16).padStart(8, '0');

    const blocks = new Array(K);
    for (let i = 0; i < K; i++) {
      const b = new Uint8Array(blockSize);
      const slice = raw.subarray(i * blockSize, Math.min(totalLen, (i + 1) * blockSize));
      b.set(slice);
      blocks[i] = b;
    }

    let seq = 0;
    function nextFrame() {
      const s = seq++;
      let mask = 0;
      if (K === 1) {
        mask = 1;
      } else if (s < K) {
        // Systematic initial pass: pure blocks B0..B_{K-1}
        mask = 1 << s;
      } else {
        // Endless GF(2) Random Linear Fountain droplets: with our GF(2) RREF decoder,
        // 50%-density random bitmasks solve K blocks in just ~K + 1.6 frames in any order!
        const rng = mulberry32((hashInt ^ Math.imul(s + 1, 0x9e3779b1)) >>> 0);
        while (mask === 0) {
          for (let i = 0; i < K; i++) {
            if (rng() < 0.5) mask |= (1 << i);
          }
        }
      }

      const chunk = new Uint8Array(blockSize);
      for (let i = 0; i < K; i++) {
        if ((mask & (1 << i)) !== 0) {
          const src = blocks[i];
          for (let j = 0; j < blockSize; j++) chunk[j] ^= src[j];
        }
      }

      const frame = 'CABF1:' + msgId + ':' + K + ':' + totalLen + ':' + mask.toString(36) + ':' + bytesToB64Url(chunk);
      return { frame: frame, seq: s, totalBlocks: K, mask: mask, msgId: msgId };
    }

    return { msgId: msgId, totalBlocks: K, blockSize: blockSize, totalLen: totalLen, nextFrame: nextFrame };
  }

  function createFountainDecoder() {
    let curMsgId = null;
    let K = 0, totalLen = 0, blockSize = 0, rank = 0;
    let basisMask = null, basisData = null;
    let solvedBytes = null;

    function reset() {
      curMsgId = null; K = 0; totalLen = 0; blockSize = 0; rank = 0;
      basisMask = null; basisData = null; solvedBytes = null;
    }

    function pushFrame(rawText) {
      let str = String(rawText || '').trim();
      const hashIdx = str.indexOf('#sync=');
      if (hashIdx !== -1) {
        try { str = decodeURIComponent(str.slice(hashIdx + 6)); } catch (e) {}
      }
      if (str.indexOf('CABF1:') !== 0) return { isFountain: false };

      const parts = str.split(':');
      if (parts.length !== 6) throw new Error('Malformed Fountain QR frame');
      const msgId = parts[1];
      const nextK = parseInt(parts[2], 10);
      const nextTotalLen = parseInt(parts[3], 10);
      const mask = parseInt(parts[4], 36);
      const chunk = b64UrlToBytes(parts[5]);

      if (!nextK || nextK < 1 || nextK > 30 || !mask || !chunk.byteLength) {
        throw new Error('Invalid Fountain QR parameters');
      }

      if (msgId !== curMsgId || nextK !== K || chunk.byteLength !== blockSize) {
        curMsgId = msgId;
        K = nextK;
        totalLen = nextTotalLen;
        blockSize = chunk.byteLength;
        rank = 0;
        basisMask = new Int32Array(K);
        basisData = new Array(K);
        solvedBytes = null;
      }

      if (solvedBytes) {
        return { isFountain: true, done: true, alreadyComplete: true, msgId: curMsgId, rank: K, totalBlocks: K, progress: 1, bytes: solvedBytes };
      }

      // On-the-fly GF(2) Gaussian Elimination (Reduced Row Echelon Form)
      let m = mask;
      const data = new Uint8Array(chunk);
      for (let i = 0; i < K; i++) {
        if ((m & (1 << i)) !== 0 && basisMask[i] !== 0) {
          m ^= basisMask[i];
          const b = basisData[i];
          for (let j = 0; j < blockSize; j++) data[j] ^= b[j];
        }
      }

      let useful = false;
      if (m !== 0) {
        useful = true;
        let p = 0;
        while (((m >>> p) & 1) === 0) p++;
        for (let i = 0; i < K; i++) {
          if (basisMask[i] !== 0 && (basisMask[i] & (1 << p)) !== 0) {
            basisMask[i] ^= m;
            const b = basisData[i];
            for (let j = 0; j < blockSize; j++) b[j] ^= data[j];
          }
        }
        basisMask[p] = m;
        basisData[p] = data;
        rank++;
      }

      if (rank === K) {
        const out = new Uint8Array(K * blockSize);
        for (let i = 0; i < K; i++) out.set(basisData[i], i * blockSize);
        const trimmed = out.subarray(0, totalLen);
        const checkId = fnv1a32(trimmed).toString(16).padStart(8, '0');
        if (checkId !== curMsgId) {
          reset();
          throw new Error('Fountain QR checksum mismatch — hold steady to rescan');
        }
        solvedBytes = trimmed;
        return { isFountain: true, done: true, alreadyComplete: false, useful: useful, msgId: curMsgId, rank: K, totalBlocks: K, progress: 1, bytes: solvedBytes };
      }

      return { isFountain: true, done: false, useful: useful, msgId: curMsgId, rank: rank, totalBlocks: K, progress: rank / K };
    }

    return { pushFrame: pushFrame, reset: reset };
  }

  return {
    encode: encode,
    toSvgString: toSvgString,
    renderToCanvas: renderToCanvas,
    createFountainEncoder: createFountainEncoder,
    createFountainDecoder: createFountainDecoder
  };
});
