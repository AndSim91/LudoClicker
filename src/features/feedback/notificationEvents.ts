import { useLayoutEffect, type RefObject, type SyntheticEvent } from "react";

// I pannelli di gioco ascoltano il clic esterno e il cambio di focus su document.
// Chiudere un avviso non deve chiudere anche la scheda che c'è sotto.
function keepInNotification(event: SyntheticEvent) {
  event.stopPropagation();
}

export const notificationEvents = {
  onPointerDown: keepInNotification,
  onFocus: keepInNotification,
};

export function useNotificationDialog(button: RefObject<HTMLButtonElement | null>, dismiss: () => void) {
  useLayoutEffect(() => {
    if (!button.current) return;
    const previous = document.activeElement;
    button.current.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    window.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("keydown", escape, true);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [button, dismiss]);
}
