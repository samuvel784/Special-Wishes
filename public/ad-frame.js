// Applies one Adsterra unit inside its own (sandboxed) iframe window, so each unit has its own `atOptions`
// global and its own document.write target. The page that embeds this validates the unit first; this file
// validates again because it is the last line of defence before a third-party script is requested.
(function () {
  'use strict';
  var p = new URLSearchParams(location.hash.slice(1));
  var key = p.get('k') || '';
  var src = p.get('s') || '';
  var nonce = (p.get('n') || '').replace(/[^a-zA-Z0-9_-]/g, '');
  var w = parseInt(p.get('w'), 10);
  var h = parseInt(p.get('h'), 10);

  function report(ok) {
    try { parent.postMessage({ sw: 'ad', n: nonce, ok: ok }, '*'); } catch (e) { /* no parent */ }
  }

  var valid =
    /^[a-f0-9]{32}$/.test(key) &&
    w > 0 && w <= 1000 && h > 0 && h <= 1000 &&
    /^https:\/\/[^\s"'<>]+$/.test(src) &&
    src.indexOf(key) !== -1;
  if (!valid) { report(false); return; }

  // Same shape as the snippet the provider supplies.
  window.atOptions = { key: key, format: 'iframe', height: h, width: w, params: {} };
  document.write('<script type="text/javascript" src="' + src + '"><\/script>');

  window.addEventListener('load', function () {
    setTimeout(function () {
      report(document.querySelectorAll('body > *:not(script)').length > 0);
    }, 1500);
  });
})();
