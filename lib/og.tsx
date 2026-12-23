import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { faceOf } from "@lib/mood";

export const size = { width: 1200, height: 630 };

// Hər əlifba ayrıca addır: şəkil hazırlanarkən çatışmayan hərf növbəti şriftdən götürülür.
const FAMILY = ["latin", "latin-ext", "cyrillic"];
const font = async (subset: string, weight: 600 | 800) => ({
  name: subset,
  weight,
  data: await readFile(path.join(process.cwd(), "assets/og", `onest-${subset}-${weight}-normal.woff`)),
});

/** Link paylaşılanda görünən şəkil: solda mətn, sağda əhvalı göstərən üz. */
export async function shareImage({ top, title, bottom, mood }: { top: string; title: string; bottom: string; mood: number }) {
  const { color, mouth, brow, browY } = faceOf(mood);
  const face = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${color}"/><g fill="none" stroke="#2D2D5A" stroke-linecap="round"><path d="${mouth}" stroke-width="4.4"/><path d="M-11.5 0H11.5" stroke-width="5" transform="translate(30 ${browY}) rotate(${brow})"/><path d="M-11.5 0H11.5" stroke-width="5" transform="translate(70 ${browY}) rotate(${-brow})"/></g><g fill="#2D2D5A"><ellipse cx="30" cy="41.5" rx="5" ry="7.6"/><ellipse cx="70" cy="41.5" rx="5" ry="7.6"/></g></svg>`;
  const fonts = await Promise.all(FAMILY.flatMap((s) => [font(s, 600), font(s, 800)]));
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#FF385C", padding: 40, fontFamily: FAMILY.join(", "), fontWeight: 600 }}>
        <div style={{ display: "flex", flex: 1, background: "#ffffff", borderRadius: 44, padding: "52px 56px", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%", width: 700 }}>
            <div style={{ fontSize: 34, color: "#D11F45" }}>{top}</div>
            <div style={{ fontSize: title.length > 60 ? 54 : 68, fontWeight: 800, lineHeight: 1.12, whiteSpace: "pre-wrap", letterSpacing: "-0.02em", color: "#17141F" }}>
              {title}
            </div>
            <div style={{ fontSize: 30, color: "#5D5969" }}>{bottom}</div>
          </div>
          <img src={`data:image/svg+xml;base64,${Buffer.from(face).toString("base64")}`} width={260} height={260} alt="" />
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
