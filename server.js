require('dotenv').config();
const express = require('express');
const path    = require('path');
const https   = require('https');
const fs      = require('fs');
const crypto  = require('crypto');

// ── Conference settings (dates, hotel, couple limit) ─────────────────────────
const CONFIG = require('./config');

// ── Branded email templates ──────────────────────────────────────────────────
const { confirmationEmail } = require('./emails');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const NOTIFY_EMAIL    = 'info.nwfle@gmail.com';
const RESERVATION_URL = CONFIG.hotel.reservationUrl;

// ── Registration list (keeps the couple count for the 20-couple limit) ──────
// Stored as a small JSON file. On Railway, attach a Volume mounted at /data and
// set DATA_DIR=/data so the list survives redeploys.
const DATA_DIR  = process.env.DATA_DIR || path.join(__dirname, 'data');
const REG_FILE  = path.join(DATA_DIR, 'registrations-2027.json');
const ADMIN_KEY = process.env.ADMIN_KEY || 'mission2027';

function loadRegs() {
  try { return JSON.parse(fs.readFileSync(REG_FILE, 'utf8')); } catch { return []; }
}
function saveRegs(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(REG_FILE, JSON.stringify(list, null, 2));
}
function registrationStatus() {
  const count    = loadRegs().length;
  const pastDate = Date.now() >= new Date(CONFIG.registrationClosesAt).getTime();
  const full     = count >= CONFIG.capacity;
  return {
    open: !pastDate && !full,
    reason: full ? 'full' : (pastDate ? 'deadline' : null),
    count,
    capacity: CONFIG.capacity,
    remaining: Math.max(0, CONFIG.capacity - count),
    deadline: CONFIG.registrationDeadlineLabel,
    hotel: CONFIG.hotel,
  };
}
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ── GET /api/status — website uses this to show spots left / open or closed ─
app.get('/api/status', (req, res) => res.json(registrationStatus()));

// ── GET /registrations?key=... — simple admin list of registered couples ────
app.get('/registrations', (req, res) => {
  if (req.query.key !== ADMIN_KEY) return res.status(403).send('Forbidden');
  const regs = loadRegs();
  const rows = regs.map((r, i) => `<tr><td>${i+1}</td><td>${esc(r.fname)} ${esc(r.lname)} &amp; ${esc(r.sfname)} ${esc(r.slname)}</td><td>${esc(r.email)}</td><td>${esc(r.phone)}</td><td>${esc(r.heard)}</td><td>${esc(r.lodging)}</td><td>${esc(new Date(r.at).toLocaleString('en-US',{timeZone:'America/Chicago'}))}</td>
    <td><form method="POST" action="/registrations/remove?key=${encodeURIComponent(ADMIN_KEY)}" onsubmit="return confirm('Remove ${esc(r.fname)} ${esc(r.lname)} from the list? This frees up their spot and cannot be undone.')"><input type="hidden" name="id" value="${esc(r.id)}"><button style="background:#cc1f23;color:#fff;border:0;border-radius:4px;padding:6px 10px;cursor:pointer">Remove</button></form></td></tr>`).join('');
  res.send(`<!doctype html><meta charset="utf-8"><title>MOAM 2027 Registrations</title>
  <body style="font-family:Arial,sans-serif;background:#111;color:#eee;padding:24px">
  <h2 style="color:#9acd32">Marriage on a Mission — ${CONFIG.datesHtml}</h2>
  <p>${regs.length} of ${CONFIG.capacity} couples registered</p>
  <table cellpadding="8" style="border-collapse:collapse;font-size:14px" border="1">
  <tr style="background:#1e3a0e"><th>#</th><th>Couple</th><th>Email</th><th>Phone</th><th>Heard Via</th><th>Lodging</th><th>Registered</th><th></th></tr>${rows}</table></body>`);
});

// ── POST /registrations/remove?key=... — delete one registration (e.g. a test) ─
app.post('/registrations/remove', express.urlencoded({ extended: false }), (req, res) => {
  if (req.query.key !== ADMIN_KEY) return res.status(403).send('Forbidden');
  const regs = loadRegs().filter(r => r.id !== req.body.id);
  saveRegs(regs);
  res.redirect(`/registrations?key=${encodeURIComponent(ADMIN_KEY)}`);
});

function sendEmail({ to, subject, html }) {
  return new Promise((resolve, reject) => {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) return reject(new Error('SENDGRID_API_KEY not set'));

    const body = JSON.stringify({
      personalizations: [{ to: [{ email: Array.isArray(to) ? to[0] : to }] }],
      from: { email: NOTIFY_EMAIL, name: 'Marriage on a Mission' },
      subject,
      content: [{ type: 'text/html', value: html }],
    });

    const req = https.request({
      hostname: 'api.sendgrid.com',
      path:     '/v3/mail/send',
      method:   'POST',
      headers: {
        'Authorization':  `Bearer ${apiKey}`,
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve({ status: res.statusCode });
        else reject(new Error(`SendGrid ${res.statusCode}: ${data}`));
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

app.post('/api/register', async (req, res) => {
  const { fname, lname, sfname, slname, email, phone, heard, lodging } = req.body;
  if (!fname || !lname || !email)
    return res.status(400).json({ success: false, error: 'Missing required fields.' });

  // Same email registering again (e.g. a double-click) doesn't use a second spot
  const regs = loadRegs();
  const already = regs.some(r => r.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!already) {
    const status = registrationStatus();
    if (!status.open) {
      const msg = status.reason === 'full'
        ? `We're sorry — all ${CONFIG.capacity} spots are filled. Email info.nwfle@gmail.com to join the waitlist.`
        : `Registration closed on ${CONFIG.registrationDeadlineLabel}. Email info.nwfle@gmail.com with any questions.`;
      return res.status(403).json({ success: false, closed: true, error: msg });
    }
    regs.push({ id: crypto.randomUUID(), fname, lname, sfname, slname, email: String(email).trim(), phone, heard, lodging, at: new Date().toISOString() });
    try { saveRegs(regs); } catch (e) { console.error('Could not save registration:', e.message); }
  }
  const coupleNumber = regs.findIndex(r => r.email.toLowerCase() === String(email).trim().toLowerCase()) + 1;

  try {
    // 1) Notify ministry team
    await sendEmail({
      to: NOTIFY_EMAIL,
      subject: `New Registration (${coupleNumber}/${CONFIG.capacity}) — ${fname} ${lname} & ${sfname||''} ${slname||''}`.trim(),
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;background:#0e0e0e;color:#e4e4e4;padding:32px;border-radius:8px;border:1px solid #2a2a2a">
        <div style="text-align:center;margin-bottom:24px">
          <p style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#9acd32;margin-bottom:8px">New Registration</p>
          <h1 style="color:#9acd32;font-size:22px;margin:0">Marriage on a Mission</h1>
          <p style="color:#cccccc;font-size:13px;margin-top:6px">${CONFIG.datesHtml}</p>
          <p style="color:#d4a820;font-size:13px;margin-top:6px">Couple ${coupleNumber} of ${CONFIG.capacity}${already ? ' (repeat submission)' : ''}</p>
        </div>
        <table style="width:100%;border-collapse:collapse">
          <tr style="border-bottom:1px solid #252525"><td style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#9acd32;width:130px">Couple</td><td style="padding:10px 12px;color:#fff;font-weight:bold">${fname} ${lname} &amp; ${sfname||'—'} ${slname||''}</td></tr>
          <tr style="background:#111;border-bottom:1px solid #252525"><td style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#9acd32">Email</td><td style="padding:10px 12px;color:#fff">${email}</td></tr>
          <tr style="border-bottom:1px solid #252525"><td style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#9acd32">Phone</td><td style="padding:10px 12px;color:#fff">${phone||'—'}</td></tr>
          <tr style="background:#111;border-bottom:1px solid #252525"><td style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#9acd32">Heard Via</td><td style="padding:10px 12px;color:#fff">${heard||'—'}</td></tr>
          <tr><td style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#9acd32">Lodging</td><td style="padding:10px 12px;color:#fff">${lodging||'—'}</td></tr>
        </table>
      </div>`,
    });

    // 2) Branded confirmation to registrant
    await sendEmail({
      to: email,
      subject: `You're Registered — Marriage on a Mission, ${CONFIG.datesLong}`,
      html: confirmationEmail({ fname, sfname, lname, slname, lodging, reservationUrl: RESERVATION_URL }),
    });

    res.json({ success: true });
  } catch (err) {
    // The spot is already saved (see /registrations), so don't make them retry
    console.error('Email error:', err.message);
    res.json({ success: true, emailFailed: true });
  }
});

app.post('/api/room-notify', async (req, res) => {
  const { fname, lname, sfname, slname, email } = req.body;
  try {
    await sendEmail({
      to: NOTIFY_EMAIL,
      subject: `Room Reservation Started — ${fname||''} ${lname||''}`.trim(),
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;background:#0e0e0e;color:#e4e4e4;padding:32px;border-radius:8px">
        <h2 style="color:#d4a820;margin-bottom:16px">Room Reservation Initiated</h2>
        <p style="color:#e4e4e4;margin-bottom:12px">A participant clicked the room reservation link.</p>
        <p style="color:#fff"><strong>Name:</strong> ${fname||'—'} ${lname||''} &amp; ${sfname||'—'} ${slname||''}</p>
        <p style="color:#fff;margin-top:8px"><strong>Email:</strong> ${email||'—'}</p>
      </div>`,
    });
  } catch (err) {
    console.error('Room notify error:', err.message);
  }
  res.json({ success: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Marriage on a Mission running on port ${PORT}`));
