import Link from "next/link";

const steps = [
  {title: "Define the project", detail: "We agree on what visitors should do, like book a call."},
  {title: "Review the design", detail: "You approve the layout and key actions before we build."},
  {title: "Build and check the site", detail: "We test forms on phones and with a keyboard."},
  {title: "Launch and hand over", detail: "We launch and show you how to update your content."},
];

export function HomeProcess() {
  return (
    <section id="home-standards-heading" aria-labelledby="home-process-title" className="@container bg-canvas text-ink wrap-anywhere">
      <div className="mx-auto max-w-[1264px] px-5 pt-[38px] pb-[30px] @min-[40rem]:px-8 @min-[40rem]:py-12 @min-[60rem]:grid @min-[60rem]:grid-cols-[36%_1fr] @min-[60rem]:items-start @min-[60rem]:gap-x-[6%] @min-[60rem]:py-16">
        <div>
          <h2 id="home-process-title" className="font-display text-3xl leading-[1.2] tracking-[-0.045em] @min-[40rem]:text-[clamp(2.25rem,4cqw,3rem)] @min-[40rem]:leading-[1.1]">
            How we work
          </h2>
          <p className="mt-2.5 max-w-[58ch] text-base leading-6 text-pretty text-[#344252] @min-[40rem]:mt-4 @min-[40rem]:text-lg @min-[40rem]:leading-[1.55] @min-[60rem]:max-w-[35ch]">
            One team takes your website from the first conversation to launch.
          </p>
          <ProcessIllustration />
        </div>
        <div className="mt-6 min-w-0 @min-[40rem]:mt-7 @min-[60rem]:mt-0">
          <ol role="list">
            {steps.map(({title, detail}, index) => (
              <li key={title} className="grid grid-cols-[1.5rem_1fr] items-baseline gap-x-3 border-t border-[#b5c1c8] py-3.5 first:border-t-2 first:border-t-indigo last:border-b @min-[40rem]:grid-cols-[2.5rem_1fr] @min-[40rem]:gap-x-5 @min-[40rem]:py-[18px]">
                <span aria-hidden="true" className="text-[0.9375rem] leading-[1.3] font-bold tracking-[-0.02em] text-indigo tabular-nums @min-[40rem]:text-lg @min-[40rem]:leading-[1.3]">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg leading-tight font-[750]! tracking-[-0.025em] @min-[40rem]:text-[1.375rem] @min-[40rem]:tracking-[-0.035em]">
                    {title}
                  </h3>
                  <p className="mt-1 text-base leading-6 text-pretty text-[#344252] @min-[40rem]:mt-[5px]">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/process" className="mt-3 ml-9 inline-flex min-h-12 scroll-my-[100px]! items-center gap-2.5 text-base font-bold text-teal underline underline-offset-[0.25em] hover:text-indigo hover:decoration-2 active:text-ink @min-[40rem]:ml-[3.75rem]">
            See the full process
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5 shrink-0">
              <path d="M2 12H21M14 5L21 12L14 19" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}

function ProcessIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 380 240" fill="none" className="group/stack mt-7 -ml-2 hidden w-full max-w-[346px] @min-[60rem]:block">
      <defs>
        <pattern id="home-process-dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="1.1" fill="#7896a8" opacity=".42"/></pattern>
        <linearGradient id="home-process-base" x2="1" y2=".45"><stop stopColor="#202D82"/><stop offset="1" stopColor="#4458BF"/></linearGradient>
        <linearGradient id="home-process-pic" x2=".95" y2=".9"><stop stopColor="#cde8f4"/><stop offset="1" stopColor="#89CEE1"/></linearGradient>
        <g id="home-process-sheet"><rect width="206" height="148" rx="9"/></g>
      </defs>
      <rect x="0" y="20" width="356" height="203" fill="url(#home-process-dots)"/>
      <g stroke="#7998a9" strokeWidth="1.1" strokeDasharray="3 4"><path d="M9 76L191 153L363 80M43 56L43 149M185 123V230M342 71V155M10 144L189 68L362 141"/></g>
      <g transform="translate(166 88) matrix(.88 .37 -.88 .37 0 0)" className="motion-safe:transition-transform duration-300 ease-out motion-safe:pointer-fine:group-hover/stack:translate-y-[9px]">
        <use href="#home-process-sheet" fill="#12205f" y="5" x="5"/><use href="#home-process-sheet" fill="url(#home-process-base)" stroke="#2c3892" strokeWidth="2"/>
        <path d="M16 20H190V128H16ZM16 44H190M16 100H190M73 100V128M130 100V128M110 44V100" stroke="#AEBEEF" strokeWidth="1.6"/>
      </g>
      <g transform="translate(166 51) matrix(.88 .37 -.88 .37 0 0)">
        <use href="#home-process-sheet" fill="#77bed7" y="4" x="4" stroke="#23698c" strokeWidth="2"/>
        <use href="#home-process-sheet" fill="#d5eef4" stroke="#23698c" strokeWidth="2"/>
        <path d="M13 15H193V35H13ZM13 45H100V103H13ZM108 45H193V103H108ZM13 112H66V135H13ZM76 112H130V135H76ZM140 112H193V135H140ZM108 45L193 103M108 103L193 45" stroke="#4b9bba" strokeWidth="1.8"/>
      </g>
      <g transform="translate(166 9) matrix(.88 .37 -.88 .37 0 0)" className="motion-safe:transition-transform duration-300 ease-out motion-safe:pointer-fine:group-hover/stack:-translate-y-[8px]">
        <use href="#home-process-sheet" fill="#b4bfd6" x="4" y="4" stroke="#283e82" strokeWidth="2"/>
        <use href="#home-process-sheet" fill="#FCFDFE" stroke="#283e82" strokeWidth="2.2"/>
        <path d="M0 23H206" stroke="#aabbca" strokeWidth="1.5"/>
        <g fill="#2c3892"><circle cx="13" cy="12" r="2.8"/><circle cx="23" cy="12" r="2.8" opacity=".7"/><circle cx="33" cy="12" r="2.8" opacity=".35"/></g>
        <path d="M156 12H193" stroke="#aabbca" strokeWidth="4" strokeLinecap="round"/>
        <rect x="105" y="37" width="87" height="65" rx="4" fill="url(#home-process-pic)"/>
        <circle cx="166" cy="55" r="8" fill="#fff"/>
        <path d="M105 89L134 58L170 102H109Q105 102 105 98Z" fill="#3189A9"/>
        <path d="M129 102L167 72L192 92V98Q192 102 188 102Z" fill="#2C3892"/>
        <path d="M15 42H82M15 54H65" stroke="#253377" strokeWidth="7" strokeLinecap="round"/>
        <path d="M15 67H89M15 74H74" stroke="#91a9be" strokeWidth="3.5" strokeLinecap="round"/>
        <rect x="13" y="84" width="48" height="15" rx="4" fill="#23698C"/>
        <path stroke="#dbe6ef" strokeWidth="16" d="M13 124H66M76 124H130M140 124H192"/>
      </g>
      <g stroke="#276589" strokeDasharray="4 4"><path d="M39 76V147M218 146V218M349 91V171"/></g>
      <path d="M19 88V68L56 52M315 170L351 155V135" stroke="#2c3892" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      <path className="motion-safe:transition-transform duration-300 ease-out motion-safe:pointer-fine:group-hover/stack:-translate-x-[18px] motion-safe:pointer-fine:group-hover/stack:-translate-y-[16px]"
        d="M268 106L308 122L292 128L304 146L294 153L282 134L271 147Z" fill="#101e54" stroke="white" strokeWidth="3" strokeLinejoin="round"/>
    </svg>
  );
}
