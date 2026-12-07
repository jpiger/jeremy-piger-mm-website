---
title:  "Historical U.S. Recession Probabilities"
layout: single
classes: wide
permalink: /recession_probs/chart/
author_profile: true
---
{% assign rp = site.data.recession_probs %}
{% assign first = rp.first_month | append: "-01" | date: "%B %Y" %}
{% assign last = rp.last_month | append: "-01" | date: "%B %Y" %}

<style>
  .rc-wrap { margin: 0.5em 0 1em; }
  .rc-sub { font-size: 1em; color: #494e52; margin: 0 0 0.75em; }
  #recession-chart { position: relative; width: 100%; outline: none; touch-action: pan-y; }
  #recession-chart:focus-visible { box-shadow: 0 0 0 2px #7a8288; border-radius: 4px; }
  #recession-chart svg { display: block; overflow: visible; }
  .rc-rec   { fill: #d9d9d9; }
  .rc-grid  { stroke: #e6e6e6; stroke-width: 1; }
  .rc-axis  { stroke: #8c8c8c; stroke-width: 1; }
  .rc-label { fill: #494e52; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
  .rc-line  { fill: none; stroke: #4b4b91; stroke-width: 2; stroke-linejoin: round; }
  .rc-cross { stroke: #494e52; stroke-width: 1; stroke-dasharray: 3 3; pointer-events: none; }
  .rc-dot   { fill: #4b4b91; stroke: #fff; stroke-width: 2; pointer-events: none; }
  .rc-hit   { cursor: crosshair; }
  .rc-tip { position: absolute; display: none; pointer-events: none; background: #fff; border: 1px solid #c8c8c8;
            border-radius: 4px; padding: 6px 10px; box-shadow: 0 2px 6px rgba(0,0,0,.12); white-space: nowrap;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
  .rc-tip-value { font-size: 18px; font-weight: 700; color: #222; line-height: 1.2; }
  .rc-tip-month { font-size: 13px; color: #494e52; }
  .rc-tip-rec { font-size: 12px; color: #6f6f6f; margin-top: 2px; }
  .rc-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .rc-legend { font-size: 0.8em; color: #494e52; margin: 0.25em 0 0; }
  .rc-legend span { display: inline-block; width: 14px; height: 10px; background: #d9d9d9; margin-right: 6px; vertical-align: -1px; }
  .rc-notes { font-size: 0.85em; color: #494e52; }
</style>

<p class="rc-sub">{{ first }} &ndash; {{ last }}. Release date: {{ rp.release_date_long }}.</p>

<div class="rc-wrap">
  <div id="recession-chart" aria-describedby="rc-help"></div>
  <p class="rc-legend"><span></span>NBER recessions</p>
</div>

<p id="rc-help" class="rc-notes">Hover over the chart to see the probability for each month.</p>

<p class="rc-notes">Notes: {{ rp.notes }}</p>

<p class="rc-notes">Data: <a href="{{ '/assets/files/' | relative_url }}{{ rp.data_file }}">Excel file</a> &middot;
<a href="https://fred.stlouisfed.org/series/RECPROUSM156N">FRED</a> &middot;
<a href="{{ '/recession_probs/' | relative_url }}">Back to U.S. Recession Probabilities</a></p>

<p class="rc-notes">Questions? <a href="{% link _pages/recession_probs_faq.md %}">See the FAQ.</a></p>

<script type="application/json" id="recession-data">{{ rp | jsonify }}</script>
<script src="{{ '/assets/js/recession-chart.js' | relative_url }}"></script>
