"use client";

import { useState } from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";

export function LeaveDialog({
  open,
  onCancel,
  onSaveAndLeave,
  onDiscard,
  note,
}: {
  open: boolean;
  onCancel: () => void;
  onSaveAndLeave: () => Promise<void>;
  onDiscard: () => Promise<void>;
  note?: string;
}) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setConfirmDiscard(false);
    onCancel();
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} title={confirmDiscard ? "Discard this attempt?" : "Leave the test?"} dismissable={!busy}>
      {confirmDiscard ? (
        <>
          <p>This attempt will be deleted and won&apos;t count in your history. This can&apos;t be undone.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDiscard(false)} disabled={busy}>
              Go back
            </Button>
            <Button variant="danger" onClick={() => run(onDiscard)} disabled={busy}>
              {busy ? "Discarding…" : "Yes, discard it"}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p>The timer is paused. Your answers are saved.</p>
          {note && <p className="mt-2">{note}</p>}
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={() => run(onSaveAndLeave)} disabled={busy}>
              {busy ? "Saving…" : "Save & leave — continue later"}
            </Button>
            <Button variant="danger" onClick={() => setConfirmDiscard(true)} disabled={busy}>
              Discard attempt
            </Button>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel — back to the test
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
