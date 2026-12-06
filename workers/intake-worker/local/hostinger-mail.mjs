import { Agent } from "node:https";
import { AccountApi, Configuration, SendApi } from "hostinger-mail-api-sdk";
import { inquiriesMailbox } from "./notifications.mjs";

export function isMailTestRecipient(value) {
  return typeof value === "string" && value.length <= 254 && /^[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(value);
}

function httpStatus(value) {
  return Number.isInteger(value) && value >= 100 && value <= 599 ? value : null;
}

export async function connectHostingerMail({ token, adapter }) {
  if (!token || !/^[!-~]+$/.test(token)) throw new Error("No valid private Hostinger Mail API token was supplied.");
  const config = new Configuration({ accessToken: token, basePath: "https://api.mail.hostinger.com", baseOptions: {
    timeout: 10_000, maxRedirects: 0, proxy: false, httpsAgent: new Agent({ rejectUnauthorized: true }), adapter,
  } });
  let account;
  try {
    account = await new AccountApi(config).getCurrentAccount();
  } catch (error) {
    const status = httpStatus(error?.response?.status);
    throw new Error(`Hostinger mailbox verification failed${status === null ? "" : ` (HTTP ${status})`}. No send attempted.`);
  }
  const mailboxes = account.data?.data?.mailboxes;
  const mailbox = Array.isArray(mailboxes) && mailboxes.length === 1 && mailboxes[0];
  if (account.status !== 200 || typeof mailbox?.address !== "string" || mailbox.address.toLowerCase() !== inquiriesMailbox ||
    typeof mailbox.resourceId !== "string" || !/^[\w-]+$/.test(mailbox.resourceId)) {
    throw new Error(`Token must grant access to exactly ${inquiriesMailbox}. No send attempted.`);
  }

  const api = new SendApi(config);
  return async ({ to, subject, body }) => {
    let status;
    try {
      const response = await api.sendEmail(mailbox.resourceId, {
        to: [to], displayName: "Chromapages Preview Test", cc: [], bcc: [], subject, text: body,
      });
      status = httpStatus(response.status);
    } catch (error) {
      status = httpStatus(error?.response?.status);
    }
    const outcome = status === 204 ? "accepted"
      : status >= 400 && status < 500 && status !== 408 ? "rejected" : "unconfirmed";
    return { outcome, status };
  };
}
