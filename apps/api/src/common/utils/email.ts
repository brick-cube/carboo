import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import { logger } from "../middleware/request-logger.js";
import { AppError } from "../errors/app-error.js";
import { renderEmailLayout } from "./email-template.js";

const ready = Boolean(env.SMTP_HOST && env.SMTP_FROM);
const transporter = ready
  ? nodemailer.createTransport({
      host: env.SMTP_HOST!,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } } : {}),
    })
  : null;

export function emailServiceStatus() {
  return {
    configured: Boolean(transporter),
    host: env.SMTP_HOST ?? null,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    sender: env.SMTP_FROM ?? null,
    authenticated: Boolean(env.SMTP_USER && env.SMTP_PASS),
  };
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  text: string,
  options: { replyTo?: string; required?: boolean } = {}
) {
  if (!transporter || !env.SMTP_FROM) {
    logger.warn({ subject }, "Email skipped because SMTP is not configured");
    if (options.required) {
      throw new AppError("SMTP_NOT_CONFIGURED", "Contact email is unavailable because SMTP is not configured.", 503);
    }
    return false;
  }
  try {
    const result = await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html,
      text,
      ...(options.replyTo ? { replyTo: options.replyTo } : {}),
    });
    if (options.required && !result.accepted?.length) {
      throw new AppError("EMAIL_RECIPIENT_REJECTED", "The email server did not accept the recipient address.", 502);
    }
    return true;
  } catch (error) {
    logger.error({ err: error, subject }, "Email delivery failed");
    if (options.required) {
      throw new AppError("CONTACT_EMAIL_FAILED", "We could not send your message. Please try again shortly.", 502);
    }
    return false;
  }
}

export async function sendTestEmail(to: string) {
  if (!transporter || !env.SMTP_FROM) {
    throw new AppError("SMTP_NOT_CONFIGURED", "Set SMTP_HOST and SMTP_FROM in the API environment, then restart the API.", 503);
  }
  try {
    const result = await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject: "M Fly email settings test",
      html: renderEmailLayout("Your email is connected", "<p style=\"margin:0\">Your M Fly SMTP settings are working. This is a test message from your admin email settings.</p>", {
        eyebrow: "M FLY · SETTINGS",
        footer: "This was a test email sent from the M Fly admin settings page.",
      }),
      text: "Your M Fly SMTP settings are working.",
    });
    logger.info({ messageId: result.messageId, accepted: result.accepted?.length ?? 0, rejected: result.rejected?.length ?? 0 }, "SMTP test email sent");
    if (!result.accepted?.length) {
      throw new AppError("SMTP_RECIPIENT_REJECTED", "The SMTP server did not accept the recipient address. Check it and try again.", 502);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    logger.error({ err: error, code: (error as { code?: string })?.code }, "SMTP test email failed");
    const rawMessage = error instanceof Error ? error.message : "SMTP delivery failed";
    const safeMessage = rawMessage.replace(/[\r\n]+/g, " ").slice(0, 240);
    throw new AppError("SMTP_TEST_FAILED", `SMTP could not send the test email: ${safeMessage}`, 502);
  }
}
