import Button from "@/components/ui/button";

type HeroProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string; variant?: "primary" | "secondary" | "tertiary" };
};

const inquiryAction = { label: "Send an inquiry", href: "/contact" };

export default function Hero({
  eyebrow = "Websites for service businesses",
  title,
  description = "Your business has moved forward. Your website should show it. Chromapages designs and builds websites that explain what you offer and make the next step clear.",
  primaryAction = inquiryAction,
  secondaryAction = { label: "View work", href: "/work" },
}: HeroProps) {
  return (
    <section className="bg-bg cp-section" aria-labelledby="hero-title">
      <div className="cp-container">
        <div className="max-w-3xl">
          {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary">{eyebrow}</p>}
          <h1 id="hero-title" className="cp-heading-1 wrap-break-word font-extrabold">
            {title ?? (
              <>A website that reflects the quality of your business.</>
            )}
          </h1>
          <p className="cp-intro mt-6">{description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              href={primaryAction.href}
              analyticsLabel="Hero primary CTA"
              analyticsLocation="hero"
            >
              {primaryAction.label}
            </Button>
            <Button
              href={secondaryAction.href}
              variant={secondaryAction.variant ?? "secondary"}
              analyticsLabel="Hero secondary CTA"
              analyticsLocation="hero"
            >
              {secondaryAction.label}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
