"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Minimal accessible modal built on the native <dialog> element. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  dismissable?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissable) onClose();
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-line p-0 shadow-xl backdrop:bg-black/30"
    >
      {open && (
        <div className="p-6">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <div className="mt-3 text-sm text-muted">{children}</div>
        </div>
      )}
    </dialog>
  );
}
