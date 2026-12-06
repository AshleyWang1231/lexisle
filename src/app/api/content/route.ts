import { NextResponse } from "next/server";
import { getContentPack } from "@/lib/content";

export async function GET() {
  return NextResponse.json(getContentPack());
}
