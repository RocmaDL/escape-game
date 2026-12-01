import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0b0b0d", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: -40, right: -40, top: 80, height: 36, background: "#ffd60a", transform: "rotate(-24deg)" }} />
        <div style={{ color: "#fff", fontSize: 110, fontWeight: 900, display: "flex" }}>A</div>
      </div>
    ),
    size,
  );
}
