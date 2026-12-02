// BALDOUR Cloud Platform v5.0 - Commercial Multi-Tenant Restaurant Pager & Apple Live Activity SaaS
// Engineered with zero-strobe surgical DOM updates, real ISO/IEC 18004 QR encoding, and live cross-device sync.

window.__mountBaldourStudio = function(root, HERO_URI, CAFE_URI, INITIAL_TAB) {
  'use strict';

  const API_ORIGIN = (typeof location !== 'undefined' && /^https?:$/i.test(location.protocol))
    ? location.origin
    : 'http://localhost:3000';
  const PUBLIC_ORIGIN = API_ORIGIN;
  const HAS_API_RELAY = (typeof location !== 'undefined' && /^https?:$/i.test(location.protocol));

  // Parse URL query parameters for QR-scanned Customer Mode (?c=1&s=...&o=511&b=cinnamor)
  const urlParams = new URLSearchParams((typeof location !== 'undefined' && location.search) || '');
  const initCustomerOnly = urlParams.get('c') === '1' || urlParams.get('role') === 'customer';
  const initRoomId = (urlParams.get('s') || Math.random().toString(36).slice(2, 8)).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  const initOrderParam = (urlParams.get('o') || '').replace(/[^0-9]/g, '').slice(0, 6);
  const initBrandParam = urlParams.get('b') || 'cinnamor';
  const initPlatformParam = urlParams.get('p') === 'and' ? 'android' : 'ios';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexToRgbTuple(hex) {
    const clean = String(hex || '#E11D48').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return '225, 29, 72';
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const r = String(s % 60).padStart(2, '0');
    return `${m}:${r}`;
  }

  // Crisp Inline SVG Icons
  const IC = {
    apple: '<span class="ic"><svg width="13" height="15" viewBox="0 0 14 17" fill="currentColor"><path d="M11.62 9.01c-.02-1.88 1.53-2.79 1.6-2.83-.87-1.28-2.23-1.45-2.71-1.47-1.15-.12-2.26.68-2.85.68-.59 0-1.49-.66-2.46-.64-1.26.02-2.43.73-3.08 1.87-1.32 2.28-.34 5.66.94 7.51.63.91 1.37 1.93 2.35 1.89.94-.04 1.3-.61 2.44-.61 1.14 0 1.46.61 2.46.59 1.02-.02 1.66-.92 2.28-1.83.72-1.05 1.02-2.07 1.03-2.12-.02-.01-2-.77-2.02-3.04zM9.75 3.47c.52-.63.87-1.51.77-2.38-.75.03-1.66.5-2.2 1.13-.48.55-.9 1.45-.79 2.3.84.07 1.7-.42 2.22-1.05z"/></svg></span>',
    android: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16V10a7 7 0 0 1 14 0v6"/><line x1="8" y1="3" x2="9.5" y2="5.5"/><line x1="16" y1="3" x2="14.5" y2="5.5"/><rect x="5" y="12" width="14" height="8" rx="2"/></svg></span>',
    bell: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></span>',
    check: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>',
    plus: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span>',
    bolt: '<span class="ic"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg></span>',
    print: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg></span>',
    qr: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="3" height="3"/><line x1="21" y1="14" x2="21" y2="21"/><line x1="14" y1="21" x2="21" y2="21"/></svg></span>',
    play: '<span class="ic"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg></span>',
    stop: '<span class="ic"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></span>',
    volOn: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg></span>',
    volMute: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg></span>',
    sun: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg></span>',
    moon: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg></span>',
    ext: '<span class="ic"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></span>',
    wifi: '<span class="ic"><svg width="13" height="11" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 6.5a15 15 0 0 1 20 0"/><path d="M5.5 10.5a10 10 0 0 1 13 0"/><circle cx="12" cy="15" r="1.5" fill="currentColor"/></svg></span>',
    batt: '<span class="ic"><svg width="18" height="10" viewBox="0 0 25 12" fill="none"><rect x="0.7" y="0.7" width="20.6" height="10.6" rx="2.8" stroke="currentColor" stroke-width="1.3"/><rect x="2.5" y="2.5" width="15.5" height="7" rx="1.4" fill="currentColor"/><path d="M23 4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>',
    cup: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg></span>',
    thumbUp: '<span class="ic"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg></span>',
    thumbDown: '<span class="ic"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg></span>',
    mapPin: '<span class="ic"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span>'
  };

  // =========================================================================
  // PURE-JS STANDARD ISO/IEC 18004 QR ENCODER (Verified w/ OpenCV & iOS Camera)
  // =========================================================================
  const qrMatrixCache = new Map();
  function encodeQR(text) {
    if (qrMatrixCache.has(text)) return qrMatrixCache.get(text);
    const utf8 = Array.from(new TextEncoder().encode(text));
    const VTAB = [
      null,
      [26, 7, 1, []],
      [44, 10, 1, [6, 18]],
      [70, 15, 1, [6, 22]],
      [100, 20, 1, [6, 26]],
      [134, 26, 1, [6, 30]],
      [172, 18, 2, [6, 34]]
    ];
    let ver = 1;
    while (ver <= 6) {
      const cap = VTAB[ver][0] - VTAB[ver][1] * VTAB[ver][2];
      if (utf8.length + 2 <= cap) break;
      ver++;
    }
    if (ver > 6) ver = 6;
    const [totalCw, ecLen, blocks, align] = VTAB[ver];
    const dataCap = totalCw - ecLen * blocks;

    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pushBits(0b0100, 4);
    const clipped = utf8.slice(0, dataCap - 2);
    pushBits(clipped.length, 8);
    for (const b of clipped) pushBits(b, 8);
    const maxBits = dataCap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const pads = [0xEC, 0x11];
    let pi = 0;
    while (bits.length < maxBits) { pushBits(pads[pi & 1], 8); pi++; }

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCw.push(b);
    }

    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x; EXP[i + 255] = x; LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11D;
    }
    const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], EXP[i]);
      }
      gen = next;
    }

    const rsEncode = (msg) => {
      const rem = new Array(ecLen).fill(0);
      for (const b of msg) {
        const factor = b ^ rem.shift();
        rem.push(0);
        for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
      }
      return rem;
    };

    const blockLen = Math.floor(dataCap / blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < blocks; b++) {
      const blk = dataCw.slice(b * blockLen, (b + 1) * blockLen);
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk));
    }
    const finalCw = [];
    for (let i = 0; i < blockLen; i++) for (let b = 0; b < blocks; b++) finalCw.push(dataBlocks[b][i]);
    for (let i = 0; i < ecLen; i++) for (let b = 0; b < blocks; b++) finalCw.push(ecBlocks[b][i]);

    const size = ver * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = v ? 1 : 0; isFunc[r][c] = 1; }
    };

    const drawFinder = (r, c) => {
      for (let dy = -1; dy <= 7; dy++) {
        for (let dx = -1; dx <= 7; dx++) {
          const inOuter = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 && (dx === 0 || dx === 6 || dy === 0 || dy === 6);
          const inInner = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
          setFunc(r + dy, c + dx, inOuter || inInner);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    for (const ar of align) {
      for (const ac of align) {
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            setFunc(ar + dy, ac + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }

    for (let i = 0; i < 9; i++) {
      if (i !== 6) { setFunc(8, i, 0); setFunc(i, 8, 0); }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    const allBits = [];
    for (const b of finalCw) for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1);

    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            mat[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    const mask = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && ((r + c) % 2 === 0)) mat[r][c] ^= 1;
      }
    }

    const fmtData = (0b01 << 3) | mask;
    let rem = fmtData << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= (0x537 << (i - 10));
    }
    const fmtBits = ((fmtData << 10) | rem) ^ 0x5412;
    const fBit = (i) => (fmtBits >>> i) & 1;

    for (let i = 0; i <= 5; i++) mat[8][i] = fBit(14 - i);
    mat[8][7] = fBit(8);
    mat[8][8] = fBit(7);
    mat[7][8] = fBit(6);
    for (let i = 9; i < 15; i++) mat[14 - i][8] = fBit(14 - i);

    for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = fBit(i);
    for (let i = 8; i < 15; i++) mat[size - 15 + i][8] = fBit(i);
    mat[size - 8][8] = 1;

    qrMatrixCache.set(text, mat);
    return mat;
  }

  function drawRealQR(canvas, text, darkColor) {
    if (!canvas) return;
    const mat = encodeQR(text);
    const n = mat.length;
    const quiet = 4;
    const scale = 5;
    const px = (n + quiet * 2) * scale;
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = darkColor || '#111827';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          ctx.fillRect((quiet + c) * scale, (quiet + r) * scale, scale, scale);
        }
      }
    }
  }

  // =========================================================================
  // MULTI-TENANT PRESETS & ENGINEERING BLUEPRINTS
  // =========================================================================
  const PRESETS = {
    cinnamor: {
      key: 'cinnamor',
      name: 'سينامور · Cinnamor',
      shortName: 'سينامور',
      letter: 'س',
      branch: 'فرع النرجس #1 - الرياض',
      color: '#E11D48',
      slaMin: 5,
      mapsRating: '4.8',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Cinnamor+Riyadh',
      itemsPool: [
        'سينامون رول بيكان كراميل × 1 · سبانيش لاتيه × 2',
        'بوكس ميني سينامور (6 قطع) · قهوة اليوم × 2',
        'ستروبيري تشيزكيك رول × 1 · فلات وايت × 1'
      ]
    },
    ghayma: {
      key: 'ghayma',
      name: 'مقهى غيمة · Ghayma',
      shortName: 'غيمة',
      letter: 'غ',
      branch: 'فرع شرق - مدينة الكويت',
      color: '#0284C7',
      slaMin: 4,
      mapsRating: '4.9',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Specialty+Coffee+Kuwait',
      itemsPool: [
        'قهوة مقطرة V60 كولومبي × 2 · كرواسون لوز × 1',
        'آيس ماتشا لاتيه × 2 · كوكيز شوكولاتة × 1',
        'كورتادو إسبريسو × 1 · تشيزكيك سان سيباستيان × 1'
      ]
    },
    camelstep: {
      key: 'camelstep',
      name: 'محمصة خطوة جمل',
      shortName: 'خطوة جمل',
      letter: 'خ',
      branch: 'فرع السالمية - الكويت',
      color: '#D97706',
      slaMin: 4,
      mapsRating: '4.8',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Camel+Step+Coffee',
      itemsPool: [
        'إسبريسو دبل شوت × 1 · لاتيه بارد × 2',
        'كميكس إثيوبي × 1 · تارت التمر × 2',
        'فلات وايت × 2 · مافن التوت الأزرق × 1'
      ]
    },
    baldour_emerald: {
      key: 'baldour_emerald',
      name: 'أرابيكا بيكري · Arabica',
      shortName: 'أرابيكا',
      letter: 'أ',
      branch: 'الأفنيوز مول - الكويت',
      color: '#059669',
      slaMin: 5,
      mapsRating: '4.7',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=%25Arabica+Avenues+Kuwait',
      itemsPool: [
        'سبانيش لاتيه مثلج × 2 · كرواسون زبدة × 1',
        'ماتشا أوغوي × 1 · لاتيه ساخن × 1',
        'أمريكانو بارد × 2 · باوند كيك × 1'
      ]
    }
  };

  const BLUEPRINTS = {
    apns: {
      title: '1. تحديث شاشة قفل الآيفون (Apple ActivityKit + APNs HTTP/2 .p8)',
      desc: 'يتم التوقيع بمفتاح (.p8) على حساب Apple Developer الخاص بك وتحديث حالة الطلب مباشرة على Lock Screen + Dynamic Island دون تثبيت تطبيق كامل:',
      code: `POST https://api.push.apple.com/3/device/<activity_push_token>
apns-topic: com.baldour.app.clip.push-type.liveactivity
apns-push-type: liveactivity
apns-priority: 10
authorization: bearer <ES256_JWT_SIGNED_BY_TEAM_P8_KEY>

{
  "aps": {
    "timestamp": 1763241900,
    "event": "update",
    "content-state": {
      "orderNumber": "511",
      "tenantName": "سينامور - النرجس #1",
      "status": "READY",
      "headlineAr": "طلبك جاهز للاستلام على الكاونتر"
    },
    "sound": "baldour_pager_chime.caf",
    "dismissal-date": 1763245500
  }
}`
    },
    aasa: {
      title: '2. ربط النطاق السحابي ببطاقة App Clip (apple-app-site-association)',
      desc: 'بمجرد مسح العميل لرمز QR الفريد بكاميرا الآيفون الأصلية تنبثق بطاقة App Clip في أقل من ثانية عبر Associated Domains:',
      code: `// GET https://baldour.app/.well-known/apple-app-site-association
{
  "appclips": {
    "apps": ["TEAMID1234.com.baldour.app.Clip"]
  },
  "applinks": {
    "details": [{
      "appIDs": ["TEAMID1234.com.baldour.app"],
      "components": [{ "/": "/o/*", "comment": "Signed Order QR Token" }]
    }]
  }
}`
    },
    foodics: {
      title: '3. استقبال طلبات Foodics تلقائياً (OAuth2 Webhook + Idempotency)',
      desc: 'استقبال حدث إنشاء وتحديث الفاتورة من كاشير Foodics لحظياً مع منع ازدواج الطلبات عبر Redis Idempotency-Key:',
      code: `POST /api/v1/webhooks/foodics
X-Foodics-Signature: sha256=8f9c2a41e07b9d...
Idempotency-Key: fdx_evt_9948102_ord_511

{
  "event": "order.created",
  "business_reference": "cinnamor_ksa",
  "branch_id": "br_narjis_01",
  "order": {
    "reference": "511",
    "status": 2,
    "type": 1
  }
}
// -> BALDOUR signs short-lived HMAC QR token (TTL 4h, Zero Customer PII)
// -> Broadcasts to Counter Kiosk iPad via WebSocket room`
    },
    multitenant: {
      title: '4. عزل بيانات المطاعم والفروع وبوابة الدفع (PostgreSQL RLS + KNET)',
      desc: 'كل مطعم معزول تماماً على مستوى الصفوف (Row-Level Security) مع ربط Tap Payments / MyFatoorah لدعم KNET + Apple Pay:',
      code: `-- PostgreSQL Row-Level Tenant Isolation
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON orders
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- KNET Subscription Webhook (Tap / MyFatoorah)
POST /api/v1/billing/knet/callback
{
  "charge_id": "chg_TS04A220261549",
  "payment_method": "KNET",
  "amount": 39.000,
  "currency": "KWD",
  "status": "CAPTURED",
  "tenant_slug": "ghayma-kw"
}`
    }
  };

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================
  const startPreset = PRESETS[initBrandParam] || PRESETS.cinnamor;

  const state = {
    customerOnly: initCustomerOnly,
    roomId: initRoomId,
    lastRoomSeq: 0,
    lastRingSeq: 0,
    vapidPublicKey: '',
    lockAlertArmed: false,
    pushSubscribed: false,
    livePaired: false,
    pairedCount: 0,

    theme: 'dark', // Supplied بالدور navy identity; restaurant accent remains tenant-controlled
    tab: INITIAL_TAB || 'lab',     // 'lab' | 'tenant' | 'admin' | 'arch'
    mobileRole: initCustomerOnly ? 'phone' : 'pos', // 'pos' | 'kiosk' | 'phone'

    soundEnabled: true,
    chimeStyle: 'pager', // 'pager' | 'luxury' | 'soft'
    autopilot: false,
    storyStep: 1,
    storyText: '',

    presetKey: startPreset.key,
    tenant: {
      ...startPreset,
      logoDataUri: '',
      foodicsConnected: true
    },

    customBillInput: '512',
    selectedItemIdx: 0,
    queueFilter: 'all', // 'all' | 'received' | 'prep' | 'ready' | 'done'
    focusedId: initOrderParam || '511',

    orders: [
      {
        id: initOrderParam || '511',
        items: startPreset.itemsPool[0],
        status: initCustomerOnly ? 'prep' : 'prep', // 'received' | 'prep' | 'ready' | 'done'
        source: 'Foodics POS',
        receiptUrl: '/receipt/demo-511',
        elapsed: 64,
        ringCount: 0
      },
      {
        id: '510',
        items: startPreset.itemsPool[1],
        status: 'ready',
        source: 'كاشير الفرع',
        elapsed: 148,
        ringCount: 1
      },
      {
        id: '509',
        items: startPreset.itemsPool[2],
        status: 'received',
        source: 'Foodics POS',
        elapsed: 18,
        ringCount: 0
      }
    ],

    // Customer Phone Sub-State
    phoneMode: initCustomerOnly ? 'clip' : (initPlatformParam === 'android' ? 'android' : 'clip'), // 'lock' | 'clip' | 'game' | 'review' | 'android'
    showUnmuteModal: initCustomerOnly,
    ringingNow: false,
    showTrackOtherInput: false,
    trackOtherVal: '',

    // 60fps Coffee Pour Mini-Game State
    gameLevel: 1,
    gameScore: 0,
    gamePourPct: 0,
    gamePouring: false,
    gameResultMsg: 'اضغط مطولاً على زر الصب وأفلت عند الخط الأحمر (76%)',

    // Smart Google Maps Review Shield
    reviewVote: 'good', // 'good' | 'bad'
    reviewText: 'القهوة ممتازة والخدمة سريعة جداً، أعجبتني فكرة جرس النداء الذكي على الجوال بدون انتظار عند الكاونتر!',
    reviewResult: '', // '' | 'maps_copied' | 'private_saved'
    googleMapsCount: 142,
    privateFeedback: [
      { id: 'fb-1', orderId: '498', branch: 'فرع النرجس #1', text: 'المشروب كان دافئاً قليلاً، أتمنى زيادة حرارة اللاتيه.', time: 'منذ 25 د', resolved: false }
    ],

    // Restaurant Branches & Staff (Tab 2)
    branches: [
      { id: 'b1', name: 'فرع النرجس #1 - الرياض', pos: 'Foodics OAuth2', printers: 'تابلت كاونتر + طابعة 80mm', active: true },
      { id: 'b2', name: 'فرع العليا #2 - الرياض', pos: 'إدخال كاشير سريع', printers: 'تابلت كاونتر Dual-QR', active: true }
    ],
    staff: [
      { id: 'u1', name: 'عبدالله المطيري', role: 'مدير المطعم (Owner)', branch: 'جميع الفروع' },
      { id: 'u2', name: 'سارة الدوسري', role: 'كاشير نقطة بيع (Cashier)', branch: 'فرع النرجس #1' }
    ],

    // Super Admin Plans & Subscriptions (Tab 3)
    billingCycle: 'monthly', // 'monthly' | 'annual'
    plans: [
      { id: 'starter', name: 'باقة البداية', monthlyKwd: 19, yearlyKwd: 190, branchesLimit: 'فرع واحد', features: 'QR غير محدود · شاشة كاشير · تنبيهات ويب وأندرويد' },
      { id: 'pro', name: 'باقة النمو (App Clip)', monthlyKwd: 45, yearlyKwd: 450, featured: true, branchesLimit: 'حتى 5 فروع', features: 'iPhone Live Activity + App Clip · ربط Foodics · فلتر خرائط جوجل' },
      { id: 'enterprise', name: 'باقة السلاسل والمجموعات', monthlyKwd: 110, yearlyKwd: 1100, branchesLimit: 'فروع غير محدودة', features: 'هوية خاصة بالكامل · SLA مخصص · تقارير API متقدمة' }
    ],
    tenantsList: [
      { id: 't1', name: 'سينامور · Cinnamor', branches: 3, planId: 'pro', gateway: 'KNET · Tap', status: 'active' },
      { id: 't2', name: 'مقهى غيمة · Ghayma', branches: 2, planId: 'pro', gateway: 'KNET · MyFatoorah', status: 'active' },
      { id: 't3', name: 'محمصة خطوة جمل', branches: 5, planId: 'enterprise', gateway: 'KNET + Apple Pay', status: 'active' },
      { id: 't4', name: 'أرابيكا بيكري', branches: 1, planId: 'starter', gateway: 'KNET · Tap', status: 'active' }
    ],

    // Tab 4 Selected Blueprint
    archKey: 'apns',

    // Active Modal ('receipt' | 'addBranch' | 'addStaff' | 'addTenant' | 'editPlan' | 'knetPay' | 'gmapsSheet' | null)
    modal: null,
    modalData: {},

    // Toast Bar
    toast: null
  };

  // =========================================================================
  // LOCKED-SCREEN AUDIO SESSION + 16-BIT PCM WAV SYNTH + WEB PUSH + WAKE LOCK
  // =========================================================================
  let audioCtx = null;
  let keepAliveAudio = null;
  let alarmAudio = null;
  let swRegRef = null;
  let wakeLockSentinel = null;
  let keepAliveWavUrl = '';
  let readyAlarmWavUrl = '';

  function createPcm16WavBlobUrl(sampleRate, durationSec, sampleGenerator) {
    const numSamples = Math.floor(sampleRate * durationSec);
    const dataBytes = numSamples * 2;
    const buf = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buf);
    const writeAscii = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(36, 'data');
    view.setUint32(40, dataBytes, true);

    for (let i = 0; i < numSamples; i++) {
      const val = Math.max(-1, Math.min(1, sampleGenerator(i / sampleRate, i)));
      view.setInt16(44 + i * 2, Math.round(val * 32767), true);
    }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }

  function ensureWavBlobs() {
    if (!keepAliveWavUrl) {
      // Non-zero imperceptible 40Hz carrier keeps iOS AVPlayer & Android AudioFlinger active when screen is locked!
      keepAliveWavUrl = createPcm16WavBlobUrl(8000, 4.0, (t) => Math.sin(2 * Math.PI * 40 * t) * 0.0005);
    }
    if (!readyAlarmWavUrl) {
      // Loud 5.4s 3-burst Restaurant Coaster Pager Ring WAV (audible right through locked phone speakers!)
      const notes = [880, 1174.66, 880, 1318.51];
      readyAlarmWavUrl = createPcm16WavBlobUrl(22050, 5.4, (t) => {
        const cycle = t % 1.8;
        if (cycle > 1.08) return Math.sin(2 * Math.PI * 40 * t) * 0.0005;
        const idx = Math.min(3, Math.floor(cycle / 0.27));
        const localT = cycle - idx * 0.27;
        const freq = notes[idx];
        const env = localT < 0.015 ? (localT / 0.015) : Math.exp(-localT * 5.8);
        const wave = 0.70 * Math.sin(2 * Math.PI * freq * localT) + 0.30 * Math.sin(2 * Math.PI * freq * 2 * localT);
        return wave * env * 0.94;
      });
    }
  }

  function updateLockScreenMediaMetadata(isReadyNow) {
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaSession || typeof MediaMetadata === 'undefined') return;
      const ord = getFocusedOrder();
      navigator.mediaSession.metadata = new MediaMetadata({
        title: isReadyNow
          ? `🔔 طلبك #${ord.id} جاهز للاستلام الآن!`
          : `طلب #${ord.id} · بانتظار نداء الجاهزية`,
        artist: `${state.tenant.shortName} · ${state.tenant.branch}`,
        album: isReadyNow ? 'يرجى التوجه للكاونتر لاستلام طلبك' : 'منصة بالدور · يرن تلقائياً حتى والشاشة مقفلة'
      });
      navigator.mediaSession.playbackState = 'playing';
    } catch (_) {}
  }

  function urlBase64ToUint8Array(base64String) {
    const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
    const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function tryRegisterWebPush() {
    try {
      if (!HAS_API_RELAY || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
      if (typeof document !== 'undefined' && !document.querySelector('link[rel="manifest"]')) {
        const ml = document.createElement('link');
        ml.rel = 'manifest';
        ml.href = '/manifest.webmanifest';
        document.head.appendChild(ml);
      }
      swRegRef = await navigator.serviceWorker.register('/sw.js');
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && swRegRef && swRegRef.pushManager && state.vapidPublicKey) {
        let sub = await swRegRef.pushManager.getSubscription();
        if (!sub) {
          sub = await swRegRef.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(state.vapidPublicKey)
          });
        }
        if (sub) {
          state.pushSubscribed = true;
          await fetch(`${API_ORIGIN}/api/room?s=${encodeURIComponent(state.roomId)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'push_sub', subscription: sub.toJSON ? sub.toJSON() : sub })
          });
        }
      }
    } catch (_) {}
  }

  async function requestScreenWakeLock() {
    try {
      if (typeof navigator !== 'undefined' && navigator.wakeLock && navigator.wakeLock.request) {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
      }
    } catch (_) {}
  }

  function unlockAudio(armBackgroundSession) {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !audioCtx) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

      if (armBackgroundSession || state.customerOnly) {
        ensureWavBlobs();
        let lastAudioPoll = 0;
        const onHwAudioTick = () => {
          const now = Date.now();
          if (now - lastAudioPoll >= 900) {
            lastAudioPoll = now;
            pollRoomOnce();
          }
        };

        if (!keepAliveAudio) {
          keepAliveAudio = new Audio(keepAliveWavUrl);
          keepAliveAudio.loop = true;
          keepAliveAudio.playsInline = true;
          keepAliveAudio.setAttribute('playsinline', '');
          keepAliveAudio.volume = 1.0;
          keepAliveAudio.addEventListener('timeupdate', onHwAudioTick);
        }

        // Pre-authorize loud 5.4s WAV pager alarm element inside this user gesture & chain seamless resume!
        if (!alarmAudio) {
          alarmAudio = new Audio(readyAlarmWavUrl);
          alarmAudio.playsInline = true;
          alarmAudio.setAttribute('playsinline', '');
          alarmAudio.preload = 'auto';
          alarmAudio.addEventListener('timeupdate', onHwAudioTick);
          alarmAudio.addEventListener('ended', () => {
            if (keepAliveAudio && keepAliveAudio.paused) {
              keepAliveAudio.play().catch(() => {});
            }
          });
          alarmAudio.muted = true;
          alarmAudio.play().then(() => {
            alarmAudio.pause();
            alarmAudio.currentTime = 0;
            alarmAudio.muted = false;
            alarmAudio.volume = 1.0;
            if (keepAliveAudio && keepAliveAudio.paused) {
              keepAliveAudio.play().catch(() => {});
            }
          }).catch(() => {
            alarmAudio.muted = false;
            alarmAudio.volume = 1.0;
          });
        }

        if (keepAliveAudio.paused) {
          keepAliveAudio.play().then(() => {
            state.lockAlertArmed = true;
            updateLockScreenMediaMetadata(getFocusedOrder().status === 'ready');
          }).catch(() => {});
        } else {
          state.lockAlertArmed = true;
          updateLockScreenMediaMetadata(getFocusedOrder().status === 'ready');
        }

        requestScreenWakeLock();
        tryRegisterWebPush();
      }
    } catch (_) {}
  }

  function triggerLockedCompatibleReadyAlarm() {
    playChime('ready');
    updateLockScreenMediaMetadata(true);
    try {
      if (state.soundEnabled && alarmAudio) {
        alarmAudio.muted = false;
        alarmAudio.volume = 1.0;
        alarmAudio.currentTime = 0;
        alarmAudio.play().catch(() => {});
      }
    } catch (_) {}
    try {
      const ord = getFocusedOrder();
      if (swRegRef && swRegRef.showNotification && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        swRegRef.showNotification(`🔔 طلبك #${ord.id} جاهز للاستلام الآن!`, {
          body: `${state.tenant.shortName} (${state.tenant.branch}) · تفضل للاستلام من الكاونتر`,
          tag: 'baldour-local-ready-' + ord.id + '-' + Date.now(),
          renotify: true,
          requireInteraction: true,
          vibrate: [320, 110, 320, 110, 480]
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function playChime(kind) {
    if (!state.soundEnabled) return;
    try {
      unlockAudio(false);
      if (audioCtx) {
        const now = audioCtx.currentTime;
        const notes = state.chimeStyle === 'pager'
          ? [880, 1174.66, 880, 1318.5, 880, 1318.5]
          : state.chimeStyle === 'luxury'
            ? [587.33, 783.99, 1046.5]
            : [523.25, 659.25];
        const step = kind === 'scan' ? 0.08 : 0.14;
        const seq = kind === 'scan' ? [659.25, 987.77] : notes;

        seq.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = state.chimeStyle === 'pager' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * step);
          gain.gain.setValueAtTime(0.001, now + idx * step);
          gain.gain.exponentialRampToValueAtTime(0.45, now + idx * step + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * step + 0.28);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * step);
          osc.stop(now + idx * step + 0.30);
        });
      }

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(kind === 'scan' ? [60] : [320, 110, 320, 110, 480]);
      }
    } catch (_) {}
  }

  // =========================================================================
  // CROSS-TAB BROADCAST + VERCEL LIVE CROSS-DEVICE CLOUD SYNC (/api/room)
  // =========================================================================
  let bc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('baldour_v5_live_' + state.roomId);
      bc.onmessage = (ev) => {
        const msg = ev.data || {};
        if (msg.type === 'STATE_PUSH' && state.customerOnly) {
          applyIncomingSync(msg.tenant, msg.order);
        } else if (msg.type === 'CUSTOMER_EVENT' && !state.customerOnly) {
          handleCustomerRemoteEvent(msg.payload);
        }
      };
    }
  } catch (_) {}

  function getFocusedOrder() {
    return state.orders.find(o => o.id === state.focusedId) || state.orders[0];
  }

  function pushRoomSync(triggerAlert) {
    const ord = getFocusedOrder();
    const tenantSnap = {
      key: state.presetKey,
      name: state.tenant.name,
      shortName: state.tenant.shortName,
      letter: state.tenant.letter,
      branch: state.tenant.branch,
      color: state.tenant.color,
      mapsRating: state.tenant.mapsRating,
      mapsUrl: state.tenant.mapsUrl,
      logoDataUri: state.tenant.logoDataUri || ''
    };
    if (bc) {
      try { bc.postMessage({ type: 'STATE_PUSH', tenant: tenantSnap, order: { ...ord }, triggerAlert: !!triggerAlert }); } catch (_) {}
    }
    if (!HAS_API_RELAY || state.customerOnly) return;
    fetch(`${API_ORIGIN}/api/room?s=${encodeURIComponent(state.roomId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync', tenant: tenantSnap, order: { ...ord }, triggerAlert: !!triggerAlert })
    }).then(r => r.json()).then(d => {
      if (d && typeof d.seq === 'number') state.lastRoomSeq = Math.max(state.lastRoomSeq, d.seq);
      if (d && d.vapidPublicKey) state.vapidPublicKey = d.vapidPublicKey;
    }).catch(() => {});
  }

  function sendCustomerEvent(evType, extra) {
    const ord = getFocusedOrder();
    const payload = { evType, orderId: ord.id, ...(extra || {}) };
    if (bc) {
      try { bc.postMessage({ type: 'CUSTOMER_EVENT', payload }); } catch (_) {}
    }
    if (!HAS_API_RELAY) return;
    fetch(`${API_ORIGIN}/api/room?s=${encodeURIComponent(state.roomId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'customer_event', ...payload })
    }).catch(() => {});
  }

  const processedEventIds = new Set();
  function handleCustomerRemoteEvent(ev) {
    if (!ev) return;
    if (ev.id && processedEventIds.has(ev.id)) return;
    if (ev.id) processedEventIds.add(ev.id);

    const target = state.orders.find(o => o.id === String(ev.orderId)) || getFocusedOrder();
    if (ev.type === 'paired') {
      state.livePaired = true;
      if (target && target.status === 'received') target.status = 'prep';
      showToast(`تم اتصال جوال العميل الحقيقي بالطلب #${target ? target.id : state.focusedId} الآن!`);
      render();
    } else if (ev.type === 'picked' || ev.type === 'cancel') {
      if (target) target.status = 'done';
      showToast(ev.type === 'cancel' ? `قام العميل بإلغاء الطلب #${target.id}` : `أكّد العميل استلام الطلب #${target.id}`);
      render();
    } else if (ev.type === 'review') {
      if (target) target.status = 'done';
      if (ev.vote === 'good') {
        state.googleMapsCount += 1;
        showToast(`تقييم إيجابي جديد للطلب #${ev.orderId} (وُجّه لخرائط جوجل)`);
      } else {
        state.privateFeedback.unshift({
          id: 'fb-' + Date.now(),
          orderId: String(ev.orderId || '511'),
          branch: state.tenant.branch,
          text: ev.text || 'ملاحظة واردة من جوال العميل',
          time: 'الآن',
          resolved: false
        });
        showToast(`ملاحظة خاصة من جوال العميل للطلب #${ev.orderId} (حُفظت داخلياً)`, 'tenant', 'فتح صندوق الملاحظات');
      }
      render();
    }
  }

  function applyIncomingSync(remoteTenant, remoteOrder, remoteRingSeq) {
    let changed = false;
    if (remoteTenant && (remoteTenant.name !== state.tenant.name || remoteTenant.color !== state.tenant.color || remoteTenant.logoDataUri !== state.tenant.logoDataUri)) {
      state.tenant = { ...state.tenant, ...remoteTenant };
      changed = true;
    }
    if (remoteOrder) {
      const existing = state.orders.find(o => o.id === String(remoteOrder.id));
      const prevStatus = existing ? existing.status : null;
      const prevRingCount = existing ? (existing.ringCount || 0) : 0;
      const nextRingCount = remoteOrder.ringCount || 0;

      if (!existing) {
        state.orders.unshift({ ...remoteOrder });
        state.focusedId = String(remoteOrder.id);
        changed = true;
      } else if (
        existing.status !== remoteOrder.status ||
        existing.items !== remoteOrder.items ||
        (existing.receiptUrl || '') !== (remoteOrder.receiptUrl || '') ||
        (existing.ringCount || 0) !== nextRingCount ||
        state.focusedId !== String(remoteOrder.id)
      ) {
        existing.status = remoteOrder.status;
        existing.items = remoteOrder.items;
        existing.receiptUrl = remoteOrder.receiptUrl || '';
        existing.ringCount = nextRingCount;
        state.focusedId = String(remoteOrder.id);
        changed = true;
      }

      const ringSeqIncreased = typeof remoteRingSeq === 'number' && remoteRingSeq > state.lastRingSeq;
      if (typeof remoteRingSeq === 'number') state.lastRingSeq = Math.max(state.lastRingSeq, remoteRingSeq);

      if ((prevStatus !== 'ready' && remoteOrder.status === 'ready') || nextRingCount > prevRingCount || (ringSeqIncreased && remoteOrder.status === 'ready')) {
        state.ringingNow = true;
        if (state.phoneMode === 'game') state.phoneMode = 'clip';
        triggerLockedCompatibleReadyAlarm();
        setTimeout(() => { state.ringingNow = false; render(); }, 1800);
        changed = true;
      } else if (state.lockAlertArmed) {
        updateLockScreenMediaMetadata(remoteOrder.status === 'ready');
      }
      if (prevStatus !== 'done' && remoteOrder.status === 'done') {
        state.phoneMode = 'review';
      }
    }
    if (changed) render();
  }

  let pollInFlight = false;
  function pollRoomOnce() {
    if (!HAS_API_RELAY || pollInFlight) return;
    pollInFlight = true;
    fetch(`${API_ORIGIN}/api/room?s=${encodeURIComponent(state.roomId)}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        pollInFlight = false;
        if (!d || !d.ok) return;
        if (d.vapidPublicKey && !state.vapidPublicKey) state.vapidPublicKey = d.vapidPublicKey;
        if (d.seq === state.lastRoomSeq && (d.ringSeq || 0) === state.lastRingSeq) return;
        state.lastRoomSeq = d.seq;
        if (state.customerOnly) {
          applyIncomingSync(d.tenant, d.order, d.ringSeq || 0);
        } else {
          if (d.paired && !state.livePaired) state.livePaired = true;
          state.pairedCount = d.pairedCount || 0;
          if (Array.isArray(d.events)) d.events.forEach(handleCustomerRemoteEvent);
        }
      })
      .catch(() => { pollInFlight = false; });
  }

  // Register pair on Customer Standalone Boot + Multi-Clock Background Poll (Web Worker + Audio Thread + Visibility)
  if (HAS_API_RELAY) {
    if (state.customerOnly) {
      fetch(`${API_ORIGIN}/api/room?s=${encodeURIComponent(state.roomId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pair', orderId: state.focusedId, ua: navigator.userAgent || 'Mobile' })
      }).then(r => r.json()).then(d => {
        if (d && d.ok) {
          if (d.vapidPublicKey) state.vapidPublicKey = d.vapidPublicKey;
          state.lastRoomSeq = d.seq || 0;
          state.lastRingSeq = d.ringSeq || 0;
          if (d.order) state.orders[0].ringCount = d.order.ringCount || 0;
          applyIncomingSync(d.tenant, d.order, d.ringSeq || 0);
        }
      }).catch(() => {});
    } else {
      pushRoomSync(false);
    }

    // Web Worker timer avoids main-thread background tab throttling when locked!
    let workerStarted = false;
    try {
      if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
        const wBlob = new Blob(['setInterval(()=>postMessage(1),950);'], { type: 'application/javascript' });
        const wk = new Worker(URL.createObjectURL(wBlob));
        wk.onmessage = () => pollRoomOnce();
        workerStarted = true;
      }
    } catch (_) {}
    if (!workerStarted) {
      setInterval(pollRoomOnce, 1000);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        pollRoomOnce();
        if (!document.hidden && state.lockAlertArmed) requestScreenWakeLock();
      });
    }
  }

  // =========================================================================
  // TOAST HELPER & THEME SYNC
  // =========================================================================
  let toastTimer = null;
  function showToast(msg, jumpTarget, jumpLabel) {
    if (toastTimer) clearTimeout(toastTimer);
    state.toast = { msg, jumpTarget: jumpTarget || '', jumpLabel: jumpLabel || '' };
    updateToastDomOnly();
    toastTimer = setTimeout(() => {
      state.toast = null;
      updateToastDomOnly();
    }, 4200);
  }

  const shell = document.createElement('div');
  const toastHost = document.createElement('div');
  root.appendChild(shell);
  root.appendChild(toastHost);

  function updateToastDomOnly() {
    if (!state.toast) {
      toastHost.innerHTML = '';
      return;
    }
    toastHost.innerHTML = `
      <div class="toast-bar">
        <span>${IC.bell}</span>
        <span>${esc(state.toast.msg)}</span>
        ${state.toast.jumpTarget ? `<button class="toast-jump-btn" data-toast-jump="${esc(state.toast.jumpTarget)}">${esc(state.toast.jumpLabel)}</button>` : ''}
      </div>
    `;
  }

  toastHost.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-toast-jump]');
    if (!btn) return;
    const tgt = btn.getAttribute('data-toast-jump');
    state.toast = null;
    updateToastDomOnly();
    if (tgt === 'mrole-phone') {
      state.mobileRole = 'phone';
      render();
    } else if (tgt === 'tenant') {
      state.tab = 'tenant';
      render();
    }
  });

  function syncHostVariables() {
    const host = root.host;
    if (!host) return;
    host.setAttribute('data-theme', state.theme);
    host.setAttribute('data-customer-only', state.customerOnly ? '1' : '0');
    host.style.setProperty('--brand', state.tenant.color);
    host.style.setProperty('--brand-rgb', hexToRgbTuple(state.tenant.color));
  }

  // =========================================================================
  // 60FPS COFFEE POUR MINI-GAME LOOP (Zero innerHTML Re-Renders!)
  // =========================================================================
  let pourRaf = null;
  let lastPourTs = 0;

  function stepPourFrame(ts) {
    if (!state.gamePouring) return;
    if (!lastPourTs) lastPourTs = ts;
    const dt = Math.min(50, ts - lastPourTs);
    lastPourTs = ts;
    const speed = 0.048 + (state.gameLevel - 1) * 0.01;
    state.gamePourPct = Math.min(100, state.gamePourPct + dt * speed);

    const liq = shell.querySelector('#pourLiquidEl');
    const pctLbl = shell.querySelector('#pourPctEl');
    if (liq) liq.style.height = state.gamePourPct.toFixed(1) + '%';
    if (pctLbl) pctLbl.textContent = Math.round(state.gamePourPct) + '%';

    if (state.gamePourPct >= 100) {
      finishPourAttempt();
      return;
    }
    pourRaf = requestAnimationFrame(stepPourFrame);
  }

  function startPouring() {
    unlockAudio();
    if (state.gamePourPct >= 98 || state.gamePourPct > 5) state.gamePourPct = 0;
    state.gamePouring = true;
    lastPourTs = 0;
    if (pourRaf) cancelAnimationFrame(pourRaf);
    pourRaf = requestAnimationFrame(stepPourFrame);
  }

  function finishPourAttempt() {
    if (!state.gamePouring) return;
    state.gamePouring = false;
    if (pourRaf) cancelAnimationFrame(pourRaf);
    const diff = Math.abs(state.gamePourPct - 76);
    if (diff <= 4.5) {
      state.gameScore += 100;
      state.gameLevel += 1;
      state.gameResultMsg = `إتقان مذهل (${Math.round(state.gamePourPct)}%)! +100 نقطة · المستوى ${state.gameLevel}`;
      playChime('scan');
    } else if (diff <= 10) {
      state.gameScore += 50;
      state.gameResultMsg = `قريب جداً من الخط (${Math.round(state.gamePourPct)}%)! +50 نقطة`;
      playChime('scan');
    } else {
      state.gameResultMsg = state.gamePourPct > 76
        ? `تجاوزت الخط (${Math.round(state.gamePourPct)}%) · اضغط لإعادة المحاولة`
        : `توقفت مبكراً (${Math.round(state.gamePourPct)}%) · الهدف 76%`;
    }
    render();
  }

  // =========================================================================
  // STATUS HELPERS
  // =========================================================================
  function statusAr(st) {
    if (st === 'received') return '1. تم استلام الطلب';
    if (st === 'prep') return '2. قيد التجهيز';
    if (st === 'ready') return '3. جاهز للاستلام';
    return '4. تم الاستلام';
  }

  function buildQrUrl(ordId, platform) {
    const pFlag = platform === 'android' ? '&p=and' : '';
    return `${PUBLIC_ORIGIN}/demo?c=1&s=${encodeURIComponent(state.roomId)}&o=${encodeURIComponent(ordId)}&b=${encodeURIComponent(state.presetKey)}${pFlag}`;
  }

  function buildReceiptUrl(ord) {
    if (!ord || !ord.receiptUrl) return '';
    if (ord.receiptUrl.startsWith('/receipt/demo-')) {
      return `${ord.receiptUrl}?restaurant=${encodeURIComponent(state.tenant.shortName)}&branch=${encodeURIComponent(state.tenant.branch)}`;
    }
    return ord.receiptUrl;
  }

  function renderAvatarHtml(sizePx) {
    const sz = sizePx || 36;
    if (state.tenant.logoDataUri) {
      return `<div class="kiosk-logo-box" style="width:${sz}px;height:${sz}px;"><img src="${esc(state.tenant.logoDataUri)}" alt="logo"/></div>`;
    }
    return `<div class="kiosk-logo-box" style="width:${sz}px;height:${sz}px;">${esc(state.tenant.letter)}</div>`;
  }

  // =========================================================================
  // CUSTOMER PHONE INNER RENDERER (Shared by Desktop Phone & Standalone ?c=1)
  // =========================================================================
  function renderCustomerExperienceInner(ord) {
    const isReady = ord.status === 'ready';
    const isDone = ord.status === 'done';

    // 1. iOS Lock Screen + Live Activity View
    if (state.phoneMode === 'lock') {
      const stepIdx = ord.status === 'received' ? 1 : ord.status === 'prep' ? 2 : ord.status === 'ready' ? 3 : 4;
      return `
        <div class="lock-clock-wrap">
          <div class="lock-date">الأحد، ١٥ نوفمبر</div>
          <div class="lock-time mono">09:41</div>
        </div>

        ${isDone ? `
          <div class="la-widget">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <span style="font-weight:700;font-size:13px;">${esc(state.tenant.name)}</span>
              <span class="la-badge">أُغلقت الجلسة آلياً</span>
            </div>
            <div style="font-size:12.5px;color:rgba(255,255,255,0.82);margin-bottom:10px;">
              تم تسليم الطلب <span class="mono">#${esc(ord.id)}</span> وإنهاء إشعار ActivityKit من شاشة القفل فوراً.
            </div>
            <button class="clip-btn primary" data-action="phone-mode" data-val="review">تقييم التجربة الآن</button>
          </div>
        ` : `
          <div class="la-widget ${isReady ? 'ready-glow' : ''}">
            <div class="la-head">
              <div class="la-store">
                ${renderAvatarHtml(26)}
                <div>
                  <div>${esc(state.tenant.shortName)}</div>
                  <div style="font-size:10.5px;color:rgba(255,255,255,0.65);font-weight:500;">${esc(state.tenant.branch)}</div>
                </div>
              </div>
              <span class="la-badge">${IC.apple} Live Activity</span>
            </div>

            <div class="la-main">
              <div>
                <div style="font-size:14px;font-weight:700;color:${isReady ? '#6EE7B7' : '#FFFFFF'};">
                  ${isReady ? 'طلبك جاهز للاستلام الآن!' : ord.status === 'received' ? 'تم استلام طلبك بنجاح' : 'طلبك قيد التجهيز حالياً...'}
                </div>
                <div style="font-size:11.5px;color:rgba(255,255,255,0.75);margin-top:2px;">
                  ${isReady ? 'تفضل للاستلام من الكاونتر' : `الوقت المنقضي: <span class="mono" data-elapsed-id="${esc(ord.id)}">${fmtTime(ord.elapsed)}</span>`}
                </div>
              </div>
              <div class="la-order-pill mono ${isReady ? 'ready' : ''}">#${esc(ord.id)}</div>
            </div>

            <div class="la-progress-4">
              <div class="la-step ${stepIdx >= 1 ? 'on' : ''}"><div class="la-bar"></div><span>تم الاستلام</span></div>
              <div class="la-step ${stepIdx >= 2 ? 'on' : ''}"><div class="la-bar"></div><span>التجهيز</span></div>
              <div class="la-step ${stepIdx >= 3 ? 'on ready-on' : ''}"><div class="la-bar"></div><span>جاهز</span></div>
              <div class="la-step ${stepIdx >= 4 ? 'on' : ''}"><div class="la-bar"></div><span>التسليم</span></div>
            </div>
          </div>
        `}
      `;
    }

    // 2. Interactive 60fps Coffee Pour Mini-Game (`اترك عند الخط` - Exact Video 2)
    if (state.phoneMode === 'game') {
      return `
        <div class="clip-wrap">
          <div style="width:100%;display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:12px;font-weight:700;color:#374151;">تسلية الانتظار · طلب <span class="mono">#${esc(ord.id)}</span></span>
            <span class="st-pill prep mono">Score: ${state.gameScore} · Lv.${state.gameLevel}</span>
          </div>

          <div class="pour-cup-stage">
            <div style="font-size:14px;font-weight:700;color:#111827;">اترك عند الخط (Release at the line)</div>
            <div style="font-size:11.5px;color:#6B7280;text-align:center;">${esc(state.gameResultMsg)}</div>

            <div class="cup-vessel">
              <div class="cup-target-lbl">الهدف 76%</div>
              <div class="cup-target-line"></div>
              <div class="cup-liquid" id="pourLiquidEl" style="height:${state.gamePourPct.toFixed(1)}%;"></div>
              <div style="position:relative;z-index:6;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;">
                <span style="background:rgba(255,255,255,0.88);padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;color:#111827;">
                  ${esc(state.tenant.shortName)} · <span class="mono" id="pourPctEl">${Math.round(state.gamePourPct)}%</span>
                </span>
              </div>
            </div>

            <button class="clip-btn primary" id="btnHoldPour" style="margin-top:4px;touch-action:none;">
              ${IC.cup} اضغط مطولاً لصب القهوة وأفلت عند الخط
            </button>
          </div>

          <button class="clip-btn subtle" data-action="phone-mode" data-val="clip">العودة لمتابعة البيجر (#${esc(ord.id)})</button>
        </div>
      `;
    }

    // 3. Smart Google Maps Reputation Shield (`Good / Bad` - Exact Video 2)
    if (state.phoneMode === 'review') {
      return `
        <div class="clip-wrap" style="justify-content:center;">
          ${renderAvatarHtml(44)}
          <div style="text-align:center;">
            <div style="font-size:15px;font-weight:700;color:#111827;">كيف كانت تجربتك في ${esc(state.tenant.shortName)}؟</div>
            <div style="font-size:12px;color:#6B7280;">طلب رقم <span class="mono">#${esc(ord.id)}</span> · ${esc(state.tenant.branch)}</div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;">
            <button class="clip-btn ${state.reviewVote === 'good' ? 'green' : 'subtle'}" data-action="vote-review" data-val="good">
              ${IC.thumbUp} ممتازة (Good)
            </button>
            <button class="clip-btn ${state.reviewVote === 'bad' ? 'primary' : 'subtle'}" data-action="vote-review" data-val="bad">
              ${IC.thumbDown} ملاحظة (Bad)
            </button>
          </div>

          <div style="width:100%;">
            <textarea class="field-inp" data-bind="reviewText" rows="3" placeholder="اكتب رأيك أو ملاحظتك هنا...">${esc(state.reviewText)}</textarea>
          </div>

          ${state.reviewVote === 'good' ? `
            <button class="clip-btn primary" data-action="submit-review">
              ${IC.mapPin} نسخ التقييم وفتح خرائط جوجل (${esc(state.tenant.mapsRating)} ★)
            </button>
          ` : `
            <button class="clip-btn primary" data-action="submit-review">
              إرسال الملاحظة سرياً لإدارة المطعم
            </button>
          `}

          ${state.reviewResult === 'maps_copied' ? `
            <div style="width:100%;background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;padding:9px 11px;border-radius:11px;font-size:11.5px;font-weight:600;text-align:center;">
              تم نسخ نص تقييمك للحافظة فعلياً وفتح بطاقة المقهى على Google Maps!
            </div>
          ` : state.reviewResult === 'private_saved' ? `
            <div style="width:100%;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;padding:9px 11px;border-radius:11px;font-size:11.5px;font-weight:600;text-align:center;">
              شكراً لك! وصلت ملاحظتك مباشرة لمدير الفرع لمعالجتها فوراً دون نشرها علناً.
            </div>
          ` : ''}

          <button class="clip-btn subtle" data-action="phone-mode" data-val="clip">لا شكراً · العودة للطلب</button>
        </div>
      `;
    }

    // 4. Default App Clip / Android Instant Web Pager Coaster (Exact Video 1 & 2)
    const isAndroid = state.phoneMode === 'android';
    return `
      <div class="clip-banner-ios">
        <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#111827;">
          ${isAndroid ? IC.android : IC.apple}
          <span>${isAndroid ? 'متصفح فوري · Web Push + اهتزاز' : 'بالدور App Clip · بلا تحميل'}</span>
        </div>
        <span style="font-size:10.5px;background:#111827;color:#FFF;padding:2px 8px;border-radius:99px;font-weight:600;">آمن · بلا تسجيل</span>
      </div>

      <div class="clip-wrap">
        ${state.customerOnly ? `
          <div style="width:100%;padding:7px 10px;border-radius:10px;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:6px;${state.lockAlertArmed ? 'background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;' : 'background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;'}">
            <span>${state.lockAlertArmed ? '✓ رنين شاشة القفل مفعّل (يمكنك قفل الشاشة الآن!)' : 'تنبيه شاشة القفل بانتظار التفعيل'}</span>
            ${state.lockAlertArmed ? '' : `<button class="clip-btn primary" style="width:auto;padding:4px 10px;font-size:11px;" data-action="dismiss-unmute">تفعيل الآن</button>`}
          </div>
        ` : ''}

        <div style="text-align:center;">
          <div style="font-size:15px;font-weight:700;color:#111827;">${esc(state.tenant.name)}</div>
          <div style="font-size:11.5px;color:#6B7280;">${esc(state.tenant.branch)}</div>
        </div>

        <!-- Physical-Style Digital Coaster Pager Puck -->
        <div class="coaster-puck ${isReady ? 'ready' : ord.status === 'prep' ? 'prep' : ''}">
          <span class="puck-led l1"></span><span class="puck-led l2"></span><span class="puck-led l3"></span><span class="puck-led l4"></span>
          <span class="puck-led l5"></span><span class="puck-led l6"></span><span class="puck-led l7"></span><span class="puck-led l8"></span>
          <div class="puck-center-disc">
            ${state.tenant.logoDataUri
              ? `<img src="${esc(state.tenant.logoDataUri)}" alt="logo" style="width:30px;height:30px;border-radius:7px;object-fit:cover;margin-bottom:2px;"/>`
              : `<div style="font-weight:700;font-size:14px;color:var(--brand);">${esc(state.tenant.shortName)}</div>`}
            <div class="mono" style="font-size:16px;font-weight:700;color:#111827;">#${esc(ord.id)}</div>
            <div class="puck-ready-tag">${isReady ? 'READY · جاهز' : isDone ? 'تم التسليم' : 'بانتظار النداء'}</div>
          </div>
        </div>

        <div class="bill-card-box">
          <div style="font-size:11px;color:#6B7280;font-weight:600;">رقم الفاتورة · BILL NUMBER</div>
          <div class="mono" style="font-size:22px;font-weight:700;color:#111827;margin:1px 0;">#${esc(ord.id)}</div>
          <div style="font-size:12.5px;font-weight:700;color:${isReady ? '#059669' : '#B45309'};">
            ${isReady ? 'يرجى الحضور للكاونتر لاستلام طلبك الآن!' : isDone ? 'تم استلام الطلب بنجاح · بالعافية!' : `${statusAr(ord.status)} · خذ راحتك بنناديك`}
          </div>
          <div style="font-size:11.5px;color:#6B7280;margin-top:3px;">${esc(ord.items)}</div>
        </div>

        ${ord.receiptUrl ? `
          <a class="clip-btn subtle" href="${esc(buildReceiptUrl(ord))}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border-color:var(--brand);color:var(--brand);">
            ${IC.receipt || IC.print} عرض الفاتورة الإلكترونية من نظام الكاشير
          </a>
        ` : ''}

        ${isReady ? `
          <button class="clip-btn green" data-action="customer-picked">
            ${IC.check} استلمت طلبي · قيّم التجربة
          </button>
        ` : isDone ? `
          <button class="clip-btn primary" data-action="phone-mode" data-val="review">
            تقييم التجربة في ${esc(state.tenant.shortName)}
          </button>
        ` : `
          <button class="clip-btn primary" data-action="phone-mode" data-val="game">
            ${IC.cup} العب وأنت تنتظر (اترك عند الخط)
          </button>
        `}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;">
          <button class="clip-btn subtle" data-action="toggle-track-other" style="font-size:11.5px;padding:8px;">تتبع طلب آخر</button>
          <button class="clip-btn subtle" data-action="customer-cancel" style="font-size:11.5px;padding:8px;color:#DC2626;">إلغاء المتابعة</button>
        </div>

        ${state.showTrackOtherInput ? `
          <div style="display:flex;gap:6px;width:100%;">
            <input class="field-inp mono" data-bind="trackOtherVal" value="${esc(state.trackOtherVal)}" placeholder="رقم الفاتورة (مثال 510)"/>
            <button class="clip-btn primary" style="width:auto;padding:8px 14px;" data-action="apply-track-other">تتبع</button>
          </div>
        ` : ''}
      </div>

      ${state.showUnmuteModal ? `
        <div class="unmute-sheet-backdrop">
          <div class="unmute-sheet">
            <div style="width:44px;height:44px;border-radius:50%;background:rgba(225,29,72,0.18);color:#FB7185;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;">
              ${IC.volOn}
            </div>
            <div style="font-size:16px;font-weight:700;margin-bottom:4px;">من فضلك شيل الصامت وفعل رنين القفل</div>
            <div style="font-size:12px;color:#9CA3AF;margin-bottom:14px;">
              اضغط الزر بالأسفل لتفعيل الرنين الصوتي وتنبيه شاشة القفل للطلب <span class="mono">#${esc(ord.id)}</span> حتى لو قفلت شاشة الجوال!
            </div>
            <button class="clip-btn primary" data-action="dismiss-unmute">حسناً · تفعيل التنبيه الآن</button>
          </div>
        </div>
      ` : ''}
    `;
  }

  // =========================================================================
  // TAB RENDERERS (Tabs 1, 2, 3, 4)
  // =========================================================================
  function renderTabLab(ord) {
    const counts = {
      received: state.orders.filter(o => o.status === 'received').length,
      prep: state.orders.filter(o => o.status === 'prep').length,
      ready: state.orders.filter(o => o.status === 'ready').length,
      done: state.orders.filter(o => o.status === 'done').length
    };
    const filteredOrders = state.queueFilter === 'all'
      ? state.orders
      : state.orders.filter(o => o.status === state.queueFilter);

    return `
      <!-- Mobile Single-Screen Role Switcher (Prevents 2500px vertical scroll & bezel-in-bezel!) -->
      <div class="mobile-role-bar">
        <button class="m-role-btn ${state.mobileRole === 'pos' ? 'active' : ''}" data-action="set-mrole" data-val="pos">1. الكاشير</button>
        <button class="m-role-btn ${state.mobileRole === 'kiosk' ? 'active' : ''}" data-action="set-mrole" data-val="kiosk">2. كاونتر QR</button>
        <button class="m-role-btn ${state.mobileRole === 'phone' ? 'active' : ''}" data-action="set-mrole" data-val="phone">3. جوال العميل</button>
      </div>

      <div class="tri-stage" data-mrole="${esc(state.mobileRole)}">
        <!-- COLUMN 1: CASHIER & POS QUEUE -->
        <div class="studio-card col-pos">
          <div class="card-head">
            <div class="card-head-title">شاشة الكاشير وإدارة الطلبات</div>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="status-chip">${IC.bolt} Foodics متصل</span>
              <button class="btn-ghost" style="padding:4px 8px;font-size:11.5px;" data-action="open-modal" data-val="receipt" title="طباعة إيصال QR حراري">
                ${IC.print} إيصال QR
              </button>
            </div>
          </div>

          <div class="pos-body">
            <div class="pos-kpi-row">
              <div class="mini-kpi">
                <div class="mk-lbl">مستلم</div>
                <div class="mk-val mono" style="color:var(--indigo);">${counts.received}</div>
              </div>
              <div class="mini-kpi">
                <div class="mk-lbl">قيد التجهيز</div>
                <div class="mk-val mono" style="color:var(--amber);">${counts.prep}</div>
              </div>
              <div class="mini-kpi">
                <div class="mk-lbl">جاهز للاستلام</div>
                <div class="mk-val mono" style="color:var(--emerald);">${counts.ready}</div>
              </div>
              <div class="mini-kpi">
                <div class="mk-lbl">مكتمل</div>
                <div class="mk-val mono">${counts.done}</div>
              </div>
            </div>

            <!-- 1-Second Manual Bill Keypad + Foodics Webhook Trigger -->
            <div class="quick-issue-box">
              <div class="qi-top">
                <span>إنشاء طلب جديد (${esc(state.tenant.branch)})</span>
                <span style="font-size:11px;color:var(--muted);">يدوي أو تلقائي من POS</span>
              </div>
              <div class="qi-row">
                <div class="bill-num-input-wrap" title="أدخل رقم الفاتورة">
                  <span class="bill-hash">#</span>
                  <input class="bill-num-input mono" data-bind="customBillInput" value="${esc(state.customBillInput)}" maxlength="5" inputmode="numeric"/>
                </div>
                <button class="btn-issue-primary" data-action="create-manual">${IC.plus} إصدار QR فوري</button>
                <button class="btn-issue-foodics" data-action="create-foodics">${IC.bolt} طلب Foodics</button>
              </div>
              <div class="item-tags-row">
                ${state.tenant.itemsPool.map((it, idx) => `
                  <button class="item-tag ${state.selectedItemIdx === idx ? 'active' : ''}" data-action="pick-item" data-val="${idx}">
                    ${esc(it.split('·')[0].trim())}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="q-filter-bar">
              <div class="qf-pills">
                <button class="qf-btn ${state.queueFilter === 'all' ? 'active' : ''}" data-action="q-filter" data-val="all">الكل (${state.orders.length})</button>
                <button class="qf-btn ${state.queueFilter === 'received' ? 'active' : ''}" data-action="q-filter" data-val="received">مستلم</button>
                <button class="qf-btn ${state.queueFilter === 'prep' ? 'active' : ''}" data-action="q-filter" data-val="prep">تجهيز</button>
                <button class="qf-btn ${state.queueFilter === 'ready' ? 'active' : ''}" data-action="q-filter" data-val="ready">جاهز</button>
                <button class="qf-btn ${state.queueFilter === 'done' ? 'active' : ''}" data-action="q-filter" data-val="done">مكتمل</button>
              </div>
            </div>

            <div class="orders-list" id="ordersScrollBox">
              ${filteredOrders.map(o => `
                <div class="order-card ${o.id === state.focusedId ? 'focused' : ''}" data-action="focus-order" data-val="${esc(o.id)}">
                  <div class="oc-top">
                    <div style="display:flex;align-items:center;gap:7px;">
                      <span class="oc-id mono">#${esc(o.id)}</span>
                      <span class="src-pill">${esc(o.source)}</span>
                    </div>
                    <span class="st-pill ${esc(o.status)}">${statusAr(o.status)}</span>
                  </div>
                  <div class="oc-items">${esc(o.items)}</div>
                  <div class="oc-MetaRow">
                    <span>الوقت: <strong class="mono" data-elapsed-id="${esc(o.id)}">${fmtTime(o.elapsed)}</strong></span>
                    <span>QR موقّع · بدون بيانات شخصية</span>
                  </div>
                  <div class="oc-actions">
                    ${o.status === 'received' ? `
                      <button class="btn-oc" data-action="advance-order" data-val="${esc(o.id)}" data-next="prep">بدء التجهيز</button>
                      <button class="btn-oc call-ready" data-action="advance-order" data-val="${esc(o.id)}" data-next="ready">${IC.bell} نداء: جاهز للاستلام</button>
                    ` : o.status === 'prep' ? `
                      <button class="btn-oc call-ready" data-action="advance-order" data-val="${esc(o.id)}" data-next="ready">${IC.bell} نداء العميل: جاهز للاستلام</button>
                    ` : o.status === 'ready' ? `
                      <button class="btn-oc call-ready" data-action="ring-again" data-val="${esc(o.id)}">${IC.bell} إعادة رنين</button>
                      <button class="btn-oc complete" data-action="advance-order" data-val="${esc(o.id)}" data-next="done">${IC.check} تم الاستلام</button>
                    ` : `
                      <button class="btn-oc" data-action="reopen-order" data-val="${esc(o.id)}">إعادة فتح الطلب للتجربة</button>
                    `}
                    <button class="btn-oc icon-only" data-action="print-order" data-val="${esc(o.id)}" title="طباعة فاتورة QR">${IC.print}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- COLUMN 2: CUSTOMER-FACING COUNTER TABLET (SCANNABLE REAL DUAL-QR) -->
        <div class="studio-card col-kiosk">
          <div class="card-head">
            <div class="card-head-title">شاشة الكاونتر المقابلة للعميل (امسح بكاميرا جوالك!)</div>
            <button class="btn-ghost" style="padding:4px 9px;font-size:11.5px;" data-action="open-customer-tab">
              ${IC.ext} فتح جوال العميل بتبويب مستقل
            </button>
          </div>

          <div class="kiosk-stage">
            <div class="ipad-frame">
              <div class="ipad-screen">
                <div class="kiosk-hero-bar">
                  <div class="kiosk-brand-row">
                    ${renderAvatarHtml(38)}
                    <div>
                      <div class="kiosk-store-name">${esc(state.tenant.name)}</div>
                      <div class="kiosk-branch-name">${esc(state.tenant.branch)}</div>
                    </div>
                  </div>
                  <span class="st-pill ${esc(ord.status)}">${statusAr(ord.status)}</span>
                </div>

                <div class="kiosk-main">
                  <div class="kiosk-prompt">امسح الرمز بكاميرا جوالك الحقيقية لمتابعة طلبك واستقبال جرس النداء فوراً</div>

                  <div class="dual-qr-grid">
                    <!-- iPhone App Clip + Live Activity QR -->
                    <div class="qr-box ios">
                      <span class="qr-os-pill">${IC.apple} iPhone</span>
                      <div class="qr-canvas-holder">
                        <canvas class="qr-canvas" id="qrCanvasIos"></canvas>
                      </div>
                      <div class="qr-sub-caption">App Clip + شاشة القفل</div>
                      <button class="btn-sim-scan" data-action="sim-scan" data-val="ios">${IC.qr} محاكاة مسح iPhone</button>
                    </div>

                    <!-- Center Order Number Coaster Ring (Exact Video 2 #511) -->
                    <div class="kiosk-center-orb">
                      <span class="orb-lbl">رقم الطلب</span>
                      <span class="orb-num mono">#${esc(ord.id)}</span>
                      <span style="font-size:9.5px;color:var(--brand);font-weight:700;">يمرر تلقائياً</span>
                    </div>

                    <!-- Android Instant Web + Web Push QR -->
                    <div class="qr-box">
                      <span class="qr-os-pill android">${IC.android} Android</span>
                      <div class="qr-canvas-holder">
                        <canvas class="qr-canvas" id="qrCanvasAndroid"></canvas>
                      </div>
                      <div class="qr-sub-caption">متابعة فورية + تنبيه صوتي</div>
                      <button class="btn-sim-scan android" data-action="sim-scan" data-val="android">${IC.qr} محاكاة مسح Android</button>
                    </div>
                  </div>

                  <div class="kiosk-tips-row">
                    <div class="kiosk-tip">${IC.bell} يرن ويهتز فور الجاهزية</div>
                    <div class="kiosk-tip">${IC.bolt} بدون تحميل تطبيق أو تسجيل</div>
                    <div class="kiosk-tip">${IC.volOn} أوقف الصامت لسماع الجرس</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="chime-selector-bar">
              <span class="chime-lbl">${IC.volOn} نغمة جرس النداء:</span>
              <div class="chime-btns">
                <button class="chime-btn ${state.chimeStyle === 'pager' ? 'active' : ''}" data-action="set-chime" data-val="pager">رنين البيجر</button>
                <button class="chime-btn ${state.chimeStyle === 'luxury' ? 'active' : ''}" data-action="set-chime" data-val="luxury">النغمة الفاخرة</button>
                <button class="chime-btn ${state.chimeStyle === 'soft' ? 'active' : ''}" data-action="set-chime" data-val="soft">نبضة هادئة</button>
              </div>
            </div>
          </div>
        </div>

        <!-- COLUMN 3: CUSTOMER PHONE PREVIEW -->
        <div class="studio-card col-phone">
          <div class="card-head">
            <div class="card-head-title">جوال العميل · طلب <span class="mono">#${esc(ord.id)}</span></div>
            <span class="status-chip" style="background:var(--brand-soft);color:var(--brand);">تحديث لحظي</span>
          </div>

          <div class="phone-stage">
            <div class="phone-subtabs">
              <button class="p-subtab ${state.phoneMode === 'lock' ? 'active' : ''}" data-action="phone-mode" data-val="lock">شاشة القفل</button>
              <button class="p-subtab ${state.phoneMode === 'clip' ? 'active' : ''}" data-action="phone-mode" data-val="clip">بطاقة البيجر</button>
              <button class="p-subtab ${state.phoneMode === 'game' ? 'active' : ''}" data-action="phone-mode" data-val="game">لعبة الانتظار</button>
              <button class="p-subtab ${state.phoneMode === 'review' ? 'active' : ''}" data-action="phone-mode" data-val="review">فلتر التقييم</button>
            </div>

            <div class="iphone-bezel ${state.ringingNow ? 'ringing' : ''}">
              <div class="iphone-screen ${state.phoneMode === 'lock' ? 'lock-bg' : ''}" ${state.phoneMode === 'lock' ? `style="background-image:url('${CAFE_URI || HERO_URI}');"` : ''}>
                <div class="ios-statusbar ${state.phoneMode === 'lock' ? '' : 'dark-ink'}">
                  <span class="mono">09:41</span>
                  ${ord.status === 'done' ? `
                    <div class="dyn-island">
                      <span style="color:#9CA3AF;">مكتمل</span>
                      <span class="mono">#${esc(ord.id)}</span>
                    </div>
                  ` : `
                    <div class="dyn-island ${ord.status === 'ready' ? 'expanded' : ''}">
                      <span style="color:${ord.status === 'ready' ? '#34D399' : '#FBBF24'};">
                        ${ord.status === 'ready' ? 'جاهز للاستلام!' : 'قيد المتابعة'}
                      </span>
                      <span class="mono">#${esc(ord.id)}</span>
                    </div>
                  `}
                  <span style="display:inline-flex;align-items:center;gap:4px;">${IC.wifi}${IC.batt}</span>
                </div>

                <div class="phone-scroll-area" id="phoneScrollBox">
                  ${renderCustomerExperienceInner(ord)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTabTenant() {
    const completedCount = 128 + state.orders.filter(o => o.status === 'done').length;
    const avgSec = 192; // 03:12
    const slaSec = (state.tenant.slaMin || 5) * 60;
    const withinSla = avgSec <= slaSec;
    const unresolvedCount = state.privateFeedback.filter(f => !f.resolved).length;

    return `
      <div class="dash-kpi-grid">
        <div class="kpi-card">
          <div class="k-lbl"><span>إجمالي الطلبات المخدومة اليوم</span>${IC.check}</div>
          <div class="k-val mono">${completedCount}</div>
          <div class="k-sub">نسبة استلام من أول نداء: 98.4%</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>متوسط زمن تجهيز الطلب</span>${IC.bolt}</div>
          <div class="k-val mono">03:12 د</div>
          <div class="k-sub" style="color:${withinSla ? 'var(--emerald)' : 'var(--amber)'};">
            ${withinSla ? `ضمن مستهدف الـ SLA (${state.tenant.slaMin} دقائق)` : `تجاوز مستهدف الـ SLA (${state.tenant.slaMin} دقائق)`}
          </div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>تقييمات وُجّهت لخرائط جوجل</span>${IC.mapPin}</div>
          <div class="k-val mono">+${state.googleMapsCount}</div>
          <div class="k-sub">متوسط التقييم العام: ${esc(state.tenant.mapsRating)} ★</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>ملاحظات خاصة تم احتواؤها داخلياً</span>${IC.bell}</div>
          <div class="k-val mono">${state.privateFeedback.length}</div>
          <div class="k-sub" style="color:${unresolvedCount ? 'var(--danger)' : 'var(--emerald)'};">
            ${unresolvedCount ? `${unresolvedCount} بانتظار المعالجة` : 'تمت معالجة جميع الملاحظات'}
          </div>
        </div>
      </div>

      <div class="dash-2col">
        <!-- White-Label Customizer + Real Logo Upload -->
        <div class="studio-card">
          <div class="card-head">
            <div class="card-head-title">تخصيص هوية المطعم وشاشة العميل (White-Label)</div>
            <span class="status-chip">ينعكس فورياً على الكاونتر والجوال</span>
          </div>
          <div class="panel-pad" style="display:flex;flex-direction:column;gap:12px;">
            <div class="form-grid">
              <div>
                <label class="field-lbl">اسم المطعم / العلامة التجارية</label>
                <input class="field-inp" data-bind="tenantName" value="${esc(state.tenant.name)}"/>
              </div>
              <div>
                <label class="field-lbl">اسم الفرع النشط</label>
                <input class="field-inp" data-bind="tenantBranch" value="${esc(state.tenant.branch)}"/>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <label class="field-lbl">شعار المنشأة (يظهر في الكاونتر والبيجر)</label>
                <div style="display:flex;align-items:center;gap:10px;">
                  ${renderAvatarHtml(42)}
                  <label class="btn-ghost" style="cursor:pointer;">
                    رفع شعار مخصص (PNG/JPG)
                    <input type="file" id="logoFileInput" accept="image/*" style="display:none;"/>
                  </label>
                  ${state.tenant.logoDataUri ? `<button class="btn-ghost" data-action="clear-logo">استعادة الحرف</button>` : ''}
                </div>
              </div>

              <div>
                <label class="field-lbl">لون الهوية الأساسي</label>
                <div style="display:flex;gap:7px;">
                  ${['#E11D48', '#0284C7', '#D97706', '#059669', '#7C3AED', '#111827'].map(hex => `
                    <button data-action="pick-color" data-val="${hex}" style="width:28px;height:28px;border-radius:50%;border:${state.tenant.color === hex ? '3px solid var(--ink)' : '1px solid var(--line-strong)'};background:${hex};cursor:pointer;"></button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RTL-Safe Hourly Wait Time & Throughput SVG Chart -->
        <div class="studio-card">
          <div class="card-head">
            <div class="card-head-title">مؤشر سرعة التسليم وأوقات الذروة اليومية</div>
            <span class="src-pill mono">SLA: ${state.tenant.slaMin}:00m</span>
          </div>
          <div class="panel-pad">
            <svg viewBox="0 0 460 155" width="100%" height="155" direction="ltr" style="display:block;overflow:visible;">
              <line x1="36" y1="32" x2="440" y2="32" stroke="#EF4444" stroke-dasharray="4 4" stroke-width="1.2"/>
              <text x="438" y="25" text-anchor="end" fill="#EF4444" font-size="10.5" font-family="IBM Plex Sans Arabic, sans-serif">سقف الـ SLA (${state.tenant.slaMin} د)</text>
              <polyline fill="none" stroke="${esc(state.tenant.color)}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
                points="45,112 115,96 185,68 255,48 325,78 395,62 435,74"/>
              ${[[45,112,'10am'],[115,96,'12pm'],[185,68,'2pm'],[255,48,'6pm'],[325,78,'8pm'],[395,62,'10pm'],[435,74,'11pm']].map(([cx,cy,lbl]) => `
                <circle cx="${cx}" cy="${cy}" r="4.5" fill="${esc(state.tenant.color)}" stroke="var(--surface)" stroke-width="2"/>
                <text x="${cx}" y="142" text-anchor="middle" fill="var(--muted)" font-size="10.5" font-family="JetBrains Mono, monospace">${lbl}</text>
              `).join('')}
            </svg>
          </div>
        </div>
      </div>

      <div class="dash-2col">
        <!-- Branches & Staff Management -->
        <div class="studio-card">
          <div class="card-head">
            <div class="card-head-title">إدارة الفروع وصلاحيات الموظفين (RBAC)</div>
            <div style="display:flex;gap:6px;">
              <button class="btn-ghost" style="padding:4px 9px;font-size:11.5px;" data-action="open-modal" data-val="addBranch">${IC.plus} فرع جديد</button>
              <button class="btn-ghost" style="padding:4px 9px;font-size:11.5px;" data-action="open-modal" data-val="addStaff">${IC.plus} موظف</button>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr><th>الفرع</th><th>ربط الكاشير</th><th>التجهيز</th><th>الحالة</th></tr>
              </thead>
              <tbody>
                ${state.branches.map(b => `
                  <tr>
                    <td style="font-weight:700;">${esc(b.name)}</td>
                    <td>${esc(b.pos)}</td>
                    <td>${esc(b.printers)}</td>
                    <td><span class="st-pill ready">نشط</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="padding:10px 14px;border-top:1px solid var(--line);font-size:12px;color:var(--muted);">
            <strong>الموظفون المصرح لهم:</strong> ${state.staff.map(s => `${esc(s.name)} (${esc(s.role)})`).join(' · ')}
          </div>
        </div>

        <!-- Private Intercepted Feedback Inbox -->
        <div class="studio-card">
          <div class="card-head">
            <div class="card-head-title">صندوق الملاحظات الداخلية المحتجزة (حماية سمعة المقهى)</div>
            <span class="src-pill">لا تُنشر في Google Maps</span>
          </div>
          <div class="panel-pad" style="display:flex;flex-direction:column;gap:8px;">
            ${state.privateFeedback.map(fb => `
              <div style="border:1px solid var(--line);background:var(--surface-2);border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;gap:10px;align-items:center;">
                <div>
                  <div style="font-size:12px;font-weight:700;">طلب <span class="mono">#${esc(fb.orderId)}</span> · ${esc(fb.branch)} <span style="color:var(--muted);font-weight:500;">(${esc(fb.time)})</span></div>
                  <div style="font-size:12.5px;color:var(--ink-2);margin-top:3px;">${esc(fb.text)}</div>
                </div>
                ${fb.resolved
                  ? `<span class="st-pill ready">تمت المعالجة</span>`
                  : `<button class="btn-ghost" data-action="resolve-fb" data-val="${esc(fb.id)}">تحديد كمعالج</button>`}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderTabAdmin() {
    const planPrice = (plan) => state.billingCycle === 'annual' ? (plan.yearlyKwd || Math.round(plan.monthlyKwd * 10)) : plan.monthlyKwd;
    const planUnit = state.billingCycle === 'annual' ? 'د.ك / سنوياً' : 'د.ك / شهرياً';

    // Exact sum of visible active tenants (zero phantom offset!)
    const totalRevenueKwd = state.tenantsList.reduce((acc, t) => {
      const pl = state.plans.find(p => p.id === t.planId) || state.plans[0];
      return acc + (t.status === 'active' ? planPrice(pl) : 0);
    }, 0);
    const totalBranches = state.tenantsList.reduce((acc, t) => acc + (Number(t.branches) || 1), 0);

    return `
      <div class="dash-kpi-grid">
        <div class="kpi-card">
          <div class="k-lbl"><span>المطاعم والمقاهي المشتركة</span></div>
          <div class="k-val mono">${state.tenantsList.length} منشآت</div>
          <div class="k-sub">إجمالي الفروع المربوطة: ${totalBranches} فرعاً</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>إيراد الاشتراكات النشطة (${state.billingCycle === 'annual' ? 'سنوي' : 'شهري'})</span></div>
          <div class="k-val mono">${totalRevenueKwd} KWD</div>
          <div class="k-sub">تحصيل تلقائي عبر KNET + Apple Pay</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>معدل وصول إشعارات Apple APNs</span></div>
          <div class="k-val mono">99.94%</div>
          <div class="k-sub">متوسط زمن الوصول: 118ms عبر HTTP/2</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>بوابة الدفع الخليجية</span></div>
          <div class="k-val" style="font-size:19px;">KNET + Tap</div>
          <div class="k-sub"><button class="btn-ghost" style="padding:3px 9px;font-size:11px;" data-action="open-modal" data-val="knetPay">معاينة صفحة دفع KNET</button></div>
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
        <div style="font-size:14px;font-weight:700;">إدارة الباقات والأسعار (قابلة للتعديل الفوري من المالك)</div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn-ghost ${state.billingCycle === 'monthly' ? 'active' : ''}" data-action="set-billing" data-val="monthly">اشتراك شهري</button>
          <button class="btn-ghost ${state.billingCycle === 'annual' ? 'active' : ''}" data-action="set-billing" data-val="annual">اشتراك سنوي (شهران مجاناً)</button>
        </div>
      </div>

      <div class="plans-grid-3">
        ${state.plans.map(p => `
          <div class="plan-card ${p.featured ? 'featured' : ''}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:14.5px;font-weight:700;">${esc(p.name)}</span>
                <span class="src-pill">${esc(p.branchesLimit)}</span>
              </div>
              <div style="margin:8px 0 6px;">
                <span class="mono" style="font-size:26px;font-weight:700;color:var(--brand);">${planPrice(p)}</span>
                <span style="font-size:12px;color:var(--muted);font-weight:600;"> ${planUnit}</span>
              </div>
              <div style="font-size:12px;color:var(--ink-2);line-height:1.5;">${esc(p.features)}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn-ghost" style="flex:1;justify-content:center;" data-action="edit-plan" data-val="${esc(p.id)}">تعديل السعر والمزايا</button>
              <button class="btn-tour" style="flex:1;justify-content:center;" data-action="test-knet-plan" data-val="${esc(p.id)}">تجربة دفع KNET</button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="studio-card">
        <div class="card-head">
          <div class="card-head-title">سجل المنشآت المشتركة وحالة الفوترة (Super Admin)</div>
          <button class="btn-tour" data-action="open-modal" data-val="addTenant">${IC.plus} إضافة مطعم / مقهى جديد</button>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr><th>المنشأة</th><th>الفروع</th><th>الباقة</th><th>قيمة الاشتراك</th><th>بوابة الدفع</th><th>الحالة</th></tr>
            </thead>
            <tbody>
              ${state.tenantsList.map(t => {
                const pl = state.plans.find(p => p.id === t.planId) || state.plans[0];
                return `
                  <tr>
                    <td style="font-weight:700;">${esc(t.name)}</td>
                    <td class="mono">${t.branches}</td>
                    <td>${esc(pl.name)}</td>
                    <td class="mono">${planPrice(pl)} KWD</td>
                    <td>${esc(t.gateway)}</td>
                    <td><span class="st-pill ready">مفعّل</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTabArch() {
    const bp = BLUEPRINTS[state.archKey] || BLUEPRINTS.apns;
    return `
      <div class="dash-kpi-grid">
        <div class="kpi-card">
          <div class="k-lbl"><span>تطبيق شاشة القفل (iOS 16.2+)</span></div>
          <div class="k-val" style="font-size:18px;">SwiftUI App Clip</div>
          <div class="k-sub">حزمة خفيفة (&lt;10MB) بدون متجر</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>محرك الإشعارات اللحظي</span></div>
          <div class="k-val" style="font-size:18px;">ActivityKit + APNs</div>
          <div class="k-sub">موقّع بمفتاح (.p8) على حسابك الشخصي</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>الخادم وقواعد البيانات</span></div>
          <div class="k-val" style="font-size:18px;">Next.js + NestJS</div>
          <div class="k-sub">PostgreSQL RLS + Redis + WebSockets</div>
        </div>
        <div class="kpi-card">
          <div class="k-lbl"><span>الأمان والخصوصية</span></div>
          <div class="k-val" style="font-size:18px;">HMAC Short-Lived</div>
          <div class="k-sub">صفر بيانات شخصية للعميل داخل الـ QR</div>
        </div>
      </div>

      <div class="studio-card">
        <div class="card-head" style="flex-wrap:wrap;">
          <div class="card-head-title">المواصفات الهندسية وبروتوكولات الربط المعتمدة</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn-ghost ${state.archKey === 'apns' ? 'active' : ''}" data-action="set-arch" data-val="apns">1. Apple APNs (.p8)</button>
            <button class="btn-ghost ${state.archKey === 'aasa' ? 'active' : ''}" data-action="set-arch" data-val="aasa">2. Associated Domains</button>
            <button class="btn-ghost ${state.archKey === 'foodics' ? 'active' : ''}" data-action="set-arch" data-val="foodics">3. Foodics Webhooks</button>
            <button class="btn-ghost ${state.archKey === 'multitenant' ? 'active' : ''}" data-action="set-arch" data-val="multitenant">4. عزل المطاعم + KNET</button>
          </div>
        </div>
        <div class="panel-pad" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:14.5px;font-weight:700;color:var(--ink);">${esc(bp.title)}</div>
          <div style="font-size:13px;color:var(--ink-2);">${esc(bp.desc)}</div>
          <pre class="code-blueprint mono">${esc(bp.code)}</pre>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // INTERACTIVE MODALS (Thermal Receipt QR, Add Branch/Staff/Tenant, KNET, Google Maps)
  // =========================================================================
  function renderModal(ord) {
    if (!state.modal) return '';

    if (state.modal === 'receipt') {
      const rOrd = state.orders.find(o => o.id === state.modalData.orderId) || ord;
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span style="font-size:15px;font-weight:700;">معاينة طباعة فاتورة الكاشير الحرارية (80mm)</span>
              <button class="btn-ghost" data-action="close-modal">إغلاق</button>
            </div>
            <div class="thermal-paper">
              <div style="font-size:15px;font-weight:700;">${esc(state.tenant.name)}</div>
              <div style="font-size:11.5px;color:#4B5563;margin-bottom:8px;">${esc(state.tenant.branch)}</div>
              <div style="border-top:1px dashed #9CA3AF;border-bottom:1px dashed #9CA3AF;padding:6px 0;margin-bottom:8px;">
                <div style="font-size:11px;color:#6B7280;">رقم الطلب</div>
                <div class="mono" style="font-size:24px;font-weight:700;">#${esc(rOrd.id)}</div>
              </div>
              <div style="font-size:11.5px;margin-bottom:8px;">${esc(rOrd.items)}</div>
              <canvas id="qrCanvasReceipt" style="width:148px;height:148px;display:block;margin:0 auto 6px;image-rendering:pixelated;"></canvas>
              <div style="font-size:11px;font-weight:700;">امسح الرمز بكاميرا جوالك ليصلك تنبيه الجاهزية</div>
              <div style="font-size:10px;color:#6B7280;margin-top:4px;">Powered by BALDOUR Cloud</div>
            </div>
            <div style="display:flex;gap:8px;margin-top:14px;">
              <button class="btn-tour" style="flex:1;justify-content:center;" data-action="confirm-print">${IC.print} إرسال لطابعة الفواتير الحرارية</button>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'addBranch') {
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="font-size:15px;font-weight:700;margin-bottom:12px;">إضافة فرع جديد للمطعم</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label class="field-lbl">اسم الفرع والمدينة</label>
                <input class="field-inp" data-modal-bind="name" value="${esc(state.modalData.name || 'فرع الياسمين #3 - الرياض')}"/>
              </div>
              <div>
                <label class="field-lbl">طريقة ربط الكاشير</label>
                <input class="field-inp" data-modal-bind="pos" value="${esc(state.modalData.pos || 'Foodics OAuth2 Webhook')}"/>
              </div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn-tour" style="flex:1;justify-content:center;" data-action="save-branch">حفظ وتفعيل الفرع</button>
                <button class="btn-ghost" data-action="close-modal">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'addStaff') {
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="font-size:15px;font-weight:700;margin-bottom:12px;">إضافة مستخدم / موظف كاشير</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label class="field-lbl">اسم الموظف</label>
                <input class="field-inp" data-modal-bind="name" value="${esc(state.modalData.name || 'فهد العنزي')}"/>
              </div>
              <div>
                <label class="field-lbl">الصلاحية (RBAC)</label>
                <input class="field-inp" data-modal-bind="role" value="${esc(state.modalData.role || 'مشرف فرع (Branch Manager)')}"/>
              </div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn-tour" style="flex:1;justify-content:center;" data-action="save-staff">إضافة الموظف</button>
                <button class="btn-ghost" data-action="close-modal">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'addTenant') {
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="font-size:15px;font-weight:700;margin-bottom:12px;">تفعيل مطعم / مقهى جديد على المنصة</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label class="field-lbl">اسم العلامة التجارية</label>
                <input class="field-inp" data-modal-bind="name" value="${esc(state.modalData.name || 'مقهى أوفر دوز · Overdose')}"/>
              </div>
              <div class="form-grid">
                <div>
                  <label class="field-lbl">عدد الفروع</label>
                  <input class="field-inp mono" data-modal-bind="branches" value="${esc(state.modalData.branches || '2')}"/>
                </div>
                <div>
                  <label class="field-lbl">الباقة</label>
                  <select class="field-inp" data-modal-bind="planId">
                    ${state.plans.map(p => `<option value="${esc(p.id)}" ${p.id === (state.modalData.planId || 'pro') ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn-tour" style="flex:1;justify-content:center;" data-action="save-tenant">إنشاء الحساب وتوليد النطاق</button>
                <button class="btn-ghost" data-action="close-modal">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'editPlan') {
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="font-size:15px;font-weight:700;margin-bottom:12px;">تعديل الباقة: ${esc(state.modalData.name)}</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label class="field-lbl">السعر الشهري بالدينار الكويتي (KWD)</label>
                <input class="field-inp mono" data-modal-bind="monthlyKwd" value="${esc(state.modalData.monthlyKwd)}"/>
              </div>
              <div>
                <label class="field-lbl">وصف المزايا</label>
                <input class="field-inp" data-modal-bind="features" value="${esc(state.modalData.features)}"/>
              </div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn-tour" style="flex:1;justify-content:center;" data-action="save-plan">حفظ التعديلات</button>
                <button class="btn-ghost" data-action="close-modal">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'knetPay') {
      const pl = state.plans.find(p => p.id === (state.modalData.planId || 'pro')) || state.plans[1];
      const amount = state.billingCycle === 'annual' ? (pl.yearlyKwd || Math.round(pl.monthlyKwd * 10)) : pl.monthlyKwd;
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-size:15px;font-weight:700;">بوابة الدفع الإلكتروني · KNET الكويت</span>
              <span class="st-pill received mono">${amount}.000 KWD</span>
            </div>
            <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;font-size:12.5px;">
              <div><strong>الجهة المستفيدة:</strong> BALDOUR Cloud SaaS Platform</div>
              <div><strong>الباقة المختارة:</strong> ${esc(pl.name)} (${state.billingCycle === 'annual' ? 'سنوي' : 'شهري'})</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:9px;">
              <div>
                <label class="field-lbl">اختر البنك الكويتي (KNET Bank)</label>
                <select class="field-inp" data-modal-bind="bank">
                  <option>بنك الكويت الوطني (NBK)</option>
                  <option>بيت التمويل الكويتي (KFH)</option>
                  <option>بنك بوبيان (Boubyan Bank)</option>
                  <option>بنك الخليج (Gulf Bank)</option>
                </select>
              </div>
              <div class="form-grid">
                <div>
                  <label class="field-lbl">رقم البطاقة (تجريبي)</label>
                  <input class="field-inp mono" value="4180 •••• •••• 9012" readonly/>
                </div>
                <div>
                  <label class="field-lbl">الرقم السري PIN</label>
                  <input class="field-inp mono" value="••••" readonly/>
                </div>
              </div>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn-tour" style="flex:1;justify-content:center;" data-action="confirm-knet">${IC.check} تأكيد سداد ${amount}.000 د.ك وتفعيل الاشتراك</button>
                <button class="btn-ghost" data-action="close-modal">إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (state.modal === 'gmapsSheet') {
      return `
        <div class="modal-backdrop" data-action="close-backdrop">
          <div class="modal-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-size:15px;font-weight:700;">Google Maps · بطاقة تقييم المنشأة</span>
              <button class="btn-ghost" data-action="close-modal">إغلاق</button>
            </div>
            <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:14px;padding:13px;margin-bottom:12px;">
              <div style="font-size:15px;font-weight:700;">${esc(state.tenant.name)}</div>
              <div style="font-size:12px;color:#D97706;font-weight:700;margin:2px 0;">★★★★★ ${esc(state.tenant.mapsRating)} · مقهى مختص</div>
              <div style="font-size:12px;color:var(--muted);">${esc(state.tenant.branch)}</div>
              <div style="margin-top:10px;padding:9px;background:var(--surface);border:1px dashed var(--emerald);border-radius:9px;font-size:12px;">
                <div style="color:var(--emerald);font-weight:700;margin-bottom:3px;">تم نسخ تقييمك للحافظة · جاهز للصق بنقرة واحدة:</div>
                <div>"${esc(state.reviewText)}"</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <a href="${esc(state.tenant.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn-tour" style="flex:1;justify-content:center;text-decoration:none;">
                ${IC.ext} فتح في تطبيق Google Maps الفعلي
              </a>
              <button class="btn-ghost" data-action="close-modal">تم</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  // =========================================================================
  // MAIN RENDER FUNCTION (Scroll-Preserving, Zero Timer Calls!)
  // =========================================================================
  function render() {
    syncHostVariables();

    const prevOrdersScroll = (shell.querySelector('#ordersScrollBox') || {}).scrollTop || 0;
    const prevPhoneScroll = (shell.querySelector('#phoneScrollBox') || {}).scrollTop || 0;
    const prevNavScroll = (shell.querySelector('.nav-tabs') || {}).scrollLeft || 0;

    const ord = getFocusedOrder();
    const unresolvedCount = state.privateFeedback.filter(f => !f.resolved).length;

    // Mode A: Full-Screen Native Mobile Customer View (`?c=1` from QR Scan!)
    if (state.customerOnly) {
      shell.innerHTML = `
        <div class="customer-standalone">
          <div style="padding:10px 14px;background:#FFFFFF;border-bottom:1px solid #E5E4DF;display:flex;align-items:center;justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:8px;">
              ${renderAvatarHtml(30)}
              <span style="font-weight:700;font-size:13.5px;">${esc(state.tenant.shortName)} · طلب <span class="mono">#${esc(ord.id)}</span></span>
            </div>
            <div style="display:flex;gap:5px;">
              <button class="btn-ghost" style="padding:4px 8px;font-size:11px;color:#111827;background:#F3F4F6;border-color:#E5E7EB;" data-action="phone-mode" data-val="${state.phoneMode === 'lock' ? 'clip' : 'lock'}">
                ${state.phoneMode === 'lock' ? 'بطاقة البيجر' : 'شاشة القفل'}
              </button>
              <button class="btn-ghost" style="padding:4px 8px;font-size:11px;color:#111827;background:#F3F4F6;border-color:#E5E7EB;" data-action="exit-customer-only">
                لوحة الكاشير ↗
              </button>
            </div>
          </div>

          <div class="${state.phoneMode === 'lock' ? 'iphone-screen lock-bg' : ''}" style="flex:1;display:flex;flex-direction:column;border-radius:0;max-height:none;${state.phoneMode === 'lock' ? `background-image:url('${CAFE_URI || HERO_URI}');` : ''}">
            ${renderCustomerExperienceInner(ord)}
          </div>
        </div>
        ${renderModal(ord)}
      `;
      bindPourButton();
      return;
    }

    // Mode B & C: Full BALDOUR SaaS Platform Studio
    shell.innerHTML = `
      <header class="topbar">
        <a class="brand-cluster" href="/" aria-label="العودة لموقع بالدور" style="text-decoration:none;color:inherit;">
          <div class="brand-logo" aria-hidden="true" style="background:#000A25;border:1px solid #1B3650;box-shadow:0 0 24px rgba(110,250,154,0.12);display:flex;align-items:center;justify-content:center;gap:3px;">
            <span style="display:flex;flex-direction:column;gap:2px;align-items:center;">
              <span style="width:7px;height:7px;border-radius:50%;background:#6EFA9A;box-shadow:0 0 7px #6EFA9A;"></span>
              <span style="width:6px;height:6px;border-radius:50%;background:#11B7AD;"></span>
              <span style="width:5px;height:5px;border-radius:50%;background:#0A5557;"></span>
            </span>
            <span style="width:1.5px;height:23px;background:#D9F8F3;border-radius:2px;"></span>
          </div>
          <div class="brand-titles">
            <div class="t-main">
              <span>منصة بالدور السحابية · BALDOUR</span>
              <span class="live-pair-pill ${state.livePaired ? 'paired' : ''}">
                <span class="pulse-dot"></span>
                <span>${state.livePaired ? 'متصل بجوال حقيقي الآن' : 'جاهز للمسح الفوري'}</span>
              </span>
            </div>
            <div class="t-sub">نظام متابعة الطلبات وإشعار العملاء عبر QR + Apple Live Activities للمطاعم والمقاهي</div>
          </div>
        </a>

        <nav class="nav-tabs">
          <button class="nav-tab ${state.tab === 'lab' ? 'active' : ''}" data-action="tab" data-val="lab">1. المختبر الحي</button>
          <button class="nav-tab ${state.tab === 'tenant' ? 'active' : ''}" data-action="tab" data-val="tenant">
            <span>2. لوحة المطعم</span>
            ${unresolvedCount ? `<span class="badge-count">${unresolvedCount}</span>` : ''}
          </button>
          <button class="nav-tab ${state.tab === 'admin' ? 'active' : ''}" data-action="tab" data-val="admin">3. لوحة المالك · KNET</button>
          <button class="nav-tab ${state.tab === 'arch' ? 'active' : ''}" data-action="tab" data-val="arch">4. المعمارية · Apple .p8</button>
        </nav>

        <div class="top-actions">
          <button class="btn-tour" data-action="toggle-autopilot">
            ${state.autopilot ? `${IC.stop} إيقاف الجولة` : `${IC.play} جولة تفاعلية`}
          </button>
          <button class="btn-ghost ${state.soundEnabled ? 'active' : ''}" data-action="toggle-sound" title="تبديل الصوت">
            ${state.soundEnabled ? IC.volOn : IC.volMute}
          </button>
          <button class="btn-ghost" data-action="toggle-theme" title="تبديل المظهر النهاري والليلي">
            ${state.theme === 'light' ? `${IC.moon} ليلي` : `${IC.sun} نهاري`}
          </button>
        </div>
      </header>

      <div class="subbar">
        <div class="preset-group">
          <span class="preset-lbl">المطعم النشط:</span>
          ${Object.values(PRESETS).map(p => `
            <button class="preset-chip ${state.presetKey === p.key ? 'active' : ''}" data-action="preset" data-val="${esc(p.key)}">
              <span class="swatch-dot" style="background:${esc(p.color)};"></span>
              <span>${esc(p.shortName)}</span>
            </button>
          `).join('')}
        </div>

        <div class="flow-steps">
          <span class="flow-pill ${ord.status === 'received' ? 'lit' : ''}">1. استلام الطلب</span>
          <span>←</span>
          <span class="flow-pill ${ord.status === 'prep' ? 'lit' : ''}">2. قيد التجهيز</span>
          <span>←</span>
          <span class="flow-pill ${ord.status === 'ready' ? 'lit' : ''}">3. إشعار الجاهزية (Live Activity)</span>
          <span>←</span>
          <span class="flow-pill ${ord.status === 'done' ? 'lit' : ''}">4. التسليم والتقييم</span>
        </div>
      </div>

      ${state.storyText ? `
        <div class="story-banner">
          <span>${esc(state.storyText)}</span>
          <button class="btn-ghost" style="padding:3px 9px;font-size:11.5px;" data-action="toggle-autopilot">إنهاء العرض التلقائي</button>
        </div>
      ` : ''}

      <main class="workspace">
        ${state.tab === 'lab' ? renderTabLab(ord)
          : state.tab === 'tenant' ? renderTabTenant()
          : state.tab === 'admin' ? renderTabAdmin()
          : renderTabArch()}
      </main>

      ${renderModal(ord)}
    `;

    // Restore scroll positions cleanly
    const nextOrdersBox = shell.querySelector('#ordersScrollBox');
    if (nextOrdersBox && prevOrdersScroll) nextOrdersBox.scrollTop = prevOrdersScroll;
    const nextPhoneBox = shell.querySelector('#phoneScrollBox');
    if (nextPhoneBox && prevPhoneScroll) nextPhoneBox.scrollTop = prevPhoneScroll;
    const nextNavBox = shell.querySelector('.nav-tabs');
    if (nextNavBox && prevNavScroll !== 0) nextNavBox.scrollLeft = prevNavScroll;

    // Paint real scannable ISO/IEC 18004 QR canvases
    if (state.tab === 'lab') {
      drawRealQR(shell.querySelector('#qrCanvasIos'), buildQrUrl(ord.id, 'ios'), '#111827');
      drawRealQR(shell.querySelector('#qrCanvasAndroid'), buildQrUrl(ord.id, 'android'), '#111827');
    }
    if (state.modal === 'receipt') {
      const rOrd = state.orders.find(o => o.id === state.modalData.orderId) || ord;
      drawRealQR(shell.querySelector('#qrCanvasReceipt'), buildQrUrl(rOrd.id, 'ios'), '#111827');
    }

    bindPourButton();
    bindLogoUpload();
  }

  function bindPourButton() {
    const pourBtn = shell.querySelector('#btnHoldPour');
    if (!pourBtn) return;
    pourBtn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      startPouring();
    });
    const endFn = () => { if (state.gamePouring) finishPourAttempt(); };
    pourBtn.addEventListener('pointerup', endFn);
    pourBtn.addEventListener('pointerleave', endFn);
    pourBtn.addEventListener('pointercancel', endFn);
  }

  function bindLogoUpload() {
    const fileInp = shell.querySelector('#logoFileInput');
    if (!fileInp) return;
    fileInp.addEventListener('change', () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.tenant.logoDataUri = String(reader.result || '');
        pushRoomSync();
        showToast('تم تحديث شعار المنشأة على الكاونتر وبطاقة البيجر!');
        render();
      };
      reader.readAsDataURL(f);
    });
  }

  // =========================================================================
  // AUTOPILOT GUIDED TOUR (Cleanly cancellable on any manual click)
  // =========================================================================
  let tourTimers = [];
  function stopAutopilot() {
    tourTimers.forEach(t => clearTimeout(t));
    tourTimers = [];
    state.autopilot = false;
    state.storyText = '';
  }

  function startAutopilot() {
    stopAutopilot();
    unlockAudio();
    state.autopilot = true;
    state.tab = 'lab';
    state.mobileRole = 'pos';

    const demoId = String(Math.max(512, Number(state.customBillInput) || 512));
    state.customBillInput = String(Number(demoId) + 1);
    state.orders.unshift({
      id: demoId,
      items: state.tenant.itemsPool[0],
      status: 'received',
      source: 'Foodics POS',
      elapsed: 1
    });
    state.focusedId = demoId;
    state.storyText = `الخطوة 1/4: وصل الطلب #${demoId} من كاشير Foodics وتم توليد رمز QR فريد فوراً.`;
    playChime('scan');
    pushRoomSync();
    render();

    tourTimers.push(setTimeout(() => {
      state.mobileRole = 'phone';
      state.phoneMode = 'clip';
      state.showUnmuteModal = false;
      const o = state.orders.find(x => x.id === demoId);
      if (o) o.status = 'prep';
      state.storyText = `الخطوة 2/4: مسح العميل الرمز بكاميرا الآيفون · فتحت بطاقة البيجر وبدأ تحديث شاشة القفل.`;
      pushRoomSync();
      render();
    }, 2600));

    tourTimers.push(setTimeout(() => {
      state.phoneMode = 'lock';
      const o = state.orders.find(x => x.id === demoId);
      if (o) o.status = 'ready';
      state.ringingNow = true;
      state.storyText = `الخطوة 3/4: ضغط الكاشير «جاهز للاستلام» · رن جوال العميل وتحدثت شاشة القفل + Dynamic Island!`;
      playChime('ready');
      pushRoomSync();
      render();
      tourTimers.push(setTimeout(() => { state.ringingNow = false; render(); }, 1400));
    }, 5400));

    tourTimers.push(setTimeout(() => {
      const o = state.orders.find(x => x.id === demoId);
      if (o) o.status = 'done';
      state.phoneMode = 'review';
      state.reviewVote = 'good';
      state.storyText = `الخطوة 4/4: بعد الاستلام أُغلق إشعار القفل آلياً وفتح فلتر التقييم الذكي لرفع تقييم المقهى على خرائط جوجل.`;
      pushRoomSync();
      render();
    }, 8600));

    tourTimers.push(setTimeout(() => {
      stopAutopilot();
      render();
    }, 12200));
  }

  // =========================================================================
  // LIVE INPUT SYNC (Zero Re-Renders While Typing!)
  // =========================================================================
  shell.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    const bind = t.getAttribute('data-bind');
    if (bind === 'customBillInput') state.customBillInput = t.value.replace(/[^0-9]/g, '').slice(0, 5);
    else if (bind === 'reviewText') state.reviewText = t.value;
    else if (bind === 'trackOtherVal') state.trackOtherVal = t.value.replace(/[^0-9]/g, '').slice(0, 5);
    else if (bind === 'tenantName') {
      state.tenant.name = t.value;
      state.tenant.shortName = t.value.split('·')[0].trim() || t.value;
      pushRoomSync();
    } else if (bind === 'tenantBranch') {
      state.tenant.branch = t.value;
      pushRoomSync();
    }

    const mBind = t.getAttribute('data-modal-bind');
    if (mBind) state.modalData[mBind] = t.value;
  });

  // =========================================================================
  // DELEGATED CLICK HANDLER
  // =========================================================================
  shell.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.getAttribute('data-action');
    const val = el.getAttribute('data-val');

    unlockAudio();

    if (state.autopilot && act !== 'toggle-autopilot') {
      stopAutopilot();
    }

    if (act === 'close-backdrop') {
      if (e.target === el) { state.modal = null; render(); }
      return;
    }
    if (act === 'close-modal') {
      state.modal = null;
      render();
      return;
    }
    if (act === 'toggle-autopilot') {
      if (state.autopilot) { stopAutopilot(); render(); }
      else startAutopilot();
      return;
    }
    if (act === 'toggle-theme') {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      render();
      return;
    }
    if (act === 'toggle-sound') {
      state.soundEnabled = !state.soundEnabled;
      if (state.soundEnabled) playChime('scan');
      render();
      return;
    }
    if (act === 'tab') {
      state.tab = val;
      render();
      return;
    }
    if (act === 'set-mrole') {
      state.mobileRole = val;
      render();
      return;
    }
    if (act === 'exit-customer-only') {
      state.customerOnly = false;
      state.mobileRole = 'pos';
      render();
      return;
    }
    if (act === 'open-customer-tab') {
      const ord = getFocusedOrder();
      window.open(buildQrUrl(ord.id, 'ios'), '_blank', 'noopener');
      return;
    }
    if (act === 'preset') {
      const p = PRESETS[val];
      if (p) {
        state.presetKey = p.key;
        state.tenant = { ...p, logoDataUri: '', foodicsConnected: true };
        state.selectedItemIdx = 0;
        state.orders[0].items = p.itemsPool[0];
        pushRoomSync();
        render();
      }
      return;
    }
    if (act === 'pick-item') {
      state.selectedItemIdx = Number(val) || 0;
      render();
      return;
    }
    if (act === 'q-filter') {
      state.queueFilter = val;
      render();
      return;
    }
    if (act === 'set-chime') {
      state.chimeStyle = val;
      playChime('ready');
      render();
      return;
    }
    if (act === 'phone-mode') {
      state.phoneMode = val;
      state.reviewResult = '';
      render();
      return;
    }
    if (act === 'dismiss-unmute') {
      state.showUnmuteModal = false;
      unlockAudio(true);
      state.lockAlertArmed = true;
      playChime('scan');
      render();
      return;
    }
    if (act === 'sim-scan') {
      state.phoneMode = val === 'android' ? 'android' : 'clip';
      state.showUnmuteModal = true;
      state.mobileRole = 'phone';
      const ord = getFocusedOrder();
      if (ord && ord.status === 'received') ord.status = 'prep';
      playChime('scan');
      pushRoomSync();
      showToast(`تم ربط الطلب #${ord.id} بجوال العميل فوراً بدون تسجيل!`);
      render();
      return;
    }
    if (act === 'create-manual' || act === 'create-foodics') {
      const isFdx = act === 'create-foodics';
      let newId = (state.customBillInput || '').trim();
      if (!newId || state.orders.some(o => o.id === newId)) {
        const maxNum = state.orders.reduce((m, o) => Math.max(m, Number(o.id) || 500), 511);
        newId = String(maxNum + 1);
      }
      const demoReceiptUrl = `${API_ORIGIN}/receipt/demo-${encodeURIComponent(newId)}?restaurant=${encodeURIComponent(state.tenant.shortName)}&branch=${encodeURIComponent(state.tenant.branch)}`;
      if (isFdx) {
        fetch('/api/webhooks/foodics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'ui_' + Date.now() },
          body: JSON.stringify({ event: 'order.created', order: { id: 'fd_ui_' + Date.now(), reference: String(newId), status: 1, receipt_url: demoReceiptUrl }, simulate: true })
        }).catch(() => {});
      }
      state.customBillInput = String((Number(newId) || 512) + 1);
      const itemTxt = state.tenant.itemsPool[state.selectedItemIdx % state.tenant.itemsPool.length];
      state.orders.unshift({
        id: newId,
        items: itemTxt,
        status: 'received',
        source: isFdx ? 'Foodics POS' : 'كاشير الفرع',
        receiptUrl: demoReceiptUrl,
        elapsed: 1
      });
      state.focusedId = newId;
      state.queueFilter = 'all';
      state.phoneMode = 'clip';
      playChime('scan');
      pushRoomSync();
      showToast(`تم إنشاء الطلب #${newId} وتوليد رمز QR الفريد على الكاونتر!`, 'mrole-phone', 'معاينة جوال العميل');
      render();
      return;
    }
    if (act === 'focus-order') {
      if (e.target.closest('button')) return;
      state.focusedId = val;
      pushRoomSync();
      render();
      return;
    }
    if (act === 'advance-order') {
      e.stopPropagation();
      const nextSt = el.getAttribute('data-next');
      const target = state.orders.find(o => o.id === val);
      if (!target) return;
      state.focusedId = target.id;
      target.status = nextSt;
      let isReadyTrigger = false;
      if (nextSt === 'ready') {
        isReadyTrigger = true;
        target.ringCount = (target.ringCount || 0) + 1;
        state.ringingNow = true;
        if (state.phoneMode === 'game') state.phoneMode = 'lock';
        playChime('ready');
        showToast(`تم إرسال نداء الجاهزية للطلب #${target.id} (رن جوال العميل حتى والشاشة مقفلة!)`, 'mrole-phone', 'شاهد جوال العميل');
        setTimeout(() => { state.ringingNow = false; render(); }, 1500);
      } else if (nextSt === 'done') {
        state.phoneMode = 'review';
        state.reviewResult = '';
        showToast(`تم تسليم الطلب #${target.id} وإغلاق Live Activity وفتح فلتر التقييم!`);
      }
      pushRoomSync(isReadyTrigger);
      render();
      return;
    }
    if (act === 'ring-again') {
      e.stopPropagation();
      const target = state.orders.find(o => o.id === val);
      if (target) target.ringCount = (target.ringCount || 0) + 1;
      state.focusedId = val;
      state.ringingNow = true;
      playChime('ready');
      pushRoomSync(true);
      showToast(`تمت إعادة إرسال رنين التنبيه للطلب #${val} (يرن جوال العميل فوراً)!`, 'mrole-phone', 'شاهد جوال العميل');
      render();
      setTimeout(() => { state.ringingNow = false; render(); }, 1400);
      return;
    }
    if (act === 'reopen-order') {
      e.stopPropagation();
      const target = state.orders.find(o => o.id === val);
      if (target) {
        target.status = 'prep';
        state.focusedId = target.id;
        state.phoneMode = 'lock';
        pushRoomSync();
        render();
      }
      return;
    }
    if (act === 'print-order') {
      e.stopPropagation();
      state.focusedId = val;
      state.modal = 'receipt';
      state.modalData = { orderId: val };
      render();
      return;
    }
    if (act === 'confirm-print') {
      state.modal = null;
      showToast('تم إرسال الفاتورة الحرارية مع رمز QR لطابعة الكاشير (80mm ESC/POS)!');
      render();
      return;
    }
    if (act === 'customer-picked') {
      const ord = getFocusedOrder();
      if (ord) ord.status = 'done';
      state.phoneMode = 'review';
      state.reviewResult = '';
      sendCustomerEvent('picked');
      render();
      return;
    }
    if (act === 'customer-cancel') {
      const ord = getFocusedOrder();
      if (ord) ord.status = 'done';
      sendCustomerEvent('cancel');
      showToast(`تم إلغاء متابعة الطلب #${ord ? ord.id : ''}`);
      render();
      return;
    }
    if (act === 'toggle-track-other') {
      state.showTrackOtherInput = !state.showTrackOtherInput;
      render();
      return;
    }
    if (act === 'apply-track-other') {
      const num = (state.trackOtherVal || '').trim();
      if (num) {
        let found = state.orders.find(o => o.id === num);
        if (!found) {
          found = { id: num, items: state.tenant.itemsPool[0], status: 'prep', source: 'كاشير الفرع', elapsed: 12 };
          state.orders.unshift(found);
        }
        state.focusedId = found.id;
        state.showTrackOtherInput = false;
        state.trackOtherVal = '';
        showToast(`تم الانتقال لمتابعة الطلب #${found.id}`);
        render();
      }
      return;
    }
    if (act === 'vote-review') {
      state.reviewVote = val;
      state.reviewResult = '';
      if (val === 'bad' && state.reviewText.includes('ممتازة')) {
        state.reviewText = 'تأخر تجهيز الطلب قليلاً، أتمنى تسريع الخدمة وقت الذروة.';
      } else if (val === 'good' && state.reviewText.includes('تأخر')) {
        state.reviewText = 'القهوة ممتازة والخدمة سريعة جداً، أعجبتني فكرة جرس النداء الذكي على الجوال!';
      }
      render();
      return;
    }
    if (act === 'submit-review') {
      const ord = getFocusedOrder();
      if (state.reviewVote === 'good') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(state.reviewText).catch(() => {});
        }
        state.reviewResult = 'maps_copied';
        state.googleMapsCount += 1;
        state.modal = 'gmapsSheet';
        sendCustomerEvent('review', { vote: 'good', text: state.reviewText });
      } else {
        state.reviewResult = 'private_saved';
        if (!state.customerOnly) {
          state.privateFeedback.unshift({
            id: 'fb-' + Date.now(),
            orderId: ord ? ord.id : '511',
            branch: state.tenant.branch,
            text: state.reviewText || 'ملاحظة خاصة من العميل',
            time: 'الآن',
            resolved: false
          });
        }
        sendCustomerEvent('review', { vote: 'bad', text: state.reviewText });
        showToast('تم حفظ ملاحظة العميل سرياً في لوحة المطعم دون نشرها على خرائط جوجل!');
      }
      render();
      return;
    }
    if (act === 'pick-color') {
      state.tenant.color = val;
      pushRoomSync();
      render();
      return;
    }
    if (act === 'clear-logo') {
      state.tenant.logoDataUri = '';
      pushRoomSync();
      render();
      return;
    }
    if (act === 'resolve-fb') {
      const item = state.privateFeedback.find(f => f.id === val);
      if (item) item.resolved = true;
      render();
      return;
    }
    if (act === 'open-modal') {
      state.modal = val;
      if (val === 'receipt') state.modalData = { orderId: state.focusedId };
      else if (val === 'addBranch') state.modalData = { name: 'فرع الياسمين #3 - الرياض', pos: 'Foodics OAuth2 Webhook' };
      else if (val === 'addStaff') state.modalData = { name: 'فهد العنزي', role: 'مشرف فرع (Branch Manager)' };
      else if (val === 'addTenant') state.modalData = { name: 'مقهى أوفر دوز · Overdose', branches: '2', planId: 'pro' };
      else if (val === 'knetPay') state.modalData = { planId: 'pro', bank: 'بنك الكويت الوطني (NBK)' };
      render();
      return;
    }
    if (act === 'save-branch') {
      state.branches.push({
        id: 'b-' + Date.now(),
        name: state.modalData.name || 'فرع جديد',
        pos: state.modalData.pos || 'كاشير سريع',
        printers: 'تابلت كاونتر + طابعة 80mm',
        active: true
      });
      state.modal = null;
      showToast('تم تفعيل الفرع الجديد بنجاح!');
      render();
      return;
    }
    if (act === 'save-staff') {
      state.staff.push({
        id: 'u-' + Date.now(),
        name: state.modalData.name || 'موظف جديد',
        role: state.modalData.role || 'كاشير',
        branch: state.tenant.branch
      });
      state.modal = null;
      showToast('تمت إضافة الموظف وتعيين صلاحياته بنجاح!');
      render();
      return;
    }
    if (act === 'set-billing') {
      state.billingCycle = val;
      render();
      return;
    }
    if (act === 'edit-plan') {
      const pl = state.plans.find(p => p.id === val);
      if (pl) {
        state.modal = 'editPlan';
        state.modalData = { id: pl.id, name: pl.name, monthlyKwd: String(pl.monthlyKwd), features: pl.features };
        render();
      }
      return;
    }
    if (act === 'save-plan') {
      const pl = state.plans.find(p => p.id === state.modalData.id);
      if (pl) {
        pl.monthlyKwd = Math.max(1, Number(state.modalData.monthlyKwd) || pl.monthlyKwd);
        pl.features = state.modalData.features || pl.features;
      }
      state.modal = null;
      showToast('تم تحديث أسعار ومزايا الباقة بنجاح!');
      render();
      return;
    }
    if (act === 'test-knet-plan') {
      state.modal = 'knetPay';
      state.modalData = { planId: val, bank: 'بنك الكويت الوطني (NBK)' };
      render();
      return;
    }
    if (act === 'confirm-knet') {
      state.modal = null;
      showToast('تمت عملية السداد عبر KNET بنجاح وتفعيل اشتراك المنشأة آلياً!');
      render();
      return;
    }
    if (act === 'save-tenant') {
      state.tenantsList.unshift({
        id: 't-' + Date.now(),
        name: state.modalData.name || 'منشأة جديدة',
        branches: Math.max(1, Number(state.modalData.branches) || 1),
        planId: state.modalData.planId || 'pro',
        gateway: 'KNET · Tap',
        status: 'active'
      });
      state.modal = null;
      showToast('تم إنشاء حساب المنشأة وتفعيل العزل السحابي بنجاح!');
      render();
      return;
    }
    if (act === 'set-arch') {
      state.archKey = val;
      render();
      return;
    }
  });

  // =========================================================================
  // SURGICAL 1-SECOND ELAPSED TIMER (Touches ONLY Text Nodes — ZERO DOM Wipe!)
  // =========================================================================
  setInterval(() => {
    state.orders.forEach(o => {
      if (o.status === 'received' || o.status === 'prep') {
        o.elapsed += 1;
      }
    });
    const nodes = shell.querySelectorAll('[data-elapsed-id]');
    nodes.forEach(node => {
      const oid = node.getAttribute('data-elapsed-id');
      const ord = state.orders.find(x => x.id === oid);
      if (ord) node.textContent = fmtTime(ord.elapsed);
    });
  }, 1000);

  render();
};
