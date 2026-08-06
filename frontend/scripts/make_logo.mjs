// Build the original Meetlens "squircle + envelope M" mark as a clean SVG
// from scratch (no tracing) and export BOTH:
//   public/favicon.svg   — vector favicon (sharp edges, small)
//   src/data/logo.png    — 512x512 PNG for <link rel="icon" type="image/png" href="/logo.png">
// Re-implements the original look faithfully but vector-clean.

import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const MARK = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="124" fill="#000"/>
  <g fill="none" stroke="#fff" stroke-width="44" stroke-linejoin="miter" stroke-linecap="butt" fill-rule="nonzero">
    <!-- Outer envelope: top V dip + bottom plate -->
    <path d="M 86 188
             L 86 348
             L 426 348
             L 426 188
             L 256 312 Z"/>
    <!-- Top dip closing the envelope V -->
    <path d="M 86 188 L 256 304 L 426 188"/>
  </g>
  <!-- "Talk" scribbles under envelope -->
  <g fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" opacity="0.55">
    <path d="M 70 410 L 130 410"/>
    <path d="M 150 410 L 230 410"/>
    <path d="M 250 410 L 330 410"/>
  </g>
</svg>
`;

const destDir = "public";
const dataDir = "src/data";
fs.mkdirSync(destDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

// 1. SVG favicon
fs.writeFileSync(`${destDir}/favicon.svg`, MARK.trim());
console.log("Wrote public/favicon.svg");

// 2. PNG rendition of the same mark at 512x512 for the tab-panel <link>
const resvg = new Resvg(MARK, { fitTo: { mode: "width", value: 512 } });
const png = resvg.render().asPng();
fs.writeFileSync(`${dataDir}/logo.png`, png);
console.log(`Wrote src/data/logo.png (${png.length} bytes)`);

// 3. Also a favicon-sized 64x64 PNG for browsers that prefer raster icons
const resvgSmall = new Resvg(MARK, { fitTo: { mode: "width", value: 64 } });
const pngSmall = resvgSmall.render().asPng();
fs.writeFileSync(`${destDir}/favicon-64.png`, pngSmall);
console.log("Wrote public/favicon-64.png");
