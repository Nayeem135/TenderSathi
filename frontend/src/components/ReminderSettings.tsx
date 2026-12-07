// ReminderSettings: the switch for deadline reminder emails, shown on the
// Saved page. The server emails each user when a saved tender they are
// still working on ("interested" or "preparing") is 7, 3 and 1 day(s) from
// its deadline. "Send a test email" sends one now, so the user can see it.
import { BellRing, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  errorMessage,
  getReminderSettings,
  sendTestReminder,
  updateReminderSettings,
  type ReminderSettings as Settings,
} from "../api";
import Button from "./Button";

function dayList(days: number[]): string {
  const sorted = [...days].sort((a, b) => b - a);
  if (sorted.length <= 1) return `${sorted[0] ?? 1} day`;
  return `${sorted.slice(0, -1).join(", ")} and ${sorted[sorted.length - 1]} day${sorted[sorted.length - 1] === 1 ? "" : "s"}`;
}

export default function ReminderSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    getReminderSettings()
      .then(setSettings)
      .catch(() => setSettings(null));
  }, []);

  if (!settings) return null;

  async function toggle() {
    if (!settings) return;
    setIsSaving(true);
    try {
      const next = await updateReminderSettings(!settings.email_reminders);
      setSettings(next);
      toast.success(next.email_reminders ? "Deadline reminders are on" : "Deadline reminders are off");
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setIsSaving(false);
    }
  }

  async function sendTest() {
    setIsSending(true);
    try {
      const result = await sendTestReminder();
      toast.success("Test email sent", { description: result.detail });
    } catch (caught) {
      toast.error(errorMessage(caught));
    } finally {
      setIsSending(false);
    }
  }

  const on = settings.email_reminders && settings.server_enabled;

  return (
    <section
      aria-label="Deadline reminders"
      className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <BellRing aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${on ? "text-accent" : "text-fg-5"}`} />
        <div className="min-w-0 text-sm">
          <p className="font-medium text-fg">Deadline reminders by email</p>
          <p className="text-fg-4">
            {!settings.server_enabled
              ? "Reminders are switched off on this server."
              : settings.email_reminders
                ? `We email ${settings.email} ${dayList(settings.reminder_days)} before a saved tender closes.`
                : "Off. Turn on to get an email before your saved tenders close."}
            {settings.delivery === "outbox" && settings.server_enabled && (
              <> No mail server is set up yet, so emails are saved on the server instead of sent.</>
            )}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={sendTest}
          isLoading={isSending}
          disabled={!settings.server_enabled}
          icon={<Send aria-hidden="true" className="size-4" />}
        >
          Send a test
        </Button>
        <button
          type="button"
          role="switch"
          aria-checked={settings.email_reminders}
          aria-label="Email me before deadlines"
          onClick={toggle}
          disabled={isSaving || !settings.server_enabled}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-50 ${
            settings.email_reminders ? "bg-brand-600" : "bg-line-strong"
          }`}
        >
          <span
            className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
              settings.email_reminders ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
    </section>
  );
}
