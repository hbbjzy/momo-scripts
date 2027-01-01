// 什么值得买签到 Loon 版
// 逻辑移植自 hex-ci/smzdm_script (★1652) bot.js + smzdm_checkin.js, 摩卡适配 Loon API
// 只做签到+领奖, 请求只发 *.smzdm.com, Cookie/sk 只存 Loon 本地. 未真机验证
var $prefs={valueForKey:function(k){return $persistentStore.read(k);},setValueForKey:function(v,k){return $persistentStore.write(v,k);}};
var $notify=function(t,s,b){$notification.post(t,s||"",b||"");};
var $task={fetch:function(o){return new Promise(function(resolve,reject){
 var method=(o.method||"GET").toLowerCase();
 var params={url:o.url,headers:o.headers||{}};
 if(o.body!==undefined)params.body=o.body;
 $httpClient[method](params,function(err,response,data){
  if(err){reject(new Error(String(err)));return;}
  resolve({statusCode:response.status||response.statusCode||200,headers:response.headers||{},body:data||""});
 });
});}};

var SMZDM_APP_VERSION = "11.1.98";
var SMZDM_APP_VERSION_REV = "1198";
var SMZDM_SIGN_KEY = "apr1$AwP!wRRT$gJ/q.X24poeBInlUJC";
var SMZDM_UA = "smzdm_android_V" + SMZDM_APP_VERSION + " rv:" + SMZDM_APP_VERSION_REV + " (Redmi Note 3;Android10.0;zh)smzdmapp";
var SMZDM_COOKIE_KEY = "smzdm_cookie";
var SMZDM_SK_KEY = "smzdm_sk";
var SMZDM_CK_AT_KEY = "smzdm_ck_capture_at";

// ---------- 纯 JS MD5 (QX/Loon 无 crypto) ----------
function smzdmMd5(input) {
  function rl(n, c) { return (n << c) | (n >>> (32 - c)); }
  function add(x, y) {
    var l = (x & 0xffff) + (y & 0xffff);
    var m = (x >> 16) + (y >> 16) + (l >> 16);
    return (m << 16) | (l & 0xffff);
  }
  // UTF-8 编码
  var utf8 = unescape(encodeURIComponent(input));
  var len = utf8.length;
  var words = [];
  for (var i = 0; i < len; i++) {
    words[i >> 2] = (words[i >> 2] || 0) | (utf8.charCodeAt(i) << ((i % 4) * 8));
  }
  words[len >> 2] = (words[len >> 2] || 0) | (0x80 << ((len % 4) * 8));
  var totalWords = (((len + 8) >> 6) + 1) * 16;
  for (var j = words.length; j < totalWords; j++) words[j] = words[j] || 0;
  words[totalWords - 2] = len * 8;
  words[totalWords - 1] = Math.floor(len / 0x20000000);

  var S = [7,12,17,22, 7,12,17,22, 7,12,17,22, 7,12,17,22,
           5,9,14,20, 5,9,14,20, 5,9,14,20, 5,9,14,20,
           4,11,16,23, 4,11,16,23, 4,11,16,23, 4,11,16,23,
           6,10,15,21, 6,10,15,21, 6,10,15,21, 6,10,15,21];
  var K = [];
  for (var k = 0; k < 64; k++) K[k] = Math.floor(Math.abs(Math.sin(k + 1)) * 4294967296);

  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (var chunk = 0; chunk < totalWords; chunk += 16) {
    var A = a0, B = b0, C = c0, D = d0;
    for (var t = 0; t < 64; t++) {
      var F, g;
      if (t < 16) { F = (B & C) | (~B & D); g = t; }
      else if (t < 32) { F = (D & B) | (~D & C); g = (5 * t + 1) % 16; }
      else if (t < 48) { F = B ^ C ^ D; g = (3 * t + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * t) % 16; }
      var tmp = D;
      D = C;
      C = B;
      B = add(B, rl(add(add(A, F), add(K[t], words[chunk + g] || 0)), S[t]));
      A = tmp;
    }
    a0 = add(a0, A); b0 = add(b0, B); c0 = add(c0, C); d0 = add(d0, D);
  }
  function hex(n) {
    var s = "";
    for (var i = 0; i < 4; i++) {
      var byte = (n >> (i * 8)) & 0xff;
      s += (byte < 16 ? "0" : "") + byte.toString(16);
    }
    return s;
  }
  return hex(a0) + hex(b0) + hex(c0) + hex(d0);
}

// ---------- 工具 ----------
function smzdmLog(msg) { console.log("[什么值得买签到] " + msg); }
function smzdmNotify(subtitle, body) { $notify("什么值得买签到", subtitle || "", body || ""); }
function smzdmSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function smzdmHeader(headers, name) {
  if (!headers) return "";
  var lower = name.toLowerCase();
  for (var k in headers) if (k.toLowerCase() === lower) return headers[k] || "";
  return "";
}
function smzdmRemoveTags(str) { return String(str || "").replace(/<[^<]+?>/g, ""); }
function smzdmRequestKey() {
  return String(Math.floor(Math.random() * 90000000) + 10000000) + Math.floor(Date.now() / 1000);
}

// ---------- Cookie 处理 (同原版 bot.js) ----------
function smzdmSetCookie(cookie, name, value) {
  var re = new RegExp("(^|;)\\s*" + name + "=[^;]+", "i");
  if (re.test(cookie)) return cookie.replace(re, "$1" + name + "=" + encodeURIComponent(value));
  return cookie.replace(/;?\s*$/, ";") + " " + name + "=" + encodeURIComponent(value) + ";";
}
function smzdmRemoveCookie(cookie, name) {
  return cookie.replace(new RegExp("(^|;)\\s*" + name + "=[^;]+;?", "ig"), "$1");
}
function smzdmHasCookie(cookie, name) {
  return new RegExp("(^|;)\\s*" + name + "=", "i").test(cookie);
}
function smzdmAddCookieIfAbsent(cookie, name, value) {
  if (smzdmHasCookie(cookie, name)) return cookie;
  return cookie.replace(/;?\s*$/, ";") + " " + name + "=" + (value || "") + ";";
}
function smzdmAndroidCookie(cookie) {
  var c = cookie.trim().replace("iphone", "android").replace("iPhone", "Android");
  c = smzdmSetCookie(c, "v", SMZDM_APP_VERSION);
  c = smzdmSetCookie(c, "device_smzdm_version_code", SMZDM_APP_VERSION_REV);
  c = smzdmSetCookie(c, "device_system_version", "10.0");
  c = smzdmSetCookie(c, "apk_partner_name", "smzdm_download");
  c = smzdmSetCookie(c, "partner_name", "smzdm_download");
  c = smzdmSetCookie(c, "device_smzdm", "android");
  c = smzdmSetCookie(c, "f", "android");
  c = smzdmSetCookie(c, "basic_v", "0");
  c = smzdmAddCookieIfAbsent(c, "device_type", "");
  ["smzdm_version", "device_smzdm_version", "device_name"].forEach(function (name) {
    c = smzdmRemoveCookie(c, name);
  });
  return c;
}

// ---------- 签名与请求 (同原版 signFormData/requestApi) ----------
var smzdmServerTime = 0;
async function smzdmGetServerTime() {
  if (smzdmServerTime) return smzdmServerTime;
  try {
    var res = await $task.fetch({ url: "https://app-api.smzdm.com/get_server_time", method: "GET" });
    var date = new Date(smzdmHeader(res.headers, "date")).getTime();
    if (date) smzdmServerTime = date;
  } catch (e) {
    smzdmLog("获取服务器时间失败, 使用本地时间: " + e);
  }
  return smzdmServerTime || Date.now();
}

async function smzdmSignFormData(data) {
  var newData = {
    weixin: 1,
    basic_v: 0,
    f: "android",
    v: SMZDM_APP_VERSION,
    time: String(Math.round((await smzdmGetServerTime()) / 1000)) + "000",
    zhuanzai_ab: ""
  };
  Object.keys(data || {}).forEach(function (k) { newData[k] = data[k]; });
  var keys = Object.keys(newData).filter(function (k) { return newData[k] !== ""; }).sort();
  var signData = keys.map(function (k) { return k + "=" + newData[k]; }).join("&");
  newData.sign = smzdmMd5(signData.replace(/ /g, "") + "&key=" + SMZDM_SIGN_KEY).toUpperCase();
  return newData;
}

async function smzdmRequestApi(url, cookie, data) {
  var signed = await smzdmSignFormData(data || {});
  var body = Object.keys(signed).map(function (k) {
    return encodeURIComponent(k) + "=" + encodeURIComponent(signed[k]);
  }).join("&");
  try {
    var res = await $task.fetch({
      url: url,
      method: "POST",
      headers: {
        "Accept-Encoding": "gzip",
        "request_key": smzdmRequestKey(),
        "User-Agent": SMZDM_UA,
        "Content-Type": "application/x-www-form-urlencoded",
        "Cookie": cookie
      },
      body: body
    });
    var parsed = {};
    try { parsed = JSON.parse(res.body || "{}"); } catch (e) { parsed = {}; }
    return { isSuccess: parsed.error_code == "0", data: parsed, response: res.body || "" };
  } catch (e) {
    return { isSuccess: false, data: {}, response: String(e) };
  }
}

// ---------- 签到流程 (同原版 smzdm_checkin.js run) ----------
async function smzdmGetCheckinCard(cookie) {
  var r = await smzdmRequestApi("https://user-api.smzdm.com/checkin/show_view_v2", cookie, {});
  if (r.isSuccess) return r.data.data;
  smzdmLog("查询签到卡片失败! " + r.response);
  return false;
}

function smzdmIsContinueCheckin(card) {
  if (!card || !card.rows) return false;
  var found = null;
  for (var i = 0; i < card.rows.length; i++) {
    if (card.rows[i].cell_data && card.rows[i].cell_data.checkin_continue) { found = card.rows[i]; break; }
  }
  return !!(found && found.cell_data.checkin_continue.continue_checkin_reward_show);
}

async function smzdmTask() {
  var rawCookie = $prefs.valueForKey(SMZDM_COOKIE_KEY);
  if (!rawCookie) {
    smzdmNotify("未获取 Cookie", "请打开什么值得买 App 签到页手动签到一次抓 Cookie+sk");
    return;
  }
  var cookie = smzdmAndroidCookie(rawCookie);
  var tokenMatch = cookie.match(/sess=(.*?);/);
  var token = tokenMatch ? tokenMatch[1] : "";
  var sk = $prefs.valueForKey(SMZDM_SK_KEY) || "1";
  if (sk === "1") smzdmLog("未抓到 sk, 使用 sk=1, 签到可能失败; 请在 App 里手动签到一次抓 sk");

  var msgs = [];

  // 客户端先渲染签到卡片
  await smzdmGetCheckinCard(cookie);

  // 签到
  var checkin = await smzdmRequestApi("https://user-api.smzdm.com/checkin", cookie, {
    touchstone_event: "",
    sk: sk,
    token: token,
    captcha: ""
  });
  if (checkin.isSuccess && checkin.data.data) {
    var d = checkin.data.data;
    var msg = "⭐签到成功" + d.daily_num + "天\n🏅金币: " + d.cgold +
      "\n🏅碎银: " + d.pre_re_silver + "\n🏅补签卡: " + d.cards;
    await smzdmSleep(3000);
    var vip = await smzdmRequestApi("https://user-api.smzdm.com/vip", cookie, {
      token: token,
      create_center_view: ""
    });
    if (vip.isSuccess && vip.data.data && vip.data.data.vip) {
      var v = vip.data.data.vip;
      msg += "\n🏅经验: " + v.exp_current + "\n🏅值会员等级: " + v.exp_level +
        "\n🏅值会员经验: " + v.exp_current_level + "\n🏅值会员有效期至: " + v.exp_level_expire;
    }
    msgs.push(msg);
  } else {
    smzdmLog("签到失败! " + checkin.response);
    msgs.push("签到失败! " + smzdmRemoveTags((checkin.data && checkin.data.error_msg) || "").slice(0, 80));
  }

  // 全部奖励
  var all = await smzdmRequestApi("https://user-api.smzdm.com/checkin/all_reward", cookie, {});
  if (all.isSuccess && all.data.data && all.data.data.normal_reward) {
    var normal = all.data.data.normal_reward;
    var msg1 = (normal.reward_add && normal.reward_add.title)
      ? normal.reward_add.title + ": " + normal.reward_add.content
      : smzdmRemoveTags(normal.gift && normal.gift.content);
    var msg2 = (normal.gift && normal.gift.title)
      ? normal.gift.title + ": " + normal.gift.content_str
      : (normal.gift && normal.gift.sub_content);
    var rewardMsg = [msg1, msg2].filter(function (t) { return t; }).join("\n");
    if (rewardMsg) msgs.push(rewardMsg);
  } else if (all.data.error_code != "4") {
    smzdmLog("查询奖励失败! " + all.response);
  }

  // 连签额外奖励
  var isContinue = smzdmIsContinueCheckin(await smzdmGetCheckinCard(cookie));
  if (!isContinue) {
    msgs.push("今天没有额外奖励");
  } else {
    await smzdmSleep(3000);
    var extra = await smzdmRequestApi("https://user-api.smzdm.com/checkin/extra_reward", cookie, {});
    if (extra.isSuccess && extra.data.data) {
      msgs.push(extra.data.data.title + ": " + smzdmRemoveTags(extra.data.data.gift && extra.data.data.gift.content));
    } else {
      smzdmLog("领取额外奖励失败! " + extra.response);
    }
  }

  var summary = msgs.join("\n\n");
  smzdmLog(summary);
  smzdmNotify(checkin.isSuccess ? "签到成功" : "签到失败", summary);
}

// ---------- MITM 抓 Cookie + sk ----------
function smzdmCapture() {
  var url = ($request && $request.url) || "";
  var cookie = smzdmHeader($request.headers, "cookie");
  var changed = [];
  if (cookie && /sess=/.test(cookie)) {
    if ($prefs.valueForKey(SMZDM_COOKIE_KEY) !== cookie) {
      $prefs.setValueForKey(cookie, SMZDM_COOKIE_KEY);
      changed.push("Cookie");
    }
  }
  // 签到请求体里带 sk (设备参数), 一并抓下供 cron 使用
  if (/\/checkin(\?|$)/.test(url) && $request.body) {
    var m = /(?:^|&)sk=([^&]*)/.exec($request.body);
    if (m && m[1]) {
      var sk = decodeURIComponent(m[1]);
      if ($prefs.valueForKey(SMZDM_SK_KEY) !== sk) {
        $prefs.setValueForKey(sk, SMZDM_SK_KEY);
        changed.push("sk");
      }
    }
  }
  // 静默刷新: 7 天内抓过就不弹窗, 只在首次/久未打开时提示
  var now = Date.now();
  var last = Number($prefs.valueForKey(SMZDM_CK_AT_KEY) || 0);
  if (cookie && /sess=/.test(cookie)) $prefs.setValueForKey(String(now), SMZDM_CK_AT_KEY);
  if (changed.length && (!last || now - last >= 7 * 24 * 3600 * 1000)) {
    smzdmNotify(changed.join("+") + " 已获取", "之后每天 08:10 自动签到");
  }
}

if (typeof $request !== "undefined" && $request) {
  try { smzdmCapture(); } catch (e) { smzdmLog("抓取失败: " + e); }
  $done({});
} else {
  smzdmTask().catch(function (err) {
    smzdmLog("任务失败: " + err);
    smzdmNotify("签到失败", String(err).slice(0, 160));
  }).then(function () { $done(); }, function () { $done(); });
}
