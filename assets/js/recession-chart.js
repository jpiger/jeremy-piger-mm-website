/* Interactive chart of historical U.S. recession probabilities.
 * Reads its data from <script type="application/json" id="recession-data">
 * (written each month into _data/recession_probs.json by the update pipeline)
 * and draws an SVG into #recession-chart. Hover, touch or arrow keys move a
 * crosshair that shows the month and probability. No external libraries. */
(function () {
  "use strict";

  var dataEl = document.getElementById("recession-data");
  var root = document.getElementById("recession-chart");
  if (!dataEl || !root) return;
  var D = JSON.parse(dataEl.textContent);

  var SVGNS = "http://www.w3.org/2000/svg";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];

  // month "YYYY-MM" -> integer index (months since year 0)
  function mi(s) { return (+s.slice(0, 4)) * 12 + (+s.slice(5, 7)) - 1; }
  function monthName(i) { return MONTHS[i % 12] + " " + Math.floor(i / 12); }
  function pct(p) { return (100 * p).toFixed(1) + "%"; }

  var t0 = mi(D.months[0]);
  var n = D.probs.length;
  var recs = D.recessions.map(function (r) { return [mi(r[0]), mi(r[1])]; });
  function inRecession(i) {
    for (var k = 0; k < recs.length; k++) if (i >= recs[k][0] && i <= recs[k][1]) return true;
    return false;
  }

  function el(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Tooltip (HTML, positioned over the SVG)
  var tip = document.createElement("div");
  tip.className = "rc-tip";
  tip.setAttribute("aria-hidden", "true");
  var tipVal = document.createElement("div"); tipVal.className = "rc-tip-value";
  var tipMonth = document.createElement("div"); tipMonth.className = "rc-tip-month";
  var tipRec = document.createElement("div"); tipRec.className = "rc-tip-rec";
  tipRec.textContent = "NBER recession";
  tip.appendChild(tipVal); tip.appendChild(tipMonth); tip.appendChild(tipRec);

  var live = document.createElement("div");           // screen-reader readout
  live.className = "rc-sr"; live.setAttribute("aria-live", "polite");

  var svg, plot, cross, dot, overlay, geom, current = null;

  function draw() {
    var W = root.clientWidth || 700;
    var H = Math.max(260, Math.min(460, Math.round(W * 0.55)));
    var m = { top: 12, right: 14, bottom: 28, left: 44 };
    var w = W - m.left - m.right, h = H - m.top - m.bottom;
    function x(i) { return m.left + (i / (n - 1)) * w; }        // i = position in data
    function y(p) { return m.top + (1 - p) * h; }
    geom = { m: m, w: w, h: h, x: x, y: y, W: W, H: H };

    if (svg) svg.remove();
    svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img",
                      "aria-label": "Line chart of recession probabilities from " + monthName(t0) +
                      " to " + monthName(t0 + n - 1) + ", with NBER recessions shaded." });
    root.insertBefore(svg, root.firstChild);

    // NBER recession shading
    recs.forEach(function (r) {
      var a = Math.max(0, r[0] - t0), b = Math.min(n - 1, r[1] - t0 + 1);
      if (b < 0 || a > n - 1) return;
      el("rect", { x: x(a), y: m.top, width: Math.max(1, x(b) - x(a)), height: h, "class": "rc-rec" }, svg);
    });

    // Gridlines and y labels (every 10%)
    for (var g = 0; g <= 10; g++) {
      var yy = y(g / 10);
      el("line", { x1: m.left, x2: m.left + w, y1: yy, y2: yy, "class": g === 0 ? "rc-axis" : "rc-grid" }, svg);
      if (g % (W < 520 ? 2 : 1) === 0) {
        var lab = el("text", { x: m.left - 6, y: yy, dy: "0.32em", "text-anchor": "end", "class": "rc-label" }, svg);
        lab.textContent = (g * 10) + "%";
      }
    }

    // x labels: every 5 years (10 on narrow screens), placed at January
    var firstYear = Math.floor(t0 / 12), lastYear = Math.floor((t0 + n - 1) / 12);
    var step = W < 520 ? 10 : 5;
    for (var yr = Math.ceil(firstYear / step) * step; yr <= lastYear; yr += step) {
      var i = yr * 12 - t0;
      if (i < 0 || i > n - 1) continue;
      el("line", { x1: x(i), x2: x(i), y1: m.top + h, y2: m.top + h + 4, "class": "rc-axis" }, svg);
      var xl = el("text", { x: x(i), y: m.top + h + 18, "text-anchor": "middle", "class": "rc-label" }, svg);
      xl.textContent = yr;
    }

    // Probability line
    var d = "";
    for (var k = 0; k < n; k++) d += (k ? "L" : "M") + x(k).toFixed(1) + "," + y(D.probs[k]).toFixed(1);
    el("path", { d: d, "class": "rc-line" }, svg);

    // Crosshair + point
    cross = el("line", { y1: m.top, y2: m.top + h, "class": "rc-cross", visibility: "hidden" }, svg);
    dot = el("circle", { r: 4.5, "class": "rc-dot", visibility: "hidden" }, svg);

    // Hit area: the whole plot, so readers aim at a date, not the line
    overlay = el("rect", { x: m.left, y: m.top, width: w, height: h, fill: "transparent", "class": "rc-hit" }, svg);
    overlay.addEventListener("pointermove", onPointer);
    overlay.addEventListener("pointerdown", onPointer);
    overlay.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });

    if (current !== null) show(current);
  }

  function onPointer(e) {
    var r = svg.getBoundingClientRect();
    var px = e.clientX - r.left;
    var i = Math.round(((px - geom.m.left) / geom.w) * (n - 1));
    show(Math.max(0, Math.min(n - 1, i)));
  }

  function show(i) {
    current = i;
    var cx = geom.x(i), cy = geom.y(D.probs[i]);
    cross.setAttribute("x1", cx); cross.setAttribute("x2", cx);
    cross.setAttribute("visibility", "visible");
    dot.setAttribute("cx", cx); dot.setAttribute("cy", cy);
    dot.setAttribute("visibility", "visible");

    var rec = inRecession(t0 + i);
    tipVal.textContent = pct(D.probs[i]);
    tipMonth.textContent = monthName(t0 + i);
    tipRec.style.display = rec ? "block" : "none";
    tip.style.display = "block";

    // keep the tooltip inside the chart; flip to the left near the right edge
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = cx + 12;
    if (left + tw > geom.W - 4) left = cx - 12 - tw;
    var top = Math.max(geom.m.top, Math.min(cy - th / 2, geom.m.top + geom.h - th));
    tip.style.left = left + "px";
    tip.style.top = top + "px";

    live.textContent = monthName(t0 + i) + ": " + pct(D.probs[i]) + (rec ? ", NBER recession" : "");
  }

  function hide() {
    current = null;
    if (cross) cross.setAttribute("visibility", "hidden");
    if (dot) dot.setAttribute("visibility", "hidden");
    tip.style.display = "none";
  }

  // Keyboard: focus the chart, then arrows move one month, PageUp/Down one year
  root.tabIndex = 0;
  root.addEventListener("keydown", function (e) {
    var i = current === null ? n - 1 : current;
    var moves = { ArrowLeft: -1, ArrowRight: 1, PageDown: -12, PageUp: 12 };
    if (e.key in moves) i += moves[e.key];
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = n - 1;
    else if (e.key === "Escape") { hide(); return; }
    else return;
    e.preventDefault();
    show(Math.max(0, Math.min(n - 1, i)));
  });
  root.addEventListener("focus", function () { if (current === null) show(n - 1); });
  root.addEventListener("blur", hide);

  root.appendChild(tip);
  root.appendChild(live);
  draw();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(draw, 100);
  });
})();
