/**
 * Course Presentation Configuration for IUT Physics Library
 *
 * Defines course-specific editorial copy and lazy-loaded visual configuration
 * without duplicating canonical course identity or resource catalogs.
 *
 * All 11 curated courses feature dedicated 3D scientific visualizations:
 * Optics (lab-optics), Physics 1 (lab-physics-1), Physics 2 (lab-physics-2),
 * Physics 3 Lab (lab-physics-3), Advanced Physics (lab-advanced-physics),
 * Solid State (lab-solid-state), Modern Physics Lab (lab-modern-physics),
 * Chemistry Lab (lab-chemistry), Nuclear Physics Lab (lab-nuclear-physics),
 * Modern Physics Theory (modern-physics), and Physics 3 Theory (physics-3).
 * Unrecognized slugs retain a defensive, accessible text-first fallback.
 */

export interface CoursePresentation {
  slug: string;
  lead: string;
  secondary?: string;
  visualKind: "3d-scene" | "text-only";
  visualLoader?: () => Promise<{ initCourseVisual: (container: HTMLElement) => Promise<unknown> }>;
  fallbackSvg?: string;
  visualDescription?: string;
}

const OPTICS_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 520 260" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="optics-beam" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.9" />
          <stop offset="60%" stop-color="#56d8f5" stop-opacity="0.5" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.2" />
        </linearGradient>
      </defs>
      <rect x="20" y="240" width="480" height="8" rx="4" fill="#425268" />
      <!-- Laser Emitter -->
      <rect x="420" y="90" width="70" height="36" rx="4" fill="#334358" stroke="#56d8f5" stroke-width="1.5" />
      <text x="455" y="113" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">چشمه تکفام لیزر</text>
      <!-- Incident Beam -->
      <rect x="290" y="103" width="130" height="10" fill="url(#optics-beam)" />
      <!-- Double-slit diaphragm -->
      <line x1="290" y1="50" x2="290" y2="230" stroke="#7a92ad" stroke-width="6" />
      <line x1="290" y1="92" x2="290" y2="102" stroke="#0e131e" stroke-width="8" />
      <line x1="290" y1="114" x2="290" y2="124" stroke="#0e131e" stroke-width="8" />
      <text x="290" y="38" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">روزنه‌های دوتایی</text>
      <!-- Wavefront Arcs -->
      <path d="M 285 97 A 30 30 0 0 0 260 75" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.7" />
      <path d="M 285 119 A 30 30 0 0 1 260 141" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.7" />
      <path d="M 285 97 A 60 60 0 0 0 235 55" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.5" />
      <path d="M 285 119 A 60 60 0 0 1 235 161" fill="none" stroke="#56d8f5" stroke-width="1.5" opacity="0.5" />
      <!-- Detector Screen -->
      <rect x="60" y="45" width="16" height="170" rx="3" fill="#1b2533" stroke="#425268" stroke-width="1.5" />
      <!-- Interference Fringes on Screen -->
      <line x1="68" y1="60" x2="68" y2="70" stroke="#56d8f5" stroke-width="8" opacity="0.25" />
      <line x1="68" y1="80" x2="68" y2="92" stroke="#56d8f5" stroke-width="8" opacity="0.65" />
      <line x1="68" y1="100" x2="68" y2="120" stroke="#e0f8ff" stroke-width="8" opacity="1.0" />
      <line x1="68" y1="128" x2="68" y2="140" stroke="#56d8f5" stroke-width="8" opacity="0.65" />
      <line x1="68" y1="150" x2="68" y2="160" stroke="#56d8f5" stroke-width="8" opacity="0.25" />
      <text x="68" y="32" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">پرده تداخل</text>
    </svg>
  </div>
`;

const EXPANSION_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="copper-specimen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#df7644" />
          <stop offset="50%" stop-color="#f2925a" />
          <stop offset="100%" stop-color="#df7644" />
        </linearGradient>
        <linearGradient id="steam-plume" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      <!-- Base Machine Rail with Dovetail Runners -->
      <rect x="20" y="225" width="500" height="16" rx="4" fill="#161e2a" stroke="#2e3c50" stroke-width="1.5" />
      <line x1="25" y1="231" x2="515" y2="231" stroke="#485870" stroke-width="2" />
      <!-- Leveling Feet -->
      <rect x="45" y="241" width="26" height="8" rx="2" fill="#d4af37" />
      <rect x="470" y="241" width="26" height="8" rx="2" fill="#d4af37" />
      <!-- Fixed Clamp Assembly (Left) -->
      <rect x="40" y="135" width="44" height="90" rx="4" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <circle cx="62" cy="122" r="10" fill="#d4af37" />
      <text x="62" y="104" fill="#a8bcd4" font-size="11" text-anchor="middle" font-family="sans-serif">گیره ثابت</text>
      <!-- Heated Copper Specimen Rod -->
      <rect x="84" y="164" width="312" height="14" rx="3" fill="url(#copper-specimen)" />
      <!-- Steam Sleeve / Jacket with Cutaway Viewing Window -->
      <rect x="115" y="148" width="250" height="46" rx="6" fill="#121924" fill-opacity="0.82" stroke="#384860" stroke-width="1.5" />
      <rect x="130" y="156" width="220" height="30" rx="3" fill="none" stroke="#56d8f5" stroke-width="1" stroke-opacity="0.4" stroke-dasharray="4 2" />
      <text x="240" y="175" fill="#e0ecf8" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">میله مسی و غلاف بخار</text>
      <!-- Immersion Thermometer with Red Mercury Column -->
      <rect x="237" y="92" width="6" height="56" rx="3" fill="#ffffff" fill-opacity="0.25" stroke="#a0b8d0" stroke-width="1" />
      <rect x="238" y="108" width="4" height="40" rx="2" fill="#ef2c42" />
      <circle cx="240" cy="150" r="5" fill="#ef2c42" />
      <text x="240" y="82" fill="#ef6a78" font-size="10" text-anchor="middle" font-family="sans-serif">95 °C</text>
      <!-- Steam Circuit and Rising Vapor -->
      <path d="M 145 148 L 145 120 C 145 105 130 95 110 95" fill="none" stroke="#2e3c50" stroke-width="4" />
      <circle cx="145" cy="144" r="5" fill="#d4af37" />
      <path d="M 320 148 Q 325 125 315 105 Q 330 85 320 65" fill="none" stroke="url(#steam-plume)" stroke-width="14" stroke-linecap="round" />
      <text x="145" y="110" fill="#56d8f5" font-size="10" text-anchor="middle" font-family="sans-serif">ورودی بخار</text>
      <!-- Dial Indicator Mount and Gauge (Right) -->
      <rect x="425" y="128" width="38" height="97" rx="4" fill="#222c3e" stroke="#425268" stroke-width="1.5" />
      <line x1="396" y1="171" x2="435" y2="171" stroke="#cedee8" stroke-width="5" stroke-linecap="round" />
      <!-- Dial Gauge Circle -->
      <circle cx="444" cy="92" r="50" fill="#101622" stroke="#cedee8" stroke-width="3" />
      <circle cx="444" cy="92" r="46" fill="none" stroke="#56d8f5" stroke-width="1.5" />
      <circle cx="444" cy="92" r="42" fill="none" stroke="#253448" stroke-width="1" stroke-dasharray="2 3" />
      <!-- Sub-dial -->
      <circle cx="444" cy="74" r="12" fill="#151e2c" stroke="#b3a9ff" stroke-width="1" />
      <line x1="444" y1="74" x2="451" y2="69" stroke="#b3a9ff" stroke-width="1.5" />
      <!-- Pointer Needle Rotated to ~252.5 degrees -->
      <line x1="444" y1="92" x2="418" y2="119" stroke="#56d8f5" stroke-width="3" stroke-linecap="round" />
      <circle cx="444" cy="92" r="5" fill="#d4af37" />
      <text x="444" y="32" fill="#a8bcd4" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">ریزسنج ساعتی</text>
      <text x="444" y="112" fill="#56d8f5" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">0.01 mm</text>
    </svg>
  </div>
`;

const PROJECTILE_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="pasco-housing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3e4f66" />
          <stop offset="50%" stop-color="#2a3749" />
          <stop offset="100%" stop-color="#1b2533" />
        </linearGradient>
        <linearGradient id="brass-bob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fae188" />
          <stop offset="100%" stop-color="#b89326" />
        </linearGradient>
      </defs>
      <!-- Lab Bench Surface -->
      <rect x="20" y="240" width="500" height="12" rx="3" fill="#141c27" stroke="#2a374a" stroke-width="1.5" />
      <line x1="25" y1="244" x2="515" y2="244" stroke="#3d4e68" stroke-width="1.5" />

      <!-- Table C-Clamp & Mounting Screw (Left) -->
      <path d="M 42 215 L 68 215 L 68 256 L 42 256 L 42 248 L 56 248 L 56 223 L 42 223 Z" fill="#222d3e" stroke="#485c78" stroke-width="1.2" />
      <circle cx="55" cy="262" r="5" fill="#889ab2" />
      <line x1="55" y1="256" x2="55" y2="262" stroke="#889ab2" stroke-width="3" />

      <!-- Vertical Steel Stand Rod -->
      <rect x="52" y="105" width="8" height="110" rx="2" fill="#8ca0b8" stroke="#4a5c72" stroke-width="1" />
      <circle cx="56" cy="105" r="4" fill="#a4b8d0" />

      <!-- Swivel Clamp / Mounting Collar -->
      <rect x="47" y="148" width="18" height="16" rx="3" fill="#2d3c50" stroke="#5a708e" stroke-width="1.2" />
      <circle cx="68" cy="156" r="3.5" fill="#d4af37" />

      <!-- Launcher Housing at 38° Elevation (Center around (56, 156), pointing to (135, 95)) -->
      <g transform="translate(56, 156) rotate(-38)">
        <!-- Main extruded aluminum rectangular body -->
        <rect x="0" y="-12" width="85" height="24" rx="3" fill="url(#pasco-housing)" stroke="#506580" stroke-width="1.5" />
        <!-- Cocking slots (S, M, L) -->
        <rect x="18" y="-4" width="8" height="8" rx="1.5" fill="#101721" stroke="#334458" stroke-width="1" />
        <rect x="36" y="-4" width="8" height="8" rx="1.5" fill="#101721" stroke="#334458" stroke-width="1" />
        <rect x="54" y="-4" width="8" height="8" rx="1.5" fill="#101721" stroke="#334458" stroke-width="1" />
        <!-- Top Trigger Release Lever -->
        <rect x="68" y="-16" width="6" height="5" rx="1" fill="#c0392b" />
        <line x1="71" y1="-11" x2="71" y2="-12" stroke="#e74c3c" stroke-width="2" />
        <!-- Dual Photogate Bracket mounted on barrel rail -->
        <rect x="85" y="-14" width="28" height="28" rx="2" fill="none" stroke="#3f536c" stroke-width="1.5" />
        <rect x="91" y="-13" width="5" height="26" rx="1" fill="#1b2535" />
        <rect x="104" y="-13" width="5" height="26" rx="1" fill="#1b2535" />
        <!-- Photogate IR Beam Lines -->
        <line x1="93" y1="-10" x2="93" y2="10" stroke="#56d8f5" stroke-width="1" stroke-dasharray="2 2" opacity="0.8" />
        <line x1="106" y1="-10" x2="106" y2="10" stroke="#56d8f5" stroke-width="1" stroke-dasharray="2 2" opacity="0.8" />
      </g>

      <!-- Semi-circular Protractor Quadrant (fixed to launcher pivot at (56, 156)) -->
      <path d="M 56 156 L 92 156 A 36 36 0 0 1 56 192 Z" fill="#1b2536" fill-opacity="0.7" stroke="#485c76" stroke-width="1.2" />
      <path d="M 84 156 A 28 28 0 0 1 56 184" fill="none" stroke="#56d8f5" stroke-width="1" stroke-dasharray="2 3" opacity="0.6" />
      <!-- Protractor Angle Tick Marks -->
      <line x1="84" y1="156" x2="90" y2="156" stroke="#8fa4be" stroke-width="1" />
      <line x1="78" y1="176" x2="83" y2="180" stroke="#8fa4be" stroke-width="1" />
      <line x1="56" y1="184" x2="56" y2="190" stroke="#8fa4be" stroke-width="1" />

      <!-- Gravity Plumb Bob String & Brass Bob (Hanging straight down at 90° from pivot) -->
      <line x1="56" y1="156" x2="56" y2="204" stroke="#c0d4ec" stroke-width="1.2" />
      <circle cx="56" cy="156" r="2.5" fill="#d4af37" />
      <path d="M 54 204 L 58 204 L 56 213 Z" fill="url(#brass-bob)" stroke="#8e7018" stroke-width="0.8" />
      <circle cx="56" cy="204" r="2.5" fill="url(#brass-bob)" />

      <!-- Launcher Label -->
      <text x="82" y="76" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">پرتابگر گلوله (PASCO ME-6825B)</text>
      <text x="82" y="90" fill="#56d8f5" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">زاویه ۳۸° • شاقول شاخص</text>

      <!-- Photogate Label -->
      <text x="145" y="112" fill="#88a8cc" font-size="9" text-anchor="middle" font-family="sans-serif">فتوسل دوگانه</text>

      <!-- Ballistic Trajectory Curve: Muzzle is at ~ (145, 87) -->
      <path d="M 145 87 Q 275 -15 450 236" fill="none" stroke="#56d8f5" stroke-width="2" stroke-dasharray="5 4" opacity="0.75" />
      <text x="275" y="32" fill="#56d8f5" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">مسیر حرکت پرتابی (سهمی)</text>

      <!-- 4 Stroboscopic Ghost Positions -->
      <circle cx="192" cy="56" r="5" fill="#56d8f5" opacity="0.3" />
      <circle cx="245" cy="40" r="5" fill="#56d8f5" opacity="0.3" />
      <circle cx="342" cy="74" r="5" fill="#56d8f5" opacity="0.3" />
      <circle cx="405" cy="148" r="5" fill="#56d8f5" opacity="0.3" />

      <!-- Active Apex Sphere -->
      <circle cx="280" cy="38" r="7" fill="#f0f6fc" stroke="#56d8f5" stroke-width="1.8" />

      <!-- Target Pad Assembly (Right) -->
      <!-- Steel Base Plate -->
      <rect x="415" y="235" width="70" height="6" rx="1.5" fill="#202b3a" stroke="#3d4f68" stroke-width="1" />
      <!-- White Recording Paper Sheet -->
      <rect x="420" y="234" width="60" height="2" fill="#e8eef6" />
      <!-- Dark Carbon Transfer Paper with corner tabs -->
      <rect x="422" y="232" width="56" height="2" fill="#18202c" stroke="#485c78" stroke-width="0.8" />
      <!-- Impact point and metric crosshair -->
      <ellipse cx="450" cy="233" rx="20" ry="4" fill="none" stroke="#56d8f5" stroke-width="1.2" opacity="0.7" />
      <line x1="450" y1="228" x2="450" y2="238" stroke="#56d8f5" stroke-width="1.2" />
      <line x1="438" y1="233" x2="462" y2="233" stroke="#56d8f5" stroke-width="1.2" />
      <circle cx="450" cy="233" r="2.5" fill="#ff4d4d" />

      <!-- Landing Pad Label -->
      <text x="450" y="206" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">صفحه فرود و کاغذ کاربن</text>
      <text x="450" y="220" fill="#56d8f5" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">ثبت ضربه • R = ۱٫۵۶ m</text>

      <!-- Metric Bench Measuring Tape -->
      <rect x="56" y="247" width="394" height="4" fill="#a68422" opacity="0.85" />
      <line x1="56" y1="247" x2="450" y2="247" stroke="#ffd966" stroke-width="1" stroke-dasharray="6 3" />
    </svg>
  </div>
`;

const FLIGHT_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="flight-chassis" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#364559" />
          <stop offset="50%" stop-color="#222e3e" />
          <stop offset="100%" stop-color="#141c27" />
        </linearGradient>
        <linearGradient id="flight-airfoil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#d4e6f8" />
          <stop offset="50%" stop-color="#a4bcd4" />
          <stop offset="100%" stop-color="#6e86a4" />
        </linearGradient>
        <linearGradient id="streamline-glow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.2" />
          <stop offset="40%" stop-color="#56d8f5" stop-opacity="0.9" />
          <stop offset="70%" stop-color="#b0eeff" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.2" />
        </linearGradient>
      </defs>

      <!-- Machine Base & Longitudinal Guide Rails -->
      <rect x="20" y="235" width="500" height="14" rx="3" fill="#141c28" stroke="#2d3b4e" stroke-width="1.5" />
      <line x1="25" y1="239" x2="515" y2="239" stroke="#485c78" stroke-width="2" />
      <!-- Leveling Feet with Brass Collars -->
      <rect x="50" y="249" width="22" height="7" rx="2" fill="#d4af37" />
      <rect x="470" y="249" width="22" height="7" rx="2" fill="#d4af37" />

      <!-- Bellmouth Intake Nozzle / Horn (Left, Upstream) -->
      <path d="M 40 70 Q 75 110 95 120 L 95 180 Q 75 190 40 230 Z" fill="url(#flight-chassis)" stroke="#506580" stroke-width="1.5" />
      <ellipse cx="40" cy="150" rx="10" ry="80" fill="#101722" stroke="#56d8f5" stroke-width="1.5" opacity="0.8" />
      <text x="68" y="52" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">شیپورک ورودی هوا</text>

      <!-- Rectangular Test Section Framing (Center) -->
      <rect x="95" y="120" width="260" height="60" rx="2" fill="#101824" fill-opacity="0.6" stroke="#2e3d52" stroke-width="1.2" />
      <!-- Corner Vertical Posts -->
      <rect x="93" y="115" width="8" height="70" rx="2" fill="#2a384c" stroke="#42556f" stroke-width="1" />
      <rect x="351" y="115" width="8" height="70" rx="2" fill="#2a384c" stroke="#42556f" stroke-width="1" />

      <!-- Overhead Lift Balance Carriage & Sector Meter Assembly -->
      <rect x="180" y="75" width="90" height="16" rx="3" fill="#202c3c" stroke="#455872" stroke-width="1.2" />
      <!-- Twin Vertical Balance Rods into Test Section -->
      <line x1="200" y1="91" x2="200" y2="150" stroke="#8da8c4" stroke-width="3" stroke-linecap="round" />
      <line x1="250" y1="91" x2="250" y2="150" stroke="#8da8c4" stroke-width="3" stroke-linecap="round" />

      <!-- Calibrated Sector Force Meter (Quadrant Arc) -->
      <path d="M 185 75 L 155 35 A 48 48 0 0 1 205 32 Z" fill="#172230" stroke="#56d8f5" stroke-width="1.4" />
      <!-- Arc Tick Marks -->
      <line x1="162" y1="38" x2="167" y2="44" stroke="#a0c0e0" stroke-width="1" />
      <line x1="178" y1="34" x2="180" y2="41" stroke="#a0c0e0" stroke-width="1" />
      <line x1="196" y1="34" x2="194" y2="41" stroke="#a0c0e0" stroke-width="1" />
      <!-- Deflected Sector Pointer Needle (Indicates Dynamic Lift Fa) -->
      <line x1="185" y1="75" x2="176" y2="34" stroke="#56d8f5" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="185" cy="75" r="4.5" fill="#d4af37" />
      <text x="185" y="20" fill="#56d8f5" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">ترازوی نیروی بالابر و نیروسنج قطاعی</text>

      <!-- Cambered Airfoil Specimen at Alpha = 15° (Centered at x=225, y=150) -->
      <g transform="translate(225, 150) rotate(-15)">
        <!-- Cambered wing cross section -->
        <path d="M -45 0 C -45 -12 10 -14 55 0 C 20 6 -30 8 -45 0 Z" fill="url(#flight-airfoil)" stroke="#88a4c4" stroke-width="1.5" />
        <!-- Quarter-chord pivot pin -->
        <circle cx="-20" cy="0" r="3.5" fill="#d4af37" />
        <!-- Angle Protractor Index -->
        <path d="M -20 0 L -8 10 A 14 14 0 0 0 -8 -10 Z" fill="#1b2636" stroke="#485e7a" stroke-width="1" />
      </g>
      <text x="225" y="195" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">مقطع بال با زاویه حمله ۱۵°</text>

      <!-- Luminous Streamlines (Graceful Upper & Lower Airflow) -->
      <!-- Upper Streamlines (suction acceleration) -->
      <path d="M 35 130 C 120 130 180 115 220 115 C 260 115 310 135 500 135" fill="none" stroke="url(#streamline-glow)" stroke-width="2.5" opacity="0.9" />
      <path d="M 35 140 C 120 140 185 125 225 125 C 265 125 315 142 500 142" fill="none" stroke="url(#streamline-glow)" stroke-width="1.8" opacity="0.75" />
      <!-- Lower Streamlines (pressure deflection) -->
      <path d="M 35 160 C 120 160 190 168 230 168 C 270 168 320 160 500 160" fill="none" stroke="url(#streamline-glow)" stroke-width="1.8" opacity="0.75" />
      <path d="M 35 170 C 120 170 195 175 235 175 C 275 175 325 170 500 170" fill="none" stroke="url(#streamline-glow)" stroke-width="2.5" opacity="0.9" />
      <text x="360" y="98" fill="#56d8f5" font-size="10" font-weight="bold" text-anchor="middle" font-family="sans-serif">خطوط جریان هوای پایا</text>

      <!-- Conical Diffuser & Suction Fan Unit (Right, Downstream) -->
      <path d="M 355 120 L 430 100 L 430 200 L 355 180 Z" fill="url(#flight-chassis)" stroke="#455872" stroke-width="1.5" />
      <!-- Cylindrical Fan Housing -->
      <rect x="430" y="95" width="55" height="110" rx="4" fill="#192230" stroke="#485c78" stroke-width="1.5" />
      <!-- Fan Impeller Hub & Blades -->
      <circle cx="455" cy="150" r="16" fill="#2d3d52" stroke="#56d8f5" stroke-width="1.2" />
      <line x1="455" y1="110" x2="455" y2="190" stroke="#7088a6" stroke-width="3" />
      <line x1="420" y1="130" x2="490" y2="170" stroke="#7088a6" stroke-width="3" />
      <line x1="420" y1="170" x2="490" y2="130" stroke="#7088a6" stroke-width="3" />
      <text x="455" y="76" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">مکنده هوا و پخش‌کننده</text>
    </svg>
  </div>
`;

const INDUCTION_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="p2-copper-coil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#bf5e2e" />
          <stop offset="50%" stop-color="#f2955a" />
          <stop offset="100%" stop-color="#bf5e2e" />
        </linearGradient>
        <linearGradient id="p2-north-pole" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ba2828" />
          <stop offset="100%" stop-color="#e64c4c" />
        </linearGradient>
        <linearGradient id="p2-south-pole" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#243d5c" />
          <stop offset="100%" stop-color="#3b6294" />
        </linearGradient>
        <linearGradient id="p2-field-flux" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.2" />
          <stop offset="50%" stop-color="#56d8f5" stop-opacity="0.8" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.2" />
        </linearGradient>
      </defs>

      <!-- Base Plinth & Guide Rail -->
      <rect x="25" y="235" width="490" height="14" rx="3" fill="#141c28" stroke="#2d3b4e" stroke-width="1.5" />
      <line x1="30" y1="239" x2="510" y2="239" stroke="#485c78" stroke-width="2" />
      <!-- Leveling Feet -->
      <rect x="55" y="249" width="24" height="7" rx="2" fill="#d4af37" />
      <rect x="460" y="249" width="24" height="7" rx="2" fill="#d4af37" />

      <!-- Linear Guide Rail for Magnet -->
      <line x1="45" y1="185" x2="175" y2="185" stroke="#7a8fa6" stroke-width="3" />
      <rect x="42" y="178" width="6" height="57" rx="1" fill="#2d3c50" />
      <rect x="172" y="178" width="6" height="57" rx="1" fill="#2d3c50" />

      <!-- Permanent Bar Magnet (Left) with N and S poles -->
      <!-- Carriage under magnet -->
      <rect x="70" y="152" width="65" height="30" rx="3" fill="#222f42" stroke="#4a5f7d" stroke-width="1.2" />
      <circle cx="85" cy="185" r="4" fill="#d4af37" />
      <circle cx="120" cy="185" r="4" fill="#d4af37" />
      <!-- South Pole (-X) -->
      <rect x="60" y="120" width="45" height="32" rx="2" fill="url(#p2-south-pole)" stroke="#4a6b94" stroke-width="1.2" />
      <text x="82" y="141" fill="#e2edfa" font-size="14" font-weight="bold" text-anchor="middle" font-family="sans-serif">S</text>
      <!-- Center separator -->
      <rect x="105" y="120" width="5" height="32" fill="#ccd8e6" />
      <!-- North Pole (+X, facing coil) -->
      <rect x="110" y="120" width="45" height="32" rx="2" fill="url(#p2-north-pole)" stroke="#f06060" stroke-width="1.2" />
      <text x="132" y="141" fill="#ffffff" font-size="14" font-weight="bold" text-anchor="middle" font-family="sans-serif">N</text>
      <text x="105" y="98" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">آهنربای دائمی متحرک</text>

      <!-- Magnetic Field Streamlines between magnet and coil -->
      <path d="M 155 125 C 190 100 230 100 250 122" fill="none" stroke="url(#p2-field-flux)" stroke-width="2" stroke-dasharray="4 2" />
      <path d="M 155 136 L 230 136" fill="none" stroke="#56d8f5" stroke-width="2.5" opacity="0.9" />
      <polygon points="230,132 238,136 230,140" fill="#56d8f5" />
      <path d="M 155 147 C 190 172 230 172 250 150" fill="none" stroke="url(#p2-field-flux)" stroke-width="2" stroke-dasharray="4 2" />

      <!-- Solenoid Support Pillars -->
      <rect x="235" y="175" width="10" height="60" rx="2" fill="#364860" />
      <rect x="305" y="175" width="10" height="60" rx="2" fill="#364860" />

      <!-- Solenoid Assembly (Center) -->
      <!-- End Flanges (Acrylic/Collars) -->
      <rect x="222" y="102" width="10" height="72" rx="3" fill="#2d3b50" stroke="#566e8f" stroke-width="1.2" />
      <rect x="318" y="102" width="10" height="72" rx="3" fill="#2d3b50" stroke="#566e8f" stroke-width="1.2" />
      <!-- Central Hollow Bore Indication -->
      <rect x="232" y="118" width="86" height="36" rx="2" fill="#0d141e" stroke="#253549" stroke-width="1" />
      <!-- Helical Copper Coil Turns -->
      <g stroke="url(#p2-copper-coil)" stroke-width="8" stroke-linecap="round">
        <line x1="237" y1="108" x2="242" y2="168" />
        <line x1="251" y1="108" x2="256" y2="168" />
        <line x1="265" y1="108" x2="270" y2="168" />
        <line x1="279" y1="108" x2="284" y2="168" />
        <line x1="293" y1="108" x2="298" y2="168" />
        <line x1="307" y1="108" x2="312" y2="168" />
      </g>
      <!-- Coil Terminal Block & Studs -->
      <rect x="248" y="88" width="54" height="14" rx="2" fill="#1b2535" stroke="#3d516c" stroke-width="1" />
      <circle cx="260" cy="88" r="4.5" fill="#d4af37" />
      <circle cx="260" cy="88" r="2.5" fill="#cc2938" />
      <circle cx="290" cy="88" r="4.5" fill="#d4af37" />
      <circle cx="290" cy="88" r="2.5" fill="#1f2937" />
      <text x="275" y="74" fill="#df7a44" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">پیچه مسی (سیم‌پیچ القاگر)</text>

      <!-- Center-Zero Galvanometer (Right) -->
      <!-- Pedestal Stand -->
      <rect x="424" y="170" width="12" height="65" rx="2" fill="#2e3e54" />
      <rect x="414" y="230" width="32" height="5" rx="1.5" fill="#8a9bb0" />
      <!-- Meter Outer Bezel & Case (Dark Graphite with Steel Trim) -->
      <circle cx="430" cy="115" r="54" fill="#141c28" stroke="#1e2736" stroke-width="3" />
      <circle cx="430" cy="115" r="52" fill="none" stroke="#8a9bb0" stroke-width="1" />
      <!-- Deep Slate Dark Face -->
      <circle cx="430" cy="115" r="49" fill="#101622" stroke="#253448" stroke-width="1.5" />
      <!-- Dial Scale Arc -->
      <path d="M 395 108 A 38 38 0 0 1 465 108" fill="none" stroke="#33465e" stroke-width="2.5" />
      <!-- Scale Ticks -->
      <line x1="430" y1="78" x2="430" y2="88" stroke="#56d8f5" stroke-width="2" />
      <text x="430" y="74" fill="#56d8f5" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">0</text>
      <line x1="410" y1="83" x2="414" y2="91" stroke="#7089a6" stroke-width="1.5" />
      <text x="405" y="82" fill="#e2eafd" font-size="8" font-weight="bold" text-anchor="middle" font-family="sans-serif">-G</text>
      <line x1="450" y1="83" x2="446" y2="91" stroke="#7089a6" stroke-width="1.5" />
      <text x="455" y="82" fill="#e2eafd" font-size="8" font-weight="bold" text-anchor="middle" font-family="sans-serif">+G</text>
      <!-- Deflected Indicator Needle (Opposing Induced Response) -->
      <line x1="430" y1="115" x2="412" y2="82" stroke="#56d8f5" stroke-width="2.5" stroke-linecap="round" />
      <!-- Needle Pivot Hub -->
      <circle cx="430" cy="115" r="5" fill="#182232" stroke="#56d8f5" stroke-width="1" />
      <text x="430" y="135" fill="#7089a6" font-size="9" font-weight="bold" text-anchor="middle" font-family="sans-serif">µA</text>
      <text x="430" y="44" fill="#56d8f5" font-size="11" font-weight="bold" text-anchor="middle" font-family="sans-serif">گالوانومتر عقربه‌ای صفرـمرکز</text>

      <!-- Meter Terminals -->
      <circle cx="418" cy="166" r="3.5" fill="#8a9bb0" />
      <circle cx="442" cy="166" r="3.5" fill="#8a9bb0" />

      <!-- Twin Flexible Lead Wires (Coil to Meter) -->
      <!-- Red Lead (Wire 1) -->
      <path d="M 260 88 C 290 85 360 145 418 166" fill="none" stroke="#ba2828" stroke-width="2.5" opacity="0.9" />
      <!-- Dark Lead (Wire 2) -->
      <path d="M 290 88 C 320 95 380 160 442 166" fill="none" stroke="#2a394c" stroke-width="2.5" opacity="0.9" />
    </svg>
  </div>
`;

const SOLID_STATE_XRD_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 540 280" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="xrd-chassis" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#324154" />
          <stop offset="50%" stop-color="#1f2a3a" />
          <stop offset="100%" stop-color="#121a26" />
        </linearGradient>
        <linearGradient id="xrd-incident-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.8" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.3" />
        </linearGradient>
        <linearGradient id="xrd-diffracted-beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#b3a9ff" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#b3a9ff" stop-opacity="0.85" />
        </linearGradient>
      </defs>

      <!-- Radiation-Shielded Cabinet Enclosure -->
      <rect x="18" y="16" width="504" height="236" rx="6" fill="#0d141e" stroke="#25354a" stroke-width="2" />
      <rect x="22" y="20" width="496" height="228" rx="4" fill="#0a1018" />
      <!-- Lead-Glass Observation Window Frame -->
      <rect x="26" y="24" width="488" height="136" rx="3" fill="#0e1724" fill-opacity="0.45" stroke="#324660" stroke-dasharray="6 4" stroke-width="1.2" />
      <!-- Safety Interlock & Containment Badge -->
      <text x="500" y="36" fill="#8aa2b8" font-size="8" font-weight="bold" text-anchor="end" font-family="monospace">Pb Eq 0.5mm - INTERLOCKED</text>

      <!-- CNC Base Platform & Leveling Feet -->
      <rect x="25" y="235" width="490" height="15" rx="3" fill="#141c28" stroke="#2d3b4e" stroke-width="1.5" />
      <line x1="30" y1="239" x2="510" y2="239" stroke="#485c78" stroke-width="2" />
      <rect x="55" y="250" width="24" height="7" rx="2" fill="#d4af37" />
      <rect x="460" y="250" width="24" height="7" rx="2" fill="#d4af37" />

      <!-- Goniometer Structural Stanchions & Center Bearing Column (Center at x=230, y=145) -->
      <line x1="180" y1="235" x2="330" y2="105" stroke="#2c3c50" stroke-width="3" />
      <line x1="195" y1="235" x2="265" y2="70" stroke="#2c3c50" stroke-width="2.5" />
      <line x1="205" y1="180" x2="250" y2="180" stroke="#1f2d3d" stroke-width="2" />
      <rect x="220" y="145" width="20" height="90" rx="3" fill="#1b2535" stroke="#3d4f66" stroke-width="1.2" />

      <!-- Circular Goniometer Rail Arc (R = 125, Center = 230, 145) -->
      <path d="M 140 235 A 125 125 0 0 1 340 70" fill="none" stroke="#334458" stroke-width="8" stroke-linecap="round" />
      <path d="M 140 235 A 125 125 0 0 1 340 70" fill="none" stroke="#56d8f5" stroke-width="1.5" stroke-dasharray="3 7" opacity="0.6" />

      <!-- Fixed X-Ray Source Grounded Stanchion & Assembly -->
      <line x1="85" y1="235" x2="85" y2="65" stroke="#2c3c50" stroke-width="4" />
      <line x1="110" y1="235" x2="85" y2="160" stroke="#223042" stroke-width="2.5" />
      <g transform="translate(100, 54) rotate(35)">
        <rect x="-35" y="-16" width="70" height="32" rx="4" fill="url(#xrd-chassis)" stroke="#56d8f5" stroke-width="1.4" />
        <!-- Cooling Fins -->
        <line x1="-20" y1="-20" x2="-20" y2="20" stroke="#42556f" stroke-width="2.5" />
        <line x1="-8" y1="-20" x2="-8" y2="20" stroke="#42556f" stroke-width="2.5" />
        <line x1="4" y1="-20" x2="4" y2="20" stroke="#42556f" stroke-width="2.5" />
        <!-- Collimator Snout & Primary Slit (ends at r = 110 => slit at 140, 82) -->
        <polygon points="35,-10 50,-6 50,6 35,10" fill="#202b3a" stroke="#485c78" stroke-width="1.2" />
        <rect x="50" y="-5" width="4" height="10" fill="#080e18" stroke="#56d8f5" stroke-width="0.8" />
        <!-- Status Indicator -->
        <circle cx="-25" cy="-9" r="3.5" fill="#df7a28" />
      </g>
      <text x="95" y="32" fill="#a0c4e8" font-size="11" text-anchor="middle" font-family="sans-serif">چشمه پرتو ایکس (مسیر تابش)</text>

      <!-- Incident Beam Ray (from source slit at (140, 82) to specimen pivot (230, 145), R = 110) -->
      <line x1="140" y1="82" x2="230" y2="145" stroke="url(#xrd-incident-beam)" stroke-width="2.5" stroke-linecap="round" />

      <!-- Center Specimen Puck at P(230, 145), rotated by θ = 14.2° (heading = 20.8°) -->
      <g transform="translate(230, 145) rotate(20.8)">
        <ellipse cx="0" cy="0" rx="24" ry="7" fill="#263445" stroke="#7a92ad" stroke-width="1.5" />
        <ellipse cx="0" cy="0" rx="19" ry="5" fill="#3a495b" stroke="#56d8f5" stroke-width="0.8" />
        <!-- Orientation datum notch -->
        <rect x="19" y="-2" width="4" height="4" fill="#d4af37" />
      </g>
      <circle cx="230" cy="145" r="3" fill="#d4af37" />
      <text x="230" y="174" fill="#a0c4e8" font-size="10" text-anchor="middle" font-family="sans-serif">نمونه پودری سیلیسیم (زاویه θ)</text>

      <!-- Diffracted Beam Ray (from P(230, 145) to receiving slit at (339, 158), R = 110, 2θ = 28.4°) -->
      <line x1="230" y1="145" x2="339" y2="158" stroke="url(#xrd-diffracted-beam)" stroke-width="2.5" stroke-linecap="round" />

      <!-- Moving Detector Arm and Head (Sweeping 2θ = 28.4° / (111) peak, heading = 6.6°) -->
      <g transform="translate(230, 145) rotate(6.6)">
        <!-- Radial Support Arm (mechanically offset behind beam) -->
        <line x1="0" y1="6" x2="110" y2="6" stroke="#42556f" stroke-width="4.5" />
        <!-- Counterweight -->
        <rect x="-32" y="-1" width="24" height="14" rx="2" fill="#1b2535" stroke="#3a4c62" stroke-width="1" />
        <!-- Detector Head at r = 110 -->
        <rect x="110" y="-13" width="34" height="28" rx="4" fill="url(#xrd-chassis)" stroke="#b3a9ff" stroke-width="1.4" />
        <!-- Receiving Slit facing sample at r = 110 -->
        <rect x="104" y="-6" width="6" height="12" rx="1" fill="#121822" stroke="#56d8f5" stroke-width="1" />
        <!-- Detector Active Indicator -->
        <circle cx="127" cy="1" r="4.5" fill="#56d8f5" />
      </g>
      <text x="375" y="85" fill="#b3a9ff" font-size="11" text-anchor="middle" font-family="sans-serif">حسگر پراش (زاویه ۲θ)</text>

      <!-- In-Chassis Diffractogram Screen (Right lower fascia, x=340..485, y=160..225) -->
      <rect x="340" y="160" width="145" height="65" rx="4" fill="#0a1322" stroke="#22354c" stroke-width="1.2" />
      <line x1="340" y1="178" x2="485" y2="178" stroke="#162334" stroke-width="1" />
      <text x="348" y="174" fill="#56d8f5" font-size="9" font-weight="bold" font-family="monospace">2θ = 28.4°</text>
      <text x="410" y="174" fill="#8aa2b8" font-size="8" font-family="monospace">θ = 14.2°</text>
      <text x="480" y="174" fill="#f0edff" font-size="7" font-weight="bold" text-anchor="end" font-family="monospace">Si (111)</text>
      <!-- Trace Curve with Silicon peaks -->
      <path d="M 350 216 L 368 216 Q 374 216 376 186 Q 378 216 385 216 L 415 216 Q 420 216 422 196 Q 424 216 435 216 L 448 216 Q 452 216 454 204 Q 456 216 475 216" fill="none" stroke="#56d8f5" stroke-width="1.6" />
      <text x="412" y="222" fill="#8ea8c4" font-size="7" text-anchor="middle" font-family="monospace">SCATTERING ANGLE 2θ (deg)</text>
    </svg>
  </div>
`;

const THOMSON_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 560 360" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="thomson-plinth-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#202b3c" />
          <stop offset="100%" stop-color="#131a26" />
        </linearGradient>
        <linearGradient id="thomson-coil-copper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#c05c2e" />
          <stop offset="50%" stop-color="#e2824c" />
          <stop offset="100%" stop-color="#b85428" />
        </linearGradient>
        <radialGradient id="thomson-bulb-glass" cx="44%" cy="38%" r="58%">
          <stop offset="0%" stop-color="#a8e0ff" stop-opacity="0.08" />
          <stop offset="72%" stop-color="#182638" stop-opacity="0.06" />
          <stop offset="94%" stop-color="#76cfff" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#a8e6ff" stop-opacity="0.45" />
        </radialGradient>
      </defs>

      <!-- Subtle Floor Contact Shadow -->
      <ellipse cx="280" cy="336" rx="236" ry="12" fill="#03060d" opacity="0.58" />

      <!-- Turned Brass Leveling Feet -->
      <rect x="64" y="320" width="22" height="10" rx="2" fill="#c8a242" />
      <rect x="474" y="320" width="22" height="10" rx="2" fill="#c8a242" />

      <!-- Graphite Plinth & Machined Slate Deck -->
      <rect x="44" y="294" width="472" height="26" rx="3" fill="url(#thomson-plinth-grad)" stroke="#33445a" stroke-width="1.2" />
      <rect x="52" y="286" width="456" height="9" rx="2" fill="#233044" stroke="#3a4d66" stroke-width="1" />

      <!-- Helmholtz Coils (Left-of-center cx=208, cy=156, R=126) -->
      <!-- Rear Coil Perspective Offset -->
      <circle cx="208" cy="156" r="118" fill="none" stroke="#253244" stroke-width="10" opacity="0.72" />
      <circle cx="208" cy="156" r="114" fill="none" stroke="url(#thomson-coil-copper)" stroke-width="5" opacity="0.65" />

      <!-- Front Coil Bobbin + Copper Pack -->
      <circle cx="208" cy="156" r="132" fill="none" stroke="#28374a" stroke-width="12" />
      <circle cx="208" cy="156" r="130" fill="none" stroke="url(#thomson-coil-copper)" stroke-width="6.5" />
      <circle cx="208" cy="156" r="124" fill="none" stroke="#364860" stroke-width="2" />

      <!-- Upper Shoulder Flange Bosses (52° & 128°, no crosshair) -->
      <circle cx="290" cy="52" r="5" fill="#768ba3" stroke="#d0ac48" stroke-width="1.2" />
      <circle cx="126" cy="52" r="5" fill="#768ba3" stroke="#d0ac48" stroke-width="1.2" />

      <!-- Contoured Coil Cradle seated on Deck -->
      <path d="M 176 286 L 240 286 L 240 278 Q 208 289 176 278 Z" fill="#1d2736" stroke="#33445a" stroke-width="1" />

      <!-- Continuous Blown-Glass Envelope & Neck -->
      <path d="M 208 76 A 80 80 0 1 1 182 232 Q 190 242 191 256 L 191 276 L 225 276 L 225 256 Q 226 242 234 232 A 80 80 0 0 1 208 76 Z"
            fill="url(#thomson-bulb-glass)" stroke="#8ad8ff" stroke-width="1.4" stroke-opacity="0.75" />

      <!-- Recessed Tube Socket -->
      <rect x="184" y="270" width="48" height="16" rx="2" fill="#182231" stroke="#304156" stroke-width="1.2" />

      <!-- Centered Ceramic Stem, Yoke & Compact Upstream Electron Gun -->
      <line x1="208" y1="270" x2="208" y2="225" stroke="#7e8a99" stroke-width="5" stroke-linecap="round" />
      <rect x="203" y="222" width="10" height="6" rx="1.5" fill="#2c3a4c" />
      <rect x="193" y="213" width="15" height="10" rx="2" fill="#7f93a8" stroke="#324358" stroke-width="1" />
      <ellipse cx="208" cy="218" rx="2.5" ry="4.5" fill="#0d1420" stroke="#98dcff" stroke-width="1" />
      <circle cx="197" cy="218" r="1.6" fill="#ff8d3b" />

      <!-- Luminous Electron Orbit (centered at x=208, tangent at gun muzzle 208, 218, radius=34) -->
      <circle cx="208" cy="184" r="34" fill="none" stroke="#1b7ad8" stroke-width="6.5" opacity="0.28" />
      <circle cx="208" cy="184" r="34" fill="none" stroke="#7ae8ff" stroke-width="2.2" />

      <!-- Quiet Schematic Diameter Cue -->
      <line x1="174" y1="184" x2="242" y2="184" stroke="#9cecff" stroke-width="1" opacity="0.55" />
      <line x1="174" y1="178" x2="174" y2="190" stroke="#9cecff" stroke-width="1.2" opacity="0.65" />
      <line x1="242" y1="178" x2="242" y2="190" stroke="#9cecff" stroke-width="1.2" opacity="0.65" />
      <text x="208" y="168" fill="#cdefff" font-size="9" font-family="monospace" text-anchor="middle" direction="ltr" unicode-bidi="bidi-override" opacity="0.9">d = 8.05 cm</text>

      <!-- Subordinate Right Control Module -->
      <rect x="366" y="210" width="112" height="76" rx="4" fill="#182231" stroke="#33445a" stroke-width="1.4" />
      <rect x="374" y="218" width="96" height="60" rx="3" fill="#0f1622" stroke="#27364c" stroke-width="1" />
      <!-- OLED Readout -->
      <rect x="382" y="224" width="80" height="30" rx="2" fill="#08101c" stroke="#243b58" stroke-width="1" />
      <text x="422" y="241" fill="#56d8f5" font-size="12" font-weight="bold" font-family="monospace" text-anchor="middle" direction="ltr" unicode-bidi="bidi-override">1.70 A</text>
      <text x="422" y="251" fill="#9cb8d4" font-size="6.5" font-family="monospace" text-anchor="middle" direction="ltr" unicode-bidi="bidi-override">250 V · 1.32 mT</text>
      <!-- Terminals & Rotary Knob -->
      <circle cx="392" cy="266" r="4" fill="#b8323e" stroke="#d0ac48" stroke-width="1" />
      <circle cx="408" cy="266" r="4" fill="#1d2736" stroke="#d0ac48" stroke-width="1" />
      <circle cx="446" cy="266" r="8" fill="#2b3a4f" stroke="#8ea2b8" stroke-width="1.2" />
      <line x1="446" y1="266" x2="449" y2="260" stroke="#56d8f5" stroke-width="1.5" stroke-linecap="round" />

      <!-- Connected Supply & Return Cables -->
      <path d="M 392 266 C 370 284 310 284 252 281" fill="none" stroke="#ae343e" stroke-width="2.4" stroke-linecap="round" />
      <path d="M 408 266 C 384 288 320 288 258 282" fill="none" stroke="#314158" stroke-width="2.2" stroke-linecap="round" />
    </svg>
  </div>
`;

const CHEMISTRY_TITRATION_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 360 400" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="chemistry-base-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#222e40" />
          <stop offset="100%" stop-color="#141c28" />
        </linearGradient>
        <linearGradient id="chemistry-glass-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9ad4f5" stop-opacity="0.30" />
          <stop offset="45%" stop-color="#c2e4f8" stop-opacity="0.06" />
          <stop offset="100%" stop-color="#9ad4f5" stop-opacity="0.26" />
        </linearGradient>
        <linearGradient id="chemistry-endpoint-liquid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e59ac0" stop-opacity="0.62" />
          <stop offset="100%" stop-color="#d47fa8" stop-opacity="0.72" />
        </linearGradient>
      </defs>

      <!-- Subtle Floor Contact Shadow -->
      <ellipse cx="180" cy="382" rx="130" ry="9" fill="#03060d" opacity="0.54" />

      <!-- Grounded Brass Leveling Feet -->
      <rect x="64" y="370" width="16" height="7" rx="2" fill="#cfa94c" />
      <rect x="280" y="370" width="16" height="7" rx="2" fill="#cfa94c" />

      <!-- Graphite Base & Matte Deck -->
      <rect x="52" y="356" width="256" height="14" rx="3" fill="url(#chemistry-base-grad)" stroke="#35465d" stroke-width="1.2" />
      <rect x="56" y="352" width="248" height="5" rx="1.5" fill="#1c2635" stroke="#35465d" stroke-width="0.9" />

      <!-- Stand Socket & Vertical Steel Rod -->
      <path d="M 94 352 L 118 352 L 114 338 L 98 338 Z" fill="#202b3c" stroke="#35465d" stroke-width="1" />
      <rect x="103" y="34" width="6" height="308" rx="2" fill="#8ea0b4" />

      <!-- Clamp Collar, Fastener & Arm -->
      <rect x="100" y="102" width="12" height="14" rx="2" fill="#283548" stroke="#455872" stroke-width="1" />
      <rect x="91" y="106" width="9" height="6" rx="1.5" fill="#cfa94c" />
      <line x1="112" y1="109" x2="210" y2="109" stroke="#8ea0b4" stroke-width="4" stroke-linecap="round" />
      <rect x="206" y="103" width="24" height="12" rx="3" fill="#283548" stroke="#455872" stroke-width="1" />

      <!-- Hollow Graduated Burette & Clear Titrant -->
      <rect x="214" y="48" width="12" height="124" fill="#bdd2e4" fill-opacity="0.24" />
      <path d="M 213 52 Q 220 56 227 52" fill="none" stroke="#d6ecfc" stroke-width="1.4" />
      <path d="M 211 22 L 229 22 M 212 22 L 212 178 L 217 186 L 217 204 L 218.5 220 M 228 22 L 228 178 L 223 186 L 223 204 L 221.5 220"
            fill="url(#chemistry-glass-grad)" stroke="#9ad4f5" stroke-width="1.3" stroke-opacity="0.72" />
      <!-- Subtle Graduation Ticks -->
      <g stroke="#d6e6f4" stroke-width="1" opacity="0.45">
        <line x1="215" y1="54" x2="225" y2="54" />
        <line x1="217" y1="68" x2="223" y2="68" />
        <line x1="215" y1="82" x2="225" y2="82" />
        <line x1="217" y1="96" x2="223" y2="96" />
        <line x1="215" y1="126" x2="225" y2="126" />
        <line x1="217" y1="140" x2="223" y2="140" />
        <line x1="215" y1="154" x2="225" y2="154" />
      </g>

      <!-- Stopcock Body & Closed Horizontal PTFE Handle -->
      <rect x="213" y="188" width="14" height="14" rx="2" fill="#263448" stroke="#455872" stroke-width="1" />
      <rect x="206" y="193" width="28" height="4.5" rx="2" fill="#d8dee6" />

      <!-- Erlenmeyer Flask & Pale-Pink Endpoint Solution -->
      <path d="M 173 324 L 267 324 L 274 342 Q 275 349 266 350 L 174 350 Q 165 349 166 342 Z"
            fill="url(#chemistry-endpoint-liquid)" />
      <ellipse cx="220" cy="324" rx="47" ry="4" fill="#ebb0cf" fill-opacity="0.45" />
      <path d="M 205 246 L 235 246 M 207 246 L 207 272 Q 207 282 198 294 L 166 339 Q 161 350 175 352 L 265 352 Q 279 350 274 339 L 242 294 Q 233 282 233 272 L 233 246"
            fill="url(#chemistry-glass-grad)" stroke="#9ad4f5" stroke-width="1.5" stroke-opacity="0.78" />
    </svg>
  </div>
`;

const NUCLEAR_MCA_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 560 260" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" direction="ltr">
      <defs>
        <linearGradient id="nuclear-mca-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#263445" />
          <stop offset="100%" stop-color="#1a2432" />
        </linearGradient>
        <linearGradient id="nuclear-mca-crystal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#9bc4d9" stop-opacity="0.72" />
          <stop offset="55%" stop-color="#b0eeff" stop-opacity="0.88" />
          <stop offset="100%" stop-color="#87b5cc" stop-opacity="0.65" />
        </linearGradient>
        <linearGradient id="nuclear-mca-spectrum" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#56d8f5" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#56d8f5" stop-opacity="0.88" />
        </linearGradient>
      </defs>
      <!-- Grounded Feet & Graphite Plinth -->
      <rect x="42" y="226" width="22" height="8" rx="2" fill="#a99471" />
      <rect x="496" y="226" width="22" height="8" rx="2" fill="#a99471" />
      <rect x="24" y="210" width="512" height="16" rx="3" fill="url(#nuclear-mca-base)" stroke="#435367" stroke-width="1.2" />
      <!-- Passive Cs-137 Source Token & Grounded Stand -->
      <rect x="64" y="205" width="26" height="5" rx="1.5" fill="#3b4b5e" />
      <rect x="73" y="135" width="8" height="70" fill="#46586e" />
      <rect x="63" y="106" width="28" height="32" rx="4" fill="#2b384a" stroke="#7d90a6" stroke-width="1.2" />
      <text x="77" y="125" fill="#c8d5e3" font-size="8" font-family="monospace" text-anchor="middle">Cs-137</text>
      <!-- Gamma Path Cue -->
      <line x1="94" y1="122" x2="132" y2="122" stroke="#b3a9ff" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.8" />
      <!-- Detector Cradles -->
      <path d="M 156 210 L 164 156 L 184 156 L 192 210 Z" fill="#2b3849" stroke="#3c4d63" stroke-width="1" />
      <path d="M 248 210 L 256 156 L 276 156 L 284 210 Z" fill="#2b3849" stroke="#3c4d63" stroke-width="1" />
      <!-- Horizontal Detector Housing & Schematic Cutaway -->
      <rect x="130" y="88" width="166" height="68" rx="6" fill="#344456" stroke="#53667c" stroke-width="1.4" />
      <rect x="136" y="94" width="152" height="56" rx="3" fill="#131c28" stroke="#243345" stroke-width="1" />
      <!-- NaI(Tl) Crystal + Optical Coupler + Photocathode + Dynodes -->
      <rect x="138" y="98" width="52" height="48" rx="2" fill="url(#nuclear-mca-crystal)" />
      <circle cx="164" cy="122" r="10" fill="#b0eeff" opacity="0.55" />
      <rect x="190" y="98" width="8" height="48" fill="#7cb0ca" opacity="0.65" />
      <rect x="198" y="98" width="4" height="48" fill="#b69564" />
      <line x1="212" y1="112" x2="222" y2="117" stroke="#99aec2" stroke-width="2.5" />
      <line x1="226" y1="132" x2="236" y2="127" stroke="#99aec2" stroke-width="2.5" />
      <line x1="240" y1="112" x2="250" y2="117" stroke="#99aec2" stroke-width="2.5" />
      <line x1="254" y1="132" x2="264" y2="127" stroke="#99aec2" stroke-width="2.5" />
      <rect x="272" y="113" width="6" height="18" rx="1" fill="#b49f79" />
      <!-- Rear Cap & Connected Cables -->
      <rect x="296" y="96" width="18" height="52" rx="3" fill="#243345" stroke="#435367" stroke-width="1.2" />
      <path d="M 314 114 C 332 114, 336 168, 354 168" fill="none" stroke="#56d8f5" stroke-width="3" opacity="0.8" />
      <path d="M 314 132 C 332 132, 336 184, 354 184" fill="none" stroke="#6d5351" stroke-width="3" />
      <!-- Integrated MCA Housing & Spectrum Display -->
      <rect x="354" y="64" width="166" height="146" rx="5" fill="#1d2736" stroke="#3c4d63" stroke-width="1.4" />
      <rect x="366" y="76" width="142" height="86" rx="3" fill="#101b28" stroke="#2a3c52" stroke-width="1.2" />
      <text x="372" y="88" fill="#f2f5fa" font-size="8" font-family="monospace">Cs-137 • SIM • ×32/ev</text>
      <text x="502" y="88" fill="#56d8f5" font-size="8" font-family="monospace" text-anchor="end">N=512</text>
      <!-- Axes & Synthetic Cs-137 Spectrum Shape -->
      <line x1="376" y1="95" x2="376" y2="148" stroke="#384e68" stroke-width="1" />
      <line x1="376" y1="148" x2="500" y2="148" stroke="#384e68" stroke-width="1" />
      <path d="M 378 148 L 382 140 L 420 139 L 444 137 L 451 146 L 466 146 L 474 134 L 479 102 L 484 134 L 491 148 Z"
            fill="url(#nuclear-mca-spectrum)" stroke="#56d8f5" stroke-width="1.3" />
      <line x1="479" y1="96" x2="479" y2="148" stroke="#b3a9ff" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
      <text x="479" y="157" fill="#a8b8c9" font-size="7" font-family="monospace" text-anchor="middle">662 keV</text>
      <text x="415" y="157" fill="#7d97b0" font-size="7" font-family="monospace" text-anchor="middle">Compton</text>
      <!-- Control Strip -->
      <rect x="366" y="170" width="142" height="28" rx="2" fill="#131c28" />
      <circle cx="380" cy="184" r="3" fill="#4ca6ba" />
      <circle cx="392" cy="184" r="3" fill="#56d8f5" />
      <circle cx="490" cy="184" r="7" fill="#73889e" />
    </svg>
  </div>
`;

/**
 * Static Fallback SVG Diagram for Physics III (Theory) — Coupled Mass–Spring Oscillators
 * Computed directly from the t = 0 analytical sample and V2 blueprint:
 *   blockHeightY = 0.72, bodyTopY = 1.32, springAxisY = 0.96, supportTopY = 1.40,
 *   q1(0) = +0.072 m (mass1SceneX = -0.72), q2(0) = 0 (mass2SceneX = +1.08),
 *   Lleft = 1.64 (stretched), Lmid = 0.96 (compressed), Lright = 1.28 (rest).
 */
const PHYSICS3_COUPLED_OSCILLATORS_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 560 220" fill="none" xmlns="http://www.w3.org/2000/svg" class="fallback-diagram" role="img" aria-label="مدل نوسانگرهای جفت‌شده جرم و فنر فیزیک پایه ۳">
      <defs>
        <linearGradient id="p3-coupled-plinth" x1="30" y1="168" x2="30" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2c3644" />
          <stop offset="100%" stop-color="#1b222c" />
        </linearGradient>
        <linearGradient id="p3-coupled-mass" x1="0" y1="79.8" x2="0" y2="138.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#6c7783" />
          <stop offset="100%" stop-color="#4d5762" />
        </linearGradient>
        <linearGradient id="p3-coupled-support" x1="0" y1="73.2" x2="0" y2="156.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#53606e" />
          <stop offset="100%" stop-color="#394450" />
        </linearGradient>
      </defs>
      <!-- Soft contact shadow -->
      <ellipse cx="280" cy="190" rx="250" ry="11" fill="#050810" opacity="0.45" />
      <!-- Four grounded rubber + brass leveling feet -->
      <rect x="55" y="180" width="14" height="5" rx="1.5" fill="#b09973" />
      <rect x="53" y="185" width="18" height="3.2" rx="1" fill="#161f2b" />
      <rect x="491" y="180" width="14" height="5" rx="1.5" fill="#b09973" />
      <rect x="489" y="185" width="18" height="3.2" rx="1" fill="#161f2b" />
      <!-- Graphite plinth slab & machined deck -->
      <rect x="30.7" y="168.3" width="498.6" height="11.5" rx="3" fill="url(#p3-coupled-plinth)" stroke="#3f4c5c" stroke-width="1" />
      <rect x="35.6" y="163.4" width="488.7" height="4.9" rx="1.5" fill="#2c3644" />
      <!-- Precision guide rail & neutral equilibrium ticks -->
      <rect x="55.3" y="157.7" width="449.4" height="5.7" fill="#212a35" />
      <rect x="55.3" y="148.6" width="449.4" height="9" rx="1.5" fill="#738190" stroke="#8795a4" stroke-width="0.8" />
      <rect x="190.4" y="162.4" width="2" height="4.8" fill="#667382" opacity="0.82" />
      <rect x="279.3" y="162.8" width="1.4" height="4.2" fill="#667382" opacity="0.68" />
      <rect x="367.6" y="162.4" width="2" height="4.8" fill="#667382" opacity="0.82" />
      <!-- Fixed Left & Right Architectural End Supports + Outward-Narrowing Wall Spring Seats -->
      <rect x="35.6" y="156.8" width="19.7" height="6.6" rx="1.5" fill="#343e4b" />
      <rect x="40.6" y="73.2" width="9.8" height="83.6" rx="2" fill="url(#p3-coupled-support)" stroke="#627080" stroke-width="0.9" />
      <polygon points="50.4,103.4 52,105.3 52,113.2 50.4,115.2" fill="#909ca7" />
      <rect x="504.7" y="156.8" width="19.7" height="6.6" rx="1.5" fill="#343e4b" />
      <rect x="509.6" y="73.2" width="9.8" height="83.6" rx="2" fill="url(#p3-coupled-support)" stroke="#627080" stroke-width="0.9" />
      <polygon points="508,105.3 509.6,103.4 509.6,115.2 508,113.2" fill="#909ca7" />
      <!-- Three Continuous 10-Turn Helical Springs (derived from t=0 sample, springAxisY = 0.96) -->
      <!-- Left Spring (silver steel, stretched L=1.64) -->
      <path d="M 52 109.3 L 57 109.3 L 58.5 108.4 L 60.1 105 L 61.6 103.7 L 63.2 109.3 L 64.8 117.4 L 66.3 120.8 L 67.9 117.4 L 69.4 109.3 L 71 101.2 L 72.5 97.8 L 74.1 101.2 L 75.7 109.3 L 77.2 117.4 L 78.8 120.8 L 80.3 117.4 L 81.9 109.3 L 83.4 101.2 L 85 97.8 L 86.6 101.2 L 88.1 109.3 L 89.7 117.4 L 91.2 120.8 L 92.8 117.4 L 94.4 109.3 L 95.9 101.2 L 97.5 97.8 L 99 101.2 L 100.6 109.3 L 102.1 117.4 L 103.7 120.8 L 105.3 117.4 L 106.8 109.3 L 108.4 101.2 L 109.9 97.8 L 111.5 101.2 L 113 109.3 L 114.6 117.4 L 116.2 120.8 L 117.7 117.4 L 119.3 109.3 L 120.8 101.2 L 122.4 97.8 L 124 101.2 L 125.5 109.3 L 127.1 117.4 L 128.6 120.8 L 130.2 117.4 L 131.7 109.3 L 133.3 101.2 L 134.9 97.8 L 136.4 101.2 L 138 109.3 L 139.5 117.4 L 141.1 120.8 L 142.7 117.4 L 144.2 109.3 L 145.8 101.2 L 147.3 97.8 L 148.9 101.2 L 150.4 109.3 L 152 117.4 L 153.6 120.8 L 155.1 117.4 L 156.7 109.3 L 158.2 101.2 L 159.8 97.8 L 161.3 101.2 L 162.9 109.3 L 164.5 117.4 L 166 120.8 L 167.6 117.4 L 169.1 109.3 L 170.7 101.2 L 172.3 97.8 L 173.8 101.2 L 175.4 109.3 L 176.9 114.8 L 178.5 113.6 L 180 110.2 L 181.6 109.3 L 186.5 109.3"
            stroke="#b3c0cd" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <!-- Coupling Spring (muted champagne bronze, compressed L=0.96) -->
      <path d="M 255.4 109.3 L 260.3 109.3 L 261.2 108.4 L 262 105 L 262.9 103.7 L 263.8 109.3 L 264.6 117.4 L 265.5 120.8 L 266.3 117.4 L 267.2 109.3 L 268.1 101.2 L 268.9 97.8 L 269.8 101.2 L 270.7 109.3 L 271.5 117.4 L 272.4 120.8 L 273.2 117.4 L 274.1 109.3 L 275 101.2 L 275.8 97.8 L 276.7 101.2 L 277.5 109.3 L 278.4 117.4 L 279.3 120.8 L 280.1 117.4 L 281 109.3 L 281.8 101.2 L 282.7 97.8 L 283.6 101.2 L 284.4 109.3 L 285.3 117.4 L 286.1 120.8 L 287 117.4 L 287.9 109.3 L 288.7 101.2 L 289.6 97.8 L 290.5 101.2 L 291.3 109.3 L 292.2 117.4 L 293 120.8 L 293.9 117.4 L 294.8 109.3 L 295.6 101.2 L 296.5 97.8 L 297.3 101.2 L 298.2 109.3 L 299.1 117.4 L 299.9 120.8 L 300.8 117.4 L 301.6 109.3 L 302.5 101.2 L 303.4 97.8 L 304.2 101.2 L 305.1 109.3 L 306 117.4 L 306.8 120.8 L 307.7 117.4 L 308.5 109.3 L 309.4 101.2 L 310.3 97.8 L 311.1 101.2 L 312 109.3 L 312.8 117.4 L 313.7 120.8 L 314.6 117.4 L 315.4 109.3 L 316.3 101.2 L 317.1 97.8 L 318 101.2 L 318.9 109.3 L 319.7 117.4 L 320.6 120.8 L 321.5 117.4 L 322.3 109.3 L 323.2 101.2 L 324 97.8 L 324.9 101.2 L 325.8 109.3 L 326.6 114.8 L 327.5 113.6 L 328.3 110.2 L 329.2 109.3 L 334.1 109.3"
            stroke="#c09b6c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <!-- Right Spring (silver steel, natural length L=1.28) -->
      <path d="M 403 109.3 L 407.9 109.3 L 409.1 108.4 L 410.3 105 L 411.5 103.7 L 412.7 109.3 L 413.9 117.4 L 415.1 120.8 L 416.2 117.4 L 417.4 109.3 L 418.6 101.2 L 419.8 97.8 L 421 101.2 L 422.2 109.3 L 423.4 117.4 L 424.6 120.8 L 425.8 117.4 L 426.9 109.3 L 428.1 101.2 L 429.3 97.8 L 430.5 101.2 L 431.7 109.3 L 432.9 117.4 L 434.1 120.8 L 435.3 117.4 L 436.5 109.3 L 437.6 101.2 L 438.8 97.8 L 440 101.2 L 441.2 109.3 L 442.4 117.4 L 443.6 120.8 L 444.8 117.4 L 446 109.3 L 447.2 101.2 L 448.3 97.8 L 449.5 101.2 L 450.7 109.3 L 451.9 117.4 L 453.1 120.8 L 454.3 117.4 L 455.5 109.3 L 456.7 101.2 L 457.9 97.8 L 459 101.2 L 460.2 109.3 L 461.4 117.4 L 462.6 120.8 L 463.8 117.4 L 465 109.3 L 466.2 101.2 L 467.4 97.8 L 468.6 101.2 L 469.7 109.3 L 470.9 117.4 L 472.1 120.8 L 473.3 117.4 L 474.5 109.3 L 475.7 101.2 L 476.9 97.8 L 478.1 101.2 L 479.3 109.3 L 480.4 117.4 L 481.6 120.8 L 482.8 117.4 L 484 109.3 L 485.2 101.2 L 486.4 97.8 L 487.6 101.2 L 488.8 109.3 L 490 117.4 L 491.1 120.8 L 492.3 117.4 L 493.5 109.3 L 494.7 101.2 L 495.9 97.8 L 497.1 101.2 L 498.3 109.3 L 499.5 114.8 L 500.7 113.6 L 501.9 110.2 L 503 109.3 L 508 109.3"
            stroke="#b3c0cd" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <!-- Equal Mass 1 (displaced +0.36 scene units to x1 = -0.72; clean machined metal, no stripes) -->
      <rect x="194.7" y="138.8" width="52.5" height="9.8" rx="2" fill="#2f3844" stroke="#535e6b" stroke-width="0.8" />
      <polygon points="186.5,105.8 193.1,103.7 193.1,114.9 186.5,112.7" fill="#909ca7" />
      <polygon points="248.8,103.7 255.4,105.8 255.4,112.7 248.8,114.9" fill="#909ca7" />
      <rect x="193.1" y="79.8" width="55.8" height="59" rx="5" fill="url(#p3-coupled-mass)" stroke="#758290" stroke-width="1.2" />
      <!-- Equal Mass 2 (at equilibrium x2 = +1.08; clean machined metal, no stripes) -->
      <rect x="342.3" y="138.8" width="52.5" height="9.8" rx="2" fill="#2f3844" stroke="#535e6b" stroke-width="0.8" />
      <polygon points="334.1,105.8 340.7,103.7 340.7,114.9 334.1,112.7" fill="#909ca7" />
      <polygon points="396.4,103.7 403,105.8 403,112.7 396.4,114.9" fill="#909ca7" />
      <rect x="340.7" y="79.8" width="55.8" height="59" rx="5" fill="url(#p3-coupled-mass)" stroke="#758290" stroke-width="1.2" />
    </svg>
  </div>
`;

const MODERN_THEORY_TWINS_FALLBACK_SVG = `
  <div class="course-static-fallback" hidden aria-hidden="true">
    <svg viewBox="0 0 640 360" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="twins-bust-earth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e5dccb" />
          <stop offset="58%" stop-color="#c4b8a6" />
          <stop offset="100%" stop-color="#8b8278" />
        </linearGradient>
        <linearGradient id="twins-bust-traveler" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ebe3d5" />
          <stop offset="58%" stop-color="#cbc0b0" />
          <stop offset="100%" stop-color="#968d83" />
        </linearGradient>
        <linearGradient id="twins-pedestal-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#222a38" />
          <stop offset="100%" stop-color="#121722" />
        </linearGradient>
        <linearGradient id="twins-hull-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c8d5e0" />
          <stop offset="100%" stop-color="#697987" />
        </linearGradient>
      </defs>

      <!-- Subtle top metric callout -->
      <text x="320" y="24" text-anchor="middle" fill="#a8bed1" font-size="11" letter-spacing="1.2" font-family="Inter, Segoe UI, Arial, sans-serif">TWO LIVES · TWO PATHS · ONE REUNION</text>

      <!-- Centerpiece: Exact 1:1 Metric Minkowski Spacetime Diagram (9 px per 1 ly = 1 yr) -->
      <!-- A = (0,0) -> (286, 232); B = (6,10) -> (340, 142); C = (0,20) -> (286, 52) -->
      <g id="twins-fallback-minkowski">
        <line x1="274" y1="232" x2="358" y2="232" stroke="#6f879e" stroke-opacity="0.55" stroke-width="1.3" />
        <line x1="286" y1="240" x2="286" y2="42" stroke="#6f879e" stroke-opacity="0.55" stroke-width="1.3" />
        <text x="364" y="236" fill="#9eb4c8" font-size="10.5" font-family="Consolas, monospace">x (ly)</text>
        <text x="286" y="38" text-anchor="middle" fill="#9eb4c8" font-size="10.5" font-family="Consolas, monospace">ct (yr)</text>

        <!-- Grid tick marks at t = 10, 20 and x = 6 -->
        <line x1="281" y1="142" x2="344" y2="142" stroke="#5f768c" stroke-opacity="0.24" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="281" y1="52" x2="344" y2="52" stroke="#5f768c" stroke-opacity="0.24" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="340" y1="232" x2="340" y2="142" stroke="#5f768c" stroke-opacity="0.24" stroke-dasharray="3 3" stroke-width="1" />
        <text x="275" y="146" text-anchor="end" fill="#89a1b8" font-size="9.5" font-family="Consolas, monospace">10</text>
        <text x="275" y="56" text-anchor="end" fill="#89a1b8" font-size="9.5" font-family="Consolas, monospace">20</text>
        <text x="340" y="244" text-anchor="middle" fill="#89a1b8" font-size="9.5" font-family="Consolas, monospace">6</text>

        <!-- 45-degree causal birthday light rays (dx = d(ct)) -->
        <line x1="286" y1="232" x2="310" y2="208" stroke="#f0d99f" stroke-opacity="0.45" stroke-dasharray="2.5 2.5" stroke-width="1.1" />
        <line x1="286" y1="196" x2="322" y2="160" stroke="#f0d99f" stroke-opacity="0.48" stroke-dasharray="2.5 2.5" stroke-width="1.1" />
        <line x1="286" y1="160" x2="328" y2="118" stroke="#f0d99f" stroke-opacity="0.5" stroke-dasharray="2.5 2.5" stroke-width="1.1" />
        <line x1="286" y1="124" x2="313" y2="97" stroke="#f0d99f" stroke-opacity="0.45" stroke-dasharray="2.5 2.5" stroke-width="1.1" />

        <!-- Earth inertial worldline A -> C -->
        <line x1="286" y1="232" x2="286" y2="52" stroke="#56d8f5" stroke-width="3.2" stroke-linecap="round" />
        <!-- Traveler piecewise worldline A -> B -> C -->
        <polyline points="286,232 340,142 286,52" fill="none" stroke="#b3a9ff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />

        <!-- Key spacetime events A, B, C -->
        <circle cx="286" cy="232" r="4" fill="#eef4fa" stroke="#56d8f5" stroke-width="1.5" />
        <circle cx="340" cy="142" r="4.5" fill="#f3d69b" stroke="#b3a9ff" stroke-width="1.5" />
        <circle cx="286" cy="52" r="4.8" fill="#eef4fa" stroke="#b3a9ff" stroke-width="1.6" />
        <text x="348" y="145" fill="#d9e4ef" font-size="10" font-family="Consolas, monospace">B (6, 10)</text>
        <text x="295" y="54" fill="#eef4fa" font-size="10" font-family="Consolas, monospace">C (0, 20)</text>

        <!-- Subordinate column-aligned spatial transfer strip below x-axis -->
        <line x1="286" y1="264" x2="340" y2="264" stroke="#5d7288" stroke-opacity="0.55" stroke-width="1.2" />
        <circle cx="286" cy="264" r="4.5" fill="#2c6f97" stroke="#56d8f5" stroke-width="1.1" />
        <circle cx="340" cy="264" r="3.2" fill="#2c2938" stroke="#c8bea8" stroke-width="1.1" />
        <path d="M 278 264 L 291 261 L 291 267 Z" fill="url(#twins-hull-grad)" />
      </g>

      <!-- Left Primary Hero: Earth Twin Sculptural Portrait Bust (Age 50.0, silvered temples) -->
      <g transform="translate(124, 152)">
        <!-- Pedestal & collar -->
        <rect x="-56" y="48" width="112" height="16" rx="4" fill="url(#twins-pedestal-grad)" stroke="#56d8f5" stroke-opacity="0.45" stroke-width="1.2" />
        <path d="M -46 48 Q -40 20 -18 14 L -12 4 L 12 4 L 18 14 Q 40 20 46 48 Z" fill="url(#twins-bust-earth)" />
        <path d="M -20 15 Q 0 24 20 15" fill="none" stroke="#56d8f5" stroke-width="2.4" stroke-opacity="0.85" />
        <!-- Sculpted neck, jaw, face, brow, nose & silvered hair -->
        <path d="M -12 8 L -11 -10 L 11 -10 L 12 8 Z" fill="#b4a797" />
        <path d="M -26 -42 C -28 -68 -16 -82 0 -82 C 16 -82 28 -68 26 -42 C 25 -22 15 -4 0 -4 C -15 -4 -25 -22 -26 -42 Z" fill="url(#twins-bust-earth)" />
        <!-- Hair volume with pronounced temple silvering -->
        <path d="M -28 -44 C -30 -72 -18 -86 0 -86 C 18 -86 30 -72 28 -44 C 24 -60 15 -66 0 -66 C -15 -66 -24 -60 -28 -44 Z" fill="#524d47" />
        <path d="M -28 -44 C -29 -56 -25 -63 -18 -65 C -21 -56 -22 -48 -24 -41 Z" fill="#c9cfd6" fill-opacity="0.88" />
        <path d="M 28 -44 C 29 -56 25 -63 18 -65 C 21 -56 22 -48 24 -41 Z" fill="#c9cfd6" fill-opacity="0.88" />
        <path d="M -16 -76 Q 0 -80 16 -76" stroke="#b6bec7" stroke-opacity="0.55" stroke-width="2" fill="none" />
        <!-- Subtle anatomical brow, eyes, nose shadow, lips & age-50 crease cues -->
        <path d="M -18 -51 Q -10 -54 -3 -50" stroke="#786f64" stroke-width="1.8" fill="none" />
        <path d="M 3 -50 Q 10 -54 18 -51" stroke="#786f64" stroke-width="1.8" fill="none" />
        <ellipse cx="-10" cy="-43" rx="4.2" ry="2.2" fill="#3a3b42" />
        <ellipse cx="10" cy="-43" rx="4.2" ry="2.2" fill="#3a3b42" />
        <path d="M 0 -46 L -2 -29 L 2 -28" stroke="#7e7469" stroke-width="1.8" fill="none" stroke-linecap="round" />
        <path d="M -9 -20 Q 0 -18 9 -20" stroke="#7d7268" stroke-width="1.6" fill="none" />
        <!-- Visible age creases (forehead + nasolabial) -->
        <path d="M -14 -60 Q 0 -62 14 -60" stroke="#7d7266" stroke-opacity="0.7" stroke-width="1.1" fill="none" />
        <path d="M -12 -56 Q 0 -58 12 -56" stroke="#7d7266" stroke-opacity="0.55" stroke-width="1" fill="none" />
        <path d="M -7 -29 Q -11 -22 -10 -16" stroke="#7d7266" stroke-opacity="0.65" stroke-width="1.1" fill="none" />
        <path d="M 7 -29 Q 11 -22 10 -16" stroke="#7d7266" stroke-opacity="0.65" stroke-width="1.1" fill="none" />

        <!-- Readouts -->
        <text x="0" y="84" text-anchor="middle" fill="#56d8f5" font-size="11.5" font-weight="700" letter-spacing="0.9" font-family="Inter, Segoe UI, Arial, sans-serif">EARTH TWIN</text>
        <text x="0" y="110" text-anchor="middle" fill="#f3f6fb" font-size="23" font-weight="700" font-family="Consolas, monospace">Age 50.0</text>
        <text x="0" y="129" text-anchor="middle" fill="#a8bed1" font-size="11.5" font-family="Consolas, monospace">τE = 20.0 yr</text>
      </g>

      <!-- Right Primary Hero: Traveler Twin Sculptural Portrait Bust (Age 46.0, darker hair / lighter creases) -->
      <g transform="translate(516, 152)">
        <rect x="-56" y="48" width="112" height="16" rx="4" fill="url(#twins-pedestal-grad)" stroke="#b3a9ff" stroke-opacity="0.45" stroke-width="1.2" />
        <path d="M -46 48 Q -40 20 -18 14 L -12 4 L 12 4 L 18 14 Q 40 20 46 48 Z" fill="url(#twins-bust-traveler)" />
        <path d="M -20 15 Q 0 24 20 15" fill="none" stroke="#b3a9ff" stroke-width="2.4" stroke-opacity="0.85" />
        <path d="M -12 8 L -11 -10 L 11 -10 L 12 8 Z" fill="#bdb1a1" />
        <path d="M -26 -42 C -28 -68 -16 -82 0 -82 C 16 -82 28 -68 26 -42 C 25 -22 15 -4 0 -4 C -15 -4 -25 -22 -26 -42 Z" fill="url(#twins-bust-traveler)" />
        <!-- Darker hair with lighter temple touch at age 46 -->
        <path d="M -28 -44 C -30 -72 -18 -86 0 -86 C 18 -86 30 -72 28 -44 C 24 -60 15 -66 0 -66 C -15 -66 -24 -60 -28 -44 Z" fill="#3b3632" />
        <path d="M -27 -44 C -28 -53 -25 -59 -20 -61 C -22 -54 -23 -48 -24 -42 Z" fill="#a7adb6" fill-opacity="0.52" />
        <path d="M 27 -44 C 28 -53 25 -59 20 -61 C 22 -54 23 -48 24 -42 Z" fill="#a7adb6" fill-opacity="0.52" />
        <path d="M -18 -51 Q -10 -54 -3 -50" stroke="#756c62" stroke-width="1.8" fill="none" />
        <path d="M 3 -50 Q 10 -54 18 -51" stroke="#756c62" stroke-width="1.8" fill="none" />
        <ellipse cx="-10" cy="-43" rx="4.2" ry="2.2" fill="#3a3b42" />
        <ellipse cx="10" cy="-43" rx="4.2" ry="2.2" fill="#3a3b42" />
        <path d="M 0 -46 L -2 -29 L 2 -28" stroke="#7e7469" stroke-width="1.8" fill="none" stroke-linecap="round" />
        <path d="M -9 -20 Q 0 -18 9 -20" stroke="#7d7268" stroke-width="1.6" fill="none" />
        <!-- Lighter age-46 creases -->
        <path d="M -12 -60 Q 0 -61.5 12 -60" stroke="#857a6e" stroke-opacity="0.42" stroke-width="0.9" fill="none" />
        <path d="M -7 -29 Q -10 -23 -9.5 -18" stroke="#857a6e" stroke-opacity="0.38" stroke-width="0.9" fill="none" />
        <path d="M 7 -29 Q 10 -23 9.5 -18" stroke="#857a6e" stroke-opacity="0.38" stroke-width="0.9" fill="none" />

        <!-- Readouts -->
        <text x="0" y="84" text-anchor="middle" fill="#b3a9ff" font-size="11.5" font-weight="700" letter-spacing="0.9" font-family="Inter, Segoe UI, Arial, sans-serif">TRAVELER TWIN</text>
        <text x="0" y="110" text-anchor="middle" fill="#f3f6fb" font-size="23" font-weight="700" font-family="Consolas, monospace">Age 46.0</text>
        <text x="0" y="129" text-anchor="middle" fill="#b7c6d8" font-size="11.5" font-family="Consolas, monospace">τT = 16.0 yr</text>
      </g>

      <!-- Bottom Shared-Scale Comparison Footer (/ 20 yr denominator) -->
      <g transform="translate(320, 314)">
        <line x1="-112" y1="0" x2="112" y2="0" stroke="#56d8f5" stroke-width="3" stroke-linecap="round" />
        <line x1="-112" y1="9" x2="112" y2="9" stroke="rgba(168,190,214,0.22)" stroke-width="3" stroke-linecap="round" />
        <line x1="-112" y1="9" x2="67.2" y2="9" stroke="#b3a9ff" stroke-width="3" stroke-linecap="round" />
        <text x="0" y="27" text-anchor="middle" fill="#edf3fa" font-size="11.5" font-weight="600" font-family="Consolas, monospace">Reunion: Δτ = 4.0 yr  ·  Earth-frame comparison</text>
      </g>
    </svg>
  </div>
`;

export const coursePresentations: Record<string, CoursePresentation> = {
  "lab-optics": {
    slug: "lab-optics",
    lead: "دستورکار و گزارشکارهای آزمایشگاه اپتیک، از تداخل یانگ و مایکلسون تا پراش تک‌شکاف، توری پراش و قانون مالوس.",
    secondary: "نسخه‌های تایپ‌شده و دست‌نویس گزارشکارها، به‌همراه فایل اکسل داده‌های قانون مالوس.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/optics.js"),
    fallbackSvg: OPTICS_FALLBACK_SVG,
  },
  "lab-physics-1": {
    slug: "lab-physics-1",
    lead: "گزارشکارهای فیزیک پایه ۱ درباره سقوط آزاد، اصطکاک، آونگ‌های ساده و مرکب، حرکت پرتابی و حرکت دورانی.",
    secondary: "همراه با گزارش‌های مربوط به برآیند نیروها، فنر، گشتاور ماند و اندازه‌گیری و خطا.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics1Projectile.js"),
    fallbackSvg: PROJECTILE_FALLBACK_SVG,
  },
  "lab-physics-2": {
    slug: "lab-physics-2",
    lead: "گزارشکارهای فیزیک پایه ۲ شامل قانون اهم و کیرشهف، شارژ و دشارژ خازن، خطوط هم‌پتانسیل و قوانین فاراده و لنز.",
    secondary: "گزارش‌های جداگانه‌ای درباره اسیلوسکوپ، مقاومت سیم، دیود و قانون بیو–ساوار نیز موجود است.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics2Induction.js"),
    fallbackSvg: INDUCTION_FALLBACK_SVG,
  },
  "lab-physics-3": {
    slug: "lab-physics-3",
    lead: "دستورکارهای بخش حرارت و بخش صوت آزمایشگاه فیزیک پایه ۳، در دو فایل جداگانه.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics3Expansion.js"),
    fallbackSvg: EXPANSION_FALLBACK_SVG,
  },
  "lab-advanced-physics": {
    slug: "lab-advanced-physics",
    lead: "دستورکار آزمایشگاه فیزیک تکمیلی همراه با گزارشکارهای آونگ فوکو، بسط فوریه، معادله برنولی و فیزیک پرواز.",
    secondary: "گزارش‌های دینامیک حرکت دورانی و نوسانگر هماهنگ ساده نیز در این مجموعه قرار دارند.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/advancedPhysicsFlight.js"),
    fallbackSvg: FLIGHT_FALLBACK_SVG,
  },
  "lab-solid-state": {
    slug: "lab-solid-state",
    lead: "دستورکار و گزارشکارهای آزمایشگاه حالت جامد با موضوعاتی مانند اثر هال، پراش پرتو ایکس، مواد فرومغناطیس و مقاومت نیم‌رساناها.",
    secondary: "گزارش‌های اثر سیبک، حلقه پسماند و تشدید مغناطیسی هسته‌ای نیز فهرست شده‌اند.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/solidStateXrd.js"),
    fallbackSvg: SOLID_STATE_XRD_FALLBACK_SVG,
  },
  "lab-modern-physics": {
    slug: "lab-modern-physics",
    lead: "دستورکار آزمایشگاه فیزیک جدید برای مراجعه به مراحل و توضیحات آزمایش‌های این درس.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/modernPhysicsThomson.js"),
    fallbackSvg: THOMSON_FALLBACK_SVG,
  },
  "lab-chemistry": {
    slug: "lab-chemistry",
    lead: "دستورکار آزمایشگاه شیمی و گزارشکارهایی درباره تیتراسیون اسید–باز، اکسایش–کاهش، تعیین سختی آب و عدد آووگادرو.",
    secondary: "گزارش‌های کروماتوگرافی کاغذی، اسپکتروفوتومتری و قانون بقای جرم هم موجودند.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/chemistryTitration.js"),
    fallbackSvg: CHEMISTRY_TITRATION_FALLBACK_SVG,
  },
  "lab-nuclear-physics": {
    slug: "lab-nuclear-physics",
    lead: "دستورکار آزمایشگاه فیزیک هسته‌ای در قالب یک فایل آموزشی.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/nuclearPhysicsMca.js"),
    fallbackSvg: NUCLEAR_MCA_FALLBACK_SVG,
  },
  "modern-physics": {
    slug: "modern-physics",
    lead: "جزوه درس فیزیک جدید، مجموعه تکالیف و نمونه‌سؤال پایان‌ترم، در کنار کتاب‌های مرجع تیپلر و کرین.",
    secondary: "حل‌المسائل تیپلر و حل تمرین‌های فصل‌های ۱ تا ۷ کرین نیز در فهرست منابع قرار دارند.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/modernPhysicsTwins.js"),
    fallbackSvg: MODERN_THEORY_TWINS_FALLBACK_SVG,
    visualDescription:
      "مدل سه‌بعدی آزمایش پارادوکس دوقلوها: دوقلوی زمینی (لخت) و دوقلوی مسافر در سن فرضی ۳۰ سالگی از هم جدا می‌شوند؛ پس از سفر رفت‌وبرگشت تا فاصله ۶ سال نوری با سرعت ۰٫۶c و چرخش در نقطه میانی، در بازگشت دوقلوی زمینی به سن ۵۰ سالگی (۲۰ سال زمان ویژه) و دوقلوی مسافر به سن ۴۶ سالگی (۱۶ سال زمان ویژه) می‌رسند که با نمودار فضا-زمان مینکوفسکی و پرتوهای نوری ۴۵ درجه همراه است.",
  },
  "physics-3": {
    slug: "physics-3",
    lead: "جزوه و درسنامه فیزیک پایه ۳ دکتر شیرزاد، مربوط به نیمسال ۴۰۲۳.",
    visualKind: "3d-scene",
    visualLoader: () => import("./courseVisuals/physics3CoupledOscillators.js"),
    fallbackSvg: PHYSICS3_COUPLED_OSCILLATORS_FALLBACK_SVG,
  },
};

export function getCoursePresentation(slug: string): CoursePresentation {
  return (
    coursePresentations[slug] || {
      slug,
      lead: "منابع آموزشی، دستورکارها و گزارشکارهای مصوب دانشکده فیزیک دانشگاه صنعتی اصفهان.",
      visualKind: "text-only",
    }
  );
}
