import type { LucideIcon } from "lucide-react";
import { ChevronDown, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

/** A collapsible topic of the help page; `id` makes it linkable (/help#muse). */
export function HelpSection({
  id,
  icon: Icon,
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  summary: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details id={id} open={defaultOpen} className="group scroll-mt-24 rounded-xl border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{summary}</p>
        </div>
        <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t px-4 py-4 text-sm leading-relaxed sm:px-6">{children}</div>
    </details>
  );
}

/** Numbered how-to. */
export function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">{children}</ol>;
}

export function Bullets({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{children}</ul>;
}

export function Tip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-2 rounded-lg bg-amber-500/10 p-3 text-sm", className)}>
      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div>{children}</div>
    </div>
  );
}

export function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="pt-1 font-semibold text-foreground">{children}</h3>;
}
