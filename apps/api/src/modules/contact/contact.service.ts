import { AppError } from "../../common/errors/app-error.js";
import { sendEmail } from "../../common/utils/email.js";
import { renderEmailDetails, renderEmailLayout } from "../../common/utils/email-template.js";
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
  const content = `${renderEmailDetails([["From", name], ["Reply to", email], ["Topic", topic]])}<div style="margin-top:18px;padding:14px;border:1px solid #36342c;border-radius:10px;background-color:#151513;color:#e9e6dc;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px">${message}</div>`;
  const html = renderEmailLayout(`New message from ${input.name}`, content, {
    eyebrow: "M FLY · CONTACT",
    footer: "This message was sent from the contact form on the M Fly website.",
  });
  const text = `New M Fly contact message\n\nFrom: ${input.name}\nEmail: ${input.email}\nTopic: ${input.topic}\n\n${input.message}`;

  await sendEmail(recipient, `M Fly contact: ${input.topic}`, html, text, {
    replyTo: input.email,
    required: true,
  });
}
