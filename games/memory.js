(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  var FACES = ['\uD83E\uDD8A', '\uD83D\uDC3C', '\uD83E\uDD81', '\uD83D\uDC38', '\uD83D\uDC19', '\uD83E\uDD8B', '\uD83D\uDC22', '\uD83E\uDD84', '\uD83D\uDC27', '\uD83D\uDC1D'];
  NG.register('memory', function (root, api) {
    var wrap = el('div', 'gwrap mem'); root.appendChild(wrap);
    var lv = NG.levels(['Easy', 'Medium', 'Hard'], 1);
    var score = el('div', 'gscore'), grid = el('div', 'mgrid');
    wrap.appendChild(lv.el); wrap.appendChild(score); wrap.appendChild(grid);
    var deck, cards, open, turn, locked, pts, known, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function drawScore() { score.innerHTML = '<span>You <b>' + pts.p + '</b></span><span>Computer <b>' + pts.c + '</b></span>'; }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      var faces = NG.shuffle(FACES.slice()).slice(0, 8);
      deck = NG.shuffle(faces.concat(faces));
      open = []; turn = 'p'; locked = false; pts = { p: 0, c: 0 }; known = {};
      grid.innerHTML = ''; cards = [];
      deck.forEach(function (f, i) {
        var c = el('button', 'mcard', '<span class="in"><span class="b">?</span><span class="f">' + f + '</span></span>');
        c.type = 'button'; c.setAttribute('aria-label', 'Card ' + (i + 1));
        c.onclick = function () { if (turn === 'p') { flip(i); } };
        cards.push(c); grid.appendChild(c);
      });
      drawScore(); api.status('Your turn: flip two cards');
    }
    function flip(i) {
      if (locked || cards[i].classList.contains('up') || cards[i].classList.contains('done')) { return; }
      cards[i].classList.add('up'); open.push(i); known[i] = deck[i];
      if (open.length === 2) { locked = true; later(resolve, 800); }
    }
    function resolve() {
      var a = open[0], b = open[1], who = turn;
      if (deck[a] === deck[b]) {
        [a, b].forEach(function (i) { cards[i].classList.remove('up'); cards[i].classList.add('done'); if (who === 'c') { cards[i].classList.add('cpu'); } delete known[i]; });
        pts[who]++; drawScore();
      } else {
        cards[a].classList.remove('up'); cards[b].classList.remove('up');
        turn = who === 'p' ? 'c' : 'p';
      }
      open = []; locked = false;
      if (pts.p + pts.c === 8) { end(); return; }
      if (turn === 'c') { api.status('Computer is playing\u2026'); later(cpuTurn, 600); }
      else { api.status(who === 'p' ? '<b>Match!</b> Go again' : 'Your turn: flip two cards'); }
    }
    function end() {
      turn = 'x';
      api.status(pts.p > pts.c ? '<b>You win ' + pts.p + ' to ' + pts.c + '!</b>' : pts.p < pts.c ? 'Computer wins ' + pts.c + ' to ' + pts.p + '.' : 'A tie: ' + pts.p + ' each.');
    }
    function unseen() {
      var r = [];
      cards.forEach(function (c, i) { if (!c.classList.contains('done') && !c.classList.contains('up')) { r.push(i); } });
      return r;
    }
    function cpuTurn() {
      if (turn !== 'c') { return; }
      var mem = [0.25, 0.65, 1][lv.get()], free = unseen(), i, j, first = -1, second = -1;
      // a remembered pair?
      var by = {};
      Object.keys(known).forEach(function (k) { (by[known[k]] = by[known[k]] || []).push(+k); });
      Object.keys(by).forEach(function (f) { if (by[f].length === 2 && first < 0 && Math.random() < mem) { first = by[f][0]; second = by[f][1]; } });
      locked = false;
      if (first < 0) {
        first = free[NG.rand(free.length)];
        flipCpu(first);
        var match = -1;
        Object.keys(known).forEach(function (k) { if (+k !== first && known[k] === deck[first] && Math.random() < mem) { match = +k; } });
        later(function () {
          if (match >= 0) { second = match; } else {
            var rest = unseen().filter(function (x) { return x !== first; });
            second = rest[NG.rand(rest.length)];
          }
          flipCpu(second); locked = true; later(resolve, 800);
        }, 700);
      } else {
        flipCpu(first);
        later(function () { flipCpu(second); locked = true; later(resolve, 800); }, 700);
      }
    }
    function flipCpu(i) { cards[i].classList.add('up'); open.push(i); known[i] = deck[i]; }
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    reset();
    return { reset: reset, destroy: function () { timers.forEach(clearTimeout); } };
  });
})();
