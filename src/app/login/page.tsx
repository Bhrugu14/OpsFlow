"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationSlug: form.get("organizationSlug"),
        email: form.get("email"),
        password: form.get("password")
      })
    });

    setPending(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Sign in failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="authShell">
      <form className="authCard" onSubmit={onSubmit}>
        <p className="eyebrow">OpsFlow</p>
        <h1>Sign in</h1>
        <label>
          Workspace slug
          <input name="organizationSlug" required placeholder="acme-inc" autoComplete="organization" />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input name="password" type="password" required autoComplete="current-password" />
        </label>
        {error && <p className="authError">{error}</p>}
        <button type="submit" className="primaryAction" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <p className="authAside">
          Need a workspace? <Link href="/signup">Create one</Link>
        </p>
      </form>
    </main>
  );
}
