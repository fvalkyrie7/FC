import type { Metadata } from "next";
import { BagView } from "./bag-view";

export const metadata: Metadata = { title: "Your bag" };

export default function BagPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="font-serif text-5xl">Your bag</h1>
      <BagView />
    </div>
  );
}
