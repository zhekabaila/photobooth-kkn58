import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "paper" | "sun" | "coral" | "pink" | "leaf" | "primary";

const TONES: Record<Tone, string> = {
  paper: "bg-paper text-ink",
  sun: "bg-sun text-ink",
  coral: "bg-coral text-ink",
  pink: "bg-pink text-ink",
  leaf: "bg-leaf text-ink",
  primary: "bg-primary text-paper",
};

export type CardProps = ComponentProps<"div"> & { tone?: Tone };

export function Card({ tone = "paper", className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border-[3px] border-ink shadow-hard",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
