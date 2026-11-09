import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RevealCss } from "@/components/motion/reveal-css";

describe("RevealCss", () => {
  it("renders content without a Motion initial style", () => {
    const html = renderToStaticMarkup(
      RevealCss({ delay: 0.1, children: "hero" }),
    );

    expect(html).toContain("animate-reveal");
    expect(html).toContain("data-reveal");
    expect(html).toContain("animation-delay:0.1s");
    expect(html).not.toContain("opacity:0");
  });
});
