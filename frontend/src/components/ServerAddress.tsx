// ServerAddress: on the sign-in and register screens of the Android app,
// where the TenderSathi backend is. A phone cannot use "localhost", so the
// user types the address of the computer running the backend (shown when
// it starts, e.g. http://192.168.0.105:8000), or of the hosted server.
// Nothing is shown in a browser.
import { Server } from "lucide-react";
import { useState, type FormEvent } from "react";

import { apiBaseUrl, checkServer, IS_NATIVE, normaliseServerUrl, setServerUrl } from "../native";
import Button from "./Button";
import Field from "./Field";

export default function ServerAddress() {
  const [current, setCurrent] = useState(apiBaseUrl());
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(current);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"unknown" | "ok" | "down">("unknown");
  const [isChecking, setIsChecking] = useState(false);

  if (!IS_NATIVE) return null;

  async function save(event: FormEvent) {
    event.preventDefault();
    const url = normaliseServerUrl(value);
    if (!url) {
      setError("Enter an address like 192.168.0.105:8000");
      return;
    }
    setError("");
    setIsChecking(true);
    const ok = await checkServer(url);
    setIsChecking(false);
    setServerUrl(url);
    setCurrent(url);
    setStatus(ok ? "ok" : "down");
    setIsEditing(false);
  }

  return (
    <div className="mb-5 rounded-md border border-line bg-surface-muted px-3 py-2.5 text-sm">
      {isEditing ? (
        <form onSubmit={save} noValidate className="space-y-2">
          <Field
            label="Server address"
            name="server-address"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            error={error}
            hint="The online server, or a computer running the backend on the same Wi-Fi."
            icon={<Server aria-hidden="true" className="size-4" />}
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={isChecking}>
              Save
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <Server aria-hidden="true" className="size-4 shrink-0 text-fg-5" />
          <span className="min-w-0 flex-1 truncate text-fg-3">
            Server: <span className="font-medium text-fg">{current}</span>
            {status === "ok" && <span className="ml-1.5 text-green-600 dark:text-green-400">connected</span>}
            {status === "down" && <span className="ml-1.5 text-red-600 dark:text-red-400">not reachable</span>}
          </span>
          <button
            type="button"
            onClick={() => {
              setValue(current);
              setIsEditing(true);
            }}
            className="shrink-0 font-medium text-accent hover:underline"
          >
            Change
          </button>
        </div>
      )}
    </div>
  );
}
