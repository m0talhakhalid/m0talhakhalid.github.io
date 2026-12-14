/**
 * The postbox for the contact postcard on m0talhakhalid.github.io.
 * Every card is emailed to you from your own Gmail, with the visitor's address
 * as Reply-To when they give one, so replying just works.
 *
 * Set it up once (about five minutes):
 *  1. Open https://script.google.com, start a new project, and paste this whole
 *     file over the code that is there. Save.
 *  2. Deploy > New deployment > Select type: Web app.
 *     Execute as: Me.  Who has access: Anyone.  Deploy.
 *  3. Google asks you to authorise it to send email as you. Allow it. If it says
 *     the app is not verified, choose Advanced, then "Go to ... (unsafe)": it is
 *     your own script, so that is expected.
 *  4. Copy the Web app URL (it ends in /exec) and put it in data-endpoint on
 *     <form id="letter"> in index.html. Opening that URL in a browser should
 *     say the postbox is open.
 */
var MAX_PER_DAY = 40;   // a ceiling, so a flood of cards cannot use up your Gmail quota

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return reply_({ ok: false, message: 'bad request' }); }
  if (d.website) return reply_({ ok: true });              // the hidden field: only bots fill it in
  var message = clip_(d.message, 5000), topic = clip_(d.topic, 80);
  if (!message && !topic) return reply_({ ok: false, message: 'the card was empty' });
  var name = clip_(d.name, 120), org = clip_(d.org, 160), email = clip_(d.email, 200), page = clip_(d.page, 300);

  var cache = CacheService.getScriptCache(), key = 'cards-' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
  var n = Number(cache.get(key) || 0);
  if (n >= MAX_PER_DAY) return reply_({ ok: false, message: 'the postbox is full for today' });
  cache.put(key, String(n + 1), 21600);

  var subject = 'Postcard from ' + (name || 'a visitor') + (org ? ', ' + org : '') + (topic ? ' (' + topic + ')' : '');
  var body = ['Hello Talha,', '', message || '(no message)', '',
    'From: ' + (name || '-'), 'At: ' + (org || '-'), 'About: ' + (topic || '-'),
    'Reply to: ' + (email || '-'), 'Sent from: ' + (page || '-')].join('\n');
  var opts = { name: 'Portfolio postcard' };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) opts.replyTo = email;
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject.slice(0, 200), body, opts);
  return reply_({ ok: true });
}

function doGet() {
  return reply_({ ok: true, message: 'The postbox is open.' });
}

function clip_(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
