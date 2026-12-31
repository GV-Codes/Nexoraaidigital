(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  function pop(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
  function masks(g) {
    var r = [], c = [], b = [], i;
    for (i = 0; i < 9; i++) { r[i] = c[i] = b[i] = 0; }
    for (i = 0; i < 81; i++) {
      if (g[i]) { var bit = 1 << (g[i] - 1), R = (i / 9) | 0, C = i % 9; r[R] |= bit; c[C] |= bit; b[((R / 3) | 0) * 3 + ((C / 3) | 0)] |= bit; }
    }
    return { r: r, c: c, b: b };
  }
  /* search: limit>0 counts solutions (no change to g); fill=true writes a random solution */
  function search(g, limit, fill) {
    var m = masks(g), count = 0, done = false;
    function rec() {
      var best = -1, bc = 10, bm = 0, i;
      for (i = 0; i < 81; i++) {
        if (g[i]) { continue; }
        var R = (i / 9) | 0, C = i % 9, B = ((R / 3) | 0) * 3 + ((C / 3) | 0);
        var mm = ~(m.r[R] | m.c[C] | m.b[B]) & 511, n = pop(mm);
        if (n < bc) { bc = n; best = i; bm = mm; if (n === 0) { return; } }
      }
      if (best < 0) { count++; if (fill) { done = true; } return; }
      var R2 = (best / 9) | 0, C2 = best % 9, B2 = ((R2 / 3) | 0) * 3 + ((C2 / 3) | 0);
      var ds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      if (fill) { NG.shuffle(ds); }
      for (var k = 0; k < 9; k++) {
        var d = ds[k], bit = 1 << (d - 1);
        if (!(bm & bit)) { continue; }
        g[best] = d; m.r[R2] |= bit; m.c[C2] |= bit; m.b[B2] |= bit;
        rec();
        if (done) { return; }
        g[best] = 0; m.r[R2] &= ~bit; m.c[C2] &= ~bit; m.b[B2] &= ~bit;
        if (limit && count >= limit) { return; }
      }
    }
    rec();
    return count;
  }
  function generate(clues) {
    var sol = []; for (var i = 0; i < 81; i++) { sol.push(0); }
    search(sol, 0, true);
    var p = sol.slice(), order = NG.shuffle(sol.map(function (_, k) { return k; })), left = 81;
    for (var k = 0; k < 81 && left > clues; k++) {
      var idx = order[k], keep = p[idx]; p[idx] = 0;
      if (search(p.slice(), 2, false) !== 1) { p[idx] = keep; } else { left--; }
    }
    return { puzzle: p, solution: sol };
  }

  NG.register('sudoku', function (root, api) {
    var wrap = el('div', 'gwrap sdk'); root.appendChild(wrap);
    var lv = NG.levels(['Easy', 'Medium', 'Hard'], 0);
    var grid = el('div', 'sgrid'), pad = el('div', 'spad'), bar = el('div', 'gbar');
    wrap.appendChild(lv.el); wrap.appendChild(grid); wrap.appendChild(pad); wrap.appendChild(bar);
    var puz, sol, cur, notes, sel = -1, noteMode = false, won = false, cells = [], hintsUsed = 0;
    var noteBtn = el('button', 'gbtn', 'Notes: off'), hintBtn = el('button', 'gbtn', 'Computer hint'),
        checkBtn = el('button', 'gbtn', 'Check'), eraseBtn = el('button', 'gbtn', 'Erase');
    [noteBtn, hintBtn, checkBtn, eraseBtn].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    var padBtns = [];
    for (var d = 1; d <= 9; d++) {
      (function (d) { var b = el('button', '', d); b.type = 'button'; b.onclick = function () { enter(d); }; padBtns.push(b); pad.appendChild(b); })(d);
    }
    for (var i = 0; i < 81; i++) {
      (function (i) {
        var c = el('button', 'scell' + ' r' + (((i / 9) | 0) % 9) + ' c' + (i % 9)); c.type = 'button';
        c.onclick = function () { sel = i; paint(); };
        cells.push(c); grid.appendChild(c);
      })(i);
    }
    function conflict(i) {
      var v = cur[i]; if (!v) { return false; }
      var R = (i / 9) | 0, C = i % 9, k;
      for (k = 0; k < 81; k++) {
        if (k === i || cur[k] !== v) { continue; }
        var r2 = (k / 9) | 0, c2 = k % 9;
        if (r2 === R || c2 === C || (((r2 / 3) | 0) === ((R / 3) | 0) && ((c2 / 3) | 0) === ((C / 3) | 0))) { return true; }
      }
      return false;
    }
    function paint(showWrong) {
      var sv = sel >= 0 ? cur[sel] : 0, i;
      for (i = 0; i < 81; i++) {
        var c = cells[i], R = (i / 9) | 0, C = i % 9, cl = 'scell r' + (R % 9) + ' c' + C;
        if (puz[i]) { cl += ' given'; }
        if (sel >= 0) {
          var sR = (sel / 9) | 0, sC = sel % 9;
          if (i === sel) { cl += ' sel'; }
          else if (R === sR || C === sC || (((R / 3) | 0) === ((sR / 3) | 0) && ((C / 3) | 0) === ((sC / 3) | 0))) { cl += ' rel'; }
          if (sv && cur[i] === sv && i !== sel) { cl += ' same'; }
        }
        if (cur[i] && !puz[i] && (conflict(i) || (showWrong && cur[i] !== sol[i]))) { cl += ' bad'; }
        c.className = cl;
        if (cur[i]) { c.textContent = cur[i]; }
        else if (notes[i]) {
          var h = '<span class="nt">'; for (var n = 1; n <= 9; n++) { h += '<span>' + ((notes[i] & (1 << (n - 1))) ? n : '') + '</span>'; }
          c.innerHTML = h + '</span>';
        } else { c.textContent = ''; }
      }
      var cnt = {}; cur.forEach(function (v) { if (v) { cnt[v] = (cnt[v] || 0) + 1; } });
      padBtns.forEach(function (b, k) { b.classList.toggle('dim', cnt[k + 1] >= 9); });
    }
    function check() {
      for (var i = 0; i < 81; i++) { if (cur[i] !== sol[i]) { return false; } }
      return true;
    }
    function finish() {
      won = true; api.status('<b>Solved!</b> Beautiful work' + (hintsUsed ? ' (' + hintsUsed + ' computer hint' + (hintsUsed > 1 ? 's' : '') + ')' : '') + '.');
    }
    function enter(d) {
      if (won || sel < 0 || puz[sel]) { return; }
      if (noteMode) { if (!cur[sel]) { notes[sel] ^= (1 << (d - 1)); } }
      else {
        cur[sel] = cur[sel] === d ? 0 : d; notes[sel] = 0;
        if (cur[sel]) {
          var R = (sel / 9) | 0, C = sel % 9;
          for (var k = 0; k < 81; k++) {
            var r2 = (k / 9) | 0, c2 = k % 9;
            if (r2 === R || c2 === C || (((r2 / 3) | 0) === ((R / 3) | 0) && ((c2 / 3) | 0) === ((C / 3) | 0))) { notes[k] &= ~(1 << (d - 1)); }
          }
        }
      }
      paint(); if (check()) { finish(); }
    }
    function reset() {
      api.status('Making a puzzle\u2026');
      var clues = [40, 32, 27][lv.get()];
      setTimeout(function () {
        var p = generate(clues);
        puz = p.puzzle; sol = p.solution; cur = puz.slice(); notes = []; for (var i = 0; i < 81; i++) { notes.push(0); }
        sel = -1; won = false; hintsUsed = 0; noteMode = false; noteBtn.textContent = 'Notes: off'; noteBtn.classList.remove('on');
        api.status('Fill every row, column and 3x3 box with 1 to 9'); paint();
      }, 30);
    }
    noteBtn.onclick = function () { noteMode = !noteMode; noteBtn.textContent = 'Notes: ' + (noteMode ? 'on' : 'off'); noteBtn.classList.toggle('on', noteMode); };
    eraseBtn.onclick = function () { if (!won && sel >= 0 && !puz[sel]) { cur[sel] = 0; notes[sel] = 0; paint(); } };
    checkBtn.onclick = function () {
      if (won) { return; }
      paint(true);
      var bad = cur.some(function (v, i) { return v && !puz[i] && v !== sol[i]; });
      api.status(bad ? 'Some numbers are wrong (shown in red).' : 'So far so good!');
    };
    hintBtn.onclick = function () {
      if (won) { return; }
      var target = (sel >= 0 && !puz[sel] && cur[sel] !== sol[sel]) ? sel : -1;
      if (target < 0) { var e = []; cur.forEach(function (v, i) { if (v !== sol[i]) { e.push(i); } }); if (!e.length) { return; } target = e[NG.rand(e.length)]; }
      sel = target; cur[target] = sol[target]; notes[target] = 0; hintsUsed++; paint();
      api.status('The computer filled one cell for you.'); if (check()) { finish(); }
    };
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) { return; }
      if (/^[1-9]$/.test(e.key)) { enter(+e.key); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { eraseBtn.onclick(); e.preventDefault(); }
      else if (e.key === 'n' || e.key === 'N') { noteBtn.onclick(); }
      else if (e.key.indexOf('Arrow') === 0) {
        if (sel < 0) { sel = 40; } else {
          var R = (sel / 9) | 0, C = sel % 9;
          if (e.key === 'ArrowUp') { R = (R + 8) % 9; } if (e.key === 'ArrowDown') { R = (R + 1) % 9; }
          if (e.key === 'ArrowLeft') { C = (C + 8) % 9; } if (e.key === 'ArrowRight') { C = (C + 1) % 9; }
          sel = R * 9 + C;
        }
        paint(); e.preventDefault();
      }
    }
    document.addEventListener('keydown', onKey);
    reset();
    return { reset: reset, destroy: function () { document.removeEventListener('keydown', onKey); } };
  });
  NG._sudoku = { generate: generate, search: search };
})();
