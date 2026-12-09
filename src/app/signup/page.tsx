import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { AuthCard } from "@/components/auth-card";

export const metadata: Metadata = { title: "Create an account" };

export default async function Signup({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getUser()) redirect(next);
  return <AuthCard mode="signup" next={next} error={typeof sp.error === "string" ? sp.error : undefined} />;
}

function safeNext(v: unknown) {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}
