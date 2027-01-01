import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <div className="page auth-page">
      <section className="auth-panel">
        <p className="eyebrow">AppGuard account</p>
        <h1>Sign in to your workspace</h1>
        <p className="auth-description">
          Review security evidence and manage application scans.
        </p>
        <LoginForm />
      </section>
    </div>
  );
}
