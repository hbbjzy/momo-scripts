//2026/12/23
/*
@Name：中国移动签到
@Author：TG@ZenMoFiShi
@Version：1.0.1
[rewrite_local]
^https:\/\/wx\.10086\.cn\/qwhdhub\/api\/mark\/ url script-request-header https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1
^https:\/\/wx\.10086\.cn\/qwhdhub\/qwhdmark\/ url script-response-header https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1
^https:\/\/wx\.10086\.cn\/qwhdsso\/appTokenLogin url script-request-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1
^https:\/\/wx\.10086\.cn\/qwhdsso\/appTokenLogin url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1
^https:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/LN\/.+autoLogin url script-request-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1
^https:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/LN\/.+autoLogin url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1

[task_local]
5 8 * * * https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.1, tag=中国移动签到, enabled=true

[MITM]
hostname = wx.10086.cn, client.app.coc.10086.cn
*/

function cmHex(s) {
  var o = new Uint8Array(s.length / 2);
  for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
  return o;
}

var CM_AES = (function () {
  var S = new Uint8Array(256), I = new Uint8Array(256), d = new Uint8Array(256);
  var i, x = 0, xi = 0;
  for (i = 0; i < 256; i++) d[i] = i < 128 ? i << 1 : (i << 1) ^ 0x11b;
  for (i = 0; i < 256; i++) {
    var s = xi ^ (xi << 1) ^ (xi << 2) ^ (xi << 3) ^ (xi << 4);
    s = (s >>> 8) ^ (s & 255) ^ 0x63;
    S[x] = s;
    I[s] = x;
    var x2 = d[x], x4 = d[x2], x8 = d[x4];
    if (!x) { x = xi = 1; } else { x = x2 ^ d[d[d[x8 ^ x2]]]; xi ^= d[d[xi]]; }
  }
  var T = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  var U = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (i = 0; i < 256; i++) {
    var a = S[i], a2 = d[a], a3 = a2 ^ a;
    var t = ((a2 << 24) | (a << 16) | (a << 8) | a3) >>> 0;
    T[0][i] = t; T[1][i] = ((t >>> 8) | (t << 24)) >>> 0; T[2][i] = ((t >>> 16) | (t << 16)) >>> 0; T[3][i] = ((t >>> 24) | (t << 8)) >>> 0;
    var b = I[i], b2 = d[b], b4 = d[b2], b8 = d[b4];
    var m9 = b8 ^ b, mb = b8 ^ b2 ^ b, md = b8 ^ b4 ^ b, me = b8 ^ b4 ^ b2;
    var u = ((me << 24) | (m9 << 16) | (md << 8) | mb) >>> 0;
    U[0][i] = u; U[1][i] = ((u >>> 8) | (u << 24)) >>> 0; U[2][i] = ((u >>> 16) | (u << 16)) >>> 0; U[3][i] = ((u >>> 24) | (u << 8)) >>> 0;
  }
  function expand(k) {
    var w = new Uint32Array(44), r = 1;
    for (var n = 0; n < 4; n++) w[n] = ((k[n * 4] << 24) | (k[n * 4 + 1] << 16) | (k[n * 4 + 2] << 8) | k[n * 4 + 3]) >>> 0;
    for (n = 4; n < 44; n++) {
      var v = w[n - 1];
      if (n % 4 === 0) {
        v = ((S[(v >>> 16) & 255] << 24) | (S[(v >>> 8) & 255] << 16) | (S[v & 255] << 8) | S[v >>> 24]) ^ (r << 24);
        r = d[r] & 255;
      }
      w[n] = (w[n - 4] ^ v) >>> 0;
    }
    return w;
  }
  function invExpand(w) {
    var o = new Uint32Array(44);
    for (var r = 0; r <= 10; r++) {
      for (var c = 0; c < 4; c++) {
        var v = w[(10 - r) * 4 + c];
        o[r * 4 + c] = (r === 0 || r === 10) ? v : (U[0][S[v >>> 24]] ^ U[1][S[(v >>> 16) & 255]] ^ U[2][S[(v >>> 8) & 255]] ^ U[3][S[v & 255]]) >>> 0;
      }
    }
    return o;
  }
  function be(b, p) { return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; }
  function put(b, p, v) { b[p] = v >>> 24; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function encrypt(pt, key, iv) {
    var w = expand(key), pad = 16 - (pt.length % 16), n = pt.length + pad, out = new Uint8Array(n);
    out.set(pt);
    for (var i = pt.length; i < n; i++) out[i] = pad;
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3];
    for (var p = 0; p < n; p += 16) {
      var a = (be(out, p) ^ c0 ^ w[0]) >>> 0, b = (be(out, p + 4) ^ c1 ^ w[1]) >>> 0, c = (be(out, p + 8) ^ c2 ^ w[2]) >>> 0, e = (be(out, p + 12) ^ c3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = T0[a >>> 24] ^ T1[(b >>> 16) & 255] ^ T2[(c >>> 8) & 255] ^ T3[e & 255] ^ w[k++];
        var b1 = T0[b >>> 24] ^ T1[(c >>> 16) & 255] ^ T2[(e >>> 8) & 255] ^ T3[a & 255] ^ w[k++];
        var c1x = T0[c >>> 24] ^ T1[(e >>> 16) & 255] ^ T2[(a >>> 8) & 255] ^ T3[b & 255] ^ w[k++];
        var e1 = T0[e >>> 24] ^ T1[(a >>> 16) & 255] ^ T2[(b >>> 8) & 255] ^ T3[c & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      c0 = (((S[a >>> 24] << 24) | (S[(b >>> 16) & 255] << 16) | (S[(c >>> 8) & 255] << 8) | S[e & 255]) ^ w[k++]) >>> 0;
      c1 = (((S[b >>> 24] << 24) | (S[(c >>> 16) & 255] << 16) | (S[(e >>> 8) & 255] << 8) | S[a & 255]) ^ w[k++]) >>> 0;
      c2 = (((S[c >>> 24] << 24) | (S[(e >>> 16) & 255] << 16) | (S[(a >>> 8) & 255] << 8) | S[b & 255]) ^ w[k++]) >>> 0;
      c3 = (((S[e >>> 24] << 24) | (S[(a >>> 16) & 255] << 16) | (S[(b >>> 8) & 255] << 8) | S[c & 255]) ^ w[k++]) >>> 0;
      put(out, p, c0); put(out, p + 4, c1); put(out, p + 8, c2); put(out, p + 12, c3);
    }
    return out;
  }
  function decrypt(ct, key, iv) {
    if (!ct.length || ct.length % 16) return null;
    var w = invExpand(expand(key)), out = new Uint8Array(ct.length);
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var U0 = U[0], U1 = U[1], U2 = U[2], U3 = U[3];
    for (var p = 0; p < ct.length; p += 16) {
      var n0 = be(ct, p), n1 = be(ct, p + 4), n2 = be(ct, p + 8), n3 = be(ct, p + 12);
      var a = (n0 ^ w[0]) >>> 0, b = (n1 ^ w[1]) >>> 0, c = (n2 ^ w[2]) >>> 0, e = (n3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = U0[a >>> 24] ^ U1[(e >>> 16) & 255] ^ U2[(c >>> 8) & 255] ^ U3[b & 255] ^ w[k++];
        var b1 = U0[b >>> 24] ^ U1[(a >>> 16) & 255] ^ U2[(e >>> 8) & 255] ^ U3[c & 255] ^ w[k++];
        var c1x = U0[c >>> 24] ^ U1[(b >>> 16) & 255] ^ U2[(a >>> 8) & 255] ^ U3[e & 255] ^ w[k++];
        var e1 = U0[e >>> 24] ^ U1[(c >>> 16) & 255] ^ U2[(b >>> 8) & 255] ^ U3[a & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      var o0 = ((I[a >>> 24] << 24) | (I[(e >>> 16) & 255] << 16) | (I[(c >>> 8) & 255] << 8) | I[b & 255]) ^ w[k++];
      var o1 = ((I[b >>> 24] << 24) | (I[(a >>> 16) & 255] << 16) | (I[(e >>> 8) & 255] << 8) | I[c & 255]) ^ w[k++];
      var o2 = ((I[c >>> 24] << 24) | (I[(b >>> 16) & 255] << 16) | (I[(a >>> 8) & 255] << 8) | I[e & 255]) ^ w[k++];
      var o3 = ((I[e >>> 24] << 24) | (I[(c >>> 16) & 255] << 16) | (I[(b >>> 8) & 255] << 8) | I[a & 255]) ^ w[k++];
      put(out, p, (o0 ^ c0) >>> 0); put(out, p + 4, (o1 ^ c1) >>> 0); put(out, p + 8, (o2 ^ c2) >>> 0); put(out, p + 12, (o3 ^ c3) >>> 0);
      c0 = n0; c1 = n1; c2 = n2; c3 = n3;
    }
    var pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (var q = out.length - pad; q < out.length; q++) if (out[q] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }
  return { encrypt: encrypt, decrypt: decrypt };
})();

var CM_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function cmB64Dec(s) {
  s = s.replace(/\s+/g, "");
  if (!s.length || s.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(s)) return null;
  var map = cmB64Dec.m;
  if (!map) { map = cmB64Dec.m = new Uint8Array(256); for (var i = 0; i < 64; i++) map[CM_B64.charCodeAt(i)] = i; }
  var pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  var n = s.length / 4 * 3 - pad, o = new Uint8Array(n), p = 0;
  for (var j = 0; j < s.length; j += 4) {
    var v = (map[s.charCodeAt(j)] << 18) | (map[s.charCodeAt(j + 1)] << 12) | (map[s.charCodeAt(j + 2)] << 6) | map[s.charCodeAt(j + 3)];
    if (p < n) o[p++] = v >>> 16;
    if (p < n) o[p++] = (v >>> 8) & 255;
    if (p < n) o[p++] = v & 255;
  }
  return o;
}
function cmB64Enc(b) {
  var parts = [], cur = [], n = b.length;
  for (var i = 0; i < n; i += 3) {
    var a = b[i], c = i + 1 < n ? b[i + 1] : 0, e = i + 2 < n ? b[i + 2] : 0;
    cur.push(CM_B64.charAt(a >>> 2), CM_B64.charAt(((a & 3) << 4) | (c >>> 4)), i + 1 < n ? CM_B64.charAt(((c & 15) << 2) | (e >>> 6)) : "=", i + 2 < n ? CM_B64.charAt(e & 63) : "=");
    if (cur.length >= 8192) { parts.push(cur.join("")); cur = []; }
  }
  parts.push(cur.join(""));
  return parts.join("");
}
function cmUtf8Dec(b) {
  var parts = [], cur = [], i = 0, n = b.length;
  while (i < n) {
    var c = b[i++], u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else u = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (u > 0xffff) { u -= 0x10000; cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023)); } else cur.push(u);
    if (cur.length >= 4096) { parts.push(String.fromCharCode.apply(null, cur)); cur = []; }
  }
  parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}
function cmUtf8Enc(s) {
  var n = s.length, o = new Uint8Array(n * 3), p = 0;
  for (var i = 0; i < n; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < n) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) o[p++] = c;
    else if (c < 0x800) { o[p++] = 0xc0 | (c >> 6); o[p++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { o[p++] = 0xe0 | (c >> 12); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
    else { o[p++] = 0xf0 | (c >> 18); o[p++] = 0x80 | ((c >> 12) & 63); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
  }
  return o.subarray(0, p);
}
function cmMd5(str) {
  var b = cmUtf8Enc(str), n = b.length, words = ((n + 8) >>> 6) + 1, X = new Int32Array(words * 16), i;
  for (i = 0; i < n; i++) X[i >> 2] |= b[i] << ((i % 4) * 8);
  X[n >> 2] |= 0x80 << ((n % 4) * 8);
  X[words * 16 - 2] = n * 8;
  var K = cmMd5.K;
  if (!K) { K = cmMd5.K = new Int32Array(64); for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0; }
  var R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var A = 0x67452301, B = 0xefcdab89 | 0, C = 0x98badcfe | 0, D = 0x10325476;
  for (var o = 0; o < X.length; o += 16) {
    var a = A, c1 = B, c = C, d = D;
    for (i = 0; i < 64; i++) {
      var f, g, q = i >> 4;
      if (q === 0) { f = (c1 & c) | (~c1 & d); g = i; }
      else if (q === 1) { f = (d & c1) | (~d & c); g = (5 * i + 1) % 16; }
      else if (q === 2) { f = c1 ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (c1 | ~d); g = (7 * i) % 16; }
      var s = R[q * 4 + (i % 4)], t = (a + f + K[i] + X[o + g]) | 0, tmp = d;
      d = c; c = c1; c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0; a = tmp;
    }
    A = (A + a) | 0; B = (B + c1) | 0; C = (C + c) | 0; D = (D + d) | 0;
  }
  var out = "", arr = [A, B, C, D];
  for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = (arr[i] >>> (j * 8)) & 255; out += (v < 16 ? "0" : "") + v.toString(16); }
  return out;
}

const CMCC_STORE = "cmcc_sign_qx_v1";
const CMCC_BASE = "https://wx.10086.cn";
const CMCC_ACTIVITY = "1021122301";
const CMCC_CHANNEL = "P00000132551";
const CMCC_HUB = "qwhdhub";
const CMCC_H5_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148/wkwebview leadeon/12.5.9/CMCCIT";
const CMCC_APP_UA = "ChinaMobile/12.5.9 (iPhone; iOS 27.0.1; Scale/3.00)";
const CMCC_REQ_KEY = "tVkdaRWRY0ZkV1Vr";
const CMCC_REQ_IV = "VjFSQ1ZtVkQxRTlQ";
const CMCC_RESP_KEY = "RYV0hCV1lV25KYVJ";
const CMCC_TOK_KEY = "bAIgvwAuA4tbDr9d";
const CMCC_TOK_IV = "9791027341711819";
const CMCC_SALT = "Leadeon/SecurityOrganization";

function cmccError(err) {
    return (err && (err.message || err.error)) || String(err || "未知错误");
}

function cmccLog(text) {
    console.log("[中国移动签到] " + text);
}

function cmccMaskPhone(p) {
    var s = String(p || "").replace(/\D/g, "");
    if (s.length === 11) return s.slice(0, 3) + "****" + s.slice(7);
    return s || "";
}

function cmccStatePhone(st) {
    if (!st) return "";
    if (st.base && st.base.userCheckId) {
        var n = parseInt(String(st.base.userCheckId), 16);
        if (n && String(n).length === 11) return String(n);
    }
    if (st.phone) return String(st.phone);
    return "";
}

function cmccNotify(subtitle, body) {
    var st = cmccLoad();
    var ph = cmccMaskPhone(cmccStatePhone(st));
    var sub = (ph ? ph + " · " : "") + (subtitle || "");
    try { $notify("中国移动签到", sub, body || ""); } catch (e) {}
}

function cmccCaptureNotify(detail) {
    // 静默刷新凭证: 已有 CK 且 7 天内抓过就不弹窗, 只在首次/久未打开(疑似失效重抓)时提示
    var st = cmccLoad();
    var now = Date.now();
    var last = Number(st.ckCaptureAt || st.ckNotifyAt || 0);
    st.ckCaptureAt = now;
    if (last && now - last < 7 * 24 * 3600 * 1000) { cmccSave(st); return; }
    st.ckNotifyAt = now;
    cmccSave(st);
    cmccNotify("CK 已获取", detail || "之后会自动签到，也可先手动运行任务「中国移动签到」");
}

function cmccSleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function cmccPad(n) {
    return n < 10 ? "0" + n : String(n);
}

function cmccToday() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    return String(d.getUTCFullYear()) + cmccPad(d.getUTCMonth() + 1) + cmccPad(d.getUTCDate());
}

function cmccBytes(s) {
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
}

function cmccAesEncStr(text, keyStr, ivStr) {
    return cmB64Enc(CM_AES.encrypt(cmUtf8Enc(text), cmccBytes(keyStr), cmccBytes(ivStr)));
}

function cmccAesDecStr(body, keyStr, ivStr) {
    if (typeof body !== "string") return null;
    var ct = cmB64Dec(body);
    if (!ct || !ct.length) return null;
    var pt = CM_AES.decrypt(ct, cmccBytes(keyStr), cmccBytes(ivStr));
    if (!pt) return null;
    return cmUtf8Dec(pt);
}

function cmccUuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.floor(Math.random() * 16);
        var v = c === "x" ? r : ((r & 3) | 8);
        return v.toString(16);
    });
}

function cmccHeader(headers, name) {
    var keys = Object.keys(headers || {});
    for (var i = 0; i < keys.length; i++) {
        if (keys[i].toLowerCase() === name.toLowerCase()) {
            var v = headers[keys[i]];
            return v == null ? "" : String(v);
        }
    }
    return "";
}

function cmccCookieList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map(function (x) { return String(x || ""); });
    return String(raw).split(/,(?=\s*[A-Za-z][A-Za-z0-9_\-]*=)/);
}

function cmccCookieMap(raw) {
    var list = cmccCookieList(raw), map = {};
    for (var i = 0; i < list.length; i++) {
        var seg = String(list[i] || "").trim().split(";")[0];
        var eq = seg.indexOf("=");
        if (eq < 1) continue;
        var k = seg.slice(0, eq).trim();
        var v = seg.slice(eq + 1).trim();
        if (k) map[k] = v;
    }
    return map;
}

function cmccAppTokenFromHeaders(headers) {
    var list = cmccCookieList(cmccHeader(headers, "set-cookie"));
    for (var i = 0; i < list.length; i++) {
        var sc = String(list[i] || "").trim();
        if (/(?:^|;\s*)JSESSIONID=/.test(sc)) return sc;
    }
    return "";
}

function cmccLoad() {
    try { return JSON.parse($prefs.valueForKey(CMCC_STORE) || "{}") || {}; } catch (e) { return {}; }
}

function cmccSave(state) {
    try { $prefs.setValueForKey(JSON.stringify(state), CMCC_STORE); } catch (e) {}
}

function cmccUpdate(patch) {
    var st = cmccLoad();
    var keys = Object.keys(patch || {});
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === "base" && patch.base && st.base) st.base = Object.assign({}, st.base, patch.base);
        else st[k] = patch[k];
    }
    cmccSave(st);
    return st;
}

function cmccPickParams(text, out) {
    if (!text) return;
    var s = String(text);
    var m = /\/qwhdmark\/(\d+)/.exec(s);
    if (m && m[1]) out.activityId = m[1];
    var c = /[?&]channelId=([A-Za-z0-9]+)/.exec(s);
    if (c && c[1]) out.channelId = c[1];
}

function cmccLearnParams(url, referer) {
    var patch = {};
    function add(s) {
        if (!s) return;
        var str = String(s);
        cmccPickParams(str, patch);
        try {
            var dec = decodeURIComponent(str);
            if (dec !== str) cmccPickParams(dec, patch);
            var m = /[?&]actUrl=([^&#]+)/.exec(dec);
            if (m) {
                var au = decodeURIComponent(m[1]);
                cmccPickParams(au, patch);
                try { cmccPickParams(decodeURIComponent(au), patch); } catch (e) {}
            }
        } catch (e) {}
    }
    add(url);
    add(referer);
    if (Object.keys(patch).length) cmccUpdate(patch);
}

function cmccOnRequestHeader() {
    var url = ($request && $request.url) || "";
    var headers = ($request && $request.headers) || {};
    if (/\/qwhdhub\/api\/mark\//.test(url)) {
        var ck = cmccHeader(headers, "cookie");
        var m = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(ck);
        if (m) {
            var patch = { h5Token: m[1], h5At: Date.now(), h5Cookie: ck };
            var ref = cmccHeader(headers, "referer");
            if (/\/qwhdmark\//.test(ref)) patch.referer = ref;
            cmccUpdate(patch);
            cmccCaptureNotify("活动 CK 已获取");
        }
        cmccLearnParams(url, cmccHeader(headers, "referer"));
    }
}

function cmccOnRequestBody() {
    var url = ($request && $request.url) || "";
    var body = ($request && $request.body) || "";
    var headers = ($request && $request.headers) || {};
    if (/\/qwhdsso\/appTokenLogin/i.test(url)) {
        var obj = null;
        try { obj = JSON.parse(body); } catch (e) {}
        if (!obj) return;
        var patch = {};
        if (obj.token && /JSESSIONID=/.test(String(obj.token))) {
            patch.appToken = String(obj.token);
            patch.appTokenAt = Date.now();
        }
        if (obj.jwtToken) patch.jwt = String(obj.jwtToken);
        var base = {};
        ["provinceCode", "cityCode", "userCheckId", "carrierOperator", "appVersionCode"].forEach(function (k) {
            if (obj[k]) base[k] = String(obj[k]);
        });
        if (Object.keys(base).length) patch.base = base;
        var ua = cmccHeader(headers, "user-agent");
        if (ua) patch.h5Ua = ua;
        cmccUpdate(patch);
        cmccLearnParams(url, cmccHeader(headers, "referer"));
        if (patch.appToken || patch.base) cmccCaptureNotify("App CK 已保存，之后可自动签到");
        return;
    }
    if (/\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) {
        var plain = cmccAesDecStr(body, CMCC_REQ_KEY, CMCC_REQ_IV);
        if (!plain) return;
        var tpl = null;
        try { tpl = JSON.parse(plain); } catch (e) {}
        if (!tpl || !tpl.xk) return;
        var p = { tpl: plain, xk: String(tpl.xk), tplUrl: url, tplAt: Date.now() };
        var ua2 = cmccHeader(headers, "user-agent");
        if (ua2) p.tplUa = ua2;
        if (tpl.tel) p.phone = String(tpl.tel);
        var hadTpl = !!cmccLoad().tpl;
        cmccUpdate(p);
        if (!hadTpl) cmccCaptureNotify("自动登录模板已保存，可自动刷新 CK");
    }
}

function cmccOnResponse() {
    var headers = ($response && $response.headers) || {};
    var body = ($response && $response.body) || "";
    var map = cmccCookieMap(cmccHeader(headers, "set-cookie"));
    if (map.QWHD_SESSION_TOKEN) {
        var parts = [];
        if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
        if (map.yx) parts.push("yx=" + map.yx);
        parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
        var patch = { h5Token: map.QWHD_SESSION_TOKEN, h5At: Date.now(), h5Cookie: parts.join("; ") };
        var reqUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
        if (/\/qwhdmark\//.test(reqUrl)) patch.referer = reqUrl;
        cmccUpdate(patch);
        cmccCaptureNotify("活动 CK 已获取");
    }
    if (typeof body !== "string" || !body.length) return;
    var obj = null;
    try { obj = JSON.parse(body); } catch (e) {}
    if (obj) {
        if (obj.code === "SUCCESS" && obj.data && obj.data.jwt) {
            cmccUpdate({ jwt: String(obj.data.jwt), jwtAt: Date.now() });
            cmccCaptureNotify("登录凭证已更新");
            if (obj.data.url) {
                try { cmccLearnParams("", decodeURIComponent(obj.data.url)); } catch (e) { cmccLearnParams("", obj.data.url); }
            }
        }
        return;
    }
    if (body.length > 200000 || !/^[A-Za-z0-9+/=\s]+$/.test(body)) return;
    var dec = cmccAesDecStr(body, CMCC_RESP_KEY, CMCC_REQ_IV);
    if (!dec) return;
    var d = null;
    try { d = JSON.parse(dec); } catch (e) {}
    if (d && String(d.retCode) === "000000") {
        var at = cmccAppTokenFromHeaders(headers);
        if (at) {
            var okPatch = { appToken: at, appTokenAt: Date.now() };
            var fullCk2 = cmccCookieList(cmccHeader(headers, "set-cookie")).map(function(x){return String(x).split(";")[0].trim();}).filter(Boolean).join("; ");
            if (fullCk2) okPatch.coc3Ticket = fullCk2;
            if (d.rspBody && /^1\d{10}$/.test(String(d.rspBody.userName || ""))) okPatch.phone = String(d.rspBody.userName);
            cmccUpdate(okPatch);
            cmccCaptureNotify("App CK 已获取");
        }
    }
}

function cmccEnsureBase(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    var b = st.base || {};
    if (!b.provinceCode && tpl && tpl.prov) b.provinceCode = String(tpl.prov);
    if (!b.cityCode && tpl && tpl.city) b.cityCode = String(tpl.city);
    if (!b.userCheckId) {
        var ph = st.phone || (tpl && tpl.tel) || "";
        if (/^1\d{10}$/.test(String(ph))) b.userCheckId = parseInt(String(ph), 10).toString(16);
    }
    if (!b.appVersionCode && tpl && tpl.cv) b.appVersionCode = String(tpl.cv);
    if (!b.carrierOperator) b.carrierOperator = "002";
    if (!b.provinceCode) b.provinceCode = "571";
    if (!b.cityCode) b.cityCode = "0579";
    if (!b.appVersionCode) b.appVersionCode = "12.5.9";
    st.base = b;
    return b;
}

function cmccMintAllowed(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    if (!tpl || !st.xk) return false;
    if (st.base && st.base.userCheckId && tpl.tel) {
        var dec = String(parseInt(String(st.base.userCheckId), 16));
        if (dec !== String(tpl.tel)) return false;
    }
    return true;
}

async function cmccGetLoginPage(st, actUrlOverride) {
    var activityId = st.activityId || CMCC_ACTIVITY;
    var channelId = st.channelId || CMCC_CHANNEL;
    var actUrl = actUrlOverride || (CMCC_BASE + "/" + CMCC_HUB + "/qwhdmark/" + activityId + "?channelId=" + channelId);
    var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
    var res = await $task.fetch({
        url: loginUrl,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("登录页 HTTP " + res.statusCode);
    var html = String(res.body || "");
    var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(html);
    if (!m) m = /(\/appTokenLogin\?sid=[A-Za-z0-9]+)/.exec(html);
    if (!m) throw new Error("登录页未返回 sid");
    var p = m[1];
    if (p.charAt(0) !== "/") p = "/" + p;
    if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
    return { url: CMCC_BASE + p, actUrl: actUrl, loginUrl: loginUrl };
}

async function cmccPostLogin(st, lp, kind, value) {
    var base = cmccEnsureBase(st);
    var body = {
        jwtToken: kind === "jwt" ? value : null,
        token: kind === "jwt" ? "" : value,
        provinceCode: base.provinceCode,
        cityCode: base.cityCode,
        userCheckId: base.userCheckId,
        carrierOperator: base.carrierOperator || "002",
        appVersionCode: base.appVersionCode || "12.5.9",
        took: 60 + Math.floor(Math.random() * 300)
    };
    var res = await $task.fetch({
        url: lp.url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": lp.loginUrl,
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        },
        body: JSON.stringify(body)
    });
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("登录返回无法解析（HTTP " + res.statusCode + "）");
    return json;
}

async function cmccMint(st) {
    var now = Date.now();
    if (!cmccMintAllowed(st)) throw new Error("缺少可用的自动登录模板，请冷启动中国移动 App 一次");
    if (st.blockedUntil && Number(st.blockedUntil) > now) throw new Error("登录风控静默中，暂不自动刷新 CK");
    if (st.mintAt && now - Number(st.mintAt) < 10 * 60 * 1000) throw new Error("距上次自动刷新不足 10 分钟");
    var url = st.tplUrl || "https://client.app.coc.10086.cn/biz-orange/LN/uamrandcodelogin/autoLogin";
    var plain = String(st.tpl || "");
    var xk = String(st.xk || "");
    var ts = String(now);
    var nonce = String(10000000 + Math.floor(Math.random() * 90000000));
    var jsid = cmccUuid();
    var path = url.replace(/^https?:\/\/[^/]+/, "");
    var tok = cmB64Enc(CM_AES.encrypt(cmUtf8Enc(xk + "_" + path + "_" + ts + "_" + nonce), cmccBytes(CMCC_TOK_KEY), cmccBytes(CMCC_TOK_IV)));
    var xs = cmMd5(url + "_" + plain + "_" + CMCC_SALT);
    var sign = cmMd5(tok + "_" + ts + "_" + nonce + "_" + jsid);
    var payload = cmccAesEncStr(plain, CMCC_REQ_KEY, CMCC_REQ_IV);
    st.mintAt = now;
    cmccSave(st);
    var res = await $task.fetch({
        url: url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "xs": xs,
            "x-sign": sign,
            "x-nonce": nonce,
            "x-token": tok,
            "x-qen": "14",
            "x-time": ts,
            "Accept-Encoding": "deflate",
            "Accept-Language": "zh-Hans-CN;q=1",
            "Content-Type": "application/Json",
            "User-Agent": st.tplUa || CMCC_APP_UA,
            "Cookie": "JSESSIONID=" + jsid + "; UID=placeholder"
        },
        body: payload
    });
    var dec = cmccAesDecStr(res.body, CMCC_RESP_KEY, CMCC_REQ_IV);
    var obj = null;
    try { obj = JSON.parse(dec || ""); } catch (e) {}
    if (!obj) throw new Error("自动登录返回无法解密（HTTP " + res.statusCode + "）");
    var code = String(obj.retCode || "");
    if (code !== "000000") {
        var block = 0;
        if (code === "214100") block = 2 * 3600 * 1000;
        else if (code === "214103") block = 24 * 3600 * 1000;
        else if (code === "213245") block = 2 * 3600 * 1000;
        else if (code === "233031") block = 10 * 60 * 1000;
        else if (code === "420000") block = 2 * 3600 * 1000;
        if (block) {
            st.blockedUntil = Date.now() + block;
            st.blockedCode = code;
            cmccSave(st);
        }
        throw new Error("自动登录失败：" + code + " " + (obj.retDesc || ""));
    }
    var at = cmccAppTokenFromHeaders(res.headers);
    if (!at) throw new Error("自动登录未返回新的 App 会话");
    st.appToken = at;
    st.appTokenAt = Date.now();
    var fullCk = cmccCookieList(cmccHeader(res.headers, "set-cookie")).map(function(x){return String(x).split(";")[0].trim();}).filter(Boolean).join("; ");
    if (fullCk) st.coc3Ticket = fullCk;
    st.blockedUntil = 0;
    st.blockedCode = "";
    cmccSave(st);
    cmccLog("已自动刷新 App CK");
    return at;
}

async function cmccEstablish(st, force, actUrlOverride) {
    var now = Date.now();
    if (!actUrlOverride && !force && st.h5Cookie && st.referer && now - Number(st.h5At || 0) < 20 * 60 * 1000) {
        return { cookie: st.h5Cookie, referer: st.referer };
    }
    var lp = await cmccGetLoginPage(st, actUrlOverride);
    var resp = null;
    if (st.jwt) {
        resp = await cmccPostLogin(st, lp, "jwt", st.jwt);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp && st.appToken) {
        resp = await cmccPostLogin(st, lp, "token", st.appToken);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp) {
        var fresh = await cmccMint(st);
        resp = await cmccPostLogin(st, lp, "token", fresh);
        if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
    }
    var data = resp.data || {};
    if (!data.url) throw new Error("登录响应缺少活动页地址");
    if (data.jwt) {
        st.jwt = String(data.jwt);
        st.jwtAt = now;
    }
    var res = await $task.fetch({
        url: data.url,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 400) throw new Error("活动页 HTTP " + res.statusCode);
    var map = cmccCookieMap(cmccHeader(res.headers, "set-cookie"));
    var tokenKey = Object.keys(map).filter(function(k){return /SESSION_TOKEN$/.test(k);})[0];
    if (!tokenKey) throw new Error("活动会话未下发 SESSION_TOKEN");
    var parts = [];
    if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
    if (map.yx) parts.push("yx=" + map.yx);
    parts.push(tokenKey + "=" + map[tokenKey]);
    var cookieStr = parts.join("; ");
    if (actUrlOverride) {
        cmccSave(st);
        return { cookie: cookieStr, referer: data.url };
    }
    st.h5Cookie = cookieStr;
    st.h5Token = map[tokenKey];
    st.h5At = now;
    st.referer = data.url;
    cmccSave(st);
    cmccLog("活动 CK 已刷新");
    cmccLearnParams("", data.url);
    return { cookie: st.h5Cookie, referer: data.url };
}

async function cmccMarkApi(st, session, path, body) {
    var res = await $task.fetch({
        url: CMCC_BASE + "/" + CMCC_HUB + "/api/mark/" + path,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": session.referer,
            "login-check": "1",
            "x-requested-with": "XMLHttpRequest",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA,
            "Cookie": session.cookie
        },
        body: JSON.stringify(body || {})
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("接口 HTTP " + res.statusCode);
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("接口返回无法解析");
    var map = cmccCookieMap(cmccHeader(res.headers, "set-cookie"));
    if (map.QWHD_SESSION_TOKEN) {
        var parts = [];
        if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
        if (map.yx) parts.push("yx=" + map.yx);
        parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
        st.h5Cookie = parts.join("; ");
        st.h5Token = map.QWHD_SESSION_TOKEN;
        st.h5At = Date.now();
        cmccSave(st);
        if (session) session.cookie = st.h5Cookie;
    }
    return json;
}

function cmccStoredSession(st) {
    if (st && st.h5Cookie && st.referer) return { cookie: st.h5Cookie, referer: st.referer };
    return null;
}

function cmccSignedToday(data, today) {
    var list = data && Array.isArray(data.markstatus) ? data.markstatus : [];
    for (var i = 0; i < list.length; i++) {
        if (String(list[i].date) === today && (String(list[i].status) === "1" || String(list[i].status) === "2")) return true;
    }
    return false;
}

function cmccMarkOk(mark) {
    return !!mark && (mark.code === "SUCCESS" || mark.status === "HAVE_MARKED" || /已签/.test(String(mark.msg || "")));
}

function cmccMarkError(mark) {
    if (!mark) return "无返回";
    return ((mark.code || "") + " " + (mark.status || "") + " " + (mark.msg || "")).trim() || "无返回";
}

async function cmccSafeMark(st, session, path, body) {
    try {
        return await cmccMarkApi(st, session, path, body);
    } catch (e) {
        var msg = cmccError(e);
        return { code: /HTTP (401|403)/.test(msg) ? "__AUTH__" : "__ERR__", msg: msg };
    }
}

async function cmccTask() {
    var st = cmccLoad();
    cmccEnsureBase(st);
    if (!cmccStoredSession(st) && !st.jwt && !st.appToken && !st.tpl) {
        cmccNotify("尚未获取 CK", "请打开中国移动 App → 我的 → 签到有礼，进入签到页一次后自动获取");
        return;
    }
    var today = cmccToday();
    var lines = [];
    var session = cmccStoredSession(st);
    var refreshed = false;

    async function refresh() {
        refreshed = true;
        session = await cmccEstablish(st, true);
        return session;
    }

    async function status() {
        if (!session) await refresh();
        return await cmccSafeMark(st, session, "mark31/markstatus", {});
    }

    function accOf(d) {
        return d && d.userinfo && d.userinfo.accumulateTimes != null ? d.userinfo.accumulateTimes : "?";
    }

    var stResp = await status();
    if (stResp && stResp.code === "__ERR__") throw new Error("查询签到状态失败：" + cmccMarkError(stResp));
    if (!stResp || stResp.code !== "SUCCESS") {
        if (!refreshed) {
            cmccLog("现有 CK 失效，刷新 CK 后重试");
            await refresh();
            stResp = await status();
        }
        if (!stResp || stResp.code !== "SUCCESS") throw new Error("查询签到状态失败：" + cmccMarkError(stResp));
    }
    var data = stResp.data || {};
    var acc = accOf(data);
    if (cmccSignedToday(data, today)) {
        lines.push("今日已签到（累计 " + acc + " 天）");
    } else {
        var mark = await cmccSafeMark(st, session, "mark31/domark", { date: today });
        if (!cmccMarkOk(mark)) {
            var probe = await cmccSafeMark(st, session, "mark31/markstatus", {});
            if (probe && probe.code === "SUCCESS") {
                data = probe.data || data;
                acc = accOf(data);
                if (cmccSignedToday(data, today)) {
                    mark = { code: "SUCCESS", status: "HAVE_MARKED", msg: "已签", data: data };
                } else {
                    throw new Error("签到失败：" + cmccMarkError(mark));
                }
            } else if (!refreshed && probe && probe.code !== "__ERR__") {
                cmccLog("签到失败且 CK 失效，刷新 CK 后重试");
                await refresh();
                var chk = await cmccSafeMark(st, session, "mark31/markstatus", {});
                if (chk && chk.code === "SUCCESS") {
                    data = chk.data || data;
                    acc = accOf(data);
                }
                if (cmccSignedToday(data, today)) {
                    mark = { code: "SUCCESS", status: "HAVE_MARKED", msg: "已签", data: data };
                } else {
                    mark = await cmccSafeMark(st, session, "mark31/domark", { date: today });
                }
            } else {
                throw new Error("签到失败：" + cmccMarkError(mark));
            }
        }
        if (!cmccMarkOk(mark)) throw new Error("签到失败：" + cmccMarkError(mark));
        var again = await cmccSafeMark(st, session, "mark31/markstatus", {});
        if (again && again.code === "SUCCESS") {
            data = again.data || data;
            acc = accOf(data);
        } else if (mark && mark.data && Array.isArray(mark.data.taskAwardChance)) {
            data.taskAwardChance = mark.data.taskAwardChance;
        }
        if (mark.status === "HAVE_MARKED") {
            lines.push("今日已签到（累计 " + acc + " 天）");
        } else {
            var prize = mark.data && mark.data.markPrize && mark.data.markPrize.name ? mark.data.markPrize.name : "";
            lines.push("签到成功（累计 " + acc + " 天）" + (prize ? "，获得：" + prize : ""));
        }
    }
    var chances = Array.isArray(data.taskAwardChance) ? data.taskAwardChance : [];
    if (!chances.length) lines.push("可领奖励：无");
    for (var j = 0; j < chances.length; j++) {
        var t = chances[j] || {};
        if (!t.id) continue;
        var r = await cmccSafeMark(st, session, "mark31/taskAward/" + encodeURIComponent(String(t.id)), {});
        var pn = r && r.data && r.data.prizeName ? r.data.prizeName : "";
        if (r && r.code === "SUCCESS" && pn) lines.push("领奖：" + pn);
        else lines.push("领奖 " + t.id + "：" + ((r && (r.msg || r.status || r.code)) || "失败"));
        await cmccSleep(1200);
    }
    await cmccRunModules(st, session, lines);
    st.lastRun = new Date().toISOString();
    st.lastDate = today;
    st.lastResult = lines.join("；");
    cmccSave(st);
    cmccLog(lines.join(" | "));
    if (lines.length === 1) cmccNotify(lines[0], "");
    else cmccNotify(lines[0], lines.slice(1).join("\n"));
}


// ===== 移植模块 (mli84/cmcc-auto-checkin) =====
// 开关: 改 true/false。rate=评价满分, seckill=签到秒杀, wedSeckill=周三秒杀, 默认关。
const CMCC_MODULES = { tasks:true, games:true, wed:true, seed:true, gold:true, rate:false, rateExchange:false, seckill:false, wedSeckill:false };
function cmccRand(a,b){return a+Math.random()*(b-a);}
async function cmccWxApi(st,session,method,path,body,refererOverride){
  try{
    var opts={url:CMCC_BASE+path,method:method,headers:{"Accept":"*/*","Content-Type":"application/json;charset=UTF-8","Origin":CMCC_BASE,"Referer":refererOverride||session.referer,"login-check":"1","x-requested-with":"XMLHttpRequest","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":st.h5Ua||CMCC_H5_UA,"Cookie":session.cookie}};
    if(method!=="GET")opts.body=JSON.stringify(body||{});
    var res=await $task.fetch(opts);
    var map=cmccCookieMap(cmccHeader(res.headers,"set-cookie"));
    for(var k in map){ if(/SESSION_TOKEN$/.test(k)){ session.cookie=session.cookie.replace(new RegExp(k+"=[^;]*"),k+"="+map[k]); if(session.cookie.indexOf(k+"=")<0)session.cookie+="; "+k+"="+map[k]; } }
    try{return JSON.parse(res.body||"");}catch(e){return {code:"HTTP_"+res.statusCode,msg:"响应非 JSON"};}
  }catch(e){return {code:"NETWORK_ERROR",msg:cmccError(e)};}
}
async function cmccOpenHandshake(st,cache,jt,scan){
  try{
    if(!cache.session){
      var entry="https://wx.10086.cn/hlwyxhdhub/act-wedrecharge/1024101716?pageId=1849008675699650560&channelId=P00000093619";
      try{cache.session=await cmccEstablish(st,true,entry);}catch(e){await cmccSleep(3000);cache.session=await cmccEstablish(st,true,entry);}
    }
    async function attempt(wait){
      var info=await cmccWxApi(st,cache.session,"POST","/hlwyxhdhub/api/open/_pub/task/getOneTaskInfo",{jtToken:jt});
      var d=info.data||{}; if(!d.cToken)return false;
      if(wait)await cmccSleep((parseInt(d.scanTime||scan||0,10)||0)*1000+1000);
      var fin=await cmccWxApi(st,cache.session,"POST","/hlwyxhdhub/api/open/_pub/task/openFinish",{cToken:d.cToken});
      return fin.code==="SUCCESS";
    }
    if(await attempt(false))return true;
    return await attempt(true);
  }catch(e){cmccLog("握手失败:"+cmccError(e));return false;}
}
async function cmccRunMarkTasks(st,session){
  var tl=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/taskList",{});
  var tasks=(tl.data&&tl.data.tasks)||[];
  var ext=tasks.filter(function(t){return t.status===0&&t.taskClasifiName==="外部合作区";});
  var todo=tasks.filter(function(t){return t.status===0&&t.taskClasifiName!=="外部合作区";});
  var got=0,skipped=0,cache={};
  for(var i=0;i<tasks.length;i++){var t0=tasks[i];if(t0.status===1){var aw0=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/getTaskAward",{taskId:String(t0.taskId||"")});if(aw0.code==="SUCCESS")got++;await cmccSleep(cmccRand(200,500));}}
  for(var j=0;j<todo.length;j++){
    var t=todo[j],tid=String(t.taskId||"");if(!tid)continue;
    var ju=String(t.jumpUrl||"");
    var info=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/taskInfo",{taskId:tid});
    var d=info.data||{},ttype=String(d.taskType||""),scan=parseInt(d.scanTime||0,10)||0;
    var done=false,r=null;
    if(d.taskToken)done=await cmccOpenHandshake(st,cache,String(d.taskToken),scan);
    if(!done){
      r=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/finishTask",{taskId:tid,taskType:ttype});
      if(r.code!=="SUCCESS"&&/公众号/.test(r.msg||"")){skipped++;await cmccSleep(cmccRand(200,500));continue;}
      if(r.code!=="SUCCESS"&&/^https:\/\/wx\.10086\.cn\//.test(ju)){
        try{await $task.fetch({url:ju,method:"GET",headers:{"User-Agent":st.h5Ua||CMCC_H5_UA,"Cookie":session.cookie}});}catch(e){}
        r=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/finishTask",{taskId:tid,taskType:ttype},ju);
        if(r.code!=="SUCCESS"&&scan){await cmccSleep(Math.min(scan,15)*1000+1000);r=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/finishTask",{taskId:tid,taskType:ttype},ju);}
      }
      if(r.code!=="SUCCESS"&&/特殊处理|openFinish/.test(r.msg||"")){
        var m=/taskToken=([^&]+)/.exec(ju); if(m)done=await cmccOpenHandshake(st,cache,m[1],0);
      }
    }
    if(done||(r&&r.code==="SUCCESS")){
      var aw=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/getTaskAward",{taskId:tid});
      if(aw.code==="SUCCESS")got++;else skipped++;
    }else skipped++;
    await cmccSleep(cmccRand(200,600));
  }
  return "AI豆任务待办 "+todo.length+"，完成 "+got+"，跳过 "+skipped+"，外部合作区 "+ext.length+" 未做";
}
async function cmccDiyTasks(st,session,comp){
  var resp=await cmccWxApi(st,session,"GET","/qwhdhub/diyTask/list/"+comp);
  var tasks=Array.isArray(resp.data)?resp.data:[];
  if(!tasks.length&&resp.code!=="SUCCESS")return "代币任务清单失败:"+resp.code;
  var todo=tasks.filter(function(t){return t.taskStage==="UNDO";}),done=0;
  for(var i=0;i<todo.length;i++){
    await cmccWxApi(st,session,"POST","/qwhdhub/diyTask/finish/"+encodeURIComponent(String(todo[i].taskId)),{});
    var chk=await cmccWxApi(st,session,"GET","/qwhdhub/diyTask/list/"+comp);
    var cur=(Array.isArray(chk.data)?chk.data:[]).filter(function(x){return x.taskId===todo[i].taskId;})[0];
    if(!cur||cur.taskStage==="DONE")done++;
    await cmccSleep(cmccRand(1000,2500));
  }
  return "代币任务待办 "+todo.length+"，完成 "+done;
}
async function cmccLottery(st,session,cfg){
  var rem=await cmccWxApi(st,session,"POST","/qwhdhub/diyLottery/period/remain/"+cfg.component,{});
  if(rem.code!=="SUCCESS")return "抽奖["+cfg.label+"]余额失败:"+rem.code;
  var d=rem.data||{},wallet=Number(d[cfg.wallet]||0),n=Math.floor(wallet/cfg.cost);
  if(cfg.count&&d[cfg.count]!=null)n=Math.min(n,parseInt(d[cfg.count],10)||0);
  var head="抽奖["+cfg.label+"]余额 "+wallet+" 可抽 "+n;
  if(n<=0)return head;
  var bj=new Date(Date.now()+8*3600*1000),iso=bj.getUTCDay()===0?7:bj.getUTCDay();
  if(iso!==cfg.weekday||(cfg.hour&&bj.getUTCHours()<cfg.hour))return head+"，未到窗口不消耗";
  var out=[];
  for(var i=0;i<n;i++){
    var r=await cmccWxApi(st,session,"GET","/qwhdhub/diyLottery/lotterySafely/"+cfg.component);
    var won=r.code==="SUCCESS"&&Array.isArray(r.data)?r.data[0]:null;
    if(won)out.push(String(won.prizeName||"?"));
    else if(r.code==="SUCCESS"||r.code==="NOT_WON"){out.push("未中奖");if(cfg.stop)break;}
    else{out.push("失败 "+r.code);break;}
    await cmccSleep(cmccRand(1200,2800));
  }
  return head+"，已抽 "+out.length+": "+out.join(" / ");
}
async function cmccRunGames(st){
  var acts=[
    {name:"周六游戏中心",entry:CMCC_BASE+"/qwhdhub/diy-client/1126086939?A_C_CODE=pXMkQhEmZ7&channelId=P00000119581",sign:["POST","/qwhdhub/api/diySaturdayGame/clockIn","POST","/qwhdhub/api/diySaturdayGame/getClockInStatus"],signed:function(d){return !!d.signed||/已签到/.test(d.message||"");},comp:"50HQAg0-9YaSW4St7MDT",lottery:{component:"50HQAg0-9YaSW4St7MDT",wallet:"remainGameVal",cost:10,count:"remain",weekday:6,hour:12,label:"游戏币",stop:true}},
    {name:"追剧领福利",entry:CMCC_BASE+"/qwhdhub/diy-client/1126082530?A_C_CODE=10hep1ZhkL&channelId=P00000119581",sign:["GET","/qwhdhub/api/diyVideoDayRedesign/sign/doSign","GET","/qwhdhub/api/diyVideoDayRedesign/sign/querySignStatus"],signed:function(d){return d.todaySignFlag==="1";},comp:"4EC96l0-9btuobajC9Yu",lottery:{component:"4EC96l0-9btuobajC9Yu",wallet:"remain",cost:1,weekday:7,label:"次数",stop:false}},
    {name:"玩游戏抽话费",entry:CMCC_BASE+"/qwhdhub/diy-client/1126090514?A_C_CODE=aEvxYYAV3C&channelId=P00000119581",comp:"7M6vIq0-TFMj5T-ZGjks"}
  ],lines=[];
  for(var i=0;i<acts.length;i++){
    var a=acts[i];
    try{
      var session=await cmccEstablish(st,true,a.entry);
      if(a.sign){
        var q=await cmccWxApi(st,session,a.sign[2],a.sign[3],{});
        if(a.signed(q.data||{}))lines.push(a.name+":今日已打卡");
        else{var r=await cmccWxApi(st,session,a.sign[0],a.sign[1],{});lines.push(a.name+":打卡"+((r.code==="SUCCESS"||/已签/.test(r.msg||""))?"成功":"失败 "+(r.msg||r.code)));}
      }
      lines.push(a.name+" "+await cmccDiyTasks(st,session,a.comp));
      if(a.lottery)lines.push(a.name+" "+await cmccLottery(st,session,a.lottery));
    }catch(e){lines.push(a.name+"失败:"+cmccError(e));}
    await cmccSleep(cmccRand(1500,4000));
  }
  lines.push("追剧看视频任务未移植(v.cmcc-cs.cn 非10086域名)");
  return lines;
}
async function cmccWedApi(st,session,path,body,raw){
  var r=await cmccWxApi(st,session,"POST","/hlwyxhdhub/api/wedrecharge/"+path,body||{});
  if(raw)return r;
  if(String(r.code)!=="0")throw new Error(path+" "+r.code+" "+(r.msg||""));
  return r.data;
}
async function cmccRunWed(st){
  var entry="https://wx.10086.cn/hlwyxhdhub/act-wedrecharge/1024101716?pageId=1849008675699650560&channelId=P00000093619";
  var session=await cmccEstablish(st,true,entry);
  await cmccWedApi(st,session,"queryActivityInfo",{});
  var skip={yqyh:1,czhf:1,llym:1,dlhd:1},cache={session:session};
  var tasks=await cmccWedApi(st,session,"taskList",{});
  if(!Array.isArray(tasks))tasks=[];
  var doneN=0;
  for(var i=0;i<tasks.length;i++){
    var t=tasks[i],quota=(Number.isInteger(t.requireTimes)&&t.requireTimes>0)?Math.max(0,t.requireTimes-(t.completedTimes||0)):null;
    if(skip[t.taskId]||t.status===2||quota===0)continue;
    var ok=false;
    for(var att=0;att<3;att++){
      var fr=await cmccWedApi(st,session,"finishTask",{taskId:String(t.taskId)},true);
      if(String(fr.code)==="0"){ok=true;break;}
      if(!/160030/.test(JSON.stringify(fr)))break;
      await cmccSleep([0,3000,8000][att]||0);
    }
    if(!ok){
      try{
        var jt=await cmccWedApi(st,session,"getJtToken",{taskId:String(t.taskId)},true);
        var token=typeof jt.data==="string"?jt.data:"";
        var ju=String(t.jumpUrl||"");
        if(token&&/^https:\/\/wx\.10086\.cn\//.test(ju)){
          var target=ju+(ju.indexOf("?")>=0?"&":"?")+"jtToken="+encodeURIComponent(token);
          var tsess=await cmccEstablish(st,true,target);
          var c2={session:tsess};
          ok=await cmccOpenHandshake(st,c2,token,5);
        }
      }catch(e){}
    }
    if(!ok&&/^https:\/\/wx\.10086\.cn\//.test(String(t.jumpUrl||""))){
      try{await $task.fetch({url:t.jumpUrl,method:"GET",headers:{"User-Agent":st.h5Ua||CMCC_H5_UA,"Cookie":session.cookie}});}catch(e){}
      var fr2=await cmccWedApi(st,session,"finishTask",{taskId:String(t.taskId)},true);
      ok=String(fr2.code)==="0";
    }
    if(ok)doneN++;else await cmccSleep(cmccRand(1000,2000));
  }
  function complete(info,idx){var p=(info.pictureList||{})[String(idx)];if(!p)return false;var ks=Object.keys(p);return ks.length>0&&ks.every(function(k){return Number(p[k])>=1;});}
  var draws=0;
  for(var dnum=0;dnum<30;dnum++){
    var info=await cmccWedApi(st,session,"queryPictureActInfo",{});
    if(!(Number(info.drawTimes)>0))break;
    if(complete(info,info.activeIndex))break;
    var dr=await cmccWedApi(st,session,"drawPicture",{round:"dp"+info.activeIndex},true);
    if(String(dr.code)!=="0")break;
    draws++;await cmccSleep(cmccRand(1000,2000));
  }
  var fin=await cmccWedApi(st,session,"queryPictureActInfo",{});
  var recvMap={1:"r6",2:"r5",3:"r4"},got=[];
  for(var idx=1;idx<=3;idx++){
    if(!complete(fin,idx))continue;
    var rr=await cmccWedApi(st,session,"receiveNew",{round:recvMap[idx]},true);
    if(String(rr.code)==="0"){var ps=(rr.data&&rr.data.actPrizes)||[];got.push(ps.map(function(p){return p.prizeName||p.subTitle||"券";}).join(","));}
    else if(!/已领取/.test(rr.msg||""))got.push("拼图"+idx+"领取失败 "+rr.code);
    await cmccSleep(cmccRand(1000,2000));
  }
  return "周三充值日任务完成 "+doneN+"，抽拼图 "+draws+" 次，剩余次数 "+(fin.drawTimes||0)+(got.length?"，领取:"+got.join(";"):"");
}
async function cmccRunGold(st,session){
  var names=["5元话费券","2元话费券","1.5元话费券","1元话费券"],excluded={},got=[];
  for(var round=0;round<8;round++){
    var list=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/getExchangeList",{channel:"app"});
    if(list.code!=="SUCCESS")throw new Error("兑换清单 "+list.code);
    var data=list.data||{},bal=Number(data.currentFee||0),prizes=data.prizes||[],target=null;
    for(var ni=0;ni<names.length&&!target;ni++){
      target=prizes.filter(function(p){return p.name===names[ni]&&p.status==="WITHOUT"&&Number(p.stock)>100&&Number(p.cost)<=bal&&!excluded[p.id];})[0]||null;
    }
    if(!target)break;
    var chk=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/checkStock",{prizeId:target.id});
    if(!(Number(chk.data&&chk.data.stock)>100)){excluded[target.id]=1;continue;}
    var ex=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/task/exchange",{prizeId:target.id});
    if(ex.code==="SUCCESS")got.push(target.name);
    else{excluded[target.id]=1;if(Number(ex.data)===1)break;}
    await cmccSleep(1000);
  }
  return "AI豆兑换"+(got.length?": "+got.join(","):"无可兑");
}
async function cmccSeedApi(token,url,body){
  for(var att=0;att<2;att++){
    try{
      var headers={"Accept":"application/json, text/plain, */*","Content-Type":"application/json;charset=utf-8","Origin":"https://dev.coc.10086.cn","Referer":"https://dev.coc.10086.cn/coc3/canvas/rightsmarket-h5-canvas/online/2026dmycj?pageRecorded=true","Accept-Language":"zh-CN,zh-Hans;q=0.9","User-Agent":CMCC_H5_UA};
      if(token)headers.phone=token;
      var res=await $task.fetch({url:url,method:"POST",headers:headers,body:JSON.stringify(body||{})});
      try{return JSON.parse(res.body||"");}catch(e){return {resultCode:"HTTP_"+res.statusCode,msg:"响应非 JSON"};}
    }catch(e){if(att===0)await cmccSleep(1000);else return {resultCode:"NETWORK_ERROR",msg:cmccError(e)};}
  }
}
async function cmccRunSeed(st){
  var BASE="https://dev.coc.10086.cn/coc3/coc3-market-activity";
  var LOGIN="https://dev.coc.10086.cn/coc3/gr/login/ssoRights/userLoginV2";
  async function login(ticket){
    if(!ticket)return "";
    var r=await cmccSeedApi("",LOGIN,{ticket:ticket,ticketType:11,businessType:"RIGHTS_MARKET",wxoaType:"",m1:"",m2:"",s1:"",s2:"",from:"",jsid:ticket});
    return (r.data&&r.data.token)||"";
  }
  var token=await login(st.coc3Ticket||st.appToken);
  if(!token&&cmccMintAllowed(st)){await cmccMint(st);token=await login(st.coc3Ticket||st.appToken);}
  if(!token)throw new Error("AI豆苗换token失败");
  var probe=await cmccSeedApi(token,BASE+"/api/activity/slgCredits/queryGrowthValue",{activityId:17692});
  if(probe.resultCode===-516||/登录/.test(probe.msg||""))throw new Error("AI豆苗凭证失效");
  var before=Number((probe.data||{}).growthValue||0);
  var lines=[];
  var signInfo=await cmccSeedApi(token,BASE+"/cmpp-manage/task/getTaskSignInfo",{taskId:3115,needQyCredits:1,needLimit:0});
  var count=Number((signInfo.data||{}).accumulateCount||0),today=cmccToday();
  if(st.seedLastSignDate===today||(st.seedLastSignCount!=null&&count>Number(st.seedLastSignCount))||(st.seedLastSignCount==null&&count>0)){
    lines.push("AI豆苗今日已签/保守跳过(周期"+count+"天)");
  }else{
    var sr=await cmccSeedApi(token,BASE+"/cmpp-manage/task/accumulateSign",{taskId:3115,channelCode:"P00000011939",needLimit:0,wtAc:"P00000008211_",wtAcId:cmccUuid()});
    if(sr.resultCode===0&&Array.isArray(sr.data)&&sr.data.length){lines.push("AI豆苗签到成功");count++;}
    else if(sr.resultCode===500||sr.resultCode===502||/已签|重复/.test(sr.msg||""))lines.push("AI豆苗今日已签");
    else lines.push("AI豆苗签到失败 "+sr.resultCode);
  }
  st.seedLastSignDate=today;st.seedLastSignCount=count;cmccSave(st);
  var tl=await cmccSeedApi(token,BASE+"/cmpp-manage/task/getGrowthTaskList",{taskListId:55});
  var tasks=Array.isArray(tl.data)?tl.data:[],doneN=0;
  for(var i=0;i<tasks.length;i++){
    var t=tasks[i];if(t.isFinish!==0)continue;
    if([3,6].indexOf(t.taskType)>=0)continue;
    if([1,2,4,5].indexOf(t.taskType)<0)continue;
    var isShare=t.taskType===2,visit="2026dmycj";
    if(!isShare){var m=/\/online\/([^/?#]+)/.exec(String(t.unfinishRedirectUrl||""));if(!m)continue;visit=m[1];}
    var path=isShare?"/cmpp-manage/task/share":"/cmpp-manage/task/visit";
    var r=await cmccSeedApi(token,BASE+path,{channelCode:"P00000011939",visitUrl:visit,taskId:t.taskId});
    if(typeof r.data==="string"&&/频繁/.test(r.data)){await cmccSleep(5000);r=await cmccSeedApi(token,BASE+path,{channelCode:"P00000011939",visitUrl:visit,taskId:t.taskId});}
    if(r.resultCode===0&&(r.data===null||r.data===true))doneN++;
    await cmccSleep(cmccRand(800,1500));
  }
  var home=await cmccSeedApi(token,BASE+"/api/activity/slgCredits/getSlgCreditsHomePage",{activityId:17692});
  var bubbles=((home.data||{}).unreceivedCreditsVOList)||[],claimed=0;
  for(var b=0;b<bubbles.length;b++){
    var br=await cmccSeedApi(token,BASE+"/api/activity/slgCredits/getGrowthBubble",{activityId:17692,creditsRecordId:bubbles[b].recordId,referer:"2026dmycj",channelNo:"P00000011939"});
    if(br.resultCode===0)claimed+=Number(bubbles[b].showNum||0);
    await cmccSleep(500);
  }
  var afterR=await cmccSeedApi(token,BASE+"/api/activity/slgCredits/queryGrowthValue",{activityId:17692});
  var after=Number((afterR.data||{}).growthValue||before);
  lines.push("AI豆苗任务完成 "+doneN+"，领阳光 "+claimed+"，阳光值 "+before+"→"+after);
  return lines.join("；");
}
async function cmccRunRate(st){
  var entry="https://wx.10086.cn/qwhdhub/assess/1024071116?A_C_CODE=mbQ0p2z44K&channelId=P00000054182&yx=1182211444";
  var session=await cmccEstablish(st,true,entry);
  var ms=await cmccWxApi(st,session,"GET","/qwhdhub/assess/markStatus");
  if(ms.code!=="SUCCESS")throw new Error("评价状态 "+ms.code);
  var lines=[];
  if(ms.data&&ms.data.chance){
    var r=await cmccWxApi(st,session,"GET","/qwhdhub/assess/assess?score=10&time="+Date.now());
    lines.push(r.code==="SUCCESS"?"评价满分成功+10币":"评价失败 "+r.code);
  }else lines.push("评价本周已评");
  var acc=await cmccWxApi(st,session,"POST","/qwhdhub/account/query",{});
  var bal=acc.data?acc.data.balance:"?";
  lines.push("评价币余额 "+bal);
  if(CMCC_MODULES.rateExchange){
    var info=await cmccWxApi(st,session,"GET","/qwhdhub/activity/info");
    var prizes=(info.data&&info.data.prizes)||[];
    var target=prizes.filter(function(p){return p.name==="2元话费券";})[0]||prizes.filter(function(p){return /话费/.test(p.name||"");})[0];
    if(target&&Number(bal)>=Number(target.exchangePrice)){
      var ex=await cmccWxApi(st,session,"GET","/qwhdhub/assess/redeem?prizeId="+encodeURIComponent(target.id)+"&time="+Date.now());
      lines.push("评价兑换"+target.name+(ex.code==="SUCCESS"?"成功":"失败 "+ex.code));
    }else lines.push("评价兑换跳过(余额不足/无档位)");
  }
  return lines.join("；");
}
async function cmccRunSeckill(st,session){
  var sys=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/markSeckill/sysTime",{});
  var offset=Number(sys.data&&sys.data.sysTime||Date.now())-Date.now();
  var cfg=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/markSeckill/secConfig",{});
  var zones=(cfg.data&&cfg.data.secKillData&&cfg.data.secKillData.secKillZones)||[];
  var now=Date.now()+offset;
  var zone=zones.filter(function(z){return z.startTime<=now&&now<=z.endTime;})[0]||zones.filter(function(z){return z.startTime>now;}).sort(function(a,b){return a.startTime-b.startTime;})[0];
  if(!zone)return "秒杀无场次";
  if(zone.prize&&String(zone.prize.status)==="1")return "秒杀今日已抢到";
  if(zone.prize&&zone.prize.leaveStock===0)return "秒杀无库存";
  var waitMs=zone.startTime-(Date.now()+offset)-400;
  if(waitMs>120000)return "秒杀下一场 "+new Date(zone.startTime).toISOString()+"，距开抢太久本次退出";
  if(waitMs>0)await cmccSleep(waitMs);
  var terminal={PRIZE_NO_STOCK:1,ZONE_TODAY_COMPLETE:1,PRIZE_LIMIT_DAY:1,PRIZE_LIMIT_MONTH:1,PRIZE_RESTRIC_LIMIT:1,WORK_ORDER_RESTRIC_LIMIT:1};
  for(var i=0;i<6;i++){
    if(Date.now()+offset>zone.endTime)break;
    var r=await cmccWxApi(st,session,"POST","/qwhdhub/api/mark/markSeckill/redeem",{secId:String(zone.id),prizeId:String(zone.prize.id)});
    if(r.code==="SUCCESS")return "秒杀抢到 "+(zone.prize.name||"");
    if(terminal[r.status])return "秒杀结束 "+r.status;
    await cmccSleep(r.status==="NOT_TIME_IN"?50:350);
  }
  return "秒杀未中";
}
async function cmccRunModules(st,session,lines){
  var jobs=[];
  if(CMCC_MODULES.tasks)jobs.push(["AI豆任务",function(){return cmccRunMarkTasks(st,session);}]);
  if(CMCC_MODULES.games)jobs.push(["拓展活动",async function(){return (await cmccRunGames(st)).join("\n");}]);
  if(CMCC_MODULES.wed)jobs.push(["周三充值日",function(){return cmccRunWed(st);}]);
  if(CMCC_MODULES.seed)jobs.push(["AI豆苗",function(){return cmccRunSeed(st);}]);
  if(CMCC_MODULES.gold)jobs.push(["AI豆兑换",function(){return cmccRunGold(st,session);}]);
  if(CMCC_MODULES.rate)jobs.push(["评价有礼",function(){return cmccRunRate(st);}]);
  if(CMCC_MODULES.seckill)jobs.push(["秒杀",function(){return cmccRunSeckill(st,session);}]);
  if(CMCC_MODULES.wedSeckill)lines.push("[周三秒杀] 开关已开但长驻等待未移植，已跳过");
  for(var i=0;i<jobs.length;i++){
    try{lines.push("["+jobs[i][0]+"] "+await jobs[i][1]());}
    catch(e){lines.push("["+jobs[i][0]+"] 失败:"+cmccError(e));}
  }
}

function cmccRewrite() {
    if (typeof $response !== "undefined" && $response) {
        cmccOnResponse();
        return;
    }
    if (typeof $request !== "undefined" && $request) {
        var url = $request.url || "";
        if (/\/qwhdsso\/appTokenLogin/i.test(url) || /\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) cmccOnRequestBody();
        else if (/\/qwhdhub\/api\/mark\//.test(url)) cmccOnRequestHeader();
    }
}

if (typeof $request === "undefined" && typeof $response === "undefined") {
    cmccTask().catch(function (err) {
        var msg = cmccError(err);
        cmccLog("任务失败：" + msg);
        if (/CK|登录|会话|sid|风控|模板|App/.test(msg)) {
            cmccNotify("CK 已失效，请重新获取", msg + "\n请打开中国移动 App → 我的 → 签到有礼 进入签到页一次");
        } else {
            cmccNotify("签到失败", msg.slice(0, 160));
        }
    }).then(function () { $done(); }, function () { $done(); });
} else {
    try { cmccRewrite(); } catch (e) { cmccLog("CK 捕获失败：" + cmccError(e)); }
    $done({});
}
