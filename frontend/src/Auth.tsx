import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
} from "lucide-react";
import { SubmitEvent, useState } from "react";
import { api, errorMessage, type Session } from "./api";

const views = {
  signin: {
    title: "Welcome back.",
    intro: "Sign in to browse the Greenlight film catalog.",
    action: "Sign in",
  },
  register: {
    title: "Create an account.",
    intro: "Register to get access to the film catalog.",
    action: "Create account",
  },
  activate: {
    title: "Activate your account.",
    intro: "Enter the activation token from your email.",
    action: "Activate account",
  },
  resend: {
    title: "Resend activation.",
    intro: "Request a new activation token for your account.",
    action: "Send activation email",
  },
  forgot: {
    title: "Reset your password.",
    intro: "Request a password reset token by email.",
    action: "Send reset email",
  },
  reset: {
    title: "Set a new password.",
    intro: "Use the reset token from your email to choose a new password.",
    action: "Update password",
  },
};

type View = keyof typeof views;

export function Auth({
  onSignIn,
  sessionMessage,
  needsActivation,
}: {
  onSignIn: (session: Session) => void;
  sessionMessage: string;
  needsActivation: boolean;
}) {
  const [view, setView] = useState<View>(
    needsActivation ? "activate" : "signin",
  );
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(sessionMessage);
  const content = views[view];
  const hasPassword =
    view === "signin" || view === "register" || view === "reset";
  const hasToken = view === "activate" || view === "reset";
  const hasEmail = !hasToken;

  function navigate(next: View, message = "") {
    setView(next);
    setShowPassword(false);
    setError("");
    setNotice(message);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const token = String(form.get("token") ?? "").trim();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      switch (view) {
        case "signin": {
          const { authentication_token } = await api<{
            authentication_token: Session;
          }>("/tokens/authentication", {
            method: "POST",
            body: { email: email.trim(), password },
          });
          onSignIn(authentication_token);
          break;
        }
        case "register":
          await api("/users", {
            method: "POST",
            body: {
              name: String(form.get("name") ?? "").trim(),
              email: email.trim(),
              password,
            },
          });
          navigate(
            "activate",
            "Account created. Check your email for the activation token.",
          );
          break;
        case "activate":
          await api("/users/activated", { method: "PUT", body: { token } });
          navigate("signin", "Your account is active. You can now sign in.");
          break;
        case "resend":
          await api("/tokens/activation", {
            method: "POST",
            body: { email: email.trim() },
          });
          navigate(
            "activate",
            "Check your email for the new activation token.",
          );
          break;
        case "forgot":
          await api("/tokens/password-reset", {
            method: "POST",
            body: { email: email.trim() },
          });
          navigate("reset", "Check your email for the password reset token.");
          break;
        case "reset":
          await api("/users/password", {
            method: "PUT",
            body: { token, password },
          });
          navigate(
            "signin",
            "Password updated. Sign in with your new password.",
          );
          break;
      }
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-main">
      <section className="auth-art" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            The film
            <br />
            catalog<span>.</span>
          </h1>
          <p>Search the collection by title or genre.</p>
        </div>
      </section>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-card">
          {view !== "signin" && (
            <button
              type="button"
              className="text-button mb-5"
              disabled={busy}
              onClick={() => navigate("signin")}
            >
              <ArrowLeft size={15} aria-hidden="true" /> Back to sign in
            </button>
          )}
          <h2 id="auth-title" className="display-heading">
            {content.title}
          </h2>
          <p className="auth-intro">{content.intro}</p>
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <form key={view} className="auth-form" onSubmit={submit}>
            {view === "register" && (
              <label className="field-label">
                Full name
                <input
                  className="field"
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={500}
                />
              </label>
            )}
            {hasEmail && (
              <label className="field-label">
                Email address
                <span className="input-wrap">
                  <Mail className="input-icon" size={17} aria-hidden="true" />
                  <input
                    className="field with-icon"
                    type="email"
                    name="email"
                    autoComplete={view === "signin" ? "username" : "email"}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </span>
              </label>
            )}
            {hasToken && (
              <label className="field-label">
                Email token
                <input
                  className="field"
                  name="token"
                  autoComplete="one-time-code"
                  spellCheck={false}
                  required
                  minLength={26}
                  maxLength={26}
                />
              </label>
            )}
            {hasPassword && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="font-semibold" htmlFor="auth-password">
                    {view === "reset" ? "New password" : "Password"}
                  </label>
                  {view === "signin" && (
                    <button
                      type="button"
                      className="text-button"
                      disabled={busy}
                      onClick={() => navigate("forgot")}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="input-wrap">
                  <KeyRound
                    className="input-icon"
                    size={17}
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    className="field with-icon pr-12"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      view === "signin"
                        ? "Enter your password"
                        : "At least 8 characters"
                    }
                    autoComplete={
                      view === "signin" ? "current-password" : "new-password"
                    }
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}
            <button className="primary-button auth-submit" disabled={busy}>
              {busy ? "Please wait…" : content.action}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
          {view === "signin" && (
            <div className="auth-links">
              <p>
                New to Greenlight?{" "}
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => navigate("register")}
                >
                  Create an account
                </button>
              </p>
              <button
                className="text-button understated"
                disabled={busy}
                onClick={() => navigate("activate")}
              >
                Activate your account
              </button>
            </div>
          )}
          {view === "activate" && (
            <div className="auth-links">
              <button
                className="text-button"
                disabled={busy}
                onClick={() => navigate("resend")}
              >
                Resend activation email
              </button>
            </div>
          )}
          {view === "forgot" && (
            <div className="auth-links">
              <button
                className="text-button"
                disabled={busy}
                onClick={() => navigate("reset")}
              >
                I already have a reset token
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
