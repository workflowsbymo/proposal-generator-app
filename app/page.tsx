import { redirect } from "next/navigation";

/**
 * The app has no marketing page — the root is just a way in. Unauthenticated
 * visitors get bounced on to /login by proxy.ts.
 */
export default function RootPage() {
  redirect("/dashboard");
}
