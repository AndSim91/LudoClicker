import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function MemberDialog({ title, alertDescription, onClose, children }: {
  title: string;
  alertDescription?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => dialog.close?.();
  }, []);

  return createPortal(
    <dialog ref={ref} className="member-dialog" aria-labelledby={title}
      role={alertDescription ? "alertdialog" : "dialog"}
      aria-describedby={alertDescription}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      {children}
    </dialog>,
    document.body,
  );
}
