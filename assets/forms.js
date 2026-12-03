/*
 * Sends the site's forms to your inbox through Web3Forms (https://web3forms.com).
 * One access key works for every form on the site; the email subject says
 * which form it came from. Paste your key below.
 */
var WEB3FORMS_ACCESS_KEY = 'fd40d450-1183-4018-9cf7-0b12793561b0';

(function () {
  var FORM_NAMES = {
    'index.html': 'Join Our Circle (Home page)',
    'workshop.html': 'Get Notified (Workshop page)',
    'contact.html': 'Get in Touch (Contact page)'
  };

  function pageFile() {
    var f = location.pathname.split('/').pop();
    return f || 'index.html';
  }

  function labelOf(el) {
    var l = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.name || '';
    // Wix doubles some labels, e.g. "Phone. Phone"
    var parts = l.split('. ');
    if (parts.length === 2 && parts[0] === parts[1]) l = parts[0];
    return l.trim();
  }

  function checkboxText(cb) {
    var lab = cb.closest('label');
    return lab ? lab.innerText.trim() : 'Checkbox';
  }

  // Wix draws the checkmark from data-checked on the wrapper; keep it in sync.
  function syncCheckbox(cb) {
    var wrap = cb.closest('[data-checked]');
    if (wrap) wrap.setAttribute('data-checked', cb.checked ? 'true' : 'false');
  }

  function message(form, text, ok) {
    var box = form.querySelector('.web3forms-status');
    if (!box) {
      box = document.createElement('p');
      box.className = 'web3forms-status';
      box.setAttribute('role', 'status');
      box.style.cssText = 'margin:14px 0 0;font-size:16px;line-height:1.5;font-family:inherit;font-weight:600;width:100%;';
      form.appendChild(box);
    }
    box.style.color = ok ? '#2f5d3a' : '#a33a2b';
    box.textContent = text;
  }

  function collect(form) {
    var data = {};
    var groups = {};
    form.querySelectorAll('input, textarea, select').forEach(function (el) {
      if (el.type === 'checkbox') {
        if (el.name) {
          (groups[el.name] = groups[el.name] || []);
          if (el.checked) groups[el.name].push(checkboxText(el));
        } else {
          data[checkboxText(el)] = el.checked ? 'Yes' : 'No';
        }
        return;
      }
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') return;
      var key = labelOf(el);
      if (!key) return;
      if (el.type === 'email') key = 'email'; // Web3Forms uses this as the reply-to address
      if (el.value.trim()) data[key] = el.value.trim();
    });
    Object.keys(groups).forEach(function (g) {
      data[g] = groups[g].length ? groups[g].join(', ') : '(none selected)';
    });
    return { data: data, groups: groups };
  }

  function requiredGroupMissing(form, groups) {
    var missing = null;
    form.querySelectorAll('[aria-required="true"]').forEach(function (g) {
      var cb = g.querySelector('input[type="checkbox"][name]');
      if (cb && !groups[cb.name].length) missing = cb.name;
    });
    return missing;
  }

  function addCheckmarkStyle() {
    // Wix inserted the tick icon with its own script; draw it with CSS instead.
    var css =
      '[data-hook="checkbox-core"] input:checked + span{background:#2b2a28;border-color:#2b2a28}' +
      '[data-hook="checkbox-core"] input:checked + span [data-hook="icon-wrapper"]{display:flex;align-items:center;justify-content:center;width:100%;height:100%}' +
      '[data-hook="checkbox-core"] input:checked + span [data-hook="icon-wrapper"]::after{content:"";width:35%;height:60%;border:solid #fff;border-width:0 2px 2px 0;transform:translateY(-10%) rotate(45deg)}' +
      '[data-hook="checkbox-core"] input:focus-visible + span{outline:2px solid #2b2a28;outline-offset:2px}';
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  }

  function init() {
    var forms = document.querySelectorAll('form');
    if (!forms.length) return;
    addCheckmarkStyle();
    forms.forEach(function (form) {
      form.setAttribute('novalidate', '');
      form.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
        cb.addEventListener('change', function () { syncCheckbox(cb); });
      });

      var btn = form.querySelector('[data-hook="submit-button"]') || form.querySelector('button[type="submit"]');
      var sending = false;

      function submit(e) {
        if (e) e.preventDefault();
        if (sending) return;
        // native checks for required text/email fields
        var firstBad = Array.prototype.find.call(form.querySelectorAll('input, textarea'), function (el) {
          return !el.checkValidity();
        });
        if (firstBad) { firstBad.reportValidity(); firstBad.focus(); return; }

        var c = collect(form);
        var missingGroup = requiredGroupMissing(form, c.groups);
        if (missingGroup) { message(form, 'Please choose at least one option for: ' + missingGroup, false); return; }

        if (!WEB3FORMS_ACCESS_KEY || WEB3FORMS_ACCESS_KEY.indexOf('YOUR_') === 0) {
          message(form, 'This form is not connected yet (missing Web3Forms access key).', false);
          return;
        }

        var formName = FORM_NAMES[pageFile()] || document.title;
        var payload = Object.assign({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: 'New website message: ' + formName,
          from_name: 'Rena Calligraphy website',
          form: formName
        }, c.data);

        sending = true;
        var label = btn && btn.querySelector('span');
        var oldText = label ? label.textContent : '';
        if (label) label.textContent = 'Sending…';
        message(form, '', true);

        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        })
          .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
          .then(function (res) {
            if (res && res.success) {
              form.reset();
              form.querySelectorAll('input[type="checkbox"]').forEach(syncCheckbox);
              message(form, 'Thank you! Your message has been sent.', true);
            } else {
              message(form, 'Sorry, something went wrong. Please try again or email renauogata@gmail.com.', false);
            }
          })
          .catch(function () {
            message(form, 'Sorry, the message could not be sent. Please check your connection and try again.', false);
          })
          .then(function () {
            sending = false;
            if (label) label.textContent = oldText;
          });
      }

      form.addEventListener('submit', submit);
      if (btn) btn.addEventListener('click', submit);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
