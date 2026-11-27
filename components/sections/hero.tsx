import Button from "@/components/ui/button";

type HeroProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  compact?: boolean;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string; variant?: "primary" | "secondary" | "tertiary" };
};

const inquiryAction = { label: "Send an inquiry", href: "/contact" };

export default function Hero({
  eyebrow = "Websites for service businesses",
  title,
  description = "Your business has moved forward. Your website should show it. Chromapages designs and builds websites that explain what you offer and make the next step clear.",
  compact = false,
  primaryAction = inquiryAction,
  secondaryAction = { label: "View work", href: "/work" },
}: HeroProps) {
  return (
    <section className={`bg-bg cp-section${compact ? " py-8 sm:py-10 lg:py-12" : ""}`} aria-labelledby="hero-title">
      <div className="cp-container">
        <div className="max-w-3xl">
          {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-primary">{eyebrow}</p>}
          <h1 id="hero-title" className={`cp-heading-1 wrap-break-word font-extrabold${compact ? " text-[length:var(--text-section)] leading-tight" : ""}`}>
            {title ?? (
              <>A website that reflects the quality of your business.</>
            )}
          </h1>
          <p className={`cp-intro ${compact ? "mt-4 text-base sm:text-lg" : "mt-6"}`}>{description}</p>
          <div className={`flex flex-wrap items-center gap-3 ${compact ? "mt-5" : "mt-8"}`}>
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
