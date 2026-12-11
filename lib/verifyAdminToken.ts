const FIREBASE_API_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyA6zgjEBYI5Aw7ez2cG7o7kWk-xaznQ-fo";

export interface VerifiedAdminUser {
  localId: string;
  email: string;
}

/**
 * Verifies a Firebase Auth ID token sent as `Authorization: Bearer <token>`
 * against the project's Identity Toolkit endpoint without requiring firebase-admin.
 */
export async function verifyAdminRequest(req: Request): Promise<VerifiedAdminUser | null> {
  const authHeader = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return null;

  const idToken = match[1];
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || user.disabled) return null;

    return {
      localId: user.localId,
      email: user.email || "",
    };
  } catch {
    return null;
  }
}

export async function verifyToolsAdminRequest(req: Request): Promise<VerifiedAdminUser | null> {
  const allowedIds = (process.env.TOOLS_ADMIN_UIDS ?? "").split(",").map((id) => id.trim()).filter(Boolean);
  if (!allowedIds.length) return null;
  const user = await verifyAdminRequest(req);
  return user && allowedIds.includes(user.localId) ? user : null;
}
