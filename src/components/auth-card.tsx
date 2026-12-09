import Image from "next/image";
import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { GoogleButton } from "./google-button";

export function AuthCard({ mode, next, error }: { mode: "login" | "signup"; next: string; error?: string }) {
  const signup = mode === "signup";
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2 md:items-center">
      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-lg md:block">
        <Image src={signup ? "/images/products/banig-weekender-tote.jpg" : "/images/products/pina-barong-tagalog.jpg"} alt="" fill className="object-cover" sizes="50vw" />
      </div>
      <div className="mx-auto w-full max-w-sm">
        <p className="eyebrow">{signup ? "Create your account" : "Welcome back"}</p>
        <h1 className="mt-3 font-serif text-5xl">{signup ? "Join Fashion Collection" : "Sign in"}</h1>
        <p className="mt-4 text-sm text-muted">
          {signup
            ? "Use your Gmail or Google account. No password to remember. You'll get your order history, early access to drops and picks chosen from what you love."
            : "Sign in with Google to see your orders and pieces picked for you."}
        </p>
        <div className="mt-8">
          <GoogleButton next={next} label={signup ? "Sign up with Google" : "Continue with Google"} disabled={!isSupabaseConfigured} />
        </div>
        {!isSupabaseConfigured && <p className="mt-3 text-xs text-terracotta">Sign-in turns on once Supabase keys are added.</p>}
        {error && <p className="mt-4 rounded bg-terracotta/10 p-3 text-sm text-terracotta">Sign-in didn&apos;t complete: {error}. Please try again.</p>}
        <p className="mt-8 text-sm">
          {signup ? (
            <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="underline">Sign in</Link></>
          ) : (
            <>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="underline">Create an account</Link></>
          )}
        </p>
        <p className="mt-6 text-xs text-muted">By continuing you agree to our terms and privacy policy. We only receive your name, email and profile photo from Google.</p>
      </div>
    </div>
  );
}
