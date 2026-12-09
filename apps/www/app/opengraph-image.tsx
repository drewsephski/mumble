import { ImageResponse } from "next/og";
import { join } from "path";
import { readFileSync } from "fs";

export const runtime = "nodejs";
export const dynamic = "force-static";

export const alt = "Mumble - Open Source AI Dictation App";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  const card = readFileSync(join(process.cwd(), "public", "og-image.png"));

  return new ImageResponse(
    (
      <img
        src={`data:image/png;base64,${card.toString("base64")}`}
        alt={alt}
        width={size.width}
        height={size.height}
      />
    ),
    {
      ...size,
    },
  );
}
