import { LinkButton } from "@/components/ui/Button";
import { Heart } from "@/components/ui/Heart";
import { personal } from "@/config/personal";

export default function WelcomePage() {
  const w = personal.welcome;
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-b from-pink-tint via-pink-soft to-white px-6">
      {/* a few soft floating hearts */}
      <Heart size={28} className="animate-floaty absolute left-[12%] top-[18%] opacity-30" />
      <Heart size={18} className="animate-floaty absolute right-[16%] top-[24%] opacity-25 [animation-delay:1s]" />
      <Heart size={22} className="animate-floaty absolute bottom-[20%] left-[20%] opacity-20 [animation-delay:2s]" />
      <Heart size={34} className="animate-floaty absolute bottom-[16%] right-[14%] opacity-25 [animation-delay:1.5s]" />

      <div className="relative w-full max-w-xl rounded-3xl border border-pink-tint bg-white/90 p-10 text-center shadow-lg backdrop-blur">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-pink-tint">
          <Heart size={30} />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight text-ink">
          {w.heading} <Heart size={30} className="align-[-3px]" />
        </h1>
        <div className="mt-6 space-y-3 font-serif text-lg leading-relaxed text-ink/80">
          {w.message.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p className="mt-6 font-serif text-lg italic text-pink-strong">— {w.signature}</p>
        <LinkButton href="/home" size="lg" className="mt-8">
          {w.button} <Heart size={16} className="fill-white text-white" />
        </LinkButton>
      </div>
    </main>
  );
}
