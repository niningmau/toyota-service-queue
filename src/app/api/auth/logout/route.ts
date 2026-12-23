import { NextResponse } from "next/server";
import { clearSessionCookieOptions } from "@/lib/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  const opts = clearSessionCookieOptions();
  res.cookies.set(opts.name, "", opts);
  return res;
}
