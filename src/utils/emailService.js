const nodemailer = require('nodemailer');
const config = require('../config');
const logger = require('./logger');
const { escapeHtml } = require('./sanitizeHtml');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  return transporter;
};

// FIX C-2: use config.clientUrls[0] (array) instead of the removed config.clientUrl
const getClientBaseUrl = () =>
  Array.isArray(config.clientUrls) ? config.clientUrls[0] : config.clientUrls;

/**
 * Send an email
 */
const sendEmail = async ({ to, subject, html, text, from }) => {
  try {
    const info = await getTransporter().sendMail({
      from: from || `"${config.smtp.fromName}" <${config.smtp.fromAddress}>`,
      to: Array.isArray(to) ? to.join(',') : to,
      subject,
      text: text || '',
      html,
    });
    logger.info(`Email sent: ${info.messageId} → ${to}`);
    return info;
  } catch (err) {
    logger.error(`Email send failed: ${err.message}`);
  }
};

const sendOTPEmail = async (to, otp, purpose = 'verification') => {
  const safePurpose = escapeHtml(purpose);
  const subject = `HC Connect – Your OTP for ${purpose}`;
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;">
      <h2 style="color:#1a6fb5;">HC Connect</h2>
      <p>Your OTP for <strong>${safePurpose}</strong> is:</p>
      <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#1a6fb5;margin:24px 0;">
        ${escapeHtml(otp)}
      </div>
      <p>This OTP is valid for <strong>10 minutes</strong>. Do not share it with anyone.</p>
      <hr/>
      <small style="color:#888;">HC Connect Healthcare Marketplace</small>
    </div>
  `;
  return sendEmail({ to, subject, html });
};

const sendWelcomeEmail = async (to, name) => {
  const baseUrl = getClientBaseUrl();
  const subject = 'Welcome to HC Connect!';
  const safeName = escapeHtml(name);
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;">
      <h2 style="color:#1a6fb5;">Welcome, ${safeName}!</h2>
      <p>Thank you for registering on <strong>HC Connect</strong>, your trusted healthcare marketplace.</p>
      <p>Start exploring verified healthcare providers today.</p>
      <a href="${baseUrl}"
         style="display:inline-block;padding:12px 24px;background:#1a6fb5;color:#fff;border-radius:6px;text-decoration:none;">
        Explore HC Connect
      </a>
      <hr/>
      <small style="color:#888;">HC Connect Healthcare Marketplace</small>
    </div>
  `;
  return sendEmail({ to, subject, html });
};

const sendPasswordResetEmail = async (to, resetLink) => {
  const subject = 'HC Connect – Password Reset Request';
  const safeResetLink = escapeHtml(resetLink);
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;">
      <h2 style="color:#1a6fb5;">Password Reset</h2>
      <p>We received a request to reset your HC Connect account password.</p>
      <a href="${safeResetLink}"
         style="display:inline-block;padding:12px 24px;background:#1a6fb5;color:#fff;border-radius:6px;text-decoration:none;">
        Reset Password
      </a>
      <p>This link expires in <strong>1 hour</strong>.</p>
      <p>If you did not request this, please ignore this email.</p>
      <hr/>
      <small style="color:#888;">HC Connect Healthcare Marketplace</small>
    </div>
  `;
  return sendEmail({ to, subject, html });
};

const sendVendorApprovalEmail = async (to, vendorName, approved) => {
  const baseUrl = getClientBaseUrl();
  const subject = `HC Connect – Vendor Account ${approved ? 'Approved' : 'Rejected'}`;
  const safeVendorName = escapeHtml(vendorName);
  const html = approved
    ? `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;">
        <h2 style="color:#1a6fb5;">Congratulations, ${safeVendorName}!</h2>
        <p>Your vendor account on <strong>HC Connect</strong> has been <strong>approved</strong>.</p>
        <p>You can now log in and set up your subscription to start receiving leads.</p>
        <a href="${baseUrl}/vendor/login"
           style="display:inline-block;padding:12px 24px;background:#1a6fb5;color:#fff;border-radius:6px;text-decoration:none;">
          Go to Vendor Dashboard
        </a>
      </div>
    `
    : `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;">
        <h2 style="color:#c0392b;">Account Rejected</h2>
        <p>Dear ${safeVendorName}, your vendor account application has been reviewed and <strong>rejected</strong>.</p>
        <p>Please contact our support team for more information.</p>
      </div>
    `;
  return sendEmail({ to, subject, html });
};

const sendAppointmentNotificationEmail = async (to, name, details) => {
  const subject = `HC Connect – Appointment ${details.status}`;
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;">
      <h2 style="color:#1a6fb5;">Appointment Update</h2>
      <p>Dear ${escapeHtml(name)},</p>
      <p>Your appointment has been <strong>${escapeHtml(details.status)}</strong>.</p>
      <ul>
        <li><strong>Date:</strong> ${escapeHtml(details.date)}</li>
        <li><strong>Time:</strong> ${escapeHtml(details.time)}</li>
        <li><strong>Vendor:</strong> ${escapeHtml(details.vendorName)}</li>
      </ul>
      <hr/>
      <small style="color:#888;">HC Connect Healthcare Marketplace</small>
    </div>
  `;
  return sendEmail({ to, subject, html });
};

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendVendorApprovalEmail,
  sendAppointmentNotificationEmail,
};
