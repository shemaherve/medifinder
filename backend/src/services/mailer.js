import nodemailer from 'nodemailer'
import { config } from '../config.js'

const transporter = config.SMTP_URL ? nodemailer.createTransport(config.SMTP_URL) : null

export const mailerReady = Boolean(transporter)

export async function sendPasswordResetEmail({ to, resetUrl }) {
  if (!transporter) throw new Error('SMTP is not configured.')
  await transporter.sendMail({
    from: config.SMTP_FROM,
    to,
    subject: 'Reset your MedFinder password',
    text: `Use this link to reset your password. It expires in one hour.\n\n${resetUrl}\n\nIf you did not request a reset, you can ignore this message.`,
    html: `<p>Use the link below to reset your MedFinder password. It expires in one hour.</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request a reset, you can ignore this message.</p>`,
  })
}
