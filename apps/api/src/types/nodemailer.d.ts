declare module "nodemailer" {
  type MailTransportOptions = {
    host?: string;
    port?: number;
    secure?: boolean;
    auth?: { user: string; pass: string };
  };

  type MailOptions = { from: string; to: string; subject: string; html: string; text: string; replyTo?: string };

  type MailResult = { messageId: string; accepted: unknown[]; rejected: unknown[] };
  type Transporter = { sendMail(options: MailOptions): Promise<MailResult> };

  const nodemailer: { createTransport(options: MailTransportOptions): Transporter };
  export default nodemailer;
}
