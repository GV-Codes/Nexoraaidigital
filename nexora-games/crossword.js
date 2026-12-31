(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  var BANK = [
    ['ROBOT', 'Machine that follows instructions'], ['CODE', 'What programmers write'], ['DATA', 'Facts and numbers a computer stores'],
    ['PROMPT', 'What you type to ask an AI'], ['LEARN', 'What an AI does from lots of examples'], ['MODEL', 'The trained "brain" of an AI'],
    ['PIXEL', 'One tiny dot on a screen'], ['MOUSE', 'You click it; cats chase it'], ['SCREEN', 'Where a computer shows pictures'],
    ['EMAIL', 'Electronic letter'], ['CLOUD', 'Online storage (and rain maker)'], ['RAIN', 'Falls from clouds'],
    ['COFFEE', 'Warm morning drink'], ['PUPPY', 'Baby dog'], ['BALL', 'A puppy loves chasing it'], ['MUSIC', 'Songs and melodies'],
    ['CHESS', 'Game with kings and queens'], ['PUZZLE', 'Brain teaser'], ['GAME', 'Something fun to play'], ['SEASON', 'Spring, summer, autumn or winter'],
    ['WINTER', 'Snowy season'], ['SPRING', 'Season of cherry blossoms'], ['SUNSET', 'Orange sky in the evening'], ['NIGHT', 'When the stars come out'],
    ['STAR', 'Twinkles in the night sky'], ['MOON', 'Shines at night'], ['BOOK', 'You read it'], ['BLOG', 'Website made of posts'],
    ['ROOM', 'Space inside a house'], ['LAMP', 'Gives light'], ['TREE', 'Has leaves and a trunk'], ['FLOWER', 'Colorful part of a plant'],
    ['CHAT', 'Talk with a friend or a bot'], ['SMART', 'Clever'], ['IDEA', 'A bright thought'], ['LOGIC', 'Careful reasoning'],
    ['BYTE', 'Eight bits'], ['KEY', 'Press it on a keyboard'], ['WIFI', 'Wireless internet'], ['PHONE', 'You call people with it'],
    ['SOUND', 'What your ears hear'], ['RIVER', 'Flowing water'], ['SNOW', 'White flakes in winter'], ['LEAF', 'Falls from a tree in autumn'],
    ['AUTUMN', 'Season when leaves fall'], ['SUMMER', 'Hottest season'], ['PLANT', 'Grows in a pot'], ['STORM', 'Thunder and lightning'],
    ['MAP', 'Shows where places are'], ['PAINT', 'Artists use it with a brush'], ['TEA', 'Hot leafy drink'], ['SLEEP', 'What you do at night']
  ];
  var N = 13;
  function build() {
    var best = null;
    for (var attempt = 0; attempt < 70; attempt++) {
      var pool = NG.shuffle(BANK.slice()).slice(0, 26), grid = [], placed = [], i, r;
      for (r = 0; r < N; r++) { grid.push(new Array(N).fill('')); }
      pool.sort(function (a, b) { return b[0].length - a[0].length + (Math.random() - 0.5) * 3; });
      var first = pool.shift();
      put(first, 6, Math.floor((N - first[0].length) / 2), 0);
      for (i = 0; i < pool.length; i++) {
        var cands = [], w = pool[i][0];
        for (r = 0; r < N; r++) { for (var c = 0; c < N; c++) {
          if (!grid[r][c]) { continue; }
          for (var k = 0; k < w.length; k++) {
            if (w[k] !== grid[r][c]) { continue; }
            [0, 1].forEach(function (d) {
              var sr = d ? r - k : r, sc = d ? c : c - k;
              if (fits(w, sr, sc, d)) { cands.push([sr, sc, d]); }
            });
          }
        } }
        if (cands.length) { var pick = cands[NG.rand(cands.length)]; put(pool[i], pick[0], pick[1], pick[2]); }
        if (placed.length >= 11) { break; }
      }
      var score = placed.length * 10 - bbox(grid).area / 6;
      if (placed.length >= 7 && (!best || score > best.score)) { best = { score: score, grid: grid, placed: placed }; }
      if (best && best.placed.length >= 10 && attempt > 25) { break; }
    }
    if (!best) { return build(); }
    return finish(best);
    function put(entry, r0, c0, d) {
      for (var k = 0; k < entry[0].length; k++) { grid[d ? r0 + k : r0][d ? c0 : c0 + k] = entry[0][k]; }
      placed.push({ w: entry[0], c: entry[1], r: r0, col: c0, d: d });
    }
    function fits(w, r0, c0, d) {
      var dr = d ? 1 : 0, dc = d ? 0 : 1, er = r0 + dr * w.length, ec = c0 + dc * w.length, overlap = 0, k;
      if (r0 < 0 || c0 < 0 || er - dr >= N || ec - dc >= N) { return false; }
      if (r0 - dr >= 0 && c0 - dc >= 0 && grid[r0 - dr][c0 - dc]) { return false; }
      if (er < N && ec < N && grid[er][ec]) { return false; }
      for (k = 0; k < w.length; k++) {
        var rr = r0 + dr * k, cc = c0 + dc * k, g = grid[rr][cc];
        if (g) { if (g !== w[k]) { return false; } overlap++; continue; }
        var ar = rr + dc, ac = cc + dr, br = rr - dc, bc = cc - dr;
        if ((ar < N && ac < N && grid[ar][ac]) || (br >= 0 && bc >= 0 && grid[br][bc])) { return false; }
      }
      return overlap > 0 && overlap < w.length;
    }
  }
  function bbox(g) {
    var r0 = N, r1 = -1, c0 = N, c1 = -1;
    for (var r = 0; r < N; r++) { for (var c = 0; c < N; c++) { if (g[r][c]) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); } } }
    return { r0: r0, r1: r1, c0: c0, c1: c1, rows: r1 - r0 + 1, cols: c1 - c0 + 1, area: (r1 - r0 + 1) * (c1 - c0 + 1) };
  }
  function finish(b) {
    var bb = bbox(b.grid), words = b.placed.map(function (p) { return { w: p.w, c: p.c, r: p.r - bb.r0, col: p.col - bb.c0, d: p.d }; });
    var cells = []; for (var r = 0; r < bb.rows; r++) { cells.push(new Array(bb.cols).fill(null)); }
    var num = {}, n = 0;
    words.sort(function (a, b2) { return a.r - b2.r || a.col - b2.col; });
    words.forEach(function (w) {
      var key = w.r + ',' + w.col; if (!num[key]) { num[key] = ++n; } w.n = num[key];
      for (var k = 0; k < w.w.length; k++) {
        var rr = w.d ? w.r + k : w.r, cc = w.d ? w.col : w.col + k;
        cells[rr][cc] = cells[rr][cc] || { ans: w.w[k], a: -1, d: -1 };
        cells[rr][cc][w.d ? 'd' : 'a'] = words.indexOf(w);
      }
    });
    return { rows: bb.rows, cols: bb.cols, cells: cells, words: words, num: num };
  }

  NG.register('crossword', function (root, api) {
    var wrap = el('div', 'gwrap xw'); root.appendChild(wrap);
    var gridEl = el('div', 'xwgrid'), clueEl = el('div', 'xclue'), list = el('div', 'xlist'), bar = el('div', 'gbar');
    var inp = el('input', 'xin'); inp.type = 'text'; inp.setAttribute('autocapitalize', 'characters'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('aria-label', 'Type a letter');
    var bCheck = el('button', 'gbtn', 'Check'), bLetter = el('button', 'gbtn', 'Reveal letter'), bWord = el('button', 'gbtn', 'Reveal word');
    [bCheck, bLetter, bWord].forEach(function (b) { b.type = 'button'; bar.appendChild(b); });
    wrap.appendChild(bar); wrap.appendChild(gridEl); wrap.appendChild(clueEl); wrap.appendChild(list); wrap.appendChild(inp);
    var P, val, sel, dir, els, won, marks;
    function reset() {
      P = build(); won = false; marks = {};
      val = P.cells.map(function (row) { return row.map(function () { return ''; }); });
      gridEl.innerHTML = ''; els = [];
      var availH = Math.max(120, root.clientHeight - 230), availW = root.clientWidth * 0.94;
      var cs = Math.max(20, Math.min(46, Math.floor(Math.min(availW / P.cols, availH / P.rows))));
      gridEl.style.gridTemplateColumns = 'repeat(' + P.cols + ',' + cs + 'px)';
      gridEl.style.gridAutoRows = cs + 'px';
      for (var r = 0; r < P.rows; r++) {
        els.push([]);
        for (var c = 0; c < P.cols; c++) {
          var d = P.cells[r][c], ce = el('div', d ? 'xc o' : 'xc');
          if (d) {
            (function (r, c) { ce.onclick = function () { pick(r, c); }; })(r, c);
            var nn = P.num[r + ',' + c]; if (nn) { ce.appendChild(el('span', 'n', nn)); }
          }
          els[r].push(ce); gridEl.appendChild(ce);
        }
      }
      var A = '<div><h4>Across</h4>', D = '<div><h4>Down</h4>';
      P.words.forEach(function (w, i) { var h = '<p data-i="' + i + '"><b>' + w.n + '.</b> ' + w.c + ' (' + w.w.length + ')</p>'; if (w.d) { D += h; } else { A += h; } });
      list.innerHTML = A + '</div>' + D + '</div>';
      Array.prototype.forEach.call(list.querySelectorAll('p'), function (p) {
        p.onclick = function () { var w = P.words[+p.getAttribute('data-i')]; dir = w.d ? 'd' : 'a'; sel = [w.r, w.col]; paint(); focusIn(); };
      });
      var f = P.words[0]; sel = [f.r, f.col]; dir = f.d ? 'd' : 'a'; paint();
    }
    function wordAt(r, c, d) { var cell = P.cells[r][c]; return cell && cell[d] >= 0 ? cell[d] : -1; }
    function focusIn() { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
    function pick(r, c) {
      var same = sel && sel[0] === r && sel[1] === c;
      if (same) { var other = dir === 'a' ? 'd' : 'a'; if (wordAt(r, c, other) >= 0) { dir = other; } }
      else if (wordAt(r, c, dir) < 0) { dir = dir === 'a' ? 'd' : 'a'; }
      sel = [r, c]; paint(); focusIn();
    }
    function paint() {
      var wi = wordAt(sel[0], sel[1], dir), w = P.words[wi];
      for (var r = 0; r < P.rows; r++) { for (var c = 0; c < P.cols; c++) {
        var d = P.cells[r][c]; if (!d) { continue; }
        var cl = 'xc o', ce = els[r][c];
        if (w) { var inW = w.d ? (c === w.col && r >= w.r && r < w.r + w.w.length) : (r === w.r && c >= w.col && c < w.col + w.w.length); if (inW) { cl += ' w'; } }
        if (r === sel[0] && c === sel[1]) { cl += ' s'; }
        if (marks[r + ',' + c]) { cl += ' ' + marks[r + ',' + c]; }
        ce.className = cl;
        var t = ce.querySelector('.n'); ce.textContent = val[r][c]; if (t) { ce.insertBefore(t, ce.firstChild); }
      } }
      if (w) { clueEl.innerHTML = '<b>' + w.n + (w.d ? ' Down' : ' Across') + '</b> \u00B7 ' + w.c + ' (' + w.w.length + ' letters)'; }
      Array.prototype.forEach.call(list.querySelectorAll('p'), function (p) {
        var i = +p.getAttribute('data-i'), ww = P.words[i], full = true;
        for (var k = 0; k < ww.w.length; k++) { if (val[ww.d ? ww.r + k : ww.r][ww.d ? ww.col : ww.col + k] !== ww.w[k]) { full = false; } }
        p.className = (i === wi ? 'on ' : '') + (full ? 'done' : '');
      });
      if (!won) { api.status('Fill in the words. Tap a square, then type.'); }
    }
    function step(d) {
      var r = sel[0] + (dir === 'd' ? d : 0), c = sel[1] + (dir === 'a' ? d : 0);
      if (r >= 0 && c >= 0 && r < P.rows && c < P.cols && P.cells[r][c]) { sel = [r, c]; }
    }
    function checkWin() {
      for (var r = 0; r < P.rows; r++) { for (var c = 0; c < P.cols; c++) { if (P.cells[r][c] && val[r][c] !== P.cells[r][c].ans) { return; } } }
      won = true; api.status('<b>Puzzle solved!</b> Press New game for another.');
    }
    function type(ch) {
      if (won) { return; }
      val[sel[0]][sel[1]] = ch; delete marks[sel[0] + ',' + sel[1]]; step(1); paint(); checkWin();
    }
    inp.addEventListener('input', function () {
      var v = inp.value.replace(/[^a-zA-Z]/g, ''); inp.value = '';
      if (v) { type(v.slice(-1).toUpperCase()); }
    });
    inp.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'Backspace') { if (!val[sel[0]][sel[1]]) { step(-1); } val[sel[0]][sel[1]] = ''; delete marks[sel[0] + ',' + sel[1]]; paint(); }
      else if (k === 'ArrowRight') { dir = 'a'; step(1); paint(); } else if (k === 'ArrowLeft') { dir = 'a'; step(-1); paint(); }
      else if (k === 'ArrowDown') { dir = 'd'; step(1); paint(); } else if (k === 'ArrowUp') { dir = 'd'; step(-1); paint(); }
      else if (k === 'Tab' || k === 'Enter') {
        var wi = wordAt(sel[0], sel[1], dir), nxt = P.words[(wi + (e.shiftKey ? P.words.length - 1 : 1)) % P.words.length];
        dir = nxt.d ? 'd' : 'a'; sel = [nxt.r, nxt.col]; paint();
      } else { return; }
      e.preventDefault();
    });
    bCheck.onclick = function () {
      var bad = 0;
      for (var r = 0; r < P.rows; r++) { for (var c = 0; c < P.cols; c++) {
        if (!P.cells[r][c] || !val[r][c]) { continue; }
        if (val[r][c] === P.cells[r][c].ans) { marks[r + ',' + c] = 'ok'; } else { marks[r + ',' + c] = 'bad'; bad++; }
      } }
      paint(); api.status(bad ? bad + ' letter' + (bad > 1 ? 's are' : ' is') + ' wrong (red)' : 'All the letters so far are right!');
    };
    bLetter.onclick = function () { if (won) { return; } val[sel[0]][sel[1]] = P.cells[sel[0]][sel[1]].ans; step(1); paint(); checkWin(); };
    bWord.onclick = function () {
      if (won) { return; }
      var w = P.words[wordAt(sel[0], sel[1], dir)];
      for (var k = 0; k < w.w.length; k++) { val[w.d ? w.r + k : w.r][w.d ? w.col : w.col + k] = w.w[k]; }
      paint(); checkWin();
    };
    reset();
    return { reset: reset, destroy: function () { } };
  });
  NG._cross = { build: build };
})();
