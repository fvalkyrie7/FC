import { ORDER_STATUS } from "@/lib/format";

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "delivered" ? "bg-[#e3ecdc] text-[#3d5a2a]" :
    status === "shipped" || status === "processing" || status === "paid" ? "bg-indigo/10 text-indigo" :
    status === "pending_payment" ? "bg-rattan/20 text-rattan-dark" : "bg-sand text-muted";
  return <span className={`rounded-full px-3 py-1 text-xs ${tone}`}>{ORDER_STATUS[status] ?? status}</span>;
}
