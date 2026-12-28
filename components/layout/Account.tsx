"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { api, messageOf } from "@/lib/api/client";
import { useApi } from "@/lib/api/useApi";
import type { MeView } from "@/lib/game/contracts";
import { browserSupabase, googleAuthEnabled } from "@/lib/supabase/browser";
import { DemoNote, LoadError } from "./Page";

export function Account() {
  const { data, error, reload } = useApi<MeView>("/api/me");
  const linkFailed = useSearchParams().get("error") === "link";
  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!data)
    return (
      <p role="status" className="text-ink-soft">
        Loading…
      </p>
    );
  const { player, mode } = data;

  return (
    <div className="space-y-12">
      {linkFailed && (
        <p role="alert" className="border-l-2 border-brick pl-4">
          That sign-in link has expired or was already used. Request a new one below.
        </p>
      )}
      {mode === "demo" && <DemoNote>Your results are saved on this device only.</DemoNote>}
      {player ? (
        <NameForm name={player.displayName} onSaved={reload} />
      ) : (
        mode === "demo" && <p>Start a challenge first, and you can choose your player name here.</p>
      )}
      {mode === "supabase" &&
        (player && !player.isGuest ? (
          <SignedIn email={player.email} />
        ) : (
          <EmailAuth hasGuest={player !== null} onDone={reload} />
        ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-4xl">{title}</h2>
      <div className="mt-3 max-w-[58ch] space-y-4">{children}</div>
    </section>
  );
}

function NameForm({ name, onSaved }: { name: string; onSaved: () => void }) {
  const id = useId();
  const [value, setValue] = useState(name);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <Section title="Player name">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("/api/profile", { displayName: value });
            setMessage({ ok: true, text: "Saved." });
            onSaved();
          } catch (err) {
            setMessage({ ok: false, text: messageOf(err) });
          }
        }}
      >
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor={id} className="text-sm text-ink-soft">
            Shown on leaderboards
          </label>
          <input
            id={id}
            className="field text-lg"
            value={value}
            maxLength={24}
            autoComplete="nickname"
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <button
          className="btn btn-primary"
          disabled={value.trim() === name || value.trim().length < 3}
        >
          Save name
        </button>
      </form>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "" : "text-brick"}>
          {message.text}
        </p>
      )}
    </Section>
  );
}

function SignedIn({ email }: { email: string | null }) {
  const router = useRouter();
  return (
    <Section title="Account">
      <p>
        Signed in
        {email && (
          <>
            {" "}
            as <strong className="font-semibold">{email}</strong>
          </>
        )}
        . Your results are safe on any device.
      </p>
      <button
        type="button"
        className="btn btn-quiet"
        onClick={async () => {
          await browserSupabase()?.auth.signOut();
          router.push("/");
        }}
      >
        Sign out
      </button>
    </Section>
  );
}

/**
 * Guests who save their progress keep the same user id, so every result carries over and the
 * one-game-per-day rule still holds. Signing in to an existing account switches players instead.
 */
function EmailAuth({ hasGuest, onDone }: { hasGuest: boolean; onDone: () => void }) {
  const id = useId();
  const [intent, setIntent] = useState<"save" | "signin">(hasGuest ? "save" : "signin");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = intent === "save";
  const callback = () => `${window.location.origin}/auth/callback`;

  const attempt = async (
    action: () => Promise<{ error: { message: string } | null }>,
    after: () => void,
  ) => {
    setBusy(true);
    setError(null);
    try {
      const { error: failure } = await action();
      if (failure) setError(failure.message);
      else after();
    } catch {
      setError("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const supabase = browserSupabase();
  if (!supabase) return null;

  return (
    <Section title={saving ? "Save your progress" : "Sign in"}>
      <p className="text-ink-soft">
        {saving
          ? "You are playing as a guest, so your results live in this browser session. If you clear it before adding an email, they cannot be recovered."
          : "We will email you a code. There is no password to remember."}
      </p>
      {!saving && hasGuest && (
        <p>Your guest results stay with this guest and are not merged into the other account.</p>
      )}
      {!sent ? (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(
              () =>
                saving
                  ? supabase.auth.updateUser({ email }, { emailRedirectTo: callback() })
                  : supabase.auth.signInWithOtp({
                      email,
                      options: { emailRedirectTo: callback() },
                    }),
              () => setSent(true),
            );
          }}
        >
          <div>
            <label htmlFor={`${id}e`} className="text-sm text-ink-soft">
              Email
            </label>
            <input
              id={`${id}e`}
              type="email"
              required
              autoComplete="email"
              className="field text-lg"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" disabled={busy}>
            Email me a code
          </button>
        </form>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(
              () =>
                supabase.auth.verifyOtp({
                  email,
                  token: code.trim(),
                  type: saving ? "email_change" : "email",
                }),
              onDone,
            );
          }}
        >
          <p role="status">
            We sent a code to <strong className="font-semibold">{email}</strong>. Enter it here, or
            open the link in the email.
          </p>
          <div>
            <label htmlFor={`${id}c`} className="text-sm text-ink-soft">
              Code
            </label>
            <input
              id={`${id}c`}
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              className="field text-2xl tabular-nums"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button className="btn btn-primary" disabled={busy}>
              Confirm
            </button>
            <button type="button" className="prose-link py-2" onClick={() => setSent(false)}>
              Use another email
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-brick">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
        {googleAuthEnabled && (
          <button
            type="button"
            className="btn btn-quiet"
            disabled={busy}
            onClick={() =>
              void attempt(
                () =>
                  saving
                    ? supabase.auth.linkIdentity({
                        provider: "google",
                        options: { redirectTo: callback() },
                      })
                    : supabase.auth.signInWithOAuth({
                        provider: "google",
                        options: { redirectTo: callback() },
                      }),
                () => undefined,
              )
            }
          >
            Continue with Google
          </button>
        )}
        {hasGuest && (
          <button
            type="button"
            className="prose-link py-2"
            onClick={() => {
              setIntent(saving ? "signin" : "save");
              setSent(false);
              setError(null);
            }}
          >
            {saving ? "I already have an account" : "Save this guest’s progress instead"}
          </button>
        )}
      </div>
    </Section>
  );
}
