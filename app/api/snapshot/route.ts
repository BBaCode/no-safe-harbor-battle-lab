import { NextResponse } from "next/server";
import { buildSnapshot } from "@/lib/repository";
import { rejectUnauthorizedRequest } from "@/lib/auth/api";
import { ZodError } from "zod";
export async function POST(request: Request) { const denied = await rejectUnauthorizedRequest(); if (denied) return denied; try { return NextResponse.json(await buildSnapshot(await request.json())); } catch (error) { return NextResponse.json({ error: error instanceof ZodError ? error.issues : error instanceof Error ? error.message : "Invalid setup" }, { status: 400 }); } }
