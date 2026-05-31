const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, text, html }) => {
  const isSmtpConfigured = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && !process.env.EMAIL_USER.includes('test@');

  if (process.env.NODE_ENV === 'development') {
    console.log('SMTP DEBUG CONFIG:', {
      host: 'smtp.gmail.com',
      port: 587,
      user: process.env.EMAIL_USER || '<not set>',
      smtpConfigured: !!isSmtpConfigured
    });
  }
  
  if (!isSmtpConfigured) {
    console.log('\n=========================================');
    console.log(`[SMTP DEV MODE] To: ${to}`);
    console.log(`[SMTP DEV MODE] Subject: ${subject}`);
    console.log(`[SMTP DEV MODE] Message: ${text}`);
    console.log('=========================================\n');
    return { mock: true, sent: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com', // or other service
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    const info = await transporter.sendMail({
      from: `"CyberTips AI" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });

    console.log(`Email sent successfully: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('EMAIL ERROR:', error);
    console.error('Email delivery failed, logging contents as fallback:');
    console.log('\n=========================================');
    console.log(`[SMTP FALLBACK] To: ${to}`);
    console.log(`[SMTP FALLBACK] Subject: ${subject}`);
    console.log(`[SMTP FALLBACK] Message: ${text}`);
    console.log('=========================================\n');
    return { mock: true, error: error.message };
  }
};

module.exports = { sendEmail };
