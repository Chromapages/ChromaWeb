import "server-only";

import nodemailer from "nodemailer";
import {z} from "zod";

const address = z.email().max(254);

export async function sendStaffSignInCode(recipient: string, code: string) {
  const text = `Your staff sign-in code is ${code}. It expires 10 minutes after you requested it.\n\nIf you did not try to sign in, ignore this message. Do not share this code.`;
  let html: string | undefined;
  try {
    const {renderStaffSignInCodeEmail} = await import("../emails/staff-sign-in-code");
    html = await renderStaffSignInCodeEmail(code);
  } catch {
    // A render failure should still deliver the original plain-text code.
  }
  return sendStaffMail(recipient, "Your ChromaPages staff sign-in code", text, html);
}

export function sendInquiryAlert(recipient: string) {
  return sendStaffMail(recipient, "New ChromaPages inquiry",
    "A new inquiry is ready. Sign in to the staff inbox to review it and assign follow-up.\n\nhttps://chromapages.com/portal-admin");
}

async function sendStaffMail(recipient: string, subject: string, text: string, html?: string) {
  const from = address.safeParse(process.env.STAFF_SIGNIN_MAIL_FROM);
  const to = address.safeParse(recipient);
  const host = process.env.STAFF_SIGNIN_SMTP_HOST;
  const port = Number(process.env.STAFF_SIGNIN_SMTP_PORT || 465);
  const user = process.env.STAFF_SIGNIN_SMTP_USER;
  const pass = process.env.STAFF_SIGNIN_SMTP_PASSWORD;
  const capture = host === "127.0.0.1" && port === 55425;
  if (!from.success || !to.success || !host || (!capture && (![465, 587].includes(port) || !user || !pass))) {
    return false;
  }
  const transport = nodemailer.createTransport({
    host, port,
    secure: port === 465,
    requireTLS: port === 587,
    ignoreTLS: capture,
    auth: capture ? undefined : {user: user!, pass: pass!},
    connectionTimeout: 4_000,
    greetingTimeout: 4_000,
    socketTimeout: 6_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const sent = await transport.sendMail({
      from: {name: "ChromaPages Staff", address: from.data},
      to: [{name: "", address: to.data}],
      subject,
      text,
      html,
    });
    return sent.accepted.length === 1 && sent.rejected.length === 0;
  } catch {
    // SMTP errors can contain addresses, so never pass them to the UI or application logs.
    return false;
  } finally {
    transport.close();
  }
}
