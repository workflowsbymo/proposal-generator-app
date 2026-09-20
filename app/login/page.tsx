import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper-sunk px-6 py-16">
      <div className="w-full max-w-[24rem]">
        <div className="mb-9 text-center">
          <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">Proposals</h1>
          <p className="mt-2 text-[0.95rem] text-ink-faint">Sign in to your workspace</p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
