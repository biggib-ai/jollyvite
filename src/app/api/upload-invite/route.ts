import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  getSupabaseServerClient,
  INVITE_STORAGE_BUCKET,
} from "@/lib/supabase";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageFormat(
  bytes: Uint8Array
): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please choose an image file to upload." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be under 5 MB. Try exporting as JPG or PNG." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detected = detectImageFormat(bytes);

    if (!detected) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are supported." },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const supabase = getSupabaseServerClient();

    // Production / Phase 2: Upload directly to Supabase Storage CDN
    if (supabase) {
      const storagePath = `custom/${filename}`;
      const { error: uploadError } = await supabase.storage
        .from(INVITE_STORAGE_BUCKET)
        .upload(storagePath, bytes, {
          contentType: detected.mime,
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: "Could not upload image to storage. Please try again." },
          { status: 500 }
        );
      }

      const { data: publicData } = supabase.storage
        .from(INVITE_STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      return NextResponse.json({ url: publicData.publicUrl }, { status: 201 });
    }

    // Local development fallback (before Supabase keys are added)
    const uploadsDir = path.join(process.cwd(), ".data", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), bytes);

    return NextResponse.json(
      { url: `/api/uploads/${filename}` },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}
