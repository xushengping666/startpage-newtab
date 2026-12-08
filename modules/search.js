// 搜索模块：搜索前缀、联想建议、搜索历史、搜索框聚焦虚化与每日引用。
// 依赖 ctx：S（设置）、save（持久化）、toast（提示）、ENG（搜索引擎表）。
// 对外 API：doSearch(q)、hideSug()、pushHistory(q)、parsePrefix(text)；事件绑定在 init 内完成。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("search", {
    meta: { label: "搜索", description: "搜索前缀、联想、历史与聚焦引用" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast, ENG = ctx.ENG;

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

      var sugEl = document.getElementById("sug");
      var qEl = document.getElementById("q");

      /* 点历史删除/清空时保持输入框焦点，避免 blur 定时器把联想框收起 */
      if (sugEl) sugEl.addEventListener("mousedown", function (ev) {
        if (ev.target.closest(".rm, .clr")) ev.preventDefault();
      });

      /* 搜索聚焦：除搜索框与联想外全部虚化 */
      var blurEl = document.createElement("div");
      blurEl.className = "searchblur";
      (document.querySelector(".ui") || document.body).appendChild(blurEl);
      var quoteEl = document.createElement("div");
      quoteEl.className = "searchquote";
      blurEl.appendChild(quoteEl);
      var QUOTES = [
        ["生活不是等待风暴过去，而是学会在雨中跳舞。","维维安·格林"],
        ["我们都在阴沟里，但仍有人仰望星空。","奥斯卡·王尔德"],
        ["慢慢来，比较快。","木心"],
        ["未经审视的生活不值得过。","苏格拉底"],
        ["重要的不是知道得多，而是知道得真。","笛卡尔"],
        ["真正的自由，是不被情绪牵着走。","爱比克泰德"],
        ["种一棵树最好的时间是十年前，其次是现在。","谚语"],
        ["所谓自由，就是被别人讨厌。","岸见一郎"],
        ["一切伟大的行动和思想，都有一个微不足道的开始。","加缪"],
        ["愿你走出半生，归来仍是少年。","佚名"],
        ["我们唯一恐惧的，就是恐惧本身。","罗斯福"],
        ["人生如逆旅，我亦是行人。","苏轼"],
        ["长风破浪会有时，直挂云帆济沧海。","李白"],
        ["纸上得来终觉浅，绝知此事要躬行。","陆游"],
        ["博学之，审问之，慎思之，明辨之，笃行之。","《礼记》"],
        ["路漫漫其修远兮，吾将上下而求索。","屈原"],
        ["天下难事，必作于易；天下大事，必作于细。","老子"],
        ["不积跬步，无以至千里；不积小流，无以成江海。","荀子"],
        ["知之为知之，不知为不知，是知也。","孔子"],
        ["己所不欲，勿施于人。","孔子"],
        ["学而不思则罔，思而不学则殆。","孔子"],
        ["君子坦荡荡，小人长戚戚。","孔子"],
        ["天行健，君子以自强不息。","《周易》"],
        ["非淡泊无以明志，非宁静无以致远。","诸葛亮"],
        ["先天下之忧而忧，后天下之乐而乐。","范仲淹"],
        ["海纳百川，有容乃大；壁立千仞，无欲则刚。","林则徐"],
        ["横眉冷对千夫指，俯首甘为孺子牛。","鲁迅"],
        ["我以我血荐轩辕。","鲁迅"],
        ["自在飞花轻似梦，无边丝雨细如愁。","秦观"],
        ["落霞与孤鹜齐飞，秋水共长天一色。","王勃"],
        ["青山遮不住，毕竟东流去。","辛弃疾"],
        ["众里寻他千百度，蓦然回首，那人却在灯火阑珊处。","辛弃疾"],
        ["欲把西湖比西子，淡妆浓抹总相宜。","苏轼"],
        ["夜阑卧听风吹雨，铁马冰河入梦来。","陆游"],
        ["莫听穿林打叶声，何妨吟啸且徐行。","苏轼"],
        ["竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。","苏轼"],
        ["行到水穷处，坐看云起时。","王维"],
        ["心之所向，素履以往；生如逆旅，一苇以航。","《诗经》化用"],
        ["愿你成为自己的太阳，无需凭借谁的光。","佚名"],
        ["把每一天活成最后一天，也别把今天活成末日。","佚名"],
        ["与其抱怨黑暗，不如点亮一支蜡烛。","佚名"],
        ["你若盛开，清风自来。","佚名"],
        ["人生没有白走的路，每一步都算数。","佚名"],
        ["所有的坚持，终将美好。","佚名"],
        ["不必因為走得太慢而焦慮，重要的是不停下。","佚名"],
        ["把喜欢的事做到极致，便是才华。","佚名"],
        ["允许一切发生，也允许自己慢慢来。","佚名"],
        ["别急，时间会替你筛掉不重要的东西。","佚名"],
        ["愿你相对辛苦但绝对优秀。","佚名"],
        ["做你喜欢的事，就不算在工作。","巴菲特"],
        ["如果你知道自己要去哪里，全世界都会为你让路。","佚名"],
        ["勇气不是没有恐惧，而是带着恐惧继续前行。","马克·吐温"],
        ["成功的秘诀在于坚持到最后一分钟。","爱迪生"],
        ["天才是百分之一的灵感加百分之九十九的汗水。","爱迪生"],
        ["我思故我在。","笛卡尔"],
        ["人生而自由，却无往不在枷锁之中。","卢梭"],
        ["凡是过往，皆为序章。","莎士比亚"],
        ["簡洁是终极的精致。","达·芬奇"],
        ["把时间花在值得的人和事上。","佚名"],
        ["不要因为走得太远，而忘记为什么出发。","纪伯伦"]
      ];
      var QUOTE_CACHE = "spQuoteDaily2";
      function renderQuote(text, by) {
        quoteEl.innerHTML = '“' + text + '”<span class="by">— ' + by + '</span>';
      }
      function todayKey() {
        var n = new Date();
        return n.getFullYear() + "-" + (n.getMonth() + 1) + "-" + n.getDate();
      }
      function localDaily() {
        var now = new Date();
        var dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
        var q = QUOTES[((dayNum % QUOTES.length) + QUOTES.length) % QUOTES.length];
        return { t: q[0], f: q[1] };
      }
      function showQuote() {
        var key = todayKey();
        var cached = null;
        try { cached = JSON.parse(localStorage.getItem(QUOTE_CACHE) || "null"); } catch (e) {}
        if (cached && cached.k === key && cached.t) { renderQuote(cached.t, cached.f || ""); return; }

        var fallback = localDaily();
        // 按日期隔天交替：一天名言，一天诗词
        var now2 = new Date();
        var dayNum2 = Math.floor(Date.UTC(now2.getFullYear(), now2.getMonth(), now2.getDate()) / 86400000);
        var mode = ((dayNum2 % 2) + 2) % 2;      // 0 = 名言，1 = 诗词（隔天交替）
        renderQuote(fallback.t, fallback.f);      // 先给本地兜底
        if (mode === 0) {
          try { localStorage.setItem(QUOTE_CACHE, JSON.stringify({ k: key, t: fallback.t, f: fallback.f, src: "local" })); } catch (e) {}
          return;                                  // 名言日：不联网，直接用本地
        }
        fetch("https://v1.jinrishici.com/all.json", { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.content) return;
            var by = (j.author || "") + (j.origin ? "《" + j.origin + "》" : "");
            renderQuote(j.content, by || "佚名");
            try { localStorage.setItem(QUOTE_CACHE, JSON.stringify({ k: key, t: j.content, f: by })); } catch (e) {}
          })
          .catch(function () {});
      }
      function showSearchBlur() { showQuote(); blurEl.classList.add("on"); document.body.classList.add("search-on"); }
      function hideSearchBlur() { blurEl.classList.remove("on"); document.body.classList.remove("search-on"); }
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
      if (sf) sf.addEventListener("submit", function () { hideSearchBlur(); });
      var sugItems = [], selIdx = -1, sugTimer = null, jsonpN = 0;

      function hideSug() { sugEl.classList.remove("on"); sugItems = []; selIdx = -1; }

      function pushHistory(q) {
        var lim = (S.historyLimit === undefined || S.historyLimit === null) ? 12 : S.historyLimit;
        if (!lim) return;
        if (!q || q.length > 60) return;
        S.history = (S.history || []).filter(function (x) { return x !== q; });
        S.history.unshift(q);
        S.history = S.history.slice(0, lim);
        save();
      }

      function renderList(kind, list, q, skipAnim) {
        sugItems = list.slice();
        selIdx = -1;
        if (!list.length) { hideSug(); return; }
        var html = "";
        if (kind === "history") {
          html += '<div class="hd"><b>搜索历史</b><span class="clr" id="clrHis">清空</span></div>';
        } else {
          html += '<div class="hd"><b>搜索建议</b><span style="opacity:.6">' + (sugLabel || (S.engine === "baidu" ? "百度" : "必应")) + '</span></div>';
        }
        list.forEach(function (s, i) {
          var t = s.replace(/[<>&"]/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]; });
          html += '<div class="it" data-i="' + i + '"><span class="tx">' + t + '</span>' +
                  (kind === "history" ? '<span class="rm" data-rm="' + i + '">&#10005;</span>' : '') + '</div>';
        });
        sugEl.innerHTML = html;
        sugEl.classList.add("on");
        /* 删除后的重建不重播行入场动画，避免列表整体闪一下 */
        sugEl.classList.toggle("no-enter", !!skipAnim);
        var clr = document.getElementById("clrHis");
        if (clr) clr.onclick = function (ev) { ev.stopPropagation(); S.history = []; save(); hideSug(); };
        Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (el) {
          el.onclick = function (ev) {
            if (ev.target.dataset && ev.target.dataset.rm !== undefined) {
              ev.stopPropagation();
              if (el.dataset.removing) return;
              el.dataset.removing = "1";
              var i = parseInt(ev.target.dataset.rm, 10);
              var cs = getComputedStyle(el);
              var h = el.getBoundingClientRect().height;
              var pt = parseFloat(cs.paddingTop) || 0;
              var pb = parseFloat(cs.paddingBottom) || 0;
              /* 记录剩余行位置，删除后做 FLIP 上移 */
              var beforeTops = {};
              Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (row) {
                if (row === el) return;
                var tx = row.querySelector(".tx");
                if (tx) beforeTops[tx.textContent] = row.getBoundingClientRect().top;
              });
              el.style.overflow = "hidden";
              el.style.pointerEvents = "none";
              /* 单行折叠：高度/内边距收起 + 左移淡出 */
              el.animate([
                { height: h + "px", paddingTop: pt + "px", paddingBottom: pb + "px", opacity: 1, transform: "translateX(0)" },
                { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, transform: "translateX(-10px)" }
              ], { duration: 200, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
              setTimeout(function () {
                S.history.splice(i, 1); save();
                if (!S.history.length) { hideSug(); return; }
                renderList("history", S.history, "", true);
                /* 剩余行从旧位置平滑上移 */
                Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (row) {
                  var tx = row.querySelector(".tx");
                  var oldTop = tx && beforeTops[tx.textContent];
                  if (oldTop == null) return;
                  var dy = oldTop - row.getBoundingClientRect().top;
                  if (Math.abs(dy) < 1) return;
                  row.animate([
                    { transform: "translateY(" + dy + "px)" },
                    { transform: "translateY(0)" }
                  ], { duration: 180, easing: "cubic-bezier(.22,.9,.28,1)" });
                });
              }, 200);
              return;
            }
            var v = sugItems[parseInt(el.dataset.i, 10)];
            qEl.value = v;
            hideSug();
            doSearch(v);
          };
        });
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
        renderList("sug", list.slice(0, 8), q);
      }

      function tryJson(urls) {
        var i = 0;
        function step() {
          if (i >= urls.length) return Promise.reject(new Error("all-failed"));
          var u = urls[i++];
          return fetch(u, { credentials: "omit", cache: "no-store" })
            .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
            .then(function (t) { if (!t || t.length < 2) throw new Error("empty"); return t; })
            .catch(function (err) { console.warn("[联想] 失败:", u, err && err.message); return step(); });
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

        if (!isExt) {
          // 普通网页：JSONP 可用
          var url = isBaidu
            ? "https://suggestion.baidu.com/su?wd=" + encodeURIComponent(q)
            : "https://api.bing.com/qsonhs.aspx?type=cb&q=" + encodeURIComponent(q);
          jsonp(url, function (d) {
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

        tryJson(urls).then(function (txt) {
          var list = isBaidu ? parseBaiduJson(txt) : parseBing(txt);
          if (!list.length) list = parseBaiduJson(txt).length ? parseBaiduJson(txt) : parseBing(txt);
          applySug(list, q);
        }).catch(function () {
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
        if (!qEl.value.trim() && (S.history || []).length) renderList("history", S.history, "");
      });

      qEl.addEventListener("input", function () {
        clearTimeout(sugTimer);
        var raw = qEl.value.trim();
        if (!raw) {
          if ((S.history || []).length) renderList("history", S.history, ""); else hideSug();
          return;
        }
        var pf2 = parseSearchPrefix(raw);
        var engBtn = document.getElementById("engBtn");
        if (engBtn) {
          if (pf2 && pf2.engine) { engBtn.textContent = ENG[pf2.engine].n; engBtn.style.color = ""; }
          else if (pf2) { engBtn.textContent = "!" + pf2.alias + "?"; engBtn.style.color = "#ff8f8f"; }
          else if (/^[!！]/.test(raw) && S.prefix === false) { engBtn.textContent = "前缀已关"; engBtn.style.color = "#ff8f8f"; }
          else { engBtn.textContent = ENG[S.engine].n; engBtn.style.color = ""; }
        }
        var q = pf2 ? pf2.query : raw;
        if (!q) { hideSug(); return; }
        sugTimer = setTimeout(function () { fetchSuggest(q); }, 220);
      });

      qEl.addEventListener("blur", function () { setTimeout(hideSug, 160); });

      qEl.addEventListener("keydown", function (e) {
        if (!sugEl.classList.contains("on") || !sugItems.length) return;
        if (e.key === "ArrowDown") { e.preventDefault(); selIdx = Math.min(selIdx + 1, sugItems.length - 1); mark(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); selIdx = Math.max(selIdx - 1, -1); mark(); }
        else if (e.key === "Enter" && selIdx >= 0) {
          e.preventDefault();
          var v = sugItems[selIdx];
          var pfEnter = parseSearchPrefix(qEl.value);
          qEl.value = pfEnter ? ("!" + pfEnter.alias + " " + v) : v;
          hideSug();
          doSearch(qEl.value);
        }
        function mark() {
          Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (el, i) {
            el.classList.toggle("sel", i === selIdx);
          });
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
        debug: function () {
          return {
            history: (S.history || []).length,
            sugOpen: !!(sugEl && sugEl.classList.contains("on")),
            items: sugItems.length,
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
