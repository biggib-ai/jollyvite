import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";

const SAFE_FILENAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!SAFE_FILENAME_RE.test(filename)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const ext = filename.split(".").pop() ?? "jpg";
    const filePath = path.join(process.cwd(), ".data", "uploads", filename);
    const buffer = await fs.readFile(filePath);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": MIME_BY_EXT[ext] || "image/jpeg",
        "Content-Security-Policy": "default-src 'none'",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
