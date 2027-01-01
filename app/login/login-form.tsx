"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "../lib/api";

type Mode = "login" | "register";

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const input = {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    };
    try {
      if (mode === "register") {
        await apiRequest("auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...input,
            name: String(form.get("name") ?? ""),
          }),
        });
      }
      await apiRequest("auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      router.replace("/applications");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      {mode === "register" && (
        <label className="form-field">
          <span>Name</span>
          <input
            autoComplete="name"
            maxLength={120}
            minLength={2}
            name="name"
            required
          />
        </label>
      )}
      <label className="form-field">
        <span>Email</span>
        <input
          autoComplete="email"
          maxLength={320}
          name="email"
          required
          type="email"
        />
      </label>
      <label className="form-field">
        <span>Password</span>
        <input
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          maxLength={128}
          minLength={mode === "login" ? 1 : 12}
          name="password"
          required
          type="password"
        />
      </label>
      {error && (
        <p className="form-message form-message-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button-primary form-submit" disabled={busy} type="submit">
        {busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="form-switch">
        {mode === "login" ? "New to AppGuard?" : "Already have an account?"}{" "}
        <button
          className="text-button"
          onClick={() => {
            setMode((current) => (current === "login" ? "register" : "login"));
            setError("");
          }}
          type="button"
        >
          {mode === "login" ? "Create an account" : "Sign in"}
        </button>
      </p>
      {mode === "register" && (
        <p className="form-footnote">
          Use at least 12 characters. A workspace can be created after sign in.
        </p>
      )}
    </form>
  );
}
