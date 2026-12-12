import Image from "next/image";
import logo from "./chromapages-logo.webp";

export function SiteLogo({logoUrl, footer = false}: {logoUrl?: string | null; footer?: boolean}) {
  const className = footer ? "h-auto w-full brightness-0 invert" : "block h-auto w-full";
  if (logoUrl) {
    return <Image alt="Chromapages logo" className={className} height={footer ? 40 : 50} preload={!footer} src={logoUrl} width={footer ? 300 : 375} />;
  }

  // The lossless 486px export covers the widest 160px logo at 3x. Keep the vector for higher zoom.
  return (
    <picture className="block w-full">
      <source media="(max-resolution: 3dppx)" type="image/webp" srcSet={logo.src} />
      <Image alt="Chromapages logo" className={className} height={98} loading={footer ? "lazy" : "eager"}
        src="/brand/chromapages-logo.svg" unoptimized width={486} />
    </picture>
  );
}
