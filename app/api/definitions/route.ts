import { NextResponse } from "next/server";
import { archiveDefinition, deleteDefinition, listDefinitions, saveDefinition } from "@/lib/repository";
import { rejectUnauthorizedRequest } from "@/lib/auth/api";
import { ZodError } from "zod";
export const dynamic = "force-dynamic";
export async function GET() { const denied = await rejectUnauthorizedRequest(); if (denied) return denied; return NextResponse.json(await listDefinitions(true)); }
export async function POST(request: Request) { const denied = await rejectUnauthorizedRequest(); if (denied) return denied; try { const body = await request.json(); return NextResponse.json(await saveDefinition(body.definition ?? body, body.previousId)); } catch (error) { return NextResponse.json({ error: error instanceof ZodError ? error.issues : error instanceof Error ? error.message : "Invalid definition" }, { status: 400 }); } }
export async function DELETE(request: Request) { const denied = await rejectUnauthorizedRequest(); if (denied) return denied; try { const { id, hard } = await request.json(); if (!id) throw new Error("ID is required."); if (hard) await deleteDefinition(id); else await archiveDefinition(id); return NextResponse.json({ ok: true }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Delete failed" }, { status: 400 }); } }
