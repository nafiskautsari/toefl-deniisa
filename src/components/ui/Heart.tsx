import { Heart as HeartIcon } from "lucide-react";

export function Heart({ size = 16, className = "" }: { size?: number; className?: string }) {
  return <HeartIcon size={size} className={`inline-block fill-pink-accent text-pink-accent ${className}`} aria-hidden />;
}
