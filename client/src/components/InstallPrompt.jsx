import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

// Capture `beforeinstallprompt` as early as this module loads (the bundle
// evaluates before Chrome fires the event), then re-broadcast to the banner.
let deferredPrompt = null;
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(deferredPrompt));
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

export default function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(deferredPrompt);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onChange = (event) => setPromptEvent(event);
    listeners.add(onChange);
    if (deferredPrompt) setPromptEvent(deferredPrompt);
    return () => listeners.delete(onChange);
  }, []);

  // Only show when the browser says the app is installable (and it isn't
  // already installed/running standalone).
  if (!promptEvent || dismissed || isStandalone()) return null;

  const onInstall = async () => {
    promptEvent.prompt();
    try {
      await promptEvent.userChoice;
    } catch {
      // prompt() can reject if called too early; banner simply hides below.
    }
    deferredPrompt = null;
    setPromptEvent(null);
  };

  return (
    <div
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:right-auto sm:max-w-xs z-[60] rounded-xl bg-navy-900 text-white shadow-xl p-4"
      role="dialog"
      aria-label="Install NexaResolve app"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold">Install NexaResolve</div>
          <p className="text-xs text-navy-200 mt-0.5">
            Add it to your home screen for quick, full-screen access.
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded-lg text-navy-200 hover:text-white hover:bg-white/10 shrink-0"
          aria-label="Dismiss install prompt"
        >
          <X size={16} />
        </button>
      </div>
      <button onClick={onInstall} className="btn btn-primary w-full mt-3">
        <Download size={16} /> Install App
      </button>
    </div>
  );
}
