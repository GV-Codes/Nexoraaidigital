/* Nexora game cupboard - shared helpers. Each game file registers itself here. */
(function () {
  'use strict';
  var NG = window.NexoraGames = window.NexoraGames || { games: {} };
  NG.register = function (id, make) { NG.games[id] = make; };
  NG.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (html != null) { e.innerHTML = html; }
    return e;
  };
  NG.rand = function (n) { return Math.floor(Math.random() * n); };
  NG.shuffle = function (a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = NG.rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  /* difficulty selector: returns {el, get()} */
  NG.levels = function (names, start, onChange) {
    var box = NG.el('div', 'glevels'), cur = start || 0, btns = [];
    names.forEach(function (n, i) {
      var b = NG.el('button', 'glv' + (i === cur ? ' on' : ''), n);
      b.type = 'button';
      b.onclick = function () {
        cur = i; btns.forEach(function (x, k) { x.classList.toggle('on', k === i); });
        if (onChange) { onChange(i); }
      };
      btns.push(b); box.appendChild(b);
    });
    return { el: box, get: function () { return cur; } };
  };
})();
