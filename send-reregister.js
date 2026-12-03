'use strict';
// ─────────────────────────────────────────────────────────────────────────────
//  send-reregister.js — ONE-TIME email to the couples registered for October:
//  "We're back on for January 29–30, 2027 — please register again."
//  Run once from the Railway console:   node send-reregister.js
//  (Add  --test  to send a single copy to info.nwfle@gmail.com first.)
// ─────────────────────────────────────────────────────────────────────────────
const https  = require('https');
const CONFIG = require('./config');

const FROM_EMAIL = 'info.nwfle@gmail.com';
const SITE_URL   = 'https://marriageonamission.nwflencounters.com/#register';

// ── October 2026 registered couples ──────────────────────────────────────────
const couples = [
  { fname: 'Lindsey',  sfname: 'Michael',  lname: 'Steffanini', slname: 'Steffanini', email: 'lindseyk90@icloud.com' },
  { fname: 'Jason',    sfname: 'Lorena',   lname: 'Palmer',     slname: 'Palmer',     email: 'jason.palmer618@gmail.com' },
  { fname: 'Christopher', sfname: 'Brittany', lname: 'Scott',   slname: 'Scott',      email: 'brittany.scott0625@gmail.com' },
  { fname: 'Lucina',   sfname: 'Carlos',   lname: 'Lastra',     slname: 'Lastra',     email: 'lucinalastra81@gmail.com' },
  { fname: 'Lisa',     sfname: 'Glenn',    lname: 'Brown',      slname: 'Brown',      email: 'Gypseebrown76@gmail.com' },
  { fname: 'Paulette', sfname: 'John',     lname: 'Colwill',    slname: 'Colwill',    email: 'paulettec2020@gmail.com' },
  { fname: 'Kim',      sfname: 'Kimberly', lname: 'Bruening',   slname: 'Bruening',   email: 'kbruening@uhm.com' },
  { fname: 'Jennifer', sfname: 'Rich',     lname: 'Motley-Mercer', slname: 'Mercer',  email: 'jenndev97@gmail.com' },
  { fname: 'Lymann',   sfname: 'Hollie',   lname: 'Rea',        slname: 'Rea',        email: 'Reddirtprecision@yahoo.com' },
  { fname: 'Michael',  sfname: 'Morgan',   lname: 'Taylor',     slname: 'Taylor',     email: 'mkaytaylor90@gmail.com' },
  { fname: 'Mark',     sfname: 'Cary',     lname: 'Baker',      slname: 'Baker',      email: 'markbaker1973@gmail.com' },
  { fname: 'Angela',   sfname: 'Don',      lname: 'Ward',       slname: 'Ward',       email: 'passionforsharing@yahoo.com' },
  { fname: 'Shannon',  sfname: 'Tammy',    lname: 'Taylor',     slname: 'Taylor',     email: 'tammynshannon@yahoo.com' },
  { fname: 'Justin',   sfname: 'Cheryl',   lname: 'Jordan',     slname: 'Jordan',     email: 'jmj12152001@gmail.com' },
  { fname: 'Wayne',    sfname: 'Tonya',    lname: 'Moore',      slname: 'Moore',      email: 'tonyasmail77@gmail.com'  },
  { fname: 'Michael',  sfname: 'Shanna',   lname: 'Suggs',      slname: 'Suggs',      email: 'suggsjm@yahoo.com' },
  { fname: 'Chuck',    sfname: 'Chuck',    lname: 'Allen',      slname: 'Allen',      email: 'cjallen3299@gmail.com' },
  { fname: 'Jason',    sfname: 'Meranda',  lname: 'Mobley',     slname: 'Mobley',     email: 'jason_mobley@me.com' },
  { fname: 'Dave', sfname: 'Sherri', lname: 'Noble', slname: 'Noble', email: 'slnoble40@gmail.com' },
];

function sendEmail({ to, subject, html }) {
  return new Promise((resolve, reject) => {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) return reject(new Error('SENDGRID_API_KEY not set'));
    const body = JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: FROM_EMAIL, name: 'Marriage on a Mission' },
      subject,
      content: [{ type: 'text/html', value: html }],
    });
    const req = https.request({
      hostname: 'api.sendgrid.com', path: '/v3/mail/send', method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => (res.statusCode >= 200 && res.statusCode < 300) ? resolve() : reject(new Error(`SendGrid ${res.statusCode}: ${data}`)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function reregisterEmail({ fname, sfname }) {
  const names = sfname ? `${fname} &amp; ${sfname}` : fname;
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0D0D0D;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0D0D0D;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#1A1A1A;border:1px solid #2a2a2a;border-radius:8px;">
  <tr><td style="padding:32px 40px 8px;text-align:center;">
    <p style="margin:0 0 8px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#C8A84B;font-weight:bold;">&#10022; We're Back On &#10022;</p>
    <h1 style="margin:0;font-size:26px;color:#96C11F;font-family:Georgia,serif;">Marriage on a Mission</h1>
    <p style="margin:10px 0 0;font-size:18px;color:#FFFFFF;font-weight:bold;">${CONFIG.datesHtml}</p>
    <p style="margin:4px 0 0;font-size:13px;color:#BBBBBB;">${CONFIG.venue}</p>
  </td></tr>
  <tr><td style="padding:24px 40px 8px;">
    <p style="margin:0 0 16px;font-size:16px;color:#FFFFFF;line-height:1.7;">Hi <strong>${names}</strong>,</p>
    <p style="margin:0 0 16px;font-size:16px;color:#FFFFFF;line-height:1.7;">When the hurricane forced us to postpone our October conference, we knew God wasn't finished with this weekend. We're excited to tell you that Marriage on a Mission is officially back on for <strong>${CONFIG.datesHtml}</strong>.</p>
    <p style="margin:0 0 16px;font-size:16px;color:#FFFFFF;line-height:1.7;">Because the dates changed, <strong>every couple needs to register again</strong> &mdash; including those who registered for October. If you need a hotel room, please book a new room for the January dates as well &mdash; the room block is for Friday night only, and to stay more than Friday night you must contact Gina Vilt at the hotel directly (850-337-9194 or gvilt@theislandfl.com). <strong>Rooms must be booked by ${CONFIG.hotel.bookBy}</strong> to get the group rate.</p>
    <p style="margin:0 0 24px;font-size:16px;color:#FFFFFF;line-height:1.7;">Spots are limited to <strong>${CONFIG.capacity} couples</strong> and are first-come, first-served, and registration closes <strong>${CONFIG.registrationDeadlineLabel}</strong>. If January doesn't work for you this time, we completely understand &mdash; your spot will open up for another couple to join us.</p>
  </td></tr>
  <tr><td align="center" style="padding:0 40px 28px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="background:#96C11F;border-radius:4px;padding:14px 28px;"><a href="${SITE_URL}" style="font-size:14px;font-weight:bold;color:#1A1A1A;text-decoration:none;letter-spacing:1px;text-transform:uppercase;">Register for January &#8594;</a></td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:0 40px 32px;">
    <p style="margin:0;font-size:13px;color:#BBBBBB;line-height:1.6;text-align:center;">Questions? Reply to this email, write <a href="mailto:info.nwfle@gmail.com" style="color:#96C11F;">info.nwfle@gmail.com</a>, or call 850-337-9174.</p>
    <p style="margin:18px 0 0;font-size:13px;color:#C8A84B;font-style:italic;text-align:center;">"Strengthening Unity. Restoring Connection. Building Legacy."</p>
  </td></tr>
</table></td></tr></table></body></html>`;
}

async function main() {
  const test = process.argv.includes('--test');
  const list = test ? [{ fname: 'Shawn', sfname: 'Susan', email: FROM_EMAIL }] : couples;
  console.log(`${test ? 'TEST — ' : ''}Sending to ${list.length} couple(s)...\n`);
  for (const c of list) {
    try {
      await sendEmail({ to: c.email, subject: `We're Back On! Marriage on a Mission — ${CONFIG.datesLong}`, html: reregisterEmail(c) });
      console.log(`✓  ${c.fname} & ${c.sfname || ''} <${c.email}>`);
      await new Promise(r => setTimeout(r, 500));
    } catch (err) {
      console.error(`✗  ${c.fname} & ${c.sfname || ''} — ERROR: ${err.message}`);
    }
  }
  console.log('\nDone.');
}

main();
