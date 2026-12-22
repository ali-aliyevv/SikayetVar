const COLORS = ["#ff385c", "#9095f9", "#fcb52a", "#5454ff", "#fe9fb0"];

/** Şikayət həll olunanda ekranın ortasından saytın rənglərində konfetti səpilir. */
export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.style.cssText = "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:90";
  document.body.append(layer);
  const pieces = Array.from({ length: 90 }, (_, i) => {
    const piece = document.createElement("i");
    const size = 6 + Math.random() * 8;
    piece.style.cssText = `position:absolute;left:50%;top:48%;width:${size}px;height:${size * (i % 3 ? 0.5 : 1)}px;border-radius:${i % 3 ? 2 : 50}px;background:${COLORS[i % COLORS.length]}`;
    layer.append(piece);
    const x = (Math.random() - 0.5) * Math.min(innerWidth, 1100);
    const y = -(90 + Math.random() * innerHeight * 0.42);
    const turn = (Math.random() - 0.5) * 1400;
    return piece.animate(
      [
        { transform: "translate(0, 0) scale(0.4)", easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
        { transform: `translate(${x * 0.8}px, ${y}px) rotate(${turn / 2}deg)`, offset: 0.3, easing: "cubic-bezier(0.45, 0, 0.85, 0.6)" },
        { transform: `translate(${x}px, ${innerHeight * 0.6}px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 1900 + Math.random() * 1300, fill: "forwards" }
    ).finished;
  });
  Promise.allSettled(pieces).then(() => layer.remove());
}
