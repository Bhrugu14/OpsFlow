import { cookies } from "next/headers";
import { ok } from "@/lib/api";

export async function POST() {
  (await cookies()).delete("opsflow_session");
  return ok({ ok: true });
}
