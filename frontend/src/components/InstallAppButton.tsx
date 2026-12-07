// InstallAppButton: "Install app" in the top bar, shown only while the
// browser offers to install TenderSathi (Chrome, Edge, Android). Once
// installed it opens from the home screen like any other app.
import { Download } from "lucide-react";
import { toast } from "sonner";

import { useInstallPrompt } from "../pwa";

export default function InstallAppButton() {
  const [canInstall, install] = useInstallPrompt();
  if (!canInstall) return null;

  async function handleClick() {
    if (await install()) toast.success("TenderSathi is installed. Open it from your home screen.");
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 rounded-md border border-line-strong px-2.5 py-1.5 text-sm font-medium text-fg-2 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <Download aria-hidden="true" className="size-4" />
      <span className="hidden sm:inline">Install app</span>
      <span className="sm:hidden">Install</span>
    </button>
  );
}
