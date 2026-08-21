import { NextResponse } from "next/server";
import { getAuthorizedSession } from "@/lib/auth";

export async function rejectUnauthorizedRequest() {
  if (await getAuthorizedSession()) return null;

  return NextResponse.json({ error: "Authentication required" }, { status: 401 });
}
