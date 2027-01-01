/* EdwardsApps — enquiry form (enquiry.html).
   Sends the enquiry as JSON to Studiobooks (EdwardsApps' own back office,
   formerly EdwardsApps Connect) so it lands in Peter's pipeline. On ANY
   problem — network down, endpoint moved, non-2xx response, slow reply — the
   page shows the visitor what they wrote, with a copy button and the address to
   send it to, so nothing is lost and nobody is sent to a mail program they may
   not use. Without JS (or fetch) the form's own mailto action still works. */
(function () {
  'use strict';

  // Where enquiries land: the websiteEnquiry function in Studiobooks (Base44).
  // If the app ever moves, update this one line — the copy-and-email
  // panel covers visitors in the meantime.
  const ENDPOINT = 'https://studiobooks.app/functions/websiteEnquiry';

  // Which company the enquiry belongs to. Studiobooks routes each submission by
  // this key and rejects one without it. It is a routing key meant for a public
  // website, not a secret; it is shown in Studiobooks under Settings > Website.
  const ENQUIRY_KEY = 'd4398b6eb9bb6726767ffde30fca2efa56643fd2727ff0e5';

  var form = document.getElementById('enquiry-form');
  if (!form || typeof window.fetch !== 'function') return;

  var success = document.getElementById('enquiry-success');
  var fallback = document.getElementById('enquiry-fallback');
  var copyBox = document.getElementById('enquiry-copy');
  var copyNote = fallback.querySelector('.enquiry-copy-note');
  var submit = form.querySelector('button[type="submit"]');
  var submitLabel = submit.textContent;

  function value(name) {
    var field = form.elements[name];
    return field && field.value ? field.value.trim() : '';
  }

  // The exact payload the Studiobooks backend expects.
  function payload() {
    return {
      enquiry_key: ENQUIRY_KEY,
      name: value('name'),
      email: value('email'),
      company: value('company'),
      phone: value('phone'),
      message: value('message'),
      app_interest: value('app_interest'),
      page: 'enquiry.html',
      website: value('website') // honeypot — people leave it empty
    };
  }

  function asText(data) {
    var lines = ['Name: ' + data.name, 'Email: ' + data.email];
    if (data.company) lines.push('Company: ' + data.company);
    if (data.phone) lines.push('Phone: ' + data.phone);
    if (data.app_interest) lines.push('About: ' + data.app_interest);
    return lines.join('\n') + '\n\n' + data.message;
  }

  function showSuccess() {
    form.hidden = true;
    success.hidden = false;
    success.focus();
  }

  function showFallback(data) {
    copyBox.value = asText(data);
    copyNote.textContent = '';
    form.hidden = true;
    fallback.hidden = false;
    fallback.focus();
  }

  document.getElementById('enquiry-copy-button').addEventListener('click', function () {
    function selectIt() {
      copyBox.focus();
      copyBox.select();
      copyNote.textContent = 'Your enquiry is selected. Copy it, then paste it into an email.';
    }
    if (!navigator.clipboard) { selectIt(); return; }
    navigator.clipboard.writeText(copyBox.value).then(function () {
      copyNote.textContent = 'Copied. Paste it into an email to peter@edwardsapps.co.uk.';
    }, selectIt);
  });

  // Back to the form with everything still filled in.
  document.getElementById('enquiry-retry').addEventListener('click', function () {
    fallback.hidden = true;
    form.hidden = false;
    submit.disabled = false;
    submit.textContent = submitLabel;
    submit.focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var data = payload();
    submit.disabled = true;
    submit.textContent = 'Sending…';

    // Give a struggling connection a fair chance, then show the copy-and-email
    // panel rather than leaving the visitor watching a stuck button.
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 12000) : null;

    var done = false;
    function settle(delivered) {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      if (delivered) {
        showSuccess();
      } else {
        showFallback(data);
      }
    }

    try {
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller ? controller.signal : undefined
      }).then(
        function (res) { settle(res.ok); },
        function () { settle(false); }
      );
    } catch (err) {
      settle(false);
    }
  });
})();
