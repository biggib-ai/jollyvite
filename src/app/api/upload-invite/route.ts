import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  detectImageMagicBytes,
  MAX_CUSTOM_INVITE_BYTES,
} from "@/lib/security";
import {
  getSupabaseServerClient,
  INVITE_STORAGE_BUCKET,
} from "@/lib/supabase";

/**
 * Re-encodes uploaded images through `sharp` to:
 * 1) Strip ALL EXIF / GPS home-location coordinates / device serial metadata (child & family safety)
 * 2) Auto-orient iPhone portrait photos properly via `.rotate()`
 * 3) Block decompression-bomb pixel floods (`limitInputPixels: 40_000_000`) & clamp dimensions cleanly
 */
async function stripExifAndSanitizeImage(
  rawBytes: Uint8Array,
  ext: "jpg" | "png" | "webp"
): Promise<Uint8Array | null> {
  try {
    const pipeline = sharp(rawBytes, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({
        width: 2160,
        height: 2880,
        fit: "inside",
        withoutEnlargement: true,
      });

    let sanitized: Buffer;
    if (ext === "jpg") {
      sanitized = await pipeline
        .jpeg({ quality: 88, mozjpeg: true })
        .toBuffer();
    } else if (ext === "png") {
      sanitized = await pipeline.png({ compressionLevel: 8 }).toBuffer();
    } else {
      sanitized = await pipeline.webp({ quality: 88 }).toBuffer();
    }

    if (sanitized.byteLength > MAX_CUSTOM_INVITE_BYTES) {
      return null;
    }

    return new Uint8Array(sanitized);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    // Rate limit: 10 uploads per hour per IP
    const ip = getClientIp(request);
    const rl = await checkRateLimit({
      namespace: "upload-invite",
      identifier: ip,
      limit: 10,
      windowSeconds: 3600,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many image uploads from your connection. Please wait a little while and try again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please choose an image file to upload." },
        { status: 400 }
      );
    }

    if (file.size > MAX_CUSTOM_INVITE_BYTES) {
      return NextResponse.json(
        { error: "Image must be under 5 MB. Try exporting as JPG or PNG." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const rawBytes = new Uint8Array(arrayBuffer);
    const detected = detectImageMagicBytes(rawBytes);

    if (!detected) {
      return NextResponse.json(
        { error: "Only valid JPG, PNG, or WebP images are supported." },
        { status: 400 }
      );
    }

    const cleanBytes = await stripExifAndSanitizeImage(rawBytes, detected.ext);
    if (!cleanBytes) {
      return NextResponse.json(
        {
          error:
            "Could not process this image safely. Please export as a standard JPG or PNG under 5 MB.",
        },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const supabase = getSupabaseServerClient();

    if (supabase) {
      const storagePath = `custom/${filename}`;
      const { error: uploadError } = await supabase.storage
        .from(INVITE_STORAGE_BUCKET)
        .upload(storagePath, cleanBytes, {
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

    // Local development fallback
    const uploadsDir = path.join(process.cwd(), ".data", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), cleanBytes);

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
