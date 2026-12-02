"use client";

import type { ReactNode } from "react";
import { buttonClass } from "./ui/Button";

/** A submit button that asks for confirmation first. */
export function ConfirmSubmit({ message, children, className = "" }: { message: string; children: ReactNode; className?: string }) {
  return (
    <button
      type="submit"
      className={buttonClass("ghost", "md", className)}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
