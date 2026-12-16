import type {ServiceSlug} from "@/lib/service-offers";

export const serviceMotion = "motion-safe:pointer-fine:transition-transform motion-safe:pointer-fine:duration-[360ms] ease-[cubic-bezier(.25,.1,.25,1)]";
const lift = `${serviceMotion} motion-safe:pointer-fine:group-hover/service:-translate-y-[6px]`;
const slide = `${serviceMotion} motion-safe:pointer-fine:group-hover/service:translate-x-[4px] motion-safe:pointer-fine:group-hover/service:-translate-y-[3px]`;

const illustrations = {
  "business-website-builds": WebsiteBuild,
  "website-app-care": WebsiteCare,
  "local-ai-setup-care": LocalAI,
};

export function ServiceArtwork({slug}: {slug: ServiceSlug}) {
  const id = `home-${slug}`;
  const Illustration = illustrations[slug];
  return (
    <svg aria-hidden="true" viewBox="0 0 320 172" fill="none" strokeLinejoin="round" strokeLinecap="round"
      className="hidden self-center justify-self-center @min-[22.5rem]:block [grid-area:2/2] w-[120%] @min-[40rem]:[grid-area:1/1/3/2] @min-[40rem]:w-full @min-[60rem]:[grid-area:3/1/4/-1] @min-[60rem]:mt-2.5 @min-[60rem]:max-w-[254px] @min-[60rem]:self-end @min-[72.01rem]:max-w-[290px]">
      <defs>
        <pattern width="12" height="12" patternUnits="userSpaceOnUse" id={`${id}-dots`}>
          <circle cx="6" cy="6" r=".98" fill="#83a0bd" opacity=".6" />
        </pattern>
        <radialGradient id={`${id}-edge`}>
          <stop offset="0.4" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="320" height="172" fill={`url(#${id}-edge)`} />
        </mask>
        <linearGradient id={`${id}-navy`} x2=".85" y2="1">
          <stop stopColor="#4355bd" />
          <stop offset="1" stopColor="#202e7b" />
        </linearGradient>
        <linearGradient id={`${id}-aqua`} x2=".85" y2="1">
          <stop stopColor="#D5F5FE" />
          <stop offset="1" stopColor="#6DC1E0" />
        </linearGradient>
        <linearGradient id={`${id}-paper`} x2=".45" y2="1">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#e7effc" />
        </linearGradient>
      </defs>
      <rect width="320" height="172" fill={`url(#${id}-dots)`} mask={`url(#${id}-mask)`} />
      <g stroke="#88a9bf" strokeWidth=".85" opacity=".8">
        <path d="M36 99L180 163M148 160L279 102M53 129L170 77L254 114" strokeDasharray="4 5" />
        <path d="M54 53h10m-5 -5v10M258 77h10m-5 -5v10" />
      </g>
      <path d="M67 111L156 72L259 117L171 157Z" fill="#c1d4ed" opacity=".55" />
      <path d="M59 104V116L82 126M232 129L256 118V106" stroke="#24698c" strokeWidth="2" />
      <Illustration id={id} />
    </svg>
  );
}

function WebsiteBuild({id}: {id: string}) {
  return (
    <>
      <g transform="matrix(1 -.22 0 1 84 47)">
        <rect x="-5" y="-4" width="138" height="91" rx="6" fill={`url(#${id}-navy)`} stroke="#223582" strokeWidth="1.7" />
        <rect width="138" height="91" rx="6" fill="white" stroke="#233783" strokeWidth="2" />
        <path d="M1 16H137" stroke="#7c96c4" strokeWidth="1.2" />
        <g fill="#2c3892">
          <circle cx="9" cy="8" r="2" />
          <circle cx="16" cy="8" r="2" opacity=".7" />
          <circle cx="23" cy="8" r="2" opacity=".42" />
        </g>
        <path d="M106 8H128" stroke="#a8bfd9" strokeWidth="3" />
        <path d="M12 31H56M12 39H46" stroke="#2c3892" strokeWidth="5" />
        <path d="M11 50H55M11 56H41" stroke="#93a8c4" strokeWidth="2.7" />
        <rect x="10" y="65" width="32" height="10" rx="2.5" fill="#23698c" />
        <rect x="67" y="26" width="60" height="50" rx="3" fill={`url(#${id}-aqua)`} />
        <circle cx="109" cy="38" r="6" fill="white" />
        <path d="M67 62L86 42L115 76H70Q67 76 67 73Z" fill="#328ab1" />
        <path d="M82 76L108 51L127 64V73Q127 76 124 76Z" fill={`url(#${id}-navy)`} />
      </g>
      <g className={lift}>
        <g transform="matrix(1 .23 0 1 195 65)">
          <rect x="4" y="-3.5" width="40" height="73" rx="6" fill="#4357b3" stroke="#162a6e" strokeWidth="1.6" />
          <rect width="40" height="73" rx="6" fill="#203076" stroke="#172866" strokeWidth="1.6" />
          <rect x="3" y="3" width="34" height="67" rx="4.5" fill="white" />
          <path d="M15 4H25" stroke="#203076" strokeWidth="3.5" />
          <rect x="7" y="12" width="26" height="22" rx="1.5" fill={`url(#${id}-aqua)`} />
          <path d="M7 30L15 20L28 34H7Z" fill="#368eb4" />
          <path d="M16 34L26 24L33 31V34Z" fill="#2c3892" />
          <path d="M9 41H30M9 47H24" stroke="#344586" strokeWidth="3" />
          <rect x="7" y="54" width="17" height="6" rx="1" fill="#23698c" />
        </g>
      </g>
      <g className={slide}>
        <path d="M110 95L138 106L126 111L135 126L128 130L119 115L111 124Z" fill="#152468" stroke="white" strokeWidth="2" />
      </g>
    </>
  );
}

function WebsiteCare({id}: {id: string}) {
  return (
    <>
      <g transform="matrix(1 .205 0 1 85 17)">
        <rect x="5" y="-3" width="136" height="94" rx="6" fill="#6b8ada" stroke="#253882" strokeWidth="1.7" />
        <rect width="136" height="94" rx="6" fill={`url(#${id}-paper)`} stroke="#22347a" strokeWidth="2" />
        <path d="M1 17H135" stroke="#9fb4cf" strokeWidth="1.2" />
        <g fill="#2c3892">
          <circle cx="10" cy="8" r="2" />
          <circle cx="17" cy="8" r="2" opacity=".7" />
          <circle cx="24" cy="8" r="2" opacity=".42" />
        </g>
        <path d="M103 8H125" stroke="#94acce" strokeWidth="3.5" />
        <rect x="10" y="26" width="116" height="42" rx="3" fill={`url(#${id}-navy)`} />
        <path d="M24 27V67M46 27V67M68 27V67M90 27V67M112 27V67M11 40H125M11 55H125" stroke="#6d83ce" strokeWidth=".6" />
        <path d="M15 50H33L43 40L51 54L60 32L70 61L78 44L85 50H111" stroke="#80e4f2" strokeWidth="3" />
        <circle cx="110" cy="50" r="3.4" fill="white" />
        <path d="M14 80H54M64 80H78" stroke="#89a6c9" strokeWidth="4" />
      </g>
      <g className={slide}>
        <g transform="matrix(1 -.19 0 1 63 84)">
          <rect x="-3" y="-2" width="64" height="46" rx="4" fill="#337fa1" stroke="#233777" strokeWidth="1.5" />
          <rect width="64" height="46" rx="4" fill={`url(#${id}-aqua)`} stroke="#233777" strokeWidth="1.6" />
          <path d="M10 14H54M10 31H54" stroke="#226486" strokeWidth="2" />
          <g fill="white" stroke="#283b84" strokeWidth="1.8">
            <circle cx="24" cy="14" r="5" />
            <circle cx="42" cy="31" r="5" />
          </g>
        </g>
      </g>
      <g className={lift}>
        <path d="M192 93L219 77L250 84V106C250 128 235 138 222 146L215 148L192 122Z" fill="#172978" stroke="#192970" strokeWidth="2" />
        <path d="M185 95L214 79L243 87V107C243 126 233 137 214 148Q185 137 185 114Z" fill="#fff" stroke="#253980" strokeWidth="2" />
        <path d="M190 98L214 85L238 91V107Q238 128 214 142Q190 133 190 114Z" fill={`url(#${id}-navy)`} />
        <path d="M202 113L211 121L228 100" stroke="#95ecf8" strokeWidth="5" />
      </g>
    </>
  );
}

function LocalAI({id}: {id: string}) {
  return (
    <>
      <g stroke="#2c3892" strokeWidth="1.7">
        <path d="M140 37L188 15L238 36L238 120L191 143L140 121Z" fill={`url(#${id}-navy)`} />
        <path d="M140 37L188 15L238 36L191 59Z" fill={`url(#${id}-aqua)`} />
        <path d="M140 37L191 59V143L140 121Z" fill={`url(#${id}-paper)`} />
        <path d="M156 37L187 23L221 37L190 51Z" fill="#2c3892" />
        <path d="M167 37L187 28L210 37L190 46Z" fill="#93d8ef" stroke="none" />
      </g>
      <g transform="matrix(1 -.46 0 1 192 60)">
        <path d="M9 15V45M15 15V45M21 15V45M27 15V45M33 15V45" stroke="#7997e2" strokeWidth="2" />
        <circle cx="34" cy="68" r="3.5" fill="#8cedf6" />
        <path d="M10 68H22" stroke="#82ade0" strokeWidth="3" />
      </g>
      <g transform="matrix(1 .43 0 1 142 43)">
        <path d="M7 10H40M7 18H40M7 26H40" stroke="#7aa0cc" strokeWidth="3.3" />
        <path d="M8 65H25" stroke="#27658b" strokeWidth="4" />
        <circle cx="38" cy="65" r="3" fill="#3ba5c1" />
      </g>
      <g className={slide}>
        <g transform="matrix(1 .23 0 1 76 61)" stroke="#23377e" strokeWidth="1.7">
          <rect x="9" y="-8" width="50" height="64" rx="3" fill="#79bedc" />
          <rect x="4" y="-4" width="50" height="64" rx="3" fill="#c8ecf6" />
          <path d="M1 0H35L50 15V64H1Z" fill="#fff" />
          <path d="M35 0V15H50" fill="#d5e2fb" />
          <path d="M10 18H24" stroke="#23698c" strokeWidth="4" />
          <path d="M10 28H40M10 36H34M10 44H40M10 52H27" stroke="#91a8c8" strokeWidth="3" />
        </g>
      </g>
      <g className={lift}>
        <g transform="matrix(1 -.19 0 1 104 30)">
          <path d="M8 1H65Q71 1 71 8V45Q71 52 64 52H39L22 65V52H8Q1 52 1 45V8Q1 1 8 1Z" fill="#1c2b71" transform="translate(-3 -3)" stroke="#1c2b71" strokeWidth="2" />
          <path d="M8 1H65Q71 1 71 8V45Q71 52 64 52H39L22 65V52H8Q1 52 1 45V8Q1 1 8 1Z" fill={`url(#${id}-navy)`} stroke="#213278" strokeWidth="1.8" />
          <path d="M32 10Q34 25 48 27Q34 28 32 44Q30 29 16 27Q30 25 32 10Z" fill="white" />
          <path d="M51 7Q52 15 60 16Q52 17 51 25Q50 17 42 16Q50 15 51 7Z" fill="#85e2f0" />
        </g>
      </g>
    </>
  );
}
