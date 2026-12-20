import { useEffect, useEffectEvent } from "react";
import { usePhone } from "./usePhone";

// One transient history entry, regardless of how many panels are stacked.
// Removing the last panel through its own close button also retires the entry.
const layers: Array<() => void> = [];
const marker = "ludoPhonePanel";
let pending = false;
function syncHistory() {
  if (pending) return;
  if (layers.length && !history.state?.[marker]) {
    history.pushState({ ...history.state, [marker]: true }, "");
  } else if (!layers.length && history.state?.[marker]) {
    pending = true;
    history.back();
  } else if (!layers.length) {
    window.removeEventListener("popstate", handleBack);
  }
}

function handleBack() {
  if (!pending && !history.state?.[marker]) layers.at(-1)?.();
  pending = false;
  requestAnimationFrame(syncHistory);
}

// Only close UI, never confirm a purchase, surrender or other game action.
export function usePhoneBack(open: boolean, close: () => void) {
  const phone = usePhone();
  const onClose = useEffectEvent(close);
  useEffect(() => {
    if (!phone || !open) return;
    const dismiss = () => onClose();
    layers.push(dismiss);
    window.addEventListener("popstate", handleBack);
    syncHistory();
    return () => {
      layers.splice(layers.indexOf(dismiss), 1);
      queueMicrotask(syncHistory);
    };
  }, [phone, open]);
}
