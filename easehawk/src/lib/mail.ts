import "server-only";
import nodemailer from "nodemailer";

// Email is optional: set SMTP_URL (e.g. smtps://user:pass@smtp.example.com) to enable it.
const transporter = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;

export function sendMail(to: string, subject: string, text: string) {
  transporter
    ?.sendMail({ from: process.env.MAIL_FROM ?? "EaseHawk Tasks <no-reply@easehawk.com>", to, subject, text })
    .catch((err) => console.error("Failed to send email:", err.message));
}
