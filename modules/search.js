// 搜索模块：搜索前缀、联想建议、搜索历史、搜索框聚焦虚化与每日引用。
// 依赖 ctx：S、save、toast、ENG、sugView（组合根注入的列表视图）、bus（事件总线）。
// 对外 API：doSearch(q)、hideSug()、pushHistory(q)、parsePrefix(text)、
//          pick(v)、removeHistory(v)、clearHistory()。
// 视图职责已拆到 modules/sug-view.js：本模块不再直接操作 #sug 的 DOM。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("search", {
    meta: { label: "搜索", description: "搜索前缀、联想、历史与聚焦引用" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast, ENG = ctx.ENG;
      var view = ctx.sugView, bus = ctx.bus;

      var PREFIX_ENG = { g: "google", gg: "google", b: "bing", bd: "baidu", z: "zhihu", tb: "taobao", gh: "github" };
      var sugLabel = null;

      function parseSearchPrefix(text) {
        if (S && S.prefix === false) return null;
        var raw = String(text || "").trim().replace(/^！/, "!");
        var m = /^!\s*([a-zＡ-Ｚａ-ｚ]{1,8})([\s\S]*)$/i.exec(raw);
        if (!m) return null;
        var letters = m[1].replace(/[Ａ-Ｚａ-ｚ]/g, function (ch) {
          return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
        }).toLowerCase();
        var rest = m[2] || "";
        // 取“最长且已知”的别名：!ghrust -> gh + rust，!grust -> g + rust
        var alias = null;
        for (var len = Math.min(letters.length, 3); len >= 1; len--) {
          var a = letters.slice(0, len);
          if (PREFIX_ENG[a]) { alias = a; break; }
        }
        if (!alias) return { alias: letters, engine: null, query: ((rest ? letters.slice(0) + rest : letters)).trim() };
        var query = (letters.slice(alias.length) + rest).trim();
        return { alias: alias, engine: PREFIX_ENG[alias], query: query };
      }

      var qEl = document.getElementById("q");

      /* 搜索聚焦：除搜索框与联想外全部虚化；一言挂在 .ui 上确保首屏加载即完整可见 */
      var uiHost = document.querySelector(".ui") || document.body;
      var blurEl = document.createElement("div");
      blurEl.className = "searchblur";
      uiHost.appendChild(blurEl);
      var quoteEl = document.createElement("div");
      quoteEl.className = "searchquote";
      uiHost.appendChild(quoteEl);
      var QUOTES = [
        ["人生如逆旅，我亦是行人。", "苏轼《临江仙》"],
        ["莫听穿林打叶声，何妨吟啸且徐行。", "苏轼《定风波》"],
        ["竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。", "苏轼《定风波》"],
        ["休对故人思故国，且将新火试新茶。诗酒趁年华。", "苏轼《望江南》"],
        ["行到水穷处，坐看云起时。", "王维《终南别业》"],
        ["明月松间照，清泉石上流。", "王维《山居秋暝》"],
        ["长风破浪会有时，直挂云帆济沧海。", "李白《行路难》"],
        ["落霞与孤鹜齐飞，秋水共长天一色。", "王勃《滕王阁序》"],
        ["众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。", "辛弃疾《青玉案·元夕》"],
        ["醉后不知天在水，满船清梦压星河。", "唐温如《题龙阳县青草湖》"],
        ["自在飞花轻似梦，无边丝雨细如愁。", "秦观《浣溪沙》"],
        ["纸上得来终觉浅，绝知此事要躬行。", "陆游《冬夜读书示子聿》"],
        ["疏影横斜水清浅，暗香浮动月黄昏。", "林逋《山园小梅》"],
        ["欲买桂花同载酒，终不似，少年游。", "刘过《唐多令》"],
        ["人生若只如初见，何事秋风悲画扇。", "纳兰性德《木兰花》"],
        ["结庐在人境，而无车马喧。问君何能尔？心远地自偏。", "陶渊明《饮酒》"],
        ["雾凇沆砀，天与云与山与水，上下一白。", "张岱《湖心亭看雪》"],
        ["天地有大美而不言，四时有明法而不议。", "《庄子·知北游》"],
        ["独与天地精神往来，而不敖倪于万物。", "《庄子·天下》"],
        ["致虚极，守静笃。万物并作，吾以观复。", "《道德经》"],
        ["上善若水，水善利万物而不争。", "《道德经》"],
        ["天下难事，必作于易；天下大事，必作于细。", "《道德经》"],
        ["不积跬步，无以至千里；不积小流，无以成江海。", "《荀子·劝学》"],
        ["博学之，审问之，慎思之，明辨之，笃行之。", "《礼记·中庸》"],
        ["路漫漫其修远兮，吾将上下而求索。", "屈原《离骚》"],
        ["天行健，君子以自强不息。", "《周易》"],
        ["非淡泊无以明志，非宁静无以致远。", "诸葛亮《诫子书》"],
        ["先天下之忧而忧，后天下之乐而乐。", "范仲淹《岳阳楼记》"],
        ["从前的日色变得慢，车、马、邮件都慢。", "木心《从前慢》"],
        ["所谓无底深渊，下去，也是前程万里。", "木心《素履之往》"],
        ["一定要爱着点什么，恰似草木对光阴的钟情。", "汪曾祺《人间草木》"],
        ["家人闲坐，灯火可亲。", "汪曾祺《冬天》"],
        ["如果你来访我，我不在，请和我门外的花坐一会儿。", "汪曾祺《人间草木》"],
        ["命定的局限尽可永在，不屈的挑战却不可须臾或缺。", "史铁生《我与地坛》"],
        ["宇宙以其不息的欲望将一个歌舞炼为永恒。", "史铁生《我与地坛》"],
        ["不乱于心，不困于情。不畏将来，不念过往。", "丰子恺"],
        ["世界是自己的，与他人毫无关系。", "杨绛《一百岁感言》"],
        ["读书好比串门儿——隐身的串门儿。", "杨绛《读书苦乐》"],
        ["愿中国青年都摆脱冷气，只是向上走。", "鲁迅《热风》"],
        ["无限的远方，无数的人们，都和我有关。", "鲁迅《这也是生活》"],
        ["你的职责是平整土地，而非焦虑时光。你做三四月的事，在八九月自有答案。", "余世存《时间之书》"],
        ["在隆冬，我终于知道，我身上有一个不可战胜的夏天。", "阿尔贝·加缪《重返蒂帕萨》"],
        ["一切伟大的行动和思想，都有一个微不足道的开始。", "阿尔贝·加缪《西西弗神话》"],
        ["我们都在阴沟里，但仍有人仰望星空。", "奥斯卡·王尔德《温夫人的扇子》"],
        ["凡是过往，皆为序章。", "莎士比亚《暴风雨》"],
        ["未经审视的生活不值得过。", "苏格拉底"],
        ["我思，故我在。", "笛卡尔《谈谈方法》"],
        ["简洁是终极的精致。", "达·芬奇"],
        ["人是一根能思想的苇草。", "帕斯卡尔《思想录》"],
        ["鸟要挣脱出壳。蛋就是世界。谁要诞生，就必须毁掉一个世界。", "赫尔曼·黑塞《德米安》"],
        ["参差多态，乃是幸福本源。", "伯特兰·罗素《征服幸福》"],
        ["真正发现之旅不在于寻找新风景，而在于拥有新目光。", "马塞尔·普鲁斯特《追忆似水年华》"],
        ["满地都是六便士，他却抬头看见了月亮。", "毛姆《月亮与六便士》"],
        ["一个人可以被毁灭，但不能被打败。", "海明威《老人与海》"],
        ["世界上只有一种真正的英雄主义，那就是在认清生活的真相后依然热爱生活。", "罗曼·罗兰《米开朗琪罗传》"],
        ["生如夏花之绚烂，死如秋叶之静美。", "泰戈尔《飞鸟集》"],
        ["世界以痛吻我，要我报之以歌。", "泰戈尔《飞鸟集》"],
        ["我步入丛林，因为我希望生活得有意义。", "梭罗《瓦尔登湖》"],
        ["有何胜利可言？挺住意味着一切。", "里尔克"],
        ["我一直以为天堂应该是图书馆的模样。", "博尔赫斯《关于天赐的诗》"],
        ["自由不是想做什么就做什么，而是不想做什么就可以不做什么。", "康德"],
        ["真正的自由，是不被情绪牵着走。", "爱比克泰德"],
        ["太阳每天都是新的。", "赫拉克利特"],
        ["不要因为走得太远，而忘记为什么出发。", "纪伯伦"]
      ];
      var QUOTE_CACHE = "spQuoteDaily4";
      var QUOTE_ROTATION = ["jinrishici", "hitokoto_lit", "shanbay", "hitokoto_film"];
      var quoteInFlight = "";
      function renderQuote(text, by, sub) {
        quoteEl.textContent = "";
        quoteEl.appendChild(document.createTextNode("“" + String(text || "").trim() + "”"));
        if (sub) {
          var en = document.createElement("span");
          en.className = "en";
          en.textContent = String(sub).trim();
          quoteEl.appendChild(en);
        }
        var sp = document.createElement("span");
        sp.className = "by";
        sp.textContent = "— " + (String(by || "").trim() || "佚名");
        quoteEl.appendChild(sp);
      }
      function todayKey() {
        var n = new Date();
        return n.getFullYear() + "-" + (n.getMonth() + 1) + "-" + n.getDate();
      }
      function todayDayNum() {
        var now = new Date();
        return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
      }
      function localDaily() {
        var dayNum = todayDayNum();
        var q = QUOTES[((dayNum % QUOTES.length) + QUOTES.length) % QUOTES.length];
        return { t: q[0], f: q[1], sub: "" };
      }
      function isQualityQuote(text) {
        var s = String(text || "").trim();
        if (s.length < 6 || s.length > 52) return false;
        if (/https?:\/\/|www\.|[@#]|QQ|微信|点赞|转发|关注/i.test(s)) return false;
        return true;
      }
      function fetchJsonTimeout(url, ms) {
        var ac = typeof AbortController === "function" ? new AbortController() : null;
        var timer = setTimeout(function () {
          if (ac) { try { ac.abort(); } catch (e) {} }
        }, ms || 4500);
        return fetch(url, ac ? { cache: "no-store", signal: ac.signal } : { cache: "no-store" })
          .then(function (r) {
            clearTimeout(timer);
            if (!r || !r.ok) throw new Error("http-" + (r ? r.status : 0));
            return r.json();
          })
          .catch(function (err) {
            clearTimeout(timer);
            throw err;
          });
      }
      function formatHitokotoBy(j) {
        var who = String((j && j.from_who) || "").trim();
        var from = String((j && j.from) || "").trim();
        if (who && from && who !== from) return who + "《" + from + "》";
        if (from) return "《" + from + "》";
        return who || "一言";
      }
      function fetchHitokoto(query) {
        var qs = query + "&min_length=10&max_length=36&encode=json";
        var main = "https://v1.hitokoto.cn/?" + qs;
        var mirror = "https://international.v1.hitokoto.cn/?" + qs;
        function parse(j) {
          var t = String((j && j.hitokoto) || "").trim();
          if (!isQualityQuote(t)) throw new Error("low-quality");
          var hasOrigin = !!(String((j && j.from) || "").trim() || String((j && j.from_who) || "").trim());
          if (!hasOrigin) throw new Error("no-origin");
          return { t: t, f: formatHitokotoBy(j), sub: "" };
        }
        return fetchJsonTimeout(main, 4200).then(parse).catch(function () {
          return fetchJsonTimeout(mirror, 4200).then(parse);
        });
      }
      var JINRISHICI_THEMES = ["all.json", "rensheng.json", "shanshui.json", "siji.json", "shuqing.json"];
      var QUOTE_PROVIDERS = {
        jinrishici: function () {
          var idx = ((todayDayNum() % JINRISHICI_THEMES.length) + JINRISHICI_THEMES.length) % JINRISHICI_THEMES.length;
          var url = "https://v1.jinrishici.com/" + JINRISHICI_THEMES[idx];
          return fetchJsonTimeout(url, 4200).then(function (j) {
            var t = String((j && j.content) || "").trim();
            if (!isQualityQuote(t)) throw new Error("low-quality");
            var by = String((j && j.author) || "").trim() + (j && j.origin ? "《" + String(j.origin).trim() + "》" : "");
            return { t: t, f: by || "今日诗词", sub: "" };
          });
        },
        hitokoto_lit: function () { return fetchHitokoto("c=d&c=k"); },
        hitokoto_film: function () { return fetchHitokoto("c=h"); },
        shanbay: function () {
          return fetchJsonTimeout("https://apiv3.shanbay.com/weapps/dailyquote/quote/", 4500).then(function (j) {
            var zh = String((j && j.translation) || "").trim();
            var en = String((j && j.content) || "").trim();
            var t = zh || en;
            if (!t || t.length < 6 || t.length > 72) throw new Error("low-quality");
            var sub = (zh && en && en.length <= 120) ? en : "";
            var by = String((j && j.author) || "").trim() || "扇贝每日一句";
            return { t: t, f: by, sub: sub };
          });
        }
      };
      function normalizeQuoteMode(mode) {
        if (mode === "local" || mode === "auto") return mode;
        if (QUOTE_PROVIDERS[mode]) return mode;
        if (mode === "hitokoto_acg") return "hitokoto_film";
        if (mode === "hitokoto_poem") return "jinrishici";
        return "auto";
      }
      function buildQuoteOrder(srcMode, dayNum) {
        if (srcMode === "local") return [];
        if (QUOTE_PROVIDERS[srcMode]) {
          var list = [srcMode];
          QUOTE_ROTATION.forEach(function (id) { if (id !== srcMode) list.push(id); });
          return list;
        }
        var n = QUOTE_ROTATION.length;
        var start = ((dayNum % n) + n) % n;
        var out = [];
        for (var i = 0; i < n; i++) out.push(QUOTE_ROTATION[(start + i) % n]);
        return out;
      }
      function fetchQuoteChain(order, idx) {
        if (idx >= order.length) return Promise.reject(new Error("all-failed"));
        var id = order[idx];
        var fn = QUOTE_PROVIDERS[id];
        if (!fn) return fetchQuoteChain(order, idx + 1);
        return fn().then(function (res) {
          res.src = id;
          return res;
        }).catch(function () {
          return fetchQuoteChain(order, idx + 1);
        });
      }
      function showQuote() {
        var key = todayKey();
        var srcMode = normalizeQuoteMode(S && S.quoteSource);
        var cached = null;
        try { cached = JSON.parse(localStorage.getItem(QUOTE_CACHE) || "null"); } catch (e) {}
        if (cached && cached.k === key && cached.m === srcMode && cached.t) {
          renderQuote(cached.t, cached.f || "", cached.sub || "");
          return;
        }

        var fallback = localDaily();
        renderQuote(fallback.t, fallback.f, fallback.sub);
        if (srcMode === "local") {
          try {
            localStorage.setItem(QUOTE_CACHE, JSON.stringify({ k: key, m: srcMode, t: fallback.t, f: fallback.f, sub: "", src: "local" }));
          } catch (e) {}
          return;
        }
        var reqSig = key + "|" + srcMode;
        if (quoteInFlight === reqSig) return;
        quoteInFlight = reqSig;
        var order = buildQuoteOrder(srcMode, todayDayNum());
        fetchQuoteChain(order, 0).then(function (res) {
          if (quoteInFlight === reqSig) quoteInFlight = "";
          if (!res || !res.t) return;
          if (normalizeQuoteMode(S && S.quoteSource) !== srcMode) return;
          renderQuote(res.t, res.f, res.sub);
          try {
            localStorage.setItem(QUOTE_CACHE, JSON.stringify({
              k: key, m: srcMode, t: res.t, f: res.f || "", sub: res.sub || "", src: res.src || srcMode
            }));
          } catch (e) {}
        }).catch(function () {
          if (quoteInFlight === reqSig) quoteInFlight = "";
        });
      }
      function showSearchBlur() {
        showQuote(); blurEl.classList.add("on"); document.body.classList.add("search-on");
        if (bus) bus.emit("search:focus", true);
      }
      function hideSearchBlur() {
        blurEl.classList.remove("on"); document.body.classList.remove("search-on");
        if (bus) bus.emit("search:focus", false);
      }
      showQuote();
      qEl.addEventListener("focus", showSearchBlur);
      qEl.addEventListener("blur", function () {
        setTimeout(function () {
          var a = document.activeElement;
          if (a && a.closest && a.closest(".searchwrap")) return;
          hideSearchBlur();
        }, 160);
      });
      blurEl.addEventListener("mousedown", function (ev) { ev.preventDefault(); hideSearchBlur(); qEl.blur(); });
      qEl.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { hideSearchBlur(); qEl.blur(); } });
      var sf = document.getElementById("sf");
      if (sf) {
        /* 样式一/二/三统一：点击搜索框内边距、间隙或样式三放大镜图标区域也直接聚焦输入框，且不误触失焦 */
        sf.addEventListener("mousedown", function (ev) {
          if (ev.button !== 0) return;
          if (ev.target && ev.target.closest && ev.target.closest("#engBtn, #clipBtn, button, a")) return;
          if (ev.target === qEl) return;
          ev.preventDefault();
          qEl.focus();
        });
        sf.addEventListener("submit", function () { hideSearchBlur(); });
      }
      var sugTimer = null, jsonpN = 0, pendingSuggest = null;
      function cancelSuggest() {
        clearTimeout(sugTimer);
        if (pendingSuggest) pendingSuggest.abort();
        pendingSuggest = null;
      }
      function hideSug() {
        cancelSuggest();
        if (view) view.close();
      }


      function pushHistory(q) {
        var lim = (S.historyLimit === undefined || S.historyLimit === null) ? 12 : S.historyLimit;
        if (!lim) return;
        if (!q || q.length > 60) return;
        S.history = (S.history || []).filter(function (x) { return x !== q; });
        S.history.unshift(q);
        S.history = S.history.slice(0, lim);
        save();
      }

      function jsonp(url, cb, cs) {
        var name = "__sp_cb" + (++jsonpN);
        var sc = document.createElement("script");
        var done = false;
        function cleanup() {
          if (done) return; done = true;
          try { delete window[name]; } catch (e) { window[name] = undefined; }
          if (sc.parentNode) sc.parentNode.removeChild(sc);
        }
        window[name] = function (d) { cleanup(); cb(d); };
        sc.charset = cs || "utf-8";
        sc.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "cb=" + name;
        sc.onerror = function () { cleanup(); cb(null); };
        document.body.appendChild(sc);
        setTimeout(function () { if (!done) { cleanup(); cb(null); } }, 2500);
      }

      function applySug(list, q) {
        var raw = qEl.value.trim();
        var cur = parseSearchPrefix(raw);
        var curQ = cur ? cur.query : raw;
        if (curQ !== q) return;
        sugLabel = cur ? (cur.engine ? ENG[cur.engine].n : "未知前缀 !" + cur.alias) : null;
        list = (list || []).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
        if (!list.length) { hideSug(); return; }
        if (view) view.render("sug", list.slice(0, 8), sugLabel || (S.engine === "baidu" ? "百度" : "必应"));
      }

      function tryJson(urls, signal) {
        var i = 0;
        function step() {
          if (i >= urls.length) return Promise.reject(new Error("all-failed"));
          var u = urls[i++];
          return fetch(u, { credentials: "omit", cache: "no-store", signal: signal })
            .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
            .then(function (t) { if (!t || t.length < 2) throw new Error("empty"); return t; })
            .catch(function (err) {
              if (signal.aborted) throw err;
              console.warn("[联想] 失败:", u, err && err.message);
              return step();
            });
        }
        return step();
      }

      function parseBing(txt) {
        try {
          var d = JSON.parse(txt);
          if (Array.isArray(d) && Array.isArray(d[1])) return d[1];
          if (d && d.AS && d.AS.Results) {
            var out = [];
            d.AS.Results.forEach(function (r) {
              (r.Suggests || []).forEach(function (x) { if (x && x.Txt) out.push(x.Txt); });
            });
            return out;
          }
        } catch (e) {}
        var m = /\["([\s\S]*)"\]/.exec(txt);
        return [];
      }

      function parseBaiduJson(txt) {
        try {
          var d = JSON.parse(txt);
          if (d && Array.isArray(d.g)) return d.g.map(function (x) { return x.q; }).filter(Boolean);
          if (d && Array.isArray(d.s)) return d.s;
        } catch (e) {}
        return [];
      }

      function parseBaiduGbk(txt) {
        var m = /s\s*:\s*(\[[\s\S]*?\])/.exec(txt || "");
        if (!m) return [];
        try { return JSON.parse(m[1]); } catch (e) { return []; }
      }

      function fetchSuggest(q) {
        var pfSug = parseSearchPrefix(qEl.value.trim());
        var engineNow = (pfSug && pfSug.engine) ? pfSug.engine : S.engine;
        var isBaidu = (engineNow === "baidu");
        var isExt = !!(window.chrome && chrome.runtime && chrome.runtime.id);

        var request = new AbortController();
        pendingSuggest = request;
        if (!isExt) {
          // 普通网页：JSONP 可用
          var url = isBaidu
            ? "https://suggestion.baidu.com/su?wd=" + encodeURIComponent(q)
            : "https://api.bing.com/qsonhs.aspx?type=cb&q=" + encodeURIComponent(q);
          jsonp(url, function (d) {
            if (request.signal.aborted) return;
            pendingSuggest = null;
            var list = [];
            if (d) {
              if (isBaidu) { list = d.s || []; }
              else if (d.AS && d.AS.Results) {
                d.AS.Results.forEach(function (r) {
                  (r.Suggests || []).forEach(function (x) { if (x && x.Txt) list.push(x.Txt); });
                });
              }
            }
            applySug(list, q);
          }, isBaidu ? "gbk" : "utf-8");
          return;
        }

        // 扩展环境：fetch 多端点兜底
        var urls = isBaidu
          ? [
              "https://www.baidu.com/sugrec?prod=pc&wd=" + encodeURIComponent(q),
              "https://suggestion.baidu.com/su?wd=" + encodeURIComponent(q) + "&json=1",
              "https://cn.bing.com/osjson.aspx?query=" + encodeURIComponent(q)
            ]
          : [
              "https://cn.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
              "https://api.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
              "https://www.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
              "https://www.baidu.com/sugrec?prod=pc&wd=" + encodeURIComponent(q)
            ];

        tryJson(urls, request.signal).then(function (txt) {
          if (request.signal.aborted) return;
          pendingSuggest = null;
          var list = isBaidu ? parseBaiduJson(txt) : parseBing(txt);
          if (!list.length) list = isBaidu ? parseBing(txt) : parseBaiduJson(txt);
          applySug(list, q);
        }).catch(function () {
          if (request.signal.aborted) return;
          console.warn("[联想] 所有端点均失败");
          hideSug();
        });
      }

      function doSearch(q) {
        q = (q || "").trim();
        if (!q) return;
        if (/^[!！]/.test(q) && S.prefix === false && /^[!！]\s*[a-z]/i.test(q)) {
          toast("搜索前缀已关闭：设置 → 交互 → 搜索前缀");
        }
        var pf = parseSearchPrefix(q);
        if (pf) {
          if (!pf.engine) { toast("未知前缀 !" + pf.alias); q = pf.query; }
          else {
            if (!pf.query) { toast("前缀 !" + pf.alias + " 后面要加搜索词"); return; }
            pushHistory(pf.query);
            location.href = ENG[pf.engine].u + encodeURIComponent(pf.query);
            return;
          }
        }
        pushHistory(q);
        if (/^https?:\/\//i.test(q)) { location.href = q; return; }
        if (/^[\w-]+(\.[\w-]+)+([\/?#].*)?$/.test(q) && q.indexOf(" ") < 0) { location.href = "https://" + q; return; }
        location.href = ENG[S.engine].u + encodeURIComponent(q);
      }

      qEl.addEventListener("focus", function () {
        if (!qEl.value.trim() && (S.history || []).length && view) view.render("history", S.history, "");
      });

      qEl.addEventListener("input", function () {
        cancelSuggest();
        var raw = qEl.value.trim();
        if (!raw) {
          if ((S.history || []).length && view) view.render("history", S.history, ""); else hideSug();
          return;
        }
        var pf2 = parseSearchPrefix(raw);
        var engBtn = document.getElementById("engBtn");
        if (engBtn) {
          var label = ENG[S.engine].n, color = "";
          if (pf2 && pf2.engine) label = ENG[pf2.engine].n;
          else if (pf2) { label = "!" + pf2.alias + "?"; color = "#ff8f8f"; }
          else if (/^[!！]/.test(raw) && S.prefix === false) { label = "前缀已关"; color = "#ff8f8f"; }
          if (engBtn.textContent !== label) engBtn.textContent = label;
          engBtn.style.color = color;
        }
        var q = pf2 ? pf2.query : raw;
        if (!q) { hideSug(); return; }
        sugTimer = setTimeout(function () { fetchSuggest(q); }, 220);
      });

      qEl.addEventListener("blur", function () {
        cancelSuggest();
        setTimeout(function () { if (document.activeElement !== qEl) hideSug(); }, 160);
      });

      qEl.addEventListener("keydown", function (e) {
        if (!view || !view.isOpen()) return;
        if (e.key === "ArrowDown") { e.preventDefault(); view.move(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); view.move(-1); }
        else if (e.key === "Enter") {
          var v = view.selected();
          if (v == null) return;
          e.preventDefault();
          var pfEnter = parseSearchPrefix(qEl.value);
          qEl.value = pfEnter ? ("!" + pfEnter.alias + " " + v) : v;
          hideSug();
          doSearch(qEl.value);
        }
      });

      document.getElementById("sf").onsubmit = function (e) {
        e.preventDefault();
        hideSug();
        doSearch(qEl.value);
      };

      var api = {
        doSearch: doSearch,
        hideSug: hideSug,
        pushHistory: pushHistory,
        parsePrefix: parseSearchPrefix,
        /* 视图回调：选择建议、删除/清空历史 */
        pick: function (v) {
          if (v == null) return;
          qEl.value = v;
          hideSug();
          doSearch(v);
        },
        removeHistory: function (v) {
          S.history = (S.history || []).filter(function (x) { return x !== v; });
          save();
        },
        clearHistory: function () {
          S.history = [];
          save();
          hideSug();
        },
        debug: function () {
          return {
            history: (S.history || []).length,
            sugOpen: !!(view && view.isOpen()),
            items: view ? view.items().length : 0,
            engine: S.engine || "bing"
          };
        }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      var api = this.api;
      return api && api.debug ? api.debug() : null;
    }
  });
})();
