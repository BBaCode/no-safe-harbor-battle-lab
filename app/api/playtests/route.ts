import { NextResponse } from "next/server";
import { listPlaytests, savePlaytest } from "@/lib/repository";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json(await listPlaytests()); }
export async function POST(request: Request) { try { return NextResponse.json({ id: await savePlaytest(await request.json()) }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save playtest" }, { status: 400 }); } }
