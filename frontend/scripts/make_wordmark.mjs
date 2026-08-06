// Renders the wordmark "Meetसाथी" in pure black on transparent background.
// Devanagari glyphs come from an EMBEDDED Noto Sans Devanagari TTF (base64),
// so the rendering does not depend on the viewer's system fonts.

import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const W = 1600;
const H = 520;

const ttfB64 = fs.readFileSync("C:/Users/User/AppData/Local/Temp/opencode/NotoSansDevanagari.ttf").toString("base64");

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <style>
      @font-face {
        font-family: 'NotoDeva';
        src: url('data:font/ttf;base64,${ttfB64}') format('truetype');
        font-weight: 500 700;
      }
      .lat { font-family: Inter, 'Segoe UI', Helvetica, Arial, sans-serif; font-weight: 600; }
      .dev { font-family: 'NotoDeva', 'Nirmala UI', 'Mangal', sans-serif; font-weight: 600; }
    </style>
  </defs>

  <text class="lat" x="430" y="305" font-size="230" letter-spacing="-4" fill="#000">Meet</text>
  <text class="dev" x="950" y="305" font-size="240" fill="#000">साथी</text>

  <path d="M 430 360
           C 600 348, 800 374, 1000 358
           S 1310 348, 1430 366"
        stroke="#000"
        stroke-width="5"
        stroke-linecap="round"
        fill="none"
        opacity="0.7"/>

  <text class="lat" x="435" y="420" font-size="40" font-weight="500" letter-spacing="6" fill="#000" opacity="0.78">LIVE  \u00b7  LISTEN  \u00b7  REMEMBER</text>

  <circle cx="1420" cy="406" r="8" fill="#000"/>
</svg>
`.replace(/\\u00b7/g, "·");

const resvg = new Resvg(svg, {
  fitTo: { mode: "width", value: W },
  background: "rgba(0,0,0,0)",
  font: { loadSystemFonts: true },
});
const png = resvg.render().asPng();

const dest = process.argv[2] || "src/data/Written_Logo.png";
fs.writeFileSync(dest, png);
console.log(`Wrote ${dest} (${png.length} bytes)`);
