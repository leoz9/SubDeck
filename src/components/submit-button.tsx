"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { useI18n } from "@/components/locale-provider";
import { Button, type ButtonProps } from "@/components/ui/button";

export function SubmitButton({
  children,
  pendingText,
  ...props
}: ButtonProps & { pendingText?: string }) {
  const { t } = useI18n();
  const { pending } = useFormStatus();
  const pendingLabel = pendingText ?? t("common.saving");

  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {pending ? pendingLabel : children}
    </Button>
  );
}
