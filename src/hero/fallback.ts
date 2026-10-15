export const heroFallbackMarkup = `<div class="hero-fallback" aria-hidden="true">
  <svg class="hero-silhouette" viewBox="0 0 540 500" fill="none" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <title>طرح نمادین مجسمه سینتیک و میدان دوقطبی مغناطیسی</title>
    <defs>
      <radialGradient id="fallback-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.08"/>
        <stop offset="60%" stop-color="#b3a9ff" stop-opacity="0.03"/>
        <stop offset="100%" stop-color="#0e131e" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="fin-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#354458" stop-opacity="0.4"/>
      </linearGradient>
      <linearGradient id="fin-slate" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#6c7f99" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="#2a364a" stop-opacity="0.3"/>
      </linearGradient>
    </defs>
    <rect width="540" height="500" fill="url(#fallback-glow)" />

    <!-- Outer open shell -->
    <ellipse cx="270" cy="250" rx="210" ry="145" stroke="rgba(168,184,201,0.18)" stroke-width="1.2" transform="rotate(-18 270 250)"/>
    <!-- Middle shell with field inclination -->
    <ellipse cx="270" cy="250" rx="155" ry="105" stroke="rgba(168,184,201,0.24)" stroke-width="1.2" stroke-dasharray="4 8" transform="rotate(22 270 250)"/>
    <!-- Inner core shell -->
    <ellipse cx="270" cy="250" rx="95" ry="62" stroke="rgba(86,216,245,0.45)" stroke-width="1.5" transform="rotate(-6 270 250)"/>
    
    <!-- Central negative void ring -->
    <circle cx="270" cy="250" r="32" stroke="rgba(179,169,255,0.35)" stroke-width="1.2" stroke-dasharray="2 6"/>
    
    <!-- Stylized fin accents aligning with field contours -->
    <g stroke-linecap="round">
      <line x1="270" y1="188" x2="270" y2="202" stroke="url(#fin-cyan)" stroke-width="3"/>
      <line x1="270" y1="298" x2="270" y2="312" stroke="url(#fin-cyan)" stroke-width="3"/>
      <line x1="205" y1="235" x2="218" y2="242" stroke="url(#fin-slate)" stroke-width="2.5"/>
      <line x1="322" y1="258" x2="335" y2="265" stroke="url(#fin-cyan)" stroke-width="2.5"/>
      <line x1="160" y1="185" x2="175" y2="198" stroke="url(#fin-slate)" stroke-width="3"/>
      <line x1="365" y1="302" x2="380" y2="315" stroke="url(#fin-slate)" stroke-width="3"/>
      <line x1="145" y1="295" x2="160" y2="285" stroke="url(#fin-cyan)" stroke-width="2.5"/>
      <line x1="380" y1="205" x2="395" y2="195" stroke="url(#fin-slate)" stroke-width="2.5"/>
      <line x1="90" y1="210" x2="108" y2="225" stroke="url(#fin-slate)" stroke-width="2"/>
      <line x1="432" y1="275" x2="450" y2="290" stroke="url(#fin-slate)" stroke-width="2"/>
      <line x1="240" y1="110" x2="252" y2="128" stroke="url(#fin-cyan)" stroke-width="3"/>
      <line x1="288" y1="372" x2="300" y2="390" stroke="url(#fin-slate)" stroke-width="2"/>
    </g>
  </svg>
  <button type="button" class="hero-pause-btn" aria-label="توقف حرکت مجسمه سینتیک" aria-pressed="false" title="توقف حرکت">
    <svg viewBox="0 0 24 24" class="icon" aria-hidden="true" width="20" height="20" fill="currentColor">
      <rect x="5" y="4" width="4" height="16" rx="1"/>
      <rect x="15" y="4" width="4" height="16" rx="1"/>
    </svg>
  </button>
</div>`;
