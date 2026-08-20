import { NextResponse } from "next/server";
import { buildSnapshot } from "@/lib/repository";
import { ZodError } from "zod";
export async function POST(request: Request) { try { return NextResponse.json(await buildSnapshot(await request.json())); } catch (error) { return NextResponse.json({ error: error instanceof ZodError ? error.issues : error instanceof Error ? error.message : "Invalid setup" }, { status: 400 }); } }
