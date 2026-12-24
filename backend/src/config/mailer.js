const nodemailer = require('nodemailer');
const env = require('./env');

let transporter = null;

function isConfigured() {
  return Boolean(env.SMTP.host && env.SMTP.user && env.SMTP.pass);
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP.host,
      port: env.SMTP.port,
      secure: env.SMTP.secure,
      auth: {
        user: env.SMTP.user,
        pass: env.SMTP.pass,
      },
    });
  }
  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  const tx = getTransporter();
  if (!tx) {
    console.log(`[MAILER:DEV] SMTP not configured. Would send to="${to}" subject="${subject}"`);
    return { sent: false, previewLogged: true };
  }

  const info = await tx.sendMail({
    from: env.SMTP.from,
    to,
    subject,
    html,
    text,
  });
  return { sent: true, messageId: info.messageId };
}

function buildVerificationEmail({ name, verifyUrl }) {
  return {
    subject: `Verify your ${env.APP_NAME} email address`,
    text: `Hi ${name},\n\nVerify your email address by visiting: ${verifyUrl}\n\nThis link expires in 24 hours.\n`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#09090b;">
      <h2 style="margin:0 0 12px;font-size:20px;">Verify your email</h2>
      <p style="color:#52525b;font-size:14px;line-height:1.6;">Hi ${name}, welcome to ${env.APP_NAME}. Confirm your email address to secure your business account.</p>
      <a href="${verifyUrl}" style="display:inline-block;margin:20px 0;padding:10px 20px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:500;">Verify Email</a>
      <p style="color:#71717a;font-size:12px;">Or copy this link: ${verifyUrl}<br/>Expires in 24 hours.</p>
    </div>`,
  };
}

function buildResetPasswordEmail({ name, resetUrl }) {
  return {
    subject: `Reset your ${env.APP_NAME} password`,
    text: `Hi ${name},\n\nReset your password by visiting: ${resetUrl}\n\nIf you did not request this, ignore this email. This link expires in 1 hour.\n`,
    html: `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#09090b;">
      <h2 style="margin:0 0 12px;font-size:20px;">Reset your password</h2>
      <p style="color:#52525b;font-size:14px;line-height:1.6;">Hi ${name}, we received a request to reset your password.</p>
      <a href="${resetUrl}" style="display:inline-block;margin:20px 0;padding:10px 20px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:500;">Reset Password</a>
      <p style="color:#71717a;font-size:12px;">Or copy this link: ${resetUrl}<br/>Expires in 1 hour. If you did not request this, ignore this email.</p>
    </div>`,
  };
}

module.exports = {
  isConfigured,
  sendMail,
  buildVerificationEmail,
  buildResetPasswordEmail,
};
