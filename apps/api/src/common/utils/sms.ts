import { env } from "../../config/env.js";
import { logger } from "../middleware/request-logger.js";

export function smsServiceStatus() {
  return {
    configured: Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_MESSAGING_SERVICE_SID || env.TWILIO_FROM_NUMBER)),
  };
}

export async function sendSms(to: string, body: string) {
  if (!smsServiceStatus().configured || !env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN) {
    logger.warn("SMS skipped because Twilio is not configured");
    return false;
  }
  const form = new URLSearchParams({ To: to, Body: body });
  if (env.TWILIO_MESSAGING_SERVICE_SID) form.set("MessagingServiceSid", env.TWILIO_MESSAGING_SERVICE_SID);
  else if (env.TWILIO_FROM_NUMBER) form.set("From", env.TWILIO_FROM_NUMBER);

  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const errorDetails = await response.json().catch(() => null) as {
        code?: number;
        message?: string;
        more_info?: string;
      } | null;
      logger.error({
        statusCode: response.status,
        twilioCode: errorDetails?.code,
        twilioMessage: errorDetails?.message,
        moreInfo: errorDetails?.more_info,
      }, "Twilio SMS delivery failed");
      return false;
    }
    const result = await response.json() as { sid?: string; status?: string };
    logger.info({ messageSid: result.sid, status: result.status }, "Twilio SMS accepted");
    return true;
  } catch (error) {
    logger.error({ err: error }, "Twilio SMS request failed");
    return false;
  }
}
