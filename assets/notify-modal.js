/*
 * "Keep me updated" pop-up on the Store page.
 * Any link with data-notify-modal opens a small form (name + email) that is
 * sent to your inbox through Web3Forms, so you can email people when new
 * products launch. Uses the same access key as assets/forms.js.
 */
(function () {
  var KEY = (typeof WEB3FORMS_ACCESS_KEY !== 'undefined' && WEB3FORMS_ACCESS_KEY) || 'fd40d450-1183-4018-9cf7-0b12793561b0';
  var FORM_NAME = 'Store – Notify me about new products';
  var overlay, form, statusBox, lastFocus;

  var CSS =
    '.nm-overlay{position:fixed;inset:0;z-index:100000;background:rgba(30,28,26,.55);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .25s ease}' +
    '.nm-overlay.nm-open{opacity:1}' +
    '.nm-box{position:relative;background:#fbf9f6;color:#2b2a28;width:100%;max-width:440px;border-radius:14px;padding:40px 34px 32px;box-shadow:0 12px 40px rgba(0,0,0,.3);transform:translateY(20px);transition:transform .25s ease;font-family:"ibm-plex-mono",monospace;box-sizing:border-box}' +
    '.nm-open .nm-box{transform:none}' +
    '.nm-close{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;background:none;font-size:26px;line-height:1;color:#2b2a28;cursor:pointer;border-radius:50%}' +
    '.nm-close:hover{background:rgba(0,0,0,.06)}' +
    '.nm-box h2{font-family:aboreto,serif;font-weight:400;font-size:24px;letter-spacing:.08em;margin:0 0 8px;text-align:center}' +
    '.nm-box p.nm-sub{font-family:\"cormorant garamond\",serif;font-weight:700;font-size:20px;line-height:1.3;margin:0 0 22px;text-align:center}' +
    '.nm-box label{display:block;font-size:13px;letter-spacing:.04em;margin:0 0 6px}' +
    '.nm-box input{display:block;width:100%;box-sizing:border-box;padding:11px 12px;margin:0 0 16px;border:1px solid #8a8580;border-radius:6px;background:#fff;font:inherit;font-size:15px;color:#2b2a28}' +
    '.nm-box input:focus{outline:2px solid #2b2a28;outline-offset:1px;border-color:#2b2a28}' +
    '.nm-submit{display:block;width:100%;margin-top:6px;padding:13px;border:0;border-radius:30px;background:#2b2a28;color:#fff;font-family:aboreto,serif;font-size:15px;letter-spacing:.1em;cursor:pointer;transition:opacity .2s}' +
    '.nm-submit:hover{opacity:.85}.nm-submit:disabled{opacity:.6;cursor:default}' +
    '.nm-status{margin:14px 0 0;font-size:15px;font-weight:600;line-height:1.5;text-align:center;min-height:0}' +
    '.nm-done .nm-fields{display:none}';

  function build() {
    var s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);

    overlay = document.createElement('div');
    overlay.className = 'nm-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="nm-box" role="dialog" aria-modal="true" aria-labelledby="nm-title">' +
      '<button type="button" class="nm-close" aria-label="Close">&times;</button>' +
      '<h2 id="nm-title">Keep Me Updated</h2>' +
      '<p class="nm-sub">Be the first to know when new pieces arrive in the store.</p>' +
      '<form novalidate>' +
      '<div class="nm-fields">' +
      '<label for="nm-name">Name *</label><input id="nm-name" name="name" type="text" autocomplete="name" required>' +
      '<label for="nm-email">Email *</label><input id="nm-email" name="email" type="email" autocomplete="email" required>' +
      '<button type="submit" class="nm-submit">Notify Me</button>' +
      '</div>' +
      '<p class="nm-status" role="status"></p>' +
      '</form></div>';
    document.body.appendChild(overlay);

    form = overlay.querySelector('form');
    statusBox = overlay.querySelector('.nm-status');
    overlay.querySelector('.nm-close').addEventListener('click', close);
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function (e) {
      if (overlay.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trapFocus(e);
    });
    form.addEventListener('submit', submit);
  }

  function trapFocus(e) {
    var f = Array.prototype.filter.call(overlay.querySelectorAll('button, input'), function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(e) {
    if (e) e.preventDefault();
    if (!overlay) build();
    lastFocus = document.activeElement;
    form.reset();
    form.classList.remove('nm-done');
    statusBox.textContent = '';
    overlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { overlay.classList.add('nm-open'); });
    setTimeout(function () { form.querySelector('#nm-name').focus(); }, 50);
  }

  function close() {
    overlay.classList.remove('nm-open');
    document.documentElement.style.overflow = '';
    setTimeout(function () { overlay.hidden = true; }, 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function say(text, ok) {
    statusBox.style.color = ok ? '#2f5d3a' : '#a33a2b';
    statusBox.textContent = text;
  }

  function submit(e) {
    e.preventDefault();
    var bad = Array.prototype.find.call(form.querySelectorAll('input'), function (el) { return !el.checkValidity(); });
    if (bad) { bad.reportValidity(); bad.focus(); return; }
    var btn = form.querySelector('.nm-submit');
    var name = form.name.value.trim(), email = form.email.value.trim();
    btn.disabled = true;
    btn.textContent = 'Sending…';
    say('', true);
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: KEY,
        subject: 'New website message: ' + FORM_NAME,
        from_name: 'Rena Calligraphy website',
        form: FORM_NAME,
        Name: name,
        email: email
      })
    })
      .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
      .then(function (res) {
        if (res && res.success) {
          form.classList.add('nm-done');
          say('Thank you, ' + name + '! We’ll email you when new products arrive.', true);
        } else {
          say('Sorry, something went wrong. Please try again.', false);
        }
      })
      .catch(function () { say('Sorry, it could not be sent. Please check your connection and try again.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Notify Me'; });
  }

  function init() {
    document.querySelectorAll('[data-notify-modal]').forEach(function (a) {
      a.addEventListener('click', open);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
