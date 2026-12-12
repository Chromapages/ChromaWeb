import Link from "next/link";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it} from "vitest";

import {PageStack} from "./PageStack";

describe("PageStack", () => {
  it("keeps single project media static and accessible", () => {
    const html = renderToStaticMarkup(<PageStack><figure>Project preview</figure></PageStack>);
    expect(html).toContain("<figure>Project preview</figure>");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("carousel");
  });

  it("provides independent controls and keeps hidden card links out of the tab order", () => {
    const html = renderToStaticMarkup(
      <PageStack dark items={[<p key="one">First</p>, <Link href="/services" key="two">Compare</Link>]} />,
    );
    expect(html).toContain('aria-label="Show next card"');
    expect(html).toContain("Pause");
    expect(html).toContain("card rotation");
    expect(html).toContain('aria-current="true" aria-label="Show card 1 of 2"');
    expect(html).toContain('aria-label="Show card 2 of 2"');
    expect(html.match(/<button [^>]*aria-label="Show card [12] of 2"[^>]*\bsize-11\b/g)).toHaveLength(2);
    expect(html).toContain("motion-reduce:hidden");
    expect(html).toMatch(/<div [^>]*aria-hidden="true"[^>]*inert[^>]*><div [^>]*><a href="\/services">Compare/);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
  });

  it("retains manual controls without offering rotation when autoplay is disabled", () => {
    const html = renderToStaticMarkup(<PageStack autoPlayInterval={0} items={["First", "Second"]} />);
    expect(html).not.toContain("card rotation");
    expect(html).toContain('aria-label="Show card 2 of 2"');
    expect(html).toContain('aria-live="polite"');
  });
});
