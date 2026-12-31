(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  var VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  var GLYPH = { K: '\u265A', Q: '\u265B', R: '\u265C', B: '\u265D', N: '\u265E', P: '\u265F' };
  var KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  var KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  var DG = [[-1,-1],[-1,1],[1,-1],[1,1]], ST = [[-1,0],[1,0],[0,-1],[0,1]];

  function newState() {
    var b = new Array(64).fill(''), back = 'RNBQKBNR', i;
    for (i = 0; i < 8; i++) { b[i] = back[i].toLowerCase(); b[8 + i] = 'p'; b[48 + i] = 'P'; b[56 + i] = back[i]; }
    return { b: b, t: 'w', c: 'KQkq', ep: -1, hm: 0 };
  }
  function isW(p) { return p && p === p.toUpperCase(); }
  function colorOf(p) { return isW(p) ? 'w' : 'b'; }
  function attacked(b, sq, by) {
    var r = sq >> 3, c = sq & 7, i, k, rr, cc, p;
    var pawn = by === 'w' ? 'P' : 'p', pr = by === 'w' ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) { for (k = -1; k <= 1; k += 2) { cc = c + k; if (cc >= 0 && cc < 8 && b[pr * 8 + cc] === pawn) { return true; } } }
    var kn = by === 'w' ? 'N' : 'n', kg = by === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) {
      rr = r + KN[i][0]; cc = c + KN[i][1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kn) { return true; }
      rr = r + KG[i][0]; cc = c + KG[i][1];
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kg) { return true; }
    }
    var bi = by === 'w' ? 'B' : 'b', ro = by === 'w' ? 'R' : 'r', qu = by === 'w' ? 'Q' : 'q';
    for (i = 0; i < 4; i++) {
      rr = r + DG[i][0]; cc = c + DG[i][1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { p = b[rr * 8 + cc]; if (p) { if (p === bi || p === qu) { return true; } break; } rr += DG[i][0]; cc += DG[i][1]; }
      rr = r + ST[i][0]; cc = c + ST[i][1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { p = b[rr * 8 + cc]; if (p) { if (p === ro || p === qu) { return true; } break; } rr += ST[i][0]; cc += ST[i][1]; }
    }
    return false;
  }
  function kingSq(b, col) { var k = col === 'w' ? 'K' : 'k'; for (var i = 0; i < 64; i++) { if (b[i] === k) { return i; } } return -1; }
  function inCheck(s, col) { return attacked(s.b, kingSq(s.b, col), col === 'w' ? 'b' : 'w'); }

  function pseudo(s, capsOnly) {
    var out = [], b = s.b, me = s.t, i, p, r, c, k, rr, cc, t, up = me === 'w' ? -1 : 1;
    function add(f, to, promo, e) { out.push({ f: f, t: to, p: promo || '', e: e || '' }); }
    for (i = 0; i < 64; i++) {
      p = b[i]; if (!p || colorOf(p) !== me) { continue; }
      r = i >> 3; c = i & 7; var u = p.toUpperCase();
      if (u === 'P') {
        rr = r + up; var last = rr === 0 || rr === 7;
        if (rr >= 0 && rr < 8) {
          if (!b[rr * 8 + c] && (!capsOnly || last)) {
            if (last) { add(i, rr * 8 + c, 'Q'); if (!capsOnly) { add(i, rr * 8 + c, 'N'); add(i, rr * 8 + c, 'R'); add(i, rr * 8 + c, 'B'); } }
            else {
              add(i, rr * 8 + c);
              var start = me === 'w' ? 6 : 1;
              if (r === start && !b[(rr + up) * 8 + c]) { add(i, (rr + up) * 8 + c, '', 'dp'); }
            }
          }
          for (k = -1; k <= 1; k += 2) {
            cc = c + k; if (cc < 0 || cc > 7) { continue; }
            t = rr * 8 + cc;
            if (b[t] && colorOf(b[t]) !== me) { if (last) { add(i, t, 'Q'); if (!capsOnly) { add(i, t, 'N'); add(i, t, 'R'); add(i, t, 'B'); } } else { add(i, t); } }
            else if (t === s.ep) { add(i, t, '', 'ep'); }
          }
        }
      } else if (u === 'N' || u === 'K') {
        var D = u === 'N' ? KN : KG;
        for (k = 0; k < 8; k++) {
          rr = r + D[k][0]; cc = c + D[k][1]; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) { continue; }
          t = rr * 8 + cc; if (b[t] && colorOf(b[t]) === me) { continue; }
          if (capsOnly && !b[t]) { continue; }
          add(i, t);
        }
        if (u === 'K' && !capsOnly) {
          var home = me === 'w' ? 60 : 4, opp = me === 'w' ? 'b' : 'w';
          if (i === home && !attacked(b, home, opp)) {
            if (s.c.indexOf(me === 'w' ? 'K' : 'k') >= 0 && !b[home + 1] && !b[home + 2] && b[home + 3] === (me === 'w' ? 'R' : 'r') && !attacked(b, home + 1, opp) && !attacked(b, home + 2, opp)) { add(i, home + 2, '', 'cs'); }
            if (s.c.indexOf(me === 'w' ? 'Q' : 'q') >= 0 && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (me === 'w' ? 'R' : 'r') && !attacked(b, home - 1, opp) && !attacked(b, home - 2, opp)) { add(i, home - 2, '', 'cl'); }
          }
        }
      } else {
        var dirs = u === 'B' ? DG : u === 'R' ? ST : DG.concat(ST);
        for (k = 0; k < dirs.length; k++) {
          rr = r + dirs[k][0]; cc = c + dirs[k][1];
          while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
            t = rr * 8 + cc;
            if (b[t]) { if (colorOf(b[t]) !== me) { add(i, t); } break; }
            if (!capsOnly) { add(i, t); }
            rr += dirs[k][0]; cc += dirs[k][1];
          }
        }
      }
    }
    return out;
  }
  function apply(s, m) {
    var b = s.b.slice(), p = b[m.f], me = s.t, cap = b[m.t], c = s.c;
    b[m.t] = m.p ? (me === 'w' ? m.p : m.p.toLowerCase()) : p; b[m.f] = '';
    var ep = -1;
    if (m.e === 'ep') { b[m.t + (me === 'w' ? 8 : -8)] = ''; }
    if (m.e === 'dp') { ep = (m.f + m.t) >> 1; }
    if (m.e === 'cs') { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = ''; }
    if (m.e === 'cl') { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = ''; }
    if (p === 'K') { c = c.replace('K', '').replace('Q', ''); } if (p === 'k') { c = c.replace('k', '').replace('q', ''); }
    var sqs = [[56, 'Q'], [63, 'K'], [0, 'q'], [7, 'k']];
    for (var i = 0; i < 4; i++) { if (m.f === sqs[i][0] || m.t === sqs[i][0]) { c = c.replace(sqs[i][1], ''); } }
    return { b: b, t: me === 'w' ? 'b' : 'w', c: c, ep: ep, hm: (p.toUpperCase() === 'P' || cap) ? 0 : s.hm + 1 };
  }
  function legal(s) {
    var out = [], ms = pseudo(s), me = s.t;
    for (var i = 0; i < ms.length; i++) { var ns = apply(s, ms[i]); if (!inCheck(ns, me)) { out.push(ms[i]); } }
    return out;
  }
  function perft(s, d) {
    if (!d) { return 1; }
    var ms = legal(s), n = 0;
    for (var i = 0; i < ms.length; i++) { n += d === 1 ? 1 : perft(apply(s, ms[i]), d - 1); }
    return n;
  }
  function insufficient(b) {
    var minors = 0;
    for (var i = 0; i < 64; i++) { var u = b[i].toUpperCase(); if (u === 'P' || u === 'R' || u === 'Q') { return false; } if (u === 'N' || u === 'B') { minors++; } }
    return minors <= 1;
  }
  /* ---- evaluation: material + simple placement, from the side to move ---- */
  function evaluate(s) {
    var sc = 0, b = s.b;
    for (var i = 0; i < 64; i++) {
      var p = b[i]; if (!p) { continue; }
      var u = p.toUpperCase(), w = isW(p), r = i >> 3, c = i & 7, v = VAL[u];
      var cen = 3.5 - Math.abs(c - 3.5) + 3.5 - Math.abs(r - 3.5);
      if (u === 'P') { v += (w ? 6 - r : r - 1) * 6 + cen * 2; }
      else if (u === 'N' || u === 'B') { v += cen * 5; }
      else if (u === 'Q') { v += cen; }
      else if (u === 'K') { var home = w ? r === 7 : r === 0; v += home ? 12 : -cen * 4; }
      sc += w ? v : -v;
    }
    return s.t === 'w' ? sc : -sc;
  }
  var nodes = 0, deadline = 0;
  function order(ms, b) {
    ms.forEach(function (m) { var v = b[m.t] ? 10 * VAL[b[m.t].toUpperCase()] - VAL[b[m.f].toUpperCase()] / 10 : 0; if (m.p) { v += 800; } m.o = v; });
    ms.sort(function (a, c) { return c.o - a.o; });
  }
  function quiesce(s, a, b, d) {
    var stand = evaluate(s);
    if (d <= 0 || stand >= b) { return stand; }
    if (stand > a) { a = stand; }
    var ms = pseudo(s, true); order(ms, s.b);
    for (var i = 0; i < ms.length; i++) {
      var ns = apply(s, ms[i]);
      if (inCheck(ns, s.t)) { continue; }
      var sc = -quiesce(ns, -b, -a, d - 1);
      if (sc >= b) { return sc; } if (sc > a) { a = sc; }
    }
    return a;
  }
  function negamax(s, d, a, b, ply) {
    nodes++;
    if (d <= 0) { return quiesce(s, a, b, 3); }
    var ms = pseudo(s); order(ms, s.b);
    var best = -99999, any = false;
    for (var i = 0; i < ms.length; i++) {
      var ns = apply(s, ms[i]);
      if (inCheck(ns, s.t)) { continue; }
      any = true;
      var sc = ns.hm >= 100 ? 0 : -negamax(ns, d - 1, -b, -a, ply + 1);
      if (sc > best) { best = sc; } if (best > a) { a = best; } if (a >= b) { break; }
    }
    if (!any) { return inCheck(s, s.t) ? -30000 + ply : 0; }
    return best;
  }
  function pickMove(s, level) {
    var ms = legal(s); if (!ms.length) { return null; }
    if (level === 0 && Math.random() < 0.35) { return ms[NG.rand(ms.length)]; }
    var depth = [1, 2, 3][level], best = -999999, list = [];
    order(ms, s.b);
    ms.forEach(function (m) {
      var ns = apply(s, m);
      var sc = -negamax(ns, depth - 1, -99999, 99999, 1) + (level === 0 ? NG.rand(40) : 0);
      m.s = sc; if (sc > best) { best = sc; }
    });
    list = ms.filter(function (m) { return m.s >= best - (level === 2 ? 0 : 6); });
    return list[NG.rand(list.length)];
  }

  NG.register('chess', function (root, api) {
    var wrap = el('div', 'gwrap chs'); root.appendChild(wrap);
    var lv = NG.levels(['Easy', 'Medium', 'Hard'], 1);
    var boardEl = el('div', 'cboard'), bar = el('div', 'gbar');
    var undoBtn = el('button', 'gbtn', 'Undo'); undoBtn.type = 'button'; bar.appendChild(undoBtn);
    wrap.appendChild(lv.el); wrap.appendChild(boardEl); wrap.appendChild(bar);
    var s, hist, sel = -1, targets = [], last = null, over, busy, timer = null, sqs = [];
    for (var i = 0; i < 64; i++) {
      (function (i) {
        var q = el('button', 'csq ' + ((((i >> 3) + (i & 7)) & 1) ? 'd' : 'l')); q.type = 'button';
        q.setAttribute('aria-label', 'abcdefgh'[i & 7] + (8 - (i >> 3)));
        if ((i & 7) === 0) { q.appendChild(el('span', 'cco r', String(8 - (i >> 3)))); }
        if ((i >> 3) === 7) { q.appendChild(el('span', 'cco f', 'abcdefgh'[i & 7])); }
        q.onclick = function () { click(i); };
        sqs.push(q); boardEl.appendChild(q);
      })(i);
    }
    function paint() {
      var ck = !over || true ? (inCheck(s, s.t) ? kingSq(s.b, s.t) : -1) : -1;
      for (var i = 0; i < 64; i++) {
        var q = sqs[i], cl = 'csq ' + ((((i >> 3) + (i & 7)) & 1) ? 'd' : 'l');
        if (last && (i === last.f || i === last.t)) { cl += ' last'; }
        if (i === sel) { cl += ' sel'; }
        if (i === ck) { cl += ' chk'; }
        if (targets.indexOf(i) >= 0) { cl += s.b[i] ? ' capt' : ' can'; }
        q.className = cl;
        var old = q.querySelector('.cp'); if (old) { old.remove(); }
        if (s.b[i]) { var pe = el('span', 'cp ' + colorOf(s.b[i]), GLYPH[s.b[i].toUpperCase()] + '\uFE0E'); q.insertBefore(pe, q.firstChild); }
      }
    }
    function finishCheck() {
      var ms = legal(s), chk = inCheck(s, s.t);
      if (!ms.length) { over = true; api.status(chk ? (s.t === 'b' ? '<b>Checkmate! You win!</b>' : 'Checkmate. The computer wins.') : 'Stalemate: a draw.'); return true; }
      if (insufficient(s.b) || s.hm >= 100) { over = true; api.status('Draw.'); return true; }
      api.status(s.t === 'w' ? (chk ? '<b>Check!</b> Your move' : 'Your move: you are <b>white</b>') : 'Computer is thinking\u2026');
      return false;
    }
    function reset() {
      clearTimeout(timer); s = newState(); hist = []; sel = -1; targets = []; last = null; over = false; busy = false;
      paint(); api.status('Your move: you are <b>white</b>');
    }
    function click(i) {
      if (over || busy || s.t !== 'w') { return; }
      var p = s.b[i];
      if (sel >= 0 && targets.indexOf(i) >= 0) {
        var m = legal(s).filter(function (x) { return x.f === sel && x.t === i && (!x.p || x.p === 'Q'); })[0];
        hist.push(s); s = apply(s, m); last = m; sel = -1; targets = []; paint();
        if (finishCheck()) { return; }
        busy = true;
        timer = setTimeout(function () {
          var mv = pickMove(s, lv.get());
          if (mv) { s = apply(s, mv); last = mv; }
          busy = false; paint(); finishCheck();
        }, 80);
        return;
      }
      if (p && colorOf(p) === 'w') {
        sel = i; targets = legal(s).filter(function (x) { return x.f === i; }).map(function (x) { return x.t; });
      } else { sel = -1; targets = []; }
      paint();
    }
    undoBtn.onclick = function () {
      if (busy || !hist.length) { return; }
      s = hist.pop(); sel = -1; targets = []; last = null; over = false; paint(); finishCheck();
    };
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    reset();
    return { reset: reset, destroy: function () { clearTimeout(timer); } };
  });
  NG._chess = { newState: newState, legal: legal, perft: perft, apply: apply, pickMove: pickMove,
    fromFen: function (fen) {
      var p = fen.split(' '), b = [], rows = p[0].split('/');
      rows.forEach(function (r) { for (var i = 0; i < r.length; i++) { var ch = r[i]; if (/\d/.test(ch)) { for (var k = 0; k < +ch; k++) { b.push(''); } } else { b.push(ch); } } });
      var ep = p[3] && p[3] !== '-' ? ((8 - +p[3][1]) * 8 + 'abcdefgh'.indexOf(p[3][0])) : -1;
      return { b: b, t: p[1], c: p[2] === '-' ? '' : p[2], ep: ep, hm: 0 };
    } };
})();
