import {useId} from "react";
import type {InsightFormat} from "@/lib/insight-formats";

const palettes = {
  workflow: ["#19205d", "#3445a8", "#76f4dc"],
  article: ["#102039", "#196380", "#83efda"],
  comparison: ["#231b54", "#5746ae", "#f9c895"],
  checklist: ["#07374a", "#137576", "#b5f7cd"],
  guide: ["#172350", "#4658bb", "#9fe0ff"],
};

export function InsightArt({format}: {format: InsightFormat}) {
  const id = useId();
  const [dark, mid, accent] = palettes[format];
  return (
    <svg className="block size-full" viewBox="0 0 540 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={id} x2="1" y2="1">
          <stop stopColor={mid} /><stop offset="1" stopColor={dark} />
        </linearGradient>
        <pattern id={id+"dots"} patternUnits="userSpaceOnUse" width="18" height="18">
          <circle cx="9" cy="9" r="1" fill="#fff" opacity=".23" />
        </pattern>
      </defs>
      <path fill={`url(#${id})`} d="M0 0h540v310H0z"/>
      <path fill={`url(#${id}dots)`} d="M0 0h540v310H0z"/>
      <g stroke="white" opacity=".13">
        {[80,118,156,194,232,270].map(r => <circle key={r} cx="270" cy="155" r={r}/>)}
      </g>
      <g stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {format === "workflow" && <>
          <path d="M-10 200h90q20 0 20-20v-44q0-20 20-20h63M289 116h53q21 0 21 21v48q0 21 21 21h166" stroke={accent} strokeDasharray="6 9" />
          <circle cx="100" cy="155" r="9" fill={accent} stroke={dark}/>
          <g transform="rotate(-9 226 125)">
            <rect x="150" y="79" width="159" height="109" rx="12" fill={dark} stroke={accent}/>
            <rect x="158" y="70" width="159" height="109" rx="12" fill="white"/>
            <path d="m163 76 65 55q10 8 19 0l65-55M163 173l55-49m94 49-55-49" stroke={mid} strokeWidth="4"/>
          </g>
          <circle cx="384" cy="206" r="43" fill={dark} stroke={accent} />
          <path d="m365 206 13 13 26-29" stroke={accent} strokeWidth="8"/>
        </>}
        {format === "guide" && <g transform="rotate(9 270 155)">
          <rect x="156" y="75" width="194" height="160" rx="9" fill={dark} stroke={accent}/>
          <rect x="182" y="54" width="194" height="160" rx="9" fill={mid}/>
          <path d="M182 86h194m-170 23h70v79h-70zM295 110h55m-55 18h46m-46 18h33"/>
          <path d="m309 159 16 68 14-23 28 27 12-12-28-27 24-12z" fill={accent} stroke={dark}/>
        </g>}
        {format === "comparison" && <>
          <circle cx="219" cy="155" r="100" fill={dark}/>
          <circle cx="321" cy="155" r="100" fill={accent} fillOpacity=".28" stroke={accent}/>
          <path d="M270 69a100 100 0 0 1 0 172 100 100 0 0 1 0-172" fill={accent} stroke={accent}/>
          <path d="M155 155h42m-15-15 15 15-15 15m203-15h-42m15-15-15 15 15 15"/>
        </>}
        {format === "article" && <>
          <path d="M132 208a138 138 0 0 1 276 0" strokeWidth="21" opacity=".22"/>
          <path d="M132 208a138 138 0 0 1 213-116" strokeWidth="21" stroke={accent}/>
          <path d="M269 224 342 103 291 235Z" fill="white" />
          <circle cx="276" cy="221" r="17" fill={dark} />
        </>}
        {format === "checklist" && <g transform="rotate(-8 270 155)">
          <rect x="183" y="49" width="174" height="212" rx="15" fill={dark}/>
          <rect x="227" y="36" width="86" height="27" rx="8" fill={accent} stroke={dark}/>
          {[100,155,210].map(y => <g key={y} transform={`translate(209 ${y})`}>
            <rect y="-13" width="26" height="26" rx="4" stroke={accent}/>
            {y < 200 && <path d="m6-2 8 9 20-24" strokeWidth="5"/>}
            <path d="M47-5h78M47 7h48"/>
          </g>)}
        </g>}
        <path stroke={accent} d="M28 54V28h26m432 254h26v-26"/>
      </g>
    </svg>
  );
}
