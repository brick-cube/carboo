import { AppError } from "../../common/errors/app-error.js";
import { sendEmail } from "../../common/utils/email.js";
import { env } from "../../config/env.js";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!);
}

export async function sendContactMessage(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}) {
  const recipient = env.CONTACT_EMAIL ?? env.SMTP_FROM;
  if (!recipient) {
    throw new AppError("CONTACT_EMAIL_NOT_CONFIGURED", "Contact email is not configured. Set CONTACT_EMAIL or SMTP_FROM in the API environment.", 503);
  }

  const name = escapeHtml(input.name);
  const email = escapeHtml(input.email);
  const topic = escapeHtml(input.topic);
  const message = escapeHtml(input.message).replace(/\r?\n/g, "<br>");
  const html = `<!doctype html><html><body style="margin:0;background:#10100f;color:#f8f5e9;font-family:Arial,sans-serif"><main style="max-width:620px;margin:32px auto;padding:32px;border:1px solid #36342c;border-radius:20px;background:#191917"><p style="color:#ffcd18;font-weight:bold;letter-spacing:2px">CARBOO · CONTACT</p><h1 style="font-size:24px">New message from ${name}</h1><p><b>Reply to:</b> ${email}</p><p><b>Topic:</b> ${topic}</p><div style="border-top:1px solid #36342c;margin-top:22px;padding-top:18px;line-height:1.7">${message}</div></main></body></html>`;
  const text = `New Carboo contact message\n\nFrom: ${input.name}\nEmail: ${input.email}\nTopic: ${input.topic}\n\n${input.message}`;

  await sendEmail(recipient, `Carboo contact: ${input.topic}`, html, text, {
    replyTo: input.email,
    required: true,
  });
}
