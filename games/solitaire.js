(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  var SUITS = ['\u2660', '\u2665', '\u2666', '\u2663'], RANKS = [null, 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function red(c) { return c.s === 1 || c.s === 2; }
  function name(c) { return RANKS[c.r] + SUITS[c.s]; }

  NG.register('solitaire', function (root, api) {
    var wrap = el('div', 'gwrap sol'); wrap.style.position = 'absolute'; wrap.style.padding = '0'; root.appendChild(wrap);
    var lv = NG.levels(['Draw 1', 'Draw 3'], 0);
    lv.el.style.cssText = 'position:absolute;right:6px;bottom:44px;z-index:6;transform:scale(.9);transform-origin:right bottom';
    var bar = el('div', 'sbar'), uBtn = el('button', 'gbtn', 'Undo'), hBtn = el('button', 'gbtn', 'Hint'), aBtn = el('button', 'gbtn', 'Auto-finish');
    [uBtn, hBtn, aBtn].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    var board = el('div'); board.style.cssText = 'position:absolute;inset:0';
    wrap.appendChild(board); wrap.appendChild(bar); wrap.appendChild(lv.el);
    var S, sel = null, undo = [], hintSrc = null, timers = [], lastClick = { id: -1, t: 0 }, over;
    function snap() { return JSON.stringify(S); }

    function deal() {
      var deck = [], s, r, id = 0;
      for (s = 0; s < 4; s++) { for (r = 1; r <= 13; r++) { deck.push({ s: s, r: r, up: false, id: id++ }); } }
      NG.shuffle(deck);
      S = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
      for (var c = 0; c < 7; c++) { for (var i = 0; i <= c; i++) { var cd = deck.pop(); cd.up = i === c; S.tab[c].push(cd); } }
      S.stock = deck;
    }
    function canTab(card, c) {
      var col = S.tab[c];
      if (!col.length) { return card.r === 13; }
      var t = col[col.length - 1];
      return t.up && t.r === card.r + 1 && red(t) !== red(card);
    }
    function canFound(card) { return S.found[card.s].length + 1 === card.r; }
    function cardsOf(src) {
      if (src.k === 'w') { return S.waste.length ? [S.waste[S.waste.length - 1]] : []; }
      if (src.k === 'f') { var f = S.found[src.s]; return f.length ? [f[f.length - 1]] : []; }
      return S.tab[src.c].slice(src.i);
    }
    function removeSrc(src) {
      if (src.k === 'w') { S.waste.pop(); } else if (src.k === 'f') { S.found[src.s].pop(); }
      else { S.tab[src.c].splice(src.i); var col = S.tab[src.c]; if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; } }
    }
    function valid(src, dest) {
      var cs = cardsOf(src); if (!cs.length) { return false; }
      if (dest.k === 'f') { return cs.length === 1 && dest.s === cs[0].s && canFound(cs[0]) && src.k !== 'f'; }
      if (src.k === 't' && src.c === dest.c) { return false; }
      return canTab(cs[0], dest.c);
    }
    function tryMove(src, dest, quiet) {
      if (!valid(src, dest)) { return false; }
      undo.push(snap()); if (undo.length > 200) { undo.shift(); }
      var cs = cardsOf(src).slice(); removeSrc(src);
      if (dest.k === 'f') { S.found[dest.s].push(cs[0]); } else { cs.forEach(function (c) { S.tab[dest.c].push(c); }); }
      sel = null; hintSrc = null; render(); winCheck(); return true;
    }
    function draw() {
      undo.push(snap());
      if (S.stock.length) {
        var n = lv.get() ? 3 : 1;
        for (var i = 0; i < n && S.stock.length; i++) { var c = S.stock.pop(); c.up = true; S.waste.push(c); }
      } else if (S.waste.length) {
        while (S.waste.length) { var w = S.waste.pop(); w.up = false; S.stock.push(w); }
      } else { undo.pop(); return; }
      sel = null; hintSrc = null; render();
    }
    function winCheck() {
      if (S.found.every(function (f) { return f.length === 13; })) {
        over = true; api.status('<b>You won!</b> Every card is home.');
        var o = el('div', 'gover', '<div><h3>You won!</h3><p>All four suits are complete.</p></div>');
        var b = el('button', 'gbtn on', 'Play again'); b.type = 'button'; b.onclick = reset; o.firstChild.appendChild(b); root.appendChild(o);
      }
    }
    /* ---------- layout + render ---------- */
    function render() {
      var W = root.clientWidth || 340, H = root.clientHeight || 480, m = 6, g = 4;
      var cw = Math.floor((W - 2 * m - 6 * g) / 7), ch = Math.round(cw * 1.38), fs = Math.max(10, Math.round(cw * 0.34));
      var ty = m + ch + 12, availH = H - ty - 50;
      board.innerHTML = ''; board.style.setProperty('--fs', fs + 'px'); board.style.fontSize = fs + 'px';
      function X(c) { return m + c * (cw + g); }
      function slot(x, y, txt, fn) {
        var s = el('div', 'ss', txt || ''); s.style.cssText += ';left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px;height:' + ch + 'px';
        if (fn) { s.onclick = fn; } board.appendChild(s); return s;
      }
      function cardEl(c, x, y, extra, fn) {
        var d = el('div', 'sc' + (c.up ? (red(c) ? ' red' : '') : ' down') + (extra || ''));
        d.style.cssText += ';left:' + x + 'px;top:' + y + 'px;width:' + cw + 'px;height:' + ch + 'px';
        if (c.up) { d.innerHTML = '<span class="rk">' + RANKS[c.r] + '</span><span class="sm">' + SUITS[c.s] + '</span><span class="sbg">' + SUITS[c.s] + '</span>'; }
        if (fn) { d.onclick = fn; }
        board.appendChild(d); return d;
      }
      // stock + waste
      var st = slot(X(0), m, S.stock.length || S.waste.length ? '' : '\u21BA', draw);
      if (S.stock.length) { cardEl({ up: false, s: 0, r: 1 }, X(0), m, '', draw); }
      if (S.waste.length) {
        var wc = S.waste[S.waste.length - 1], show = lv.get() ? S.waste.slice(-3) : [wc];
        show.forEach(function (c, k) {
          var isTop = c === wc, isSel = sel && sel.k === 'w' && isTop, isHint = hintSrc && hintSrc.k === 'w' && isTop;
          cardEl(c, X(1) + k * Math.round(cw * 0.2) - (lv.get() ? 0 : 0), m, (isSel ? ' sel' : '') + (isHint ? ' hint' : ''), isTop ? function () { clickCard({ k: 'w' }, c); } : null);
        });
      }
      // foundations
      for (var s = 0; s < 4; s++) {
        (function (s) {
          var f = S.found[s];
          slot(X(3 + s), m, SUITS[s], function () { clickDest({ k: 'f', s: s }); });
          if (f.length) { var top = f[f.length - 1]; cardEl(top, X(3 + s), m, (sel && sel.k === 'f' && sel.s === s ? ' sel' : ''), function () { clickCard({ k: 'f', s: s }, top); }); }
        })(s);
      }
      // tableau
      for (var c = 0; c < 7; c++) {
        (function (c) {
          var col = S.tab[c];
          slot(X(c), ty, col.length ? '' : 'K', function () { clickDest({ k: 't', c: c }); });
          var nd = 0, nu = 0; col.forEach(function (k) { if (k.up) { nu++; } else { nd++; } });
          var dn = Math.max(4, Math.min(ch * 0.16, availH / 14)), up = Math.min(ch * 0.34, ch * 0.34);
          var room = availH - ch, need = nd * dn + Math.max(0, nu - 1) * up;
          if (need > room) { var f = Math.max(0.2, room / need); dn *= f; up = Math.max(ch * 0.13, up * f); }
          var y = ty;
          col.forEach(function (card, i) {
            var isSel = sel && sel.k === 't' && sel.c === c && i >= sel.i, isHint = hintSrc && hintSrc.k === 't' && hintSrc.c === c && i === hintSrc.i;
            cardEl(card, X(c), Math.round(y), (isSel ? ' sel' : '') + (isHint ? ' hint' : ''), function () { clickCard({ k: 't', c: c, i: i }, card); });
            y += card.up ? up : dn;
          });
        })(c);
      }
      uBtn.disabled = !undo.length;
      var allUp = S.tab.every(function (col) { return col.every(function (k) { return k.up; }); });
      aBtn.style.display = allUp && !S.stock.length && !over ? '' : 'none';
    }
    function clickDest(dest) {
      if (!sel) { return; }
      if (!tryMove(sel, dest)) { sel = null; render(); }
    }
    function clickCard(src, card) {
      if (over) { return; }
      var now = Date.now();
      if (!card.up) { return; }
      if (lastClick.id === card.id && now - lastClick.t < 380) {
        lastClick = { id: -1, t: 0 };
        var cs = cardsOf(src);
        if (src.k !== 'f' && cs.length === 1 || (src.k === 't' && src.i === S.tab[src.c].length - 1)) {
          if (tryMove(src, { k: 'f', s: card.s })) { return; }
        }
      }
      lastClick = { id: card.id, t: now };
      if (sel) {
        var dest = src.k === 't' ? { k: 't', c: src.c } : src.k === 'f' ? { k: 'f', s: src.s } : null;
        var same = sel.k === src.k && sel.c === src.c && sel.i === src.i && sel.s === src.s;
        if (dest && !same && tryMove(sel, dest)) { return; }
        if (same) { sel = null; render(); return; }
      }
      sel = src; hintSrc = null; render();
    }
    /* ---------- computer hint ---------- */
    function hint() {
      if (over) { return; }
      var best = null, c, i, d, card;
      function consider(src, dest, score, text) { if (!best || score > best.score) { best = { src: src, dest: dest, score: score, text: text }; } }
      var wsrc = S.waste.length ? { k: 'w' } : null;
      if (wsrc) {
        card = S.waste[S.waste.length - 1];
        if (canFound(card)) { consider(wsrc, { k: 'f', s: card.s }, 100, 'Move ' + name(card) + ' up to its foundation'); }
        for (d = 0; d < 7; d++) { if (canTab(card, d)) { consider(wsrc, { k: 't', c: d }, 60, 'Play ' + name(card) + ' from the waste onto a column'); } }
      }
      for (c = 0; c < 7; c++) {
        var col = S.tab[c];
        for (i = 0; i < col.length; i++) {
          card = col[i]; if (!card.up) { continue; }
          var src = { k: 't', c: c, i: i }, flips = i > 0 && !col[i - 1].up;
          if (i === col.length - 1 && canFound(card)) { consider(src, { k: 'f', s: card.s }, 95, 'Move ' + name(card) + ' up to its foundation'); }
          for (d = 0; d < 7; d++) {
            if (d === c || !canTab(card, d)) { continue; }
            if (i === 0 && card.r === 13) { continue; }
            consider(src, { k: 't', c: d }, flips ? 80 : (i === 0 ? 40 : 15), 'Move ' + name(card) + (i < col.length - 1 ? ' and the cards on it' : '') + ' onto another column');
          }
        }
      }
      if (best) { hintSrc = best.src; sel = null; render(); api.status('Hint: ' + best.text); return; }
      if (S.stock.length || S.waste.length) { hintSrc = null; api.status('Hint: no moves on the table. Draw from the stock.'); return; }
      api.status('The computer sees no more moves. Try Undo or start a new game.');
    }
    function autoFinish() {
      var step = function () {
        if (over) { return; }
        var moved = false;
        for (var c = 0; c < 7 && !moved; c++) {
          var col = S.tab[c]; if (!col.length) { continue; }
          var card = col[col.length - 1];
          if (canFound(card)) { tryMove({ k: 't', c: c, i: col.length - 1 }, { k: 'f', s: card.s }); moved = true; }
        }
        if (moved) { timers.push(setTimeout(step, 110)); }
      };
      step();
    }
    uBtn.onclick = function () { if (undo.length) { S = JSON.parse(undo.pop()); sel = null; hintSrc = null; over = false; var o = root.querySelector('.gover'); if (o) { o.remove(); } render(); } };
    hBtn.onclick = hint; aBtn.onclick = autoFinish;
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      var o = root.querySelector('.gover'); if (o) { o.remove(); }
      over = false; undo = []; sel = null; hintSrc = null; deal(); render();
      api.status('Tap a card, then tap where it should go. Double-tap sends it home.');
    }
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    var ro = window.ResizeObserver ? new ResizeObserver(function () { if (S) { render(); } }) : null;
    if (ro) { ro.observe(root); }
    reset();
    return { reset: reset, destroy: function () { timers.forEach(clearTimeout); if (ro) { ro.disconnect(); } } };
  });
})();
