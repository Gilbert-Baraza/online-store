import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
    },
});

export const sendVerificationEmail = async (email, token) => {
    const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;

    await transporter.sendMail({
        from: env.EMAIL_FROM,
        to: email,
        subject: "Verify your House Of Bore account",
        text: `Welcome to House Of Bore! Verify your email by opening this link (expires in 24 hours): ${verificationUrl}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                <h2>Welcome to House Of Bore!</h2>

                <p>Thank you for creating an account.</p>

                <p>Please verify your email address by clicking the button below.</p>

                <a
                href="${verificationUrl}"
                style="
                    display: inline-block;
                    padding: 12px 24px;
                    background-color: #111827;
                    color: white;
                    text-decoration: none;
                    border-radius: 6px;
                "
                >
                Verify Email
                </a>

                <p>If the button doesn't work, copy and paste this link into your browser:</p>
                <p style="word-break: break-all; color: #4B5563;">${verificationUrl}</p>

                <p>This link expires in 24 hours.</p>

                <p>If you did not create this account, you can ignore this email.</p>
            </div>
        `,
    });
};

export const sendPasswordResetEmail = async (email, token) => {
  const resetUrl =
    `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "Reset your House Of Bore password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2>Password Reset Request</h2>

        <p>We received a request to reset your House Of Bore password.</p>

        <p>Click the button below to create a new password.</p>

        <a
          href="${resetUrl}"
          style="
            display: inline-block;
            padding: 12px 24px;
            background-color: #111827;
            color: white;
            text-decoration: none;
            border-radius: 6px;
          "
        >
          Reset Password
        </a>

        <p>This link expires in 60 minutes.</p>

        <p>If you did not request a password reset, ignore this email.</p>

        <p>House Of Bore</p>
      </div>
    `,
  });
};