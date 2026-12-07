// Sends email through SMTP when SMTP_HOST is set. Otherwise prints the message to the server console (development).
let transporter = null;
if (process.env.SMTP_HOST) {
  try {
    transporter = require('nodemailer').createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: process.env.SMTP_SECURE === '1',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  } catch (e) { console.error('SMTP disabled: ' + e.message); }
}
exports.smtpConfigured = () => !!transporter;
exports.sendMail = async ({ to, subject, text }) => {
  if (transporter) { await transporter.sendMail({ from: process.env.MAIL_FROM || 'CareerCompass <no-reply@careercompass.local>', to, subject, text }); return { sent: true }; }
  console.log(`\n[DEV MAIL] To: ${to}\n  Subject: ${subject}\n  ${text.replace(/\n/g, '\n  ')}\n`);
  return { sent: false };
};
