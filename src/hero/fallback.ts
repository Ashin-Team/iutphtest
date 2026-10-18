export const heroFallbackMarkup = `<svg class="hero-fallback" viewBox="0 0 800 560" fill="none" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <linearGradient id="field-line" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#a5b4c3" stop-opacity=".08"/>
      <stop offset=".52" stop-color="#8eb9c3" stop-opacity=".32"/>
      <stop offset="1" stop-color="#a5b4c3" stop-opacity=".08"/>
    </linearGradient>
    <linearGradient id="magnet-steel" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#aebdca" stop-opacity=".85"/>
      <stop offset=".5" stop-color="#52677b" stop-opacity=".76"/>
      <stop offset="1" stop-color="#c3d2dc" stop-opacity=".48"/>
    </linearGradient>
    <radialGradient id="field-glow">
      <stop stop-color="#85bdc8" stop-opacity=".11"/>
      <stop offset="1" stop-color="#85bdc8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="400" cy="280" rx="310" ry="235" fill="url(#field-glow)"/>
  <g stroke="url(#field-line)" stroke-width="1.5">
    <path d="M400 265C390 145 278 70 168 111 42 157 35 402 165 451c111 42 221-30 235-147"/>
    <path d="M400 265C410 145 522 70 632 111c126 46 133 291 3 340-111 42-221-30-235-147"/>
    <path d="M400 263C396 190 325 135 252 153 166 174 153 375 247 401c76 21 145-32 153-96" opacity=".72"/>
    <path d="M400 263C404 190 475 135 548 153c86 21 99 222 5 248-76 21-145-32-153-96" opacity=".72"/>
  </g>
  <g fill="url(#magnet-steel)" stroke="#bfd0dc" stroke-opacity=".45" stroke-width="1">
    <path d="M387 177 400 145l13 32-5 87-8 19-8-19z"/>
    <path d="m392 309 8 19 8-19 5 76-13 32-13-32z"/>
    <path d="m216 153 17-8 12 23-17 8zM556 153l-17-8-12 23 17 8z" opacity=".74"/>
    <path d="m139 254 21-2 5 27-21 2zM661 254l-21-2-5 27 21 2z" opacity=".62"/>
    <path d="m222 397 18-9 13 20-18 10zM578 397l-18-9-13 20 18 10z" opacity=".72"/>
    <path d="m300 112 16 11 10 24-18-9zM500 112l-16 11-10 24 18-9z" opacity=".55"/>
  </g>
  <circle cx="400" cy="280" r="20" fill="#0e131e" stroke="#aabac8" stroke-opacity=".32"/>
</svg>`;
