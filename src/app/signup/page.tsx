"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);

    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName: form.get("organizationName"),
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password")
      })
    });

    setPending(false);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "Sign up failed");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="authShell">
      <form className="authCard" onSubmit={onSubmit}>
        <p className="eyebrow">OpsFlow</p>
        <h1>Create workspace</h1>
        <label>
          Company name
          <input name="organizationName" required minLength={2} maxLength={80} />
        </label>
        <label>
          Your name
          <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label>
          Work email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input name="password" type="password" required minLength={10} autoComplete="new-password" />
        </label>
        {error && <p className="authError">{error}</p>}
        <button type="submit" className="primaryAction" disabled={pending}>
          {pending ? "Creating…" : "Create workspace"}
        </button>
        <p className="authAside">
          Already have one? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
