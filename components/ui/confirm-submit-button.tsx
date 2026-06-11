"use client";

import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ConfirmSubmitButtonProps {
  confirmMessage: string;
  idleLabel: string;
  pendingLabel: string;
}

export function ConfirmSubmitButton({
  confirmMessage,
  idleLabel,
  pendingLabel,
}: ConfirmSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="danger"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      <Trash2 aria-hidden="true" size={20} />
      {pending ? pendingLabel : idleLabel}
    </Button>
  );
}
