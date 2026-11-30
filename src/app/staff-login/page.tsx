import { currentCycle } from "@/lib/service";
import { COMPANY } from "@/lib/types";
import StaffLoginForm from "./StaffLoginForm";

export const dynamic = "force-dynamic";

export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const cycle = await currentCycle();
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/staff";
  return <StaffLoginForm title={`${COMPANY} ${cycle.name} Staff Form`} period={cycle.period} next={dest} />;
}
