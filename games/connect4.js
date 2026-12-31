(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el, R = 6, C = 7;
  var ORDER = [3, 2, 4, 1, 5, 0, 6];
  function drop(g, c, p) { for (var r = R - 1; r >= 0; r--) { if (!g[r][c]) { g[r][c] = p; return r; } } return -1; }
  function findWin(g) {
    var D = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var r = 0; r < R; r++) { for (var c = 0; c < C; c++) {
      var p = g[r][c]; if (!p) { continue; }
      for (var d = 0; d < 4; d++) {
        var cells = [[r, c]], k;
        for (k = 1; k < 4; k++) {
          var rr = r + D[d][0] * k, cc = c + D[d][1] * k;
          if (rr < 0 || rr >= R || cc < 0 || cc >= C || g[rr][cc] !== p) { break; }
          cells.push([rr, cc]);
        }
        if (cells.length === 4) { return { p: p, cells: cells }; }
      }
    } }
    return null;
  }
  function scoreWindow(w, me) {
    var m = 0, o = 0, e = 0;
    w.forEach(function (v) { if (v === me) { m++; } else if (v) { o++; } else { e++; } });
    if (m && o) { return 0; }
    if (m === 3) { return 5; } if (m === 2) { return 2; }
    if (o === 3) { return -6; } if (o === 2) { return -2; }
    return 0;
  }
  function evalBoard(g, me) {
    var s = 0, r, c;
    for (r = 0; r < R; r++) { if (g[r][3] === me) { s += 3; } else if (g[r][3]) { s -= 3; } }
    for (r = 0; r < R; r++) { for (c = 0; c < C; c++) {
      if (c + 3 < C) { s += scoreWindow([g[r][c], g[r][c+1], g[r][c+2], g[r][c+3]], me); }
      if (r + 3 < R) { s += scoreWindow([g[r][c], g[r+1][c], g[r+2][c], g[r+3][c]], me); }
      if (r + 3 < R && c + 3 < C) { s += scoreWindow([g[r][c], g[r+1][c+1], g[r+2][c+2], g[r+3][c+3]], me); }
      if (r + 3 < R && c - 3 >= 0) { s += scoreWindow([g[r][c], g[r+1][c-1], g[r+2][c-2], g[r+3][c-3]], me); }
    } }
    return s;
  }
  function undo(g, c) { for (var r = 0; r < R; r++) { if (g[r][c]) { g[r][c] = 0; return; } } }
  function search(g, depth, a, b, maxing) {
    var w = findWin(g);
    if (w) { return w.p === 2 ? 1000 + depth : -1000 - depth; }
    var moves = ORDER.filter(function (c) { return !g[0][c]; });
    if (!moves.length) { return 0; }
    if (!depth) { return evalBoard(g, 2); }
    var best = maxing ? -9999 : 9999;
    for (var i = 0; i < moves.length; i++) {
      drop(g, moves[i], maxing ? 2 : 1);
      var s = search(g, depth - 1, a, b, !maxing);
      undo(g, moves[i]);
      if (maxing) { if (s > best) { best = s; } if (best > a) { a = best; } } else { if (s < best) { best = s; } if (best < b) { b = best; } }
      if (a >= b) { break; }
    }
    return best;
  }
  function cpuPick(g, level) {
    var moves = ORDER.filter(function (c) { return !g[0][c]; });
    if (level === 0 && Math.random() < 0.4) { return moves[NG.rand(moves.length)]; }
    var depth = [2, 4, 6][level], best = -99999, pick = moves[0], i;
    for (i = 0; i < moves.length; i++) {
      drop(g, moves[i], 2);
      var s = search(g, depth - 1, -99999, 99999, false);
      undo(g, moves[i]);
      if (s > best) { best = s; pick = moves[i]; }
    }
    return pick;
  }

  NG.register('connect4', function (root, api) {
    var wrap = el('div', 'gwrap c4'); root.appendChild(wrap);
    var lv = NG.levels(['Easy', 'Medium', 'Hard'], 1);
    var score = el('div', 'gscore'), board = el('div', 'c4board');
    wrap.appendChild(lv.el); wrap.appendChild(score); wrap.appendChild(board);
    var g, over, busy, tally = { p: 0, c: 0, d: 0 }, timer = null, cellEls;
    function drawScore() { score.innerHTML = '<span>You <b>' + tally.p + '</b></span><span>Draws <b>' + tally.d + '</b></span><span>Computer <b>' + tally.c + '</b></span>'; }
    function reset() {
      clearTimeout(timer);
      g = []; for (var r = 0; r < R; r++) { g.push([0, 0, 0, 0, 0, 0, 0]); }
      over = false; busy = false; board.innerHTML = ''; cellEls = [];
      for (var c = 0; c < C; c++) {
        var col = el('div', 'c4col'); col.setAttribute('role', 'button'); col.setAttribute('aria-label', 'Drop in column ' + (c + 1));
        (function (c) { col.onclick = function () { play(c); }; })(c);
        for (var rr = 0; rr < R; rr++) { var ce = el('div', 'c4cell'); col.appendChild(ce); cellEls[rr * C + c] = ce; }
        board.appendChild(col);
      }
      api.status('Your turn: you are <b>red</b>. Tap a column.'); drawScore();
    }
    function place(c, p) {
      var r = drop(g, c, p), i = el('i', p === 1 ? 'r' : 'y');
      i.style.setProperty('--fall', r + 1);
      cellEls[r * C + c].appendChild(i);
    }
    function check() {
      var w = findWin(g);
      if (w) {
        over = true;
        w.cells.forEach(function (x) { var i = cellEls[x[0] * C + x[1]].firstChild; if (i) { i.classList.add('w'); } });
        if (w.p === 1) { tally.p++; api.status('<b>You win!</b> Four in a row.'); } else { tally.c++; api.status('The computer connected four. Try again!'); }
        drawScore(); return true;
      }
      if (!g[0].some(function (v) { return !v; })) { over = true; tally.d++; api.status("Board full: it's a draw."); drawScore(); return true; }
      return false;
    }
    function play(c) {
      if (over || busy || g[0][c]) { return; }
      place(c, 1);
      if (check()) { return; }
      busy = true; api.status('Computer is thinking\u2026');
      timer = setTimeout(function () {
        place(cpuPick(g, lv.get()), 2); busy = false;
        if (!check()) { api.status('Your turn: you are <b>red</b>.'); }
      }, 350);
    }
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    reset();
    return { reset: reset, destroy: function () { clearTimeout(timer); } };
  });
  NG._c4 = { findWin: findWin, cpuPick: cpuPick, drop: drop };
})();
