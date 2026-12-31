(function () {
  'use strict';
  var NG = window.NexoraGames, el = NG.el;
  var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function winner(b) {
    for (var i = 0; i < 8; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) { return { p: b[l[0]], line: l }; } }
    return null;
  }
  function full(b) { return b.every(Boolean); }
  function minimax(b, turn, depth) {
    var w = winner(b);
    if (w) { return w.p === 'O' ? 10 - depth : depth - 10; }
    if (full(b)) { return 0; }
    var best = turn === 'O' ? -99 : 99;
    for (var i = 0; i < 9; i++) {
      if (b[i]) { continue; }
      b[i] = turn;
      var s = minimax(b, turn === 'O' ? 'X' : 'O', depth + 1);
      b[i] = '';
      if (turn === 'O') { if (s > best) { best = s; } } else if (s < best) { best = s; }
    }
    return best;
  }
  function cpuMove(b, level) {
    var free = [], i;
    for (i = 0; i < 9; i++) { if (!b[i]) { free.push(i); } }
    var blunder = level === 0 ? 0.75 : level === 1 ? 0.25 : 0;
    if (Math.random() < blunder) { return free[NG.rand(free.length)]; }
    var best = -99, moves = [];
    free.forEach(function (m) {
      b[m] = 'O'; var s = minimax(b, 'X', 1); b[m] = '';
      if (s > best) { best = s; moves = [m]; } else if (s === best) { moves.push(m); }
    });
    return moves[NG.rand(moves.length)];
  }
  var X = '<svg viewBox="0 0 100 100"><path class="x" d="M20 20 80 80M80 20 20 80" pathLength="100"/></svg>';
  var O = '<svg viewBox="0 0 100 100"><circle class="o" cx="50" cy="50" r="32" pathLength="100"/></svg>';

  NG.register('tictactoe', function (root, api) {
    var wrap = el('div', 'gwrap ttt'); root.appendChild(wrap);
    var lv = NG.levels(['Easy', 'Medium', 'Unbeatable'], 1);
    var score = el('div', 'gscore'), board = el('div', 'tboard');
    wrap.appendChild(lv.el); wrap.appendChild(score); wrap.appendChild(board);
    var b, over, busy, tally = { x: 0, o: 0, d: 0 }, timer = null, cells = [];
    function drawScore() { score.innerHTML = '<span>You <b>' + tally.x + '</b></span><span>Draws <b>' + tally.d + '</b></span><span>Computer <b>' + tally.o + '</b></span>'; }
    function reset() {
      clearTimeout(timer);
      b = ['', '', '', '', '', '', '', '', '']; over = false; busy = false;
      board.innerHTML = ''; cells = [];
      for (var i = 0; i < 9; i++) {
        (function (i) {
          var c = el('button', 'tcell'); c.type = 'button'; c.setAttribute('aria-label', 'Square ' + (i + 1));
          c.onclick = function () { play(i); };
          cells.push(c); board.appendChild(c);
        })(i);
      }
      api.status('Your move: you are <b>X</b>');
      drawScore();
    }
    function put(i, p) { b[i] = p; cells[i].innerHTML = p === 'X' ? X : O; cells[i].classList.add('used'); }
    function check() {
      var w = winner(b);
      if (w) {
        over = true; w.line.forEach(function (i) { cells[i].classList.add('win'); });
        if (w.p === 'X') { tally.x++; api.status('<b>You win!</b> Press New game to play again'); } else { tally.o++; api.status('The computer wins. Try again!'); }
        drawScore(); return true;
      }
      if (full(b)) { over = true; tally.d++; api.status("It's a draw."); drawScore(); return true; }
      return false;
    }
    function play(i) {
      if (over || busy || b[i]) { return; }
      put(i, 'X');
      if (check()) { return; }
      busy = true; api.status('Computer is thinking\u2026');
      timer = setTimeout(function () {
        put(cpuMove(b, lv.get()), 'O'); busy = false;
        if (!check()) { api.status('Your move: you are <b>X</b>'); }
      }, 420);
    }
    lv.el.addEventListener('click', function () { setTimeout(reset, 0); });
    reset();
    return { reset: reset, destroy: function () { clearTimeout(timer); } };
  });
})();
