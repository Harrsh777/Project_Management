import "server-only";
import { get, run } from "./db";
import { sendMail } from "./mail";

/** Create an in-app notification and, when SMTP is configured, email it too. */
export async function notify(userId: number, message: string, link: string) {
  await run("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)", userId, message, link);
  const user = await get<{ email: string }>("SELECT email FROM users WHERE id = ? AND active", userId);
  if (user) {
    const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
    sendMail(user.email, message, `${message}\n\n${base}${link}`);
  }
}
