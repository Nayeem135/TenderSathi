// NoteEditor: a note that is edited in place and saved when the box loses
// focus. Escape puts the text back as it was. While saving it says so, and
// if saving fails the page shows an error and the old note comes back.
import { useRef, useState } from "react";

import { MAX_NOTE_LENGTH } from "../api";

type NoteEditorProps = {
  note: string | null;
  label: string;
  // Resolves when saved; rejects (and the page reports why) when not.
  onSave: (note: string | null) => Promise<void>;
};

export default function NoteEditor({ note, label, onSave }: NoteEditorProps) {
  const [draft, setDraft] = useState(note ?? "");
  const [lastNote, setLastNote] = useState(note);
  const [isFocused, setIsFocused] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  // Set by Escape. The blur that follows must not save the draft it is
  // throwing away (the reset draft is not in state yet at that moment).
  const cancelled = useRef(false);

  // A new note from outside (say, after a reload) replaces the draft.
  if (note !== lastNote) {
    setLastNote(note);
    setDraft(note ?? "");
  }

  async function save() {
    setIsFocused(false);
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const cleaned = draft.trim() === "" ? null : draft.trim();
    if (cleaned === (note ?? null)) return;
    setState("saving");
    try {
      await onSave(cleaned);
      setState("saved");
    } catch {
      setDraft(note ?? "");
      setState("idle");
    }
  }

  const tooLong = draft.length > MAX_NOTE_LENGTH;

  return (
    <div>
      <textarea
        value={draft}
        aria-label={label}
        rows={isFocused || draft.length > 60 ? 3 : 1}
        maxLength={MAX_NOTE_LENGTH}
        placeholder="Add a note…"
        onFocus={() => {
          setIsFocused(true);
          setState("idle");
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            cancelled.current = true;
            setDraft(note ?? "");
            event.currentTarget.blur();
          }
        }}
        className={
          "block w-full resize-y rounded-md border bg-surface px-2.5 py-1.5 text-sm text-fg placeholder:text-fg-5 " +
          "focus:border-brand-600 focus:ring-1 focus:ring-brand-600 focus:outline-none " +
          (tooLong ? "border-red-500" : "border-transparent hover:border-line-strong")
        }
      />
      <p aria-live="polite" className="mt-0.5 min-h-4 text-xs text-fg-4">
        {state === "saving"
          ? "Saving…"
          : state === "saved"
            ? "Saved"
            : isFocused
              ? `${draft.length} / ${MAX_NOTE_LENGTH} · saved when you click away, Esc to cancel`
              : ""}
      </p>
    </div>
  );
}
