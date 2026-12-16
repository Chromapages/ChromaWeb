"use client";

import Image, {type ImageProps} from "next/image";
import {useState} from "react";

type PreviewProps = Pick<ImageProps, "alt" | "width" | "height" | "sizes" | "fill" | "loading" | "className" | "priority"> & {
  src: string;
  background?: boolean;
};

export function PreviewImage({src, alt, className, background, ...image}: PreviewProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const failed = failedSource === src;

  // An uncropped Sanity asset includes its actual dimensions in the filename.
  // Reserve the original ratio even for tall screenshots and failed requests.
  const size = !image.fill && src.match(/-(\d+)x(\d+)\.[a-z0-9]+$/i);
  const width = size ? Number(size[1]) : image.width;
  const height = size ? Number(size[2]) : image.height;
  const picture = (
    <Image {...image} src={src} alt={alt} width={width} height={height}
      className={className} onError={() => setFailedSource(src)} />
  );

  if (background) return failed ? null : picture;

  return (
    <span className={`${image.fill ? "absolute inset-0" : "relative block rounded-[inherit]"} bg-indigo/5`}>
      {failed ? (
        <>
          {/* A broken img can collapse to one line of alternate text. */}
          {!image.fill && <svg aria-hidden="true" className="block h-auto w-full" viewBox={`0 0 ${width} ${height}`} />}
          <span className="absolute inset-0 grid place-items-center rounded-[inherit] bg-canvas p-3 text-center text-sm font-medium text-ink">
            <span>Preview unavailable{alt && <span className="sr-only">. {alt}</span>}</span>
          </span>
        </>
      ) : (
        picture
      )}
    </span>
  );
}
