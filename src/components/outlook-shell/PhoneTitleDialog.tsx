import { X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePhoneBack } from "../../shared/usePhoneBack";

export function PhoneTitleDialog({ className, label, title, onClose, children }: {
  className: string;
  label: string;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  usePhoneBack(true, onClose);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => dialog.close?.();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`phone-title-dialog ${className}`}
      aria-label={label}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div>
        <header>
          <strong>{title}</strong>
          <button type="button" aria-label="Chiudi" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
