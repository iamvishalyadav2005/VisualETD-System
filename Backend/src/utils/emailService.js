import nodemailer from 'nodemailer';

// Create transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

// Send email function
export const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: options.to,
      subject: options.subject,
      html: options.html || options.text,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email send error:', error);
    return { success: false, error: error.message };
  }
};

// Alert email template
export const sendAlertEmail = async (alert, meter, scan) => {
  const emailHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1E2761; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f4f4f4; }
        .alert-box { background: white; padding: 15px; margin: 10px 0; border-left: 4px solid #FF4444; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        .btn { display: inline-block; padding: 10px 20px; background: #3E92CC; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ VisualETD Alert</h1>
          <p>Energy Theft Detection System</p>
        </div>
        <div class="content">
          <div class="alert-box">
            <h2>${alert.title}</h2>
            <p><strong>Severity:</strong> ${alert.severity.toUpperCase()}</p>
            <p><strong>Meter ID:</strong> ${meter.meterId}</p>
            <p><strong>Customer:</strong> ${meter.customerName}</p>
            <p><strong>Location:</strong> ${meter.address}, ${meter.city}, ${meter.state}</p>
            <p><strong>Risk Score:</strong> ${alert.riskScore}%</p>
            <p><strong>Message:</strong> ${alert.message}</p>
            <p><strong>Detection Time:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <h3>Detection Details:</h3>
          <ul>
            ${scan.magnetDetected ? '<li>🧲 Magnet Detected</li>' : ''}
            ${scan.bypassWire ? '<li>⚡ Bypass Wire Detected</li>' : ''}
            ${scan.brokenSeal ? '<li>🔴 Broken Seal Detected</li>' : ''}
            ${scan.reverseConnection ? '<li>🔄 Reverse Connection Detected</li>' : ''}
          </ul>
          
          <p style="text-align: center; margin-top: 30px;">
            <a href="#" class="btn">View Full Alert Dashboard</a>
          </p>
        </div>
        <div class="footer">
          <p>This is an automated alert from VisualETD Platform</p>
          <p>© 2026 VisualETD - Smart Energy Theft Detection</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail({
    to: process.env.EMAIL_USER, // In production, send to relevant inspector/admin
    subject: `🚨 ${alert.severity.toUpperCase()} Alert: ${meter.meterId} - ${alert.title}`,
    html: emailHTML,
  });
};

export default sendEmail;