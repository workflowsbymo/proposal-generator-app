import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = LoginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminEmail || !adminHash) {
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const emailMatches =
    parsed.data.email.toLowerCase() === adminEmail.toLowerCase();
  const passwordMatches = await bcrypt.compare(parsed.data.password, adminHash);

  if (!emailMatches || !passwordMatches) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  (await cookies()).set(SESSION_COOKIE, await signSession(), sessionCookieOptions);
  return NextResponse.json({ ok: true });
}
