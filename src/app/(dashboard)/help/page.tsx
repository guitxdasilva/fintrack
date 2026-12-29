import type { Metadata } from "next";
import { HelpContent } from "@/modules/help/components/HelpContent";
import { OpenFromHash } from "@/modules/help/components/OpenFromHash";

export const metadata: Metadata = { title: "Ajuda · Finplanix" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ajuda</h1>
        <p className="mt-1 text-muted-foreground">Como usar cada parte do Finplanix e o Muse no WhatsApp</p>
      </div>
      <HelpContent />
      <OpenFromHash />
    </div>
  );
}
