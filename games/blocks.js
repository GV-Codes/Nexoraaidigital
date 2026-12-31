(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el, W = 10, H = 20, CS = 24;
  var SHAPES = {
    I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    O: [[1,1],[1,1]],
    T: [[0,1,0],[1,1,1],[0,0,0]],
    S: [[0,1,1],[1,1,0],[0,0,0]],
    Z: [[1,1,0],[0,1,1],[0,0,0]],
    J: [[1,0,0],[1,1,1],[0,0,0]],
    L: [[0,0,1],[1,1,1],[0,0,0]]
  };
  var COLORS = { I: '#4dd8ff', O: '#ffd23f', T: '#b57bff', S: '#3ddc97', Z: '#ff5b6e', J: '#4f7bff', L: '#ff9f43' };
  function rot(m) { var n = m.length, r = []; for (var y = 0; y < n; y++) { r.push([]); for (var x = 0; x < n; x++) { r[y][x] = m[n - 1 - x][y]; } } return r; }
  function cell(ctx, x, y, color, size, alpha) {
    ctx.globalAlpha = alpha || 1;
    ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 1, y + 1, size - 2, 4);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 1, y + size - 5, size - 2, 4);
    ctx.globalAlpha = 1;
  }

  NG.register('blocks', function (root, api) {
    var wrap = el('div', 'gwrap blk'); root.appendChild(wrap);
    var row = el('div', 'brow'), cv = el('canvas', 'bcanvas'), side = el('div', 'bside');
    cv.width = W * CS; cv.height = H * CS;
    var nx = el('canvas', 'bnext'); nx.width = nx.height = 4 * 20;
    side.innerHTML = '<div class="box"><small>Score</small><b id="bsc">0</b></div><div class="box"><small>Lines</small><b id="bln">0</b></div><div class="box"><small>Level</small><b id="blv">1</b></div><div class="box"><small>Next</small></div>';
    side.lastChild.appendChild(nx);
    row.appendChild(cv); row.appendChild(side); wrap.appendChild(row);
    var pad = el('div', 'bpad');
    var defs = [['\u25C0', 'left', 'l'], ['\u21BB', 'rotate', 'r'], ['\u25B6', 'right', 'rt'], ['\u25BC', 'soft drop', 'd'], ['\u2913', 'hard drop', 'h']];
    wrap.appendChild(pad);
    var pb = el('button', 'gbtn', 'Pause'); pb.type = 'button'; wrap.appendChild(pb);
    var ctx = cv.getContext('2d'), nctx = nx.getContext('2d');
    var grid, cur, nextT, bag, score, lines, level, over, paused, raf, last, acc, hold = {};
    function refill() { if (!bag || !bag.length) { bag = NG.shuffle(Object.keys(SHAPES)); } return bag.pop(); }
    function spawn() {
      var t = nextT || refill(); nextT = refill();
      cur = { t: t, m: SHAPES[t].map(function (r) { return r.slice(); }), x: 0, y: 0 };
      cur.x = Math.floor((W - cur.m.length) / 2); cur.y = t === 'I' ? -1 : 0;
      if (hit(cur.m, cur.x, cur.y)) { over = true; api.status('Game over: score ' + score + '. Press New game.'); showOver(); }
      drawNext();
    }
    function hit(m, px, py) {
      for (var y = 0; y < m.length; y++) { for (var x = 0; x < m.length; x++) {
        if (!m[y][x]) { continue; }
        var gx = px + x, gy = py + y;
        if (gx < 0 || gx >= W || gy >= H) { return true; }
        if (gy >= 0 && grid[gy][gx]) { return true; }
      } }
      return false;
    }
    function lock() {
      for (var y = 0; y < cur.m.length; y++) { for (var x = 0; x < cur.m.length; x++) {
        if (cur.m[y][x] && cur.y + y >= 0) { grid[cur.y + y][cur.x + x] = cur.t; }
      } }
      var n = 0;
      for (var r = H - 1; r >= 0; r--) { if (grid[r].every(Boolean)) { grid.splice(r, 1); n++; r++; } }
      for (var k = 0; k < n; k++) { grid.unshift(new Array(W).fill('')); }
      if (n) { lines += n; score += [0, 100, 300, 500, 800][n] * level; level = 1 + Math.floor(lines / 10); }
      stats(); spawn();
    }
    function stats() { side.querySelector('#bsc').textContent = score; side.querySelector('#bln').textContent = lines; side.querySelector('#blv').textContent = level; }
    function move(dx) { if (!cur || over || paused) { return; } if (!hit(cur.m, cur.x + dx, cur.y)) { cur.x += dx; draw(); } }
    function rotate() {
      if (over || paused) { return; }
      var m = rot(cur.m), kicks = [0, -1, 1, -2, 2];
      for (var i = 0; i < kicks.length; i++) { if (!hit(m, cur.x + kicks[i], cur.y)) { cur.m = m; cur.x += kicks[i]; draw(); return; } }
    }
    function down(user) {
      if (over || paused) { return false; }
      if (!hit(cur.m, cur.x, cur.y + 1)) { cur.y++; if (user) { score += 1; stats(); } draw(); return true; }
      lock(); draw(); return false;
    }
    function hard() { if (over || paused) { return; } var n = 0; while (!hit(cur.m, cur.x, cur.y + 1)) { cur.y++; n++; } score += n * 2; lock(); draw(); }
    function ghostY() { var y = cur.y; while (!hit(cur.m, cur.x, y + 1)) { y++; } return y; }
    function draw() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = 'rgba(8,5,24,.85)'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
      for (var i = 1; i < W; i++) { ctx.beginPath(); ctx.moveTo(i * CS, 0); ctx.lineTo(i * CS, cv.height); ctx.stroke(); }
      for (var j = 1; j < H; j++) { ctx.beginPath(); ctx.moveTo(0, j * CS); ctx.lineTo(cv.width, j * CS); ctx.stroke(); }
      for (var y = 0; y < H; y++) { for (var x = 0; x < W; x++) { if (grid[y][x]) { cell(ctx, x * CS, y * CS, COLORS[grid[y][x]], CS); } } }
      if (cur && !over) {
        var gy = ghostY();
        for (var yy = 0; yy < cur.m.length; yy++) { for (var xx = 0; xx < cur.m.length; xx++) {
          if (!cur.m[yy][xx]) { continue; }
          cell(ctx, (cur.x + xx) * CS, (gy + yy) * CS, COLORS[cur.t], CS, 0.22);
          if (cur.y + yy >= 0) { cell(ctx, (cur.x + xx) * CS, (cur.y + yy) * CS, COLORS[cur.t], CS); }
        } }
      }
    }
    function drawNext() {
      nctx.clearRect(0, 0, 80, 80); var m = SHAPES[nextT], n = m.length, s = n === 4 ? 18 : 22, off = (80 - n * s) / 2;
      for (var y = 0; y < n; y++) { for (var x = 0; x < n; x++) { if (m[y][x]) { cell(nctx, off + x * s, off + y * s - (n === 4 ? s / 2 : 0), COLORS[nextT], s); } } }
    }
    function showOver() {
      var o = el('div', 'gover', '<div><h3>Game over</h3><p>Score ' + score + ' \u00B7 ' + lines + ' lines</p></div>');
      var b = el('button', 'gbtn on', 'Play again'); b.type = 'button'; b.onclick = reset; o.firstChild.appendChild(b); root.appendChild(o);
    }
    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!last) { last = t; }
      var dt = t - last; last = t;
      if (over || paused) { return; }
      acc += dt;
      var speed = Math.max(90, 820 - (level - 1) * 70);
      while (acc >= speed) { acc -= speed; down(false); if (over) { break; } }
    }
    function reset() {
      var o = root.querySelector('.gover'); if (o) { o.remove(); }
      grid = []; for (var y = 0; y < H; y++) { grid.push(new Array(W).fill('')); }
      score = 0; lines = 0; level = 1; over = false; paused = false; acc = 0; last = 0; bag = null; nextT = null;
      pb.textContent = 'Pause'; stats(); spawn(); draw();
      api.status('Arrows to move, up to turn, space to drop');
    }
    pb.onclick = function () { if (over) { return; } paused = !paused; pb.textContent = paused ? 'Resume' : 'Pause'; api.status(paused ? 'Paused' : 'Arrows to move, up to turn, space to drop'); };
    function act(k) { if (k === 'l') { move(-1); } else if (k === 'rt') { move(1); } else if (k === 'r') { rotate(); } else if (k === 'd') { down(true); } else if (k === 'h') { hard(); } }
    defs.forEach(function (d) {
      var b = el('button', '', d[0]); b.type = 'button'; b.setAttribute('aria-label', d[1]); pad.appendChild(b);
      var rep = null, first = null;
      function stop() { clearTimeout(first); clearInterval(rep); rep = first = null; }
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); act(d[2]);
        if (d[2] === 'l' || d[2] === 'rt' || d[2] === 'd') { first = setTimeout(function () { rep = setInterval(function () { act(d[2]); }, 70); }, 260); }
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, stop); });
    });
    function onKey(e) {
      var k = e.key;
      if (e.ctrlKey || e.metaKey || e.altKey) { return; }
      if (k === 'ArrowLeft' || k === 'a') { act('l'); } else if (k === 'ArrowRight' || k === 'd') { act('rt'); }
      else if (k === 'ArrowUp' || k === 'w') { act('r'); } else if (k === 'ArrowDown' || k === 's') { act('d'); }
      else if (k === ' ') { act('h'); } else if (k === 'p' || k === 'P') { pb.onclick(); } else { return; }
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    reset(); raf = requestAnimationFrame(loop);
    return { reset: reset, destroy: function () { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); } };
  });
})();
