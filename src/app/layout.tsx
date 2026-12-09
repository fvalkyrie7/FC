import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { BagProvider } from "@/components/bag";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const display = Cormorant_Garamond({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500", "600"] });
const body = Inter({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Fashion Collection | Conscious Style, Craftsmanship Reimagined", template: "%s | Fashion Collection" },
  description:
    "Upcycled Modern Filipiniana: reworked heritage tailoring, resort wear and artisanal accessories in piña, abaca, Inabel and deadstock linen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <BagProvider>
          {!isSupabaseConfigured && (
            <div className="bg-indigo px-4 py-2 text-center text-xs text-cream">
              Preview mode: showing the sample catalogue. Add your Supabase keys to enable sign-in and checkout.
            </div>
          )}
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </BagProvider>
      </body>
    </html>
  );
}
