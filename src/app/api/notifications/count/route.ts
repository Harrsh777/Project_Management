import { getUser } from "@/lib/auth";
import { unreadCount } from "@/lib/queries";

export async function GET() {
  const user = await getUser();
  return Response.json({ count: user ? await unreadCount(user.id) : 0 });
}
