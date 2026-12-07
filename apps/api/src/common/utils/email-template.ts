function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

type EmailAction = { url: string; label: string };

export function renderEmailLayout(
  title: string,
  content: string,
  options: { eyebrow?: string; action?: EmailAction; footer?: string } = {},
) {
  const eyebrow = escapeHtml(options.eyebrow ?? "M FLY · CANADA");
  const safeTitle = escapeHtml(title);
  const footer = escapeHtml(options.footer ?? "You received this email because of activity related to M Fly.");
  const action = options.action
    ? `<tr><td style="padding:24px 0 8px"><a href="${escapeHtml(options.action.url)}" style="display:inline-block;padding:13px 20px;border-radius:10px;background:#ffcc00;color:#111111;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:bold">${escapeHtml(options.action.label)}</a></td></tr>`
    : "";

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${safeTitle}</title></head><body style="margin:0;padding:0;background-color:#10100f;color:#f8f5e9;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#10100f" style="width:100%;border-collapse:collapse;background-color:#10100f"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#191917" style="width:100%;max-width:600px;border-collapse:separate;border:1px solid #36342c;border-radius:16px;background-color:#191917"><tr><td bgcolor="#111111" style="padding:20px 24px;border-bottom:1px solid #36342c;border-radius:16px 16px 0 0;background-color:#111111"><p style="margin:0;color:#ffcc00;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;font-weight:bold;letter-spacing:2px">${eyebrow}</p><div style="height:3px;width:36px;margin-top:12px;background-color:#ffcc00;line-height:3px;font-size:1px">&nbsp;</div></td></tr><tr><td style="padding:24px 24px 28px"><h1 style="margin:0 0 16px;color:#f8f5e9;font-family:Arial,Helvetica,sans-serif;font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.5px">${safeTitle}</h1><div style="color:#e9e6dc;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px">${content}</div><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${action}</table></td></tr><tr><td style="padding:16px 24px 20px;border-top:1px solid #36342c;color:#aaa99e;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px">${footer}<br><span style="color:#77766f">© M Fly · Canada</span></td></tr></table></td></tr></table></body></html>`;
}

export function renderEmailDetails(fields: Array<[string, string]>) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:18px 0 0;border-collapse:collapse">${fields.map(([label, value]) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #36342c;background-color:#151513"><div style="color:#aaa99e;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:16px">${escapeHtml(label)}</div><div style="margin-top:2px;color:#f8f5e9;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:bold;word-break:break-word">${escapeHtml(value)}</div></td></tr>`).join("")}</table>`;
}
