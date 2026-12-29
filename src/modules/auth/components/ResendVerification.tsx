"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { cn } from "@/lib/utils";

/** "Reenviar email de confirmação", for sign-ups that didn't get or lost the link. */
export function ResendVerification({ email, className }: { email: string; className?: string }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function resend() {
    setSending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSent(true);
      toast.success("Enviamos um novo link de confirmação");
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Erro ao reenviar o email");
    } finally {
      setSending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn("text-foreground", className)}
      onClick={resend}
      disabled={sending || sent}
    >
      {sending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
      {sent ? "Link reenviado" : "Reenviar email de confirmação"}
    </Button>
  );
}
