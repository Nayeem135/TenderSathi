// SocialSignIn: "Continue with Google" and "Continue with Apple" under the
// sign-in and register forms, with an "OR" divider above them.
//
// How it works:
// 1. Ask the backend which providers are set up (/api/auth/providers).
// 2. Google: load Google Identity Services and draw Google's own button
//    (Google requires its button to be used). Apple: load Sign in with Apple
//    JS and open Apple's popup when our button is clicked.
// 3. The provider gives the browser an ID token; the backend checks it and
//    answers with our login token (api.socialSignIn).
// 4. A first-time user has no firm yet, so the backend asks for its name;
//    a small form appears here and the same token is sent again with it.
//
// A provider that is not set up on the server shows the same button, and a
// click explains that, instead of a button that silently does nothing.
import { Building2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { ApiError, errorMessage, getAuthProviders, socialSignIn, type AuthProviders } from "../api";
import { useAuth } from "../auth";
import { IS_NATIVE } from "../native";
import Button from "./Button";
import Field from "./Field";
import Message from "./Message";

type Provider = "google" | "apple";
const PROVIDER_NAMES: Record<Provider, string> = { google: "Google", apple: "Apple" };

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const APPLE_SCRIPT = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

// The parts of the two providers' browser SDKs that are used here.
type GoogleId = {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};
type AppleAuth = {
  init: (options: { clientId: string; scope: string; redirectURI: string; usePopup: boolean }) => void;
  signIn: () => Promise<{ authorization: { id_token: string } }>;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
    AppleID?: { auth: AppleAuth };
  }
}

// Adds a <script> once and resolves when it has loaded.
const loading: Record<string, Promise<void>> = {};
function loadScript(src: string): Promise<void> {
  loading[src] ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      delete loading[src];
      reject(new Error("The sign-in service could not be loaded. Check your internet connection."));
    };
    document.head.appendChild(script);
  });
  return loading[src];
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

function AppleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
      <path d="M16.37 12.62c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79-1.54.02-2.97.9-3.76 2.28-1.61 2.79-.41 6.91 1.15 9.17.77 1.1 1.68 2.34 2.87 2.3 1.15-.05 1.59-.75 2.98-.75 1.39 0 1.78.75 3 .72 1.24-.02 2.02-1.12 2.78-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.44-3.69zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z" />
    </svg>
  );
}

const BUTTON_CLASS =
  "flex w-full items-center justify-center gap-2.5 rounded-md border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60";

export default function SocialSignIn() {
  // Google and Apple refuse sign-in inside an app's built-in browser view,
  // so the Android app uses email and password only.
  if (IS_NATIVE) return null;
  return <SocialButtons />;
}

function SocialButtons() {
  const { acceptToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination: string = location.state?.from ?? "/dashboard";

  const [providers, setProviders] = useState<AuthProviders | null>(null);
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState("");
  // Set when a first-time user must name their firm before the account is made.
  const [pending, setPending] = useState<{ provider: Provider; idToken: string } | null>(null);
  const [firmName, setFirmName] = useState("");
  const [firmError, setFirmError] = useState("");
  const googleBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getAuthProviders()
      .then(setProviders)
      .catch(() => setProviders({ google_client_id: null, apple_client_id: null, apple_redirect_uri: null }));
  }, []);

  async function finish(provider: Provider, idToken: string, firm?: string) {
    setBusy(provider);
    setError("");
    try {
      const result = await socialSignIn(provider, idToken, firm);
      acceptToken(result.access_token);
      toast.success(`Signed in with ${PROVIDER_NAMES[provider]}`);
      navigate(destination, { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 422 && caught.fieldErrors.firm_name) {
        setPending({ provider, idToken });
        if (firm !== undefined) setFirmError(caught.fieldErrors.firm_name);
      } else {
        setPending(null);
        setError(errorMessage(caught));
      }
    } finally {
      setBusy(null);
    }
  }

  // Google's button, drawn by Google's script into googleBox.
  const googleClientId = providers?.google_client_id;
  useEffect(() => {
    if (!googleClientId || !googleBox.current) return;
    let cancelled = false;
    loadScript(GOOGLE_SCRIPT)
      .then(() => {
        const box = googleBox.current;
        if (cancelled || !box || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: (response) => void finish("google", response.credential),
        });
        box.innerHTML = "";
        window.google.accounts.id.renderButton(box, {
          type: "standard",
          theme: document.documentElement.classList.contains("dark") ? "filled_black" : "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width: Math.min(400, Math.max(200, box.clientWidth || 320)),
        });
      })
      .catch((caught) => setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
    // finish only changes with navigation state; drawing once per client ID is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleClientId]);

  async function startApple() {
    if (!providers?.apple_client_id) return notSetUp("apple");
    setError("");
    setBusy("apple");
    try {
      await loadScript(APPLE_SCRIPT);
      if (!window.AppleID) throw new Error("Apple sign-in could not be started.");
      window.AppleID.auth.init({
        clientId: providers.apple_client_id,
        scope: "name email",
        redirectURI: providers.apple_redirect_uri ?? window.location.origin,
        usePopup: true,
      });
      const response = await window.AppleID.auth.signIn();
      await finish("apple", response.authorization.id_token);
    } catch (caught) {
      // Closing Apple's popup is not an error worth showing.
      const text = String((caught as { error?: string })?.error ?? errorMessage(caught));
      if (!text.includes("popup_closed")) setError(text);
      setBusy(null);
    }
  }

  function notSetUp(provider: Provider) {
    toast.info(`${PROVIDER_NAMES[provider]} sign-in is not set up yet`, {
      description: "The server has no client ID for it. For now, please sign in with your email and password.",
    });
  }

  function submitFirm(event: FormEvent) {
    event.preventDefault();
    if (!pending) return;
    if (!firmName.trim()) {
      setFirmError("Firm name is required");
      return;
    }
    setFirmError("");
    void finish(pending.provider, pending.idToken, firmName.trim());
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs font-medium text-fg-5">OR</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {pending ? (
        <form onSubmit={submitFirm} className="mt-5 space-y-3" noValidate>
          <p className="text-sm text-fg-3">
            Welcome! One more step to create your account with {PROVIDER_NAMES[pending.provider]}: what is your
            firm called?
          </p>
          <Field
            label="Firm name"
            name="social-firm-name"
            value={firmName}
            onChange={(event) => setFirmName(event.target.value)}
            error={firmError}
            icon={<Building2 aria-hidden="true" className="size-4" />}
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" isLoading={busy !== null}>
              Create account
            </Button>
            <Button type="button" variant="secondary" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-5 space-y-3">
          {googleClientId ? (
            <div ref={googleBox} className="flex min-h-11 w-full justify-center" aria-label="Continue with Google" />
          ) : (
            <button type="button" onClick={() => notSetUp("google")} className={BUTTON_CLASS}>
              <GoogleLogo />
              Continue with Google
            </button>
          )}
          <button type="button" onClick={startApple} disabled={busy === "apple"} className={BUTTON_CLASS}>
            <AppleLogo />
            {busy === "apple" ? "Waiting for Apple…" : "Continue with Apple"}
          </button>
        </div>
      )}

      {error && (
        <div className="mt-3">
          <Message kind="error">{error}</Message>
        </div>
      )}
    </div>
  );
}
