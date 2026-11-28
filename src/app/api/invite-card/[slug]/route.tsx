import { promises as fs } from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import {
  formatTimeRange,
  formatUkDate,
  getOrdinal,
} from "@/lib/helpers";
import { partyStore } from "@/lib/store";
import { getThemePack } from "@/lib/themes";
import { ThemeId } from "@/lib/types";

async function loadThemeDataUri(themeId: ThemeId): Promise<string | null> {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "themes",
      `${themeId}.jpg`
    );
    const buffer = await fs.readFile(filePath);
    return `data:image/jpeg;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

async function loadCustomInviteBytes(
  customUrl: string
): Promise<{ buffer: Buffer; mime: string; ext: string } | null> {
  try {
    if (customUrl.startsWith("/api/uploads/")) {
      const filename = customUrl.replace("/api/uploads/", "");
      if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)) return null;
      const ext = filename.split(".").pop() || "jpg";
      const mime =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : "image/jpeg";
      const filePath = path.join(process.cwd(), ".data", "uploads", filename);
      const buffer = await fs.readFile(filePath);
      return { buffer, mime, ext };
    }

    if (customUrl.startsWith("https://")) {
      const res = await fetch(customUrl);
      if (!res.ok) return null;
      const mime = res.headers.get("content-type") || "image/jpeg";
      const ext = mime.includes("png")
        ? "png"
        : mime.includes("webp")
          ? "webp"
          : "jpg";
      const arr = await res.arrayBuffer();
      return { buffer: Buffer.from(arr), mime, ext };
    }

    return null;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const party = await partyStore.getPublicPartyBySlug(slug);

  if (!party) {
    return new Response("Invite not found", { status: 404 });
  }

  const theme = getThemePack(party.themeId);
  const format = request.nextUrl.searchParams.get("format");
  const isDownload = request.nextUrl.searchParams.get("download") === "1";

  // If the organiser uploaded their own custom Canva/photo invite image:
  const customLoaded = party.customInviteUrl
    ? await loadCustomInviteBytes(party.customInviteUrl)
    : null;

  // Direct card view / download for custom uploaded invite: serve original high-res upload
  if (customLoaded && format !== "og") {
    const customHeaders: Record<string, string> = {
      "Content-Type": customLoaded.mime,
      "Cache-Control": "no-store",
    };
    if (isDownload) {
      customHeaders["Content-Disposition"] =
        `attachment; filename="${party.slug}-invite.${customLoaded.ext}"`;
    }
    return new Response(new Uint8Array(customLoaded.buffer), {
      status: 200,
      headers: customHeaders,
    });
  }

  const customDataUri =
    customLoaded && customLoaded.mime !== "image/webp"
      ? `data:${customLoaded.mime};base64,${customLoaded.buffer.toString("base64")}`
      : null;

  const bgDataUri = await loadThemeDataUri(theme.id);

  const dateText = formatUkDate(party.partyDate);
  const timeText = formatTimeRange(party.startTime, party.endTime);
  const ordinalAge = getOrdinal(party.childAge);

  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
  };
  if (isDownload) {
    headers["Content-Disposition"] =
      `attachment; filename="${party.slug}-invite.png"`;
  }

  // Landscape 1200x630 for WhatsApp og:image link preview
  if (format === "og") {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: theme.cardBg,
            border: `14px solid ${theme.outerBg}`,
            padding: "44px 58px",
            fontFamily: "Georgia, serif",
          }}
        >
          {/* Left Invite Summary */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              height: "100%",
              maxWidth: "650px",
              padding: "12px 0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  backgroundColor: theme.badgeBg,
                  color: theme.badgeText,
                  padding: "8px 22px",
                  borderRadius: "999px",
                  fontSize: "20px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  fontFamily: "sans-serif",
                }}
              >
                {`You're Invited • ${ordinalAge} Birthday`}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontSize: "68px",
                  fontWeight: 800,
                  color: theme.headingColor,
                  lineHeight: 1.05,
                }}
              >
                {`${party.childName}’s Party`}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "28px",
                  fontWeight: 700,
                  color: theme.accentColor,
                  marginTop: "16px",
                  fontFamily: "sans-serif",
                }}
              >
                {`${dateText} • ${timeText}`}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "24px",
                  color: theme.mutedText,
                  marginTop: "8px",
                  fontFamily: "sans-serif",
                }}
              >
                {`${party.venueName}, ${party.postcode}`}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "21px",
                fontWeight: 700,
                color: theme.borderAccent,
                fontFamily: "sans-serif",
              }}
            >
              Tap to RSVP in 10 seconds & view gift ideas →
            </div>
          </div>

          {/* Right Miniature Card Preview (Custom upload OR Watercolour theme) */}
          <div
            style={{
              width: "368px",
              height: "490px",
              display: "flex",
              position: "relative",
              borderRadius: "26px",
              overflow: "hidden",
              backgroundColor: theme.cardBg,
              border: `3px solid ${theme.ruleColor}`,
              boxShadow: "0 16px 36px rgba(0,0,0,0.12)",
            }}
          >
            {customDataUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={customDataUri}
                alt=""
                width={368}
                height={490}
                style={{
                  width: "368px",
                  height: "490px",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  position: "relative",
                }}
              >
                {bgDataUri ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bgDataUri}
                    alt=""
                    width={368}
                    height={490}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "368px",
                      height: "490px",
                      objectFit: "cover",
                    }}
                  />
                ) : null}
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: `${Math.round(theme.ogPadding.top * 0.34)}px 56px ${Math.round(theme.ogPadding.bottom * 0.34)}px`,
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: "38px",
                      fontWeight: 800,
                      color: theme.headingColor,
                    }}
                  >
                    {party.childName}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "18px",
                      fontStyle: "italic",
                      color: theme.accentColor,
                      marginTop: "4px",
                    }}
                  >
                    {`${ordinalAge} Birthday`}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers,
      }
    );
  }

  // High-craft 1080x1440 (3:4) Printable / WhatsApp Image Stationery Invite Card
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: theme.cardBg,
          fontFamily: "Georgia, serif",
        }}
      >
        {bgDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bgDataUri}
            alt=""
            width={1080}
            height={1440}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "1080px",
              height: "1440px",
              objectFit: "cover",
            }}
          />
        ) : null}

        {/* Safe-zone Typography Overlay */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: `${theme.ogPadding.top}px`,
            paddingBottom: `${theme.ogPadding.bottom}px`,
            paddingLeft: `${theme.ogPadding.side}px`,
            paddingRight: `${theme.ogPadding.side}px`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              fontWeight: 700,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: theme.borderAccent,
              fontFamily: "sans-serif",
            }}
          >
            Join Us to Celebrate
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "104px",
                fontWeight: 800,
                color: theme.headingColor,
                lineHeight: 1.04,
              }}
            >
              {party.childName}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "46px",
                fontStyle: "italic",
                fontWeight: 600,
                color: theme.accentColor,
                marginTop: "12px",
              }}
            >
              {`${ordinalAge} Birthday Party`}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                margin: "34px 0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: "90px",
                  height: "2px",
                  backgroundColor: theme.ruleColor,
                }}
              />
              <div
                style={{
                  display: "flex",
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: theme.accentColor,
                  margin: "0 18px",
                }}
              />
              <div
                style={{
                  display: "flex",
                  width: "90px",
                  height: "2px",
                  backgroundColor: theme.ruleColor,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "34px",
                fontWeight: 700,
                color: theme.headingColor,
                fontFamily: "sans-serif",
              }}
            >
              {dateText}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 700,
                color: theme.accentColor,
                marginTop: "10px",
                fontFamily: "sans-serif",
              }}
            >
              {timeText}
            </div>

            <div
              style={{
                display: "flex",
                width: "72px",
                height: "2px",
                backgroundColor: theme.ruleColor,
                margin: "28px 0",
              }}
            />

            <div
              style={{
                display: "flex",
                fontSize: "34px",
                fontWeight: 700,
                color: theme.headingColor,
                fontFamily: "sans-serif",
              }}
            >
              {party.venueName}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "26px",
                color: theme.mutedText,
                marginTop: "8px",
                fontFamily: "sans-serif",
              }}
            >
              {[party.venueAddress, party.postcode]
                .filter(Boolean)
                .join(" • ")}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: theme.borderAccent,
              fontFamily: "sans-serif",
            }}
          >
            {`Hosted by ${party.organiserName}`}
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1440,
      headers,
    }
  );
}
