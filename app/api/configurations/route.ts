import { NextResponse } from "next/server";
import { buildSnapshot, deleteConfiguration, importConfiguration, listConfigurations, saveConfiguration } from "@/lib/repository";
import { ZodError } from "zod";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json(await listConfigurations()); }
export async function POST(request: Request) { try { const body = await request.json(); if (body.format) return NextResponse.json(await importConfiguration(body)); const snapshot = body.snapshot ?? await buildSnapshot(body.setup); return NextResponse.json(await saveConfiguration({ id: body.id, snapshot, notes: body.notes })); } catch (error) { return NextResponse.json({ error: error instanceof ZodError ? error.issues : error instanceof Error ? error.message : "Invalid configuration" }, { status: 400 }); } }
export async function DELETE(request: Request) { const { id } = await request.json(); await deleteConfiguration(id); return NextResponse.json({ ok: true }); }
