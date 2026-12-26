'use client';

// Path: app/report/page.js  (is waqt sirf yehi ek file chahiye)
// Link ka format: /report?bin=BIN-014   (QR code mein yehi link hoga)
//
// Flow: Camera permission -> photo capture -> time khud lagta hai -> location permission -> location khud capture
//       -> user dropdown se apna area chunta hai -> submit
// Report ke baad: user email de sakta hai taake apni report track kar sake.
// Map: OpenStreetMap (Leaflet). GPS exact na ho to map par tap karke exact jagah set ho sakti hai.
// Design: home page ki tarah girte hue patte (background) + dono side par scan/report karte logon ki animation.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';


const USE_BACKEND = true;

// ---------- LOCATION SETTINGS ----------
// 'gps'        -> phone ka GPS (photo ke baad browser permission maangta hai)
// 'dummy'      -> sirf testing: hamesha campus ka center (asli jagah nahi)
// 'university' -> aapki university ki API se location aayegi (UNIVERSITY_LOCATION_API)
const LOCATION_MODE = 'gps';

// University of Gujrat, Hafiz Hayat Campus (map ka center)
const CAMPUS = { lat: 32.6415, lng: 74.1654 };
const CAMPUS_RADIUS_M = 450; // boundary na mile to itne meter ka circle dikhega

// Dummy location = campus ka center (sirf 'dummy' mode mein)
const DUMMY_LOCATION = { lat: CAMPUS.lat, lng: CAMPUS.lng, acc: 10, label: 'UoG campus' };

// University ki API ka address. API ka jawab: { "lat": 32.64, "lng": 74.16, "accuracy": 10 }
const UNIVERSITY_LOCATION_API = '/api/location';

// GPS settings
const GPS_REFINE_MS = 20000; // pehli reading ke baad itni der behtar reading ka intezar
const GPS_GOOD_ACC_M = 15; // itni accuracy mil jaye to foran ruk jao
const GPS_HARD_STOP_MS = 45000; // is se zyada intezar nahi
const GPS_WARN_ACC_M = 150; // is se zyada meter ho to "exact nahi" warning dikhao

// ---------- CAMPUS KE AREAS (dropdown ki list) ----------
// Apne campus ke asli naam ke mutabiq badal lein: naam add karein, badlein ya hata dein.
// Dropdown mein yehi order dikhega.
const CAMPUS_AREAS = [
  // Academic blocks
  'Al-Farabi Block',
  'Al-Jazari Block',
  'Arfa Karim Block',
  'Jabir Ibn Hayyan Block',
  'Omar Al Khyaam Block',
  'Al Khwarzmi Block',
  'Ibn-e-sina Block',
  'Medical Block',
  'Administration Block',
  'Auditorium',
  'Mall Road',
  'Quaid-e-Azam Library',
  // Library, food, worship
  'Allama Iqbal Hall',
  'P-Cafe',
  'M-Cafe',
  'Main-Cafe',
  'Mosque',
  'Bank',
  'Mart',
  'Healthcare',
  'Hotel and Restraunt Management Institute',
  'SSC',
  'Business Incubation Center',
  'Faculty Residences',
  // Sports, hostels, others
  'Sports Ground',
  'Boys Hostel',
  'Girls Hostel',
  'Parking',
  'Main Gate',
  'Bus Stop',
  'Shrine of Hafiz Hayat',
  'Other',
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------- FOOTER (home page jaisa) ----------
// Explore ke links '/#...' hain taake report page se home ke sections khulen
const FOOTER_EXPLORE = [
  { label: 'Home', href: '/' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'Who It Serves', href: '/#roles' },
];
const FOOTER_ACCESS = [
  { label: 'Staff Login', href: '/login' },
  { label: 'Admin Registration', href: '/register' },
  { label: 'Report Waste', href: '/report' },
  { label: 'Track a Report', href: '/track' },
];
const FOOTER_TECH = ['Next.js', 'Supabase', 'Cloudinary', 'OpenStreetMap', 'Python & scikit-learn'];

// ---------- GIRTE HUE PATTE (home page jaisa) ----------
// Math.random nahi: server aur client par hamesha same values aati hain
const LEAVES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 47) % 100,
  size: 16 + ((i * 7) % 22),
  duration: 12 + ((i * 5) % 10),
  delay: -((i * 3) % 18),
  drift: (i % 2 === 0 ? 1 : -1) * (30 + ((i * 13) % 70)),
  tone: i % 3,
}));

// ---------- SIDE ANIMATIONS ----------
// Left: ek student bin ka QR code scan kar rahi hai
function ScanArt() {
  return (
    <svg className="eco-art" viewBox="0 0 260 320" role="img" aria-label="A student scanning the QR code on a bin with her phone">
      <circle cx="130" cy="160" r="120" fill="#dff0e3" />
      <circle cx="130" cy="160" r="120" fill="none" stroke="#7bb58a" strokeWidth="2" strokeDasharray="6 8" opacity="0.6" />
      <ellipse cx="130" cy="288" rx="105" ry="10" fill="#0a4228" opacity="0.15" />

      {/* bin */}
      <path d="M160 130 L238 130 L230 280 Q229 286 223 286 L175 286 Q169 286 168 280 Z" fill="#2f7d4f" />
      <rect x="154" y="118" width="90" height="14" rx="6" fill="#0a4228" />
      <text x="199" y="262" textAnchor="middle" fontSize="28" fill="#fff">♻</text>

      {/* QR plate */}
      <rect x="171" y="150" width="56" height="56" rx="6" fill="#fff" />
      <g fill="#0b2418">
        <rect x="178" y="157" width="14" height="14" /><rect x="206" y="157" width="14" height="14" />
        <rect x="178" y="185" width="14" height="14" />
        <rect x="197" y="176" width="6" height="6" /><rect x="206" y="187" width="6" height="6" />
        <rect x="214" y="195" width="6" height="6" /><rect x="197" y="196" width="6" height="6" />
      </g>
      <g fill="#fff">
        <rect x="182" y="161" width="6" height="6" /><rect x="210" y="161" width="6" height="6" /><rect x="182" y="189" width="6" height="6" />
      </g>
      {/* scan line */}
      <rect className="eco-scanline" x="171" y="150" width="56" height="3" rx="1.5" fill="#3f9a63" />
      {/* corner brackets */}
      <g stroke="#0a4228" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M166 162 V146 H182" /><path d="M232 146 H216 M232 146 V162" />
        <path d="M166 194 V210 H182" /><path d="M232 210 H216 M232 210 V194" />
      </g>

      {/* beam from phone */}
      <polygon className="eco-beam" points="104,170 168,148 168,208" fill="#3f9a63" />

      {/* person */}
      <rect x="52" y="216" width="15" height="62" rx="7" fill="#28483a" />
      <rect x="72" y="216" width="15" height="62" rx="7" fill="#28483a" />
      <ellipse cx="57" cy="281" rx="13" ry="6" fill="#0b2418" />
      <ellipse cx="83" cy="281" rx="13" ry="6" fill="#0b2418" />
      <path d="M40 150 Q40 138 54 138 L86 138 Q100 138 100 150 L102 222 L38 222 Z" fill="#0a4228" />
      <path d="M54 138 L70 156 L86 138Z" fill="#faf7ee" />
      <path d="M90 152 L112 168" stroke="#0a4228" strokeWidth="15" strokeLinecap="round" />
      <path d="M46 154 L38 204" stroke="#0a4228" strokeWidth="15" strokeLinecap="round" />
      <circle cx="37" cy="210" r="8" fill="#f2c9a0" />
      {/* phone */}
      <g transform="rotate(-18 114 168)">
        <rect x="106" y="148" width="22" height="38" rx="5" fill="#0b2418" />
        <rect x="109" y="152" width="16" height="28" rx="3" fill="#b7e33a" opacity="0.85" />
      </g>
      <circle cx="113" cy="171" r="8" fill="#f2c9a0" />
      <rect x="62" y="122" width="15" height="18" rx="6" fill="#f2c9a0" />
      <circle cx="70" cy="106" r="24" fill="#f2c9a0" />
      <path d="M45 104 Q46 78 72 80 Q96 80 95 104 Q85 90 70 92 Q54 92 45 104Z" fill="#2b1a10" />
      <circle cx="62" cy="108" r="2.4" fill="#0b2418" />
      <circle cx="80" cy="108" r="2.4" fill="#0b2418" />
      <path d="M63 117 Q71 123 79 117" stroke="#0b2418" strokeWidth="2" fill="none" strokeLinecap="round" />

      <g className="eco-sparkle" fill="#3f9a63">
        <path d="M30 70 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z" />
        <path d="M228 84 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3Z" />
      </g>
    </svg>
  );
}

// Right: ek student kachre ki photo le kar report kar rahi hai
function SnapArt() {
  return (
    <svg className="eco-art" viewBox="0 0 260 320" role="img" aria-label="A student taking a photo of waste to report it">
      <circle cx="130" cy="160" r="120" fill="#e3ead3" />
      <circle cx="130" cy="160" r="120" fill="none" stroke="#7bb58a" strokeWidth="2" strokeDasharray="6 8" opacity="0.6" />
      <ellipse cx="130" cy="288" rx="105" ry="10" fill="#0a4228" opacity="0.15" />

      {/* waste pile */}
      <g>
        <path d="M30 284 Q36 258 60 262 Q82 252 96 272 Q112 270 112 284Z" fill="#6b5a3a" />
        <rect x="50" y="262" width="18" height="12" rx="3" fill="#c98b3d" transform="rotate(-14 59 268)" />
        <circle cx="90" cy="276" r="7" fill="#7bb58a" />
        <rect x="70" y="274" width="14" height="9" rx="3" fill="#faf7ee" transform="rotate(10 77 278)" />
      </g>

      {/* camera frame on waste */}
      <g stroke="#0a4228" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M22 262 V246 H38" /><path d="M120 246 H104 M120 246 V262" />
      </g>
      <circle className="eco-flash" cx="71" cy="238" r="26" fill="#fff6b0" />

      {/* location pin */}
      <g className="eco-pin">
        <path d="M71 196 s14 -12 14 -23 a14 14 0 0 0 -28 0 c0 11 14 23 14 23z" fill="#b3261e" />
        <circle cx="71" cy="173" r="5" fill="#fff" />
      </g>

      {/* person */}
      <rect x="150" y="214" width="15" height="64" rx="7" fill="#28483a" />
      <rect x="170" y="214" width="15" height="64" rx="7" fill="#28483a" />
      <ellipse cx="155" cy="281" rx="13" ry="6" fill="#0b2418" />
      <ellipse cx="181" cy="281" rx="13" ry="6" fill="#0b2418" />
      <path d="M138 148 Q138 136 152 136 L184 136 Q198 136 198 148 L200 220 L136 220 Z" fill="#7bb58a" />
      <path d="M152 136 L168 154 L184 136Z" fill="#faf7ee" />
      <circle cx="168" cy="190" r="8" fill="#0a4228" opacity="0.85" />
      <path d="M144 152 L112 192" stroke="#7bb58a" strokeWidth="15" strokeLinecap="round" />
      <path d="M190 154 L120 196" stroke="#7bb58a" strokeWidth="15" strokeLinecap="round" />
      <g transform="rotate(30 112 200)">
        <rect x="100" y="184" width="22" height="38" rx="5" fill="#0b2418" />
        <rect x="103" y="188" width="16" height="28" rx="3" fill="#b7e33a" opacity="0.85" />
      </g>
      <circle cx="116" cy="200" r="8" fill="#f2c9a0" />
      <rect x="160" y="120" width="15" height="18" rx="6" fill="#f2c9a0" />
      <circle cx="168" cy="104" r="24" fill="#f2c9a0" />
      <path d="M143 104 Q142 78 170 78 Q196 80 193 106 Q188 88 168 90 Q150 90 143 104Z" fill="#1b1b1b" />
      <path d="M143 100 Q132 130 146 160 Q150 130 150 104Z" fill="#1b1b1b" />
      <circle cx="160" cy="108" r="2.4" fill="#0b2418" />
      <circle cx="178" cy="108" r="2.4" fill="#0b2418" />
      <path d="M161 117 Q169 123 177 117" stroke="#0b2418" strokeWidth="2" fill="none" strokeLinecap="round" />

      <g className="eco-sparkle" fill="#3f9a63">
        <path d="M222 120 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z" />
        <path d="M24 120 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3Z" />
      </g>
    </svg>
  );
}

// ---------- LOCATION ----------
// GPS ko thori der dekhta hai aur sabse behtar (kam meter wali) reading rakhta hai.
// Pehli dafa chalne par browser khud permission popup dikhata hai.
function watchBestPosition(onUpdate) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('gps-unsupported'));
      return;
    }
    let best = null;
    let finished = false;
    let watchId = null;
    let settleTimer = null; // pehli reading ke baad behtar accuracy ka intezar
    let hardTimer = null; // kuch na mile (ya popup ignore ho) to aakhri hadd

    const finish = (err) => {
      if (finished) return;
      finished = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      clearTimeout(settleTimer);
      clearTimeout(hardTimer);
      if (best) resolve(best);
      else reject(err || new Error('gps-error'));
    };

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const r = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, source: 'gps' };
        if (!best || r.acc < best.acc) {
          best = r;
          if (onUpdate) onUpdate(best);
        }
        if (r.acc <= GPS_GOOD_ACC_M) {
          finish();
        } else if (!settleTimer) {
          settleTimer = setTimeout(() => finish(), GPS_REFINE_MS);
        }
      },
      (err) => finish(new Error(err.code === 1 ? 'gps-denied' : 'gps-error')),
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
    );

    hardTimer = setTimeout(() => finish(new Error('gps-error')), GPS_HARD_STOP_MS);
  });
}

// Location lene ka ek hi function: baqi page ko farq nahi padta location kahan se aayi
async function getCampusLocation(binId, onUpdate) {
  if (LOCATION_MODE === 'university') {
    const res = await fetch(`${UNIVERSITY_LOCATION_API}?bin=${encodeURIComponent(binId || '')}`);
    if (!res.ok) throw new Error('university-api');
    const d = await res.json();
    const lat = Number(d.lat);
    const lng = Number(d.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('university-api');
    return { lat, lng, acc: Number(d.accuracy ?? d.acc ?? 0), source: 'university' };
  }

  if (LOCATION_MODE === 'gps') {
    return watchBestPosition(onUpdate);
  }

  // dummy
  await wait(500);
  return { lat: DUMMY_LOCATION.lat, lng: DUMMY_LOCATION.lng, acc: DUMMY_LOCATION.acc, source: 'dummy' };
}

// Phone ki badi photo (5-10 MB) ko chhota kar deta hai taake upload tez ho
async function compressImage(file, maxSide = 1280, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process the photo.'))), 'image/jpeg', quality)
  );
}

function formatTime(d) {
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

// ---------- OPENSTREETMAP CAMPUS MAP ----------
// Leaflet browser mein hi load hota hai (SSR ka masla nahi)
// onPick: photo ke baad map par tap karke exact jagah set karne ke liye
function CampusMap({ position, onPick }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const markerRef = useRef(null);
  const accCircleRef = useRef(null);
  const onPickRef = useRef(onPick);
  const [ready, setReady] = useState(false);

  onPickRef.current = onPick;

  // Map banana (sirf ek baar)
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const mod = await import('leaflet');
      const L = mod.default || mod;
      if (cancelled || !elRef.current) return;
      leafletRef.current = L;

      const map = L.map(elRef.current).setView([CAMPUS.lat, CAMPUS.lng], 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      // Poore campus ki boundary: Nominatim se polygon, na mile to circle
      const fallbackCircle = () =>
        L.circle([CAMPUS.lat, CAMPUS.lng], { radius: CAMPUS_RADIUS_M, color: '#16a34a', weight: 2, fillOpacity: 0.1, interactive: false }).addTo(map);

      fetch('https://nominatim.openstreetmap.org/search?q=University+of+Gujrat+Hafiz+Hayat&format=json&polygon_geojson=1&limit=1')
        .then((r) => r.json())
        .then((data) => {
          if (cancelled || !mapRef.current) return;
          const geo = data && data[0] && data[0].geojson;
          if (geo && (geo.type === 'Polygon' || geo.type === 'MultiPolygon')) {
            const layer = L.geoJSON(geo, { style: { color: '#16a34a', weight: 2, fillOpacity: 0.1 }, interactive: false }).addTo(map);
            map.fitBounds(layer.getBounds());
          } else {
            fallbackCircle();
          }
        })
        .catch(() => {
          if (!cancelled && mapRef.current) fallbackCircle();
        });

      // Map par tap: exact jagah set karna
      map.on('click', (e) => {
        if (onPickRef.current) onPickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      });

      mapRef.current = map;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      accCircleRef.current = null;
      setReady(false);
    };
  }, []);

  // Marker aur accuracy circle ko position ke saath update karna
  const pLat = position ? position.lat : null;
  const pLng = position ? position.lng : null;
  const pAcc = position ? position.acc : 0;

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    if (pLat === null) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      if (accCircleRef.current) {
        map.removeLayer(accCircleRef.current);
        accCircleRef.current = null;
      }
      return;
    }

    const latlng = [pLat, pLng];

    if (markerRef.current) {
      markerRef.current.setLatLng(latlng);
    } else {
      const icon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
      });
      markerRef.current = L.marker(latlng, { icon, interactive: false }).addTo(map);
    }

    // GPS accuracy ka neela circle (jitna bada, utni kam accuracy)
    if (pAcc > 0) {
      if (accCircleRef.current) {
        accCircleRef.current.setLatLng(latlng);
        accCircleRef.current.setRadius(pAcc);
      } else {
        accCircleRef.current = L.circle(latlng, { radius: pAcc, color: '#2563eb', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(map);
      }
    } else if (accCircleRef.current) {
      map.removeLayer(accCircleRef.current);
      accCircleRef.current = null;
    }

    // Marker par zoom (kam az kam 18) taake exact jagah saaf dikhe
    map.setView(latlng, Math.max(map.getZoom(), 18));
  }, [ready, pLat, pLng, pAcc]);

  return <div ref={elRef} className="eco-map" />;
}

export default function ReportPage() {
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const locReq = useRef(0); // purani GPS reading naye (ya manual) location ko overwrite na kare
  const [binId, setBinId] = useState('');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [capturedAt, setCapturedAt] = useState(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [camError, setCamError] = useState('');
  const [geo, setGeo] = useState({ status: 'idle' }); // idle | loading | ok | denied | error
  const [area, setArea] = useState(''); // dropdown se chuna hua campus area
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  // Report track karne ke liye email (report submit hone ke baad)
  const [trackEmail, setTrackEmail] = useState('');
  const [trackState, setTrackState] = useState('idle'); // idle | sending | saved
  const [trackError, setTrackError] = useState('');

  // QR link se bin ka ID parhna
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('bin');
    if (id && /^[A-Za-z0-9_-]{1,40}$/.test(id)) setBinId(id);
  }, []);

  // Page chhodte waqt camera band kar do
  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Location khud capture hoti hai (photo ke baad, browser ki permission ke saath)
  async function requestLocation() {
    const id = ++locReq.current;
    setGeo({ status: 'loading' });
    try {
      const loc = await getCampusLocation(binId, (u) => {
        if (id !== locReq.current) return;
        setGeo({ status: 'ok', lat: u.lat, lng: u.lng, acc: u.acc, source: u.source, refining: true });
      });
      if (id !== locReq.current) return;
      setGeo({ status: 'ok', lat: loc.lat, lng: loc.lng, acc: loc.acc, source: loc.source, refining: false });
    } catch (err) {
      if (id !== locReq.current) return;
      setGeo({ status: err.message === 'gps-denied' ? 'denied' : 'error' });
    }
  }

  // Map par tap karke exact jagah khud set karna (GPS theek na ho to)
  function setManualLocation(pt) {
    locReq.current += 1; // chalti hui GPS reading ab is location ko overwrite nahi karegi
    setGeo({ status: 'ok', lat: pt.lat, lng: pt.lng, acc: 0, source: 'manual', refining: false });
  }

  // GPS ki accuracy kam ho to warning
  const weakGps = geo.status === 'ok' && !geo.refining && geo.source === 'gps' && geo.acc > GPS_WARN_ACC_M;

  // ---------- CAMERA ----------
  function stopCamera() {
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  // Step 1: camera kholta hai (browser camera ki permission maangta hai).
  // Na khul sake to phone ki camera app wala option deta hai.
  async function openCamera() {
    setCamError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // HTTPS na ho ya browser purana ho: seedha phone ki camera app/file picker kholo
      if (fileRef.current) fileRef.current.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, // peeche wala camera
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      if (err && err.name === 'NotAllowedError') {
        setCamError('Camera permission was denied. Allow camera in your browser settings, or use your phone camera app below.');
      } else if (err && err.name === 'NotFoundError') {
        setCamError('No camera was found on this device. You can choose a photo instead.');
      } else {
        setCamError('Could not open the camera. You can use your phone camera app below.');
      }
    }
  }

  // Photo mili: time khud lagta hai, phir foran location ki permission maangi jati hai
  function setNewPhoto(blob) {
    if (preview) URL.revokeObjectURL(preview);
    setError('');
    setPhoto(blob);
    setPreview(URL.createObjectURL(blob));
    setCapturedAt(new Date());
    requestLocation();
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopCamera();
        setNewPhoto(blob);
      },
      'image/jpeg',
      0.9
    );
  }

  // Fallback: phone ki camera app / gallery se photo
  function onPhoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a photo.');
      return;
    }
    setCamError('');
    setNewPhoto(file);
    e.target.value = '';
  }

  // Report tabhi submit hogi jab photo, time, location aur area mil jaye
  const missing = [];
  if (!photo) missing.push('photo');
  else {
    if (geo.status !== 'ok' || geo.refining) missing.push('location');
    if (!area) missing.push('area');
  }
  const canSubmit = Boolean(photo && capturedAt && geo.status === 'ok' && !geo.refining && area && !submitting);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setSubmitting(true);
    try {
      const blob = await compressImage(photo);
      const fd = new FormData();
      fd.append('photo', blob, 'report.jpg');
      fd.append('binId', binId);
      fd.append('note', note.trim());
      fd.append('clientTime', capturedAt.toISOString());
      fd.append('place', area);
      if (geo.status === 'ok') {
        fd.append('lat', String(geo.lat));
        fd.append('lng', String(geo.lng));
        fd.append('accuracy', String(Math.round(geo.acc)));
        fd.append('locationSource', geo.source || '');
      }
      let data;
      if (USE_BACKEND) {
        const res = await fetch('/api/reports', { method: 'POST', body: fd });
        if (!res.ok) {
          
          const j = await res.json().catch(() => ({}));
          console.error('Report API error:', res.status, j);
          throw new Error(j.error || `Could not send your report (error ${res.status}). Please try again.`);
        }
        data = await res.json();
      } else {
        // DEMO MODE: abhi backend nahi hai, is liye report sirf browser console mein dikhti hai
        await wait(800);
        data = { id: crypto.randomUUID(), serverTime: new Date().toISOString() };
        console.log('Demo report:', {
          id: data.id,
          binId,
          area,
          lat: geo.lat ?? null,
          lng: geo.lng ?? null,
          accuracy: geo.acc ?? null,
          locationSource: geo.source ?? null,
          time: data.serverTime,
          note: note.trim(),
          photoKB: Math.round(blob.size / 1024),
        });
      }
      setDone(data);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // Report submit hone ke baad: email se track karne ka option
  async function handleTrack(e) {
    e.preventDefault();
    if (trackState === 'sending' || !done) return;
    const email = trackEmail.trim();
    if (!EMAIL_RE.test(email)) {
      setTrackError('Please enter a valid email address.');
      return;
    }
    setTrackError('');
    setTrackState('sending');
    try {
      if (USE_BACKEND) {
        const res = await fetch('/api/reports/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reportId: done.id, email }),
        });
        if (!res.ok) {
          // Server ka asli error dikhao (aur console mein bhi likho)
          const j = await res.json().catch(() => ({}));
          console.error('Track API error:', res.status, j);
          throw new Error(j.error || `Could not save your email (error ${res.status}). Please try again.`);
        }
      } else {
        // DEMO MODE: backend nahi hai, is liye sirf console mein
        await wait(600);
        console.log('Demo track request:', { reportId: done.id, email });
      }
      setTrackState('saved');
    } catch (err) {
      setTrackError(err.message || 'Something went wrong. Please try again.');
      setTrackState('idle');
    }
  }

  function reset() {
    stopCamera();
    if (preview) URL.revokeObjectURL(preview);
    locReq.current += 1;
    setPhoto(null);
    setPreview('');
    setCapturedAt(null);
    setCamError('');
    setGeo({ status: 'idle' });
    setArea('');
    setNote('');
    setError('');
    setDone(null);
    setTrackEmail('');
    setTrackState('idle');
    setTrackError('');
  }

  // Map par marker: user ki location
  const mapPosition = geo.status === 'ok' ? { lat: geo.lat, lng: geo.lng, acc: geo.acc || 0 } : null;

  // Map tap: photo ke baad exact jagah set karna
  const onMapPick = capturedAt && !submitting ? setManualLocation : undefined;

  return (
    <div className="eco-root">
      {/* ---------- Girte hue patte (background) ---------- */}
      <div className="eco-leaves" aria-hidden="true">
        {LEAVES.map((l, i) => (
          <span
            key={i}
            className={`eco-leaf eco-tone${l.tone}`}
            style={{
              '--left': `${l.left}%`,
              '--size': `${l.size}px`,
              '--dur': `${l.duration}s`,
              '--delay': `${l.delay}s`,
              '--drift': `${l.drift}px`,
            }}
          />
        ))}
      </div>

      {/* ---------- Top header: logo + title ---------- */}
      <header className="eco-header">
        <img className="eco-logo" src="/logo.png" width="52" height="52" alt="EcoSustain Campus logo" />
        <div className="eco-brand">
          <span className="eco-brand-top">AI-Driven</span>
          <span className="eco-brand-name">EcoSustain Campus</span>
        </div>
        <Link href="/" className="eco-home" aria-label="Go to home page">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 11l9-7 9 7" />
            <path d="M5 10v10h14V10" />
            <path d="M10 20v-6h4v6" />
          </svg>
          Home
        </Link>
      </header>

      <main className="eco-main">
        {/* Left animation: QR scan (sirf bari screen par) */}
        <aside className="eco-side eco-side-left" aria-hidden="true">
          <ScanArt />
          <span className="eco-side-tag">Scan the QR on the bin</span>
        </aside>

        <div className="eco-card">
          {done ? (
            <div className="eco-step" role="status" aria-live="polite">
              <div className="eco-ok-ic">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </div>
              <h1 className="eco-title">Thank you!</h1>
              <p className="eco-lead" style={{ margin: 0 }}>
                Your report was received. Our team will review it soon.
              </p>
              <p className="eco-note">Report ID: {String(done.id || '').slice(0, 8)}</p>
              {USE_BACKEND && (
                <Link href={`/track?id=${done.id}`} className="eco-link-btn">Check the status of this report</Link>
              )}
              {/* Report track karne ke liye email */}
              <div className="eco-track">
                <strong className="eco-track-h">Want to track your report?</strong>
                {trackState === 'saved' ? (
                  <p className="eco-track-ok">Thanks! We will send updates about this report to {trackEmail.trim()}.</p>
                ) : (
                  <form onSubmit={handleTrack} noValidate className="eco-track-form">
                    <p className="eco-note">If you want to track your report, enter your email below. This is optional.</p>
                    <label htmlFor="track-email" className="eco-note" style={{ fontWeight: 700, color: '#0b2418' }}>Your email</label>
                    <input
                      id="track-email"
                      type="email"
                      className="eco-input"
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      value={trackEmail}
                      onChange={(e) => setTrackEmail(e.target.value)}
                    />
                    {trackError && <p className="eco-error" role="alert" style={{ margin: 0, minHeight: 0 }}>{trackError}</p>}
                    <button type="submit" className="eco-submit" disabled={trackState === 'sending' || !trackEmail.trim()}>
                      {trackState === 'sending' ? 'Saving…' : 'Track my report'}
                    </button>
                  </form>
                )}
              </div>

              <div className="eco-actions">
                <button type="button" className="eco-ghost" onClick={reset}>Report another waste</button>
                <Link href="/" className="eco-submit eco-linkbtn">Back to home</Link>
              </div>
            </div>
          ) : (
            <>
              <span className="eco-badge">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                {binId ? `Bin ${binId}` : 'Campus waste point'}
              </span>

              <h1 className="eco-title">Report a waste issue</h1>
              <p className="eco-lead">Take a photo of the bin. We add the time and your location automatically, with your permission.</p>

              <form onSubmit={handleSubmit} noValidate className="eco-form">
                {/* Step 1: Photo (camera permission yahan maangi jati hai) */}
                <div className="eco-step">
                  <div className="eco-step-h"><span className="eco-num">1</span>Photo</div>

                  {/* Phone ki camera app / gallery (fallback) */}
                  <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />

                  {/* Live camera (hamesha page par rehta hai, sirf camera on hone par dikhta hai) */}
                  <video ref={videoRef} playsInline muted className="eco-video" style={{ display: cameraOn ? 'block' : 'none' }} />

                  {cameraOn && (
                    <div className="eco-camrow">
                      <button type="button" className="eco-submit" onClick={capturePhoto}>Capture photo</button>
                      <button type="button" className="eco-ghost" onClick={stopCamera}>Cancel</button>
                    </div>
                  )}

                  {!cameraOn && !preview && (
                    <button type="button" className="eco-drop" onClick={openCamera}>
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                        <circle cx="12" cy="13" r="3.5" />
                      </svg>
                      Tap to open camera
                    </button>
                  )}

                  {!cameraOn && preview && (
                    <>
                      <img src={preview} alt="Your photo of the bin" className="eco-photo" />
                      <button type="button" className="eco-ghost" onClick={openCamera}>Retake photo</button>
                    </>
                  )}

                  {camError && (
                    <div className="eco-cam-error" role="alert">
                      <p style={{ margin: 0 }}>{camError}</p>
                      <button type="button" className="eco-link-btn" onClick={() => fileRef.current && fileRef.current.click()}>
                        Use phone camera app
                      </button>
                    </div>
                  )}
                </div>

                {/* Step 2: Time + location (photo ke baad khud) */}
                <div className="eco-step">
                  <div className="eco-step-h"><span className="eco-num">2</span>Time and location (automatic)</div>
                  <div className={`eco-chip ${capturedAt ? 'eco-chip-ok' : ''}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                    <span>{capturedAt ? formatTime(capturedAt) : 'Added automatically when you take the photo'}</span>
                  </div>

                  <div className={`eco-chip ${geo.status === 'ok' && !weakGps ? 'eco-chip-ok' : ''} ${geo.status === 'denied' || geo.status === 'error' || weakGps ? 'eco-chip-warn' : ''}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A4228" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                    <span aria-live="polite">
                      {geo.status === 'idle' && 'Location is asked right after you take the photo.'}
                      {geo.status === 'loading' && 'Please tap Allow when your browser asks for location. Getting your exact location…'}
                      {geo.status === 'ok' && (
                        <>
                          {geo.source === 'dummy' ? `${DUMMY_LOCATION.label}: ` : ''}
                          {geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}
                          {geo.source === 'manual' ? '' : geo.acc ? ` (accuracy about ${Math.round(geo.acc)} m)` : ''}
                          {geo.refining ? ' Getting a better fix, please wait…' : ''}
                        </>
                      )}
                      {geo.status === 'denied' && (
                        <>
                          Location is blocked. Tap the lock icon near the address bar, set Location to Allow, then{' '}
                          <button type="button" className="eco-link-btn" onClick={requestLocation}>try again</button>
                          . Or tap the exact spot on the map below.
                        </>
                      )}
                      {geo.status === 'error' && (
                        <>
                          Could not get the location. Make sure GPS is on.{' '}
                          <button type="button" className="eco-link-btn" onClick={requestLocation}>Try again</button>
                          . Or tap the exact spot on the map below.
                        </>
                      )}
                    </span>
                  </div>

                  {/* GPS exact na ho to warning + refresh */}
                  {weakGps && (
                    <div className="eco-chip eco-chip-warn" role="alert">
                      <span>
                        This location is approximate (accuracy about {Math.round(geo.acc)} m). For better accuracy turn on GPS / High accuracy and stand in an open area, then{' '}
                        <button type="button" className="eco-link-btn" onClick={requestLocation}>refresh location</button>
                        . Or tap the bin's exact spot on the map below.
                      </span>
                    </div>
                  )}

                  {/* OpenStreetMap: University of Gujrat campus */}
                  <CampusMap position={mapPosition} onPick={onMapPick} />
                  {capturedAt && (
                    <p className="eco-note">Location not exact? Tap the map where the bin is, and the pin will move there.</p>
                  )}
                  <p className="eco-note">The final time is recorded by our server.</p>
                </div>

                {/* Step 3: Campus area (dropdown) */}
                <div className="eco-step">
                  <label htmlFor="area" className="eco-step-h"><span className="eco-num">3</span>Where on campus are you?</label>
                  <select
                    id="area"
                    className={`eco-select ${area ? '' : 'eco-select-empty'}`}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  >
                    <option value="">Select your area</option>
                    {CAMPUS_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>

                {/* Step 4: Note */}
                <div className="eco-step">
                  <label htmlFor="note" className="eco-step-h"><span className="eco-num">4</span>Note (optional)</label>
                  <textarea
                    id="note"
                    className="eco-textarea"
                    maxLength={200}
                    placeholder="Anything we should know?"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <p className="eco-error" role="alert" aria-live="polite">{error}</p>

                {missing.length > 0 && !submitting && (
                  <p className="eco-note" style={{ marginTop: -6 }}>To submit, we still need your {missing.join(' and ')}.</p>
                )}
                <button type="submit" className="eco-submit" disabled={!canSubmit}>
                  {submitting ? 'Sending…' : 'Submit report'}
                </button>
                <p className="eco-note" style={{ textAlign: 'center' }}>
                  Your photo and location are used only for campus waste monitoring.
                </p>
              </form>
            </>
          )}
        </div>

        {/* Right animation: photo le kar report karna (sirf bari screen par) */}
        <aside className="eco-side eco-side-right" aria-hidden="true">
          <SnapArt />
          <span className="eco-side-tag">Snap it and report it</span>
        </aside>
      </main>

      {/* ---------- Footer (home page jaisa) ---------- */}
      <footer className="eco-footer">
        <div className="eco-footer-inner">
          <div className="eco-footer-brand">
            <div className="eco-footer-logo-row">
              <img className="eco-footer-logo" src="/logo.png" width="48" height="48" alt="EcoSustain Campus logo" />
              <span className="eco-footer-brand-name">AI-Driven EcoSustain Campus</span>
            </div>
            <p>An AI-driven platform for organised, traceable and sustainable campus waste management.</p>
          </div>

          <div className="eco-footer-col">
            <h4>Explore</h4>
            <ul>
              {FOOTER_EXPLORE.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="eco-footer-col">
            <h4>Access</h4>
            <ul>
              {FOOTER_ACCESS.map((l) => (
                <li key={l.label}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="eco-footer-col">
            <h4>Built With</h4>
            <ul>
              {FOOTER_TECH.map((t) => (
                <li key={t}><span>{t}</span></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="eco-footer-bottom">
          <span>© {new Date().getFullYear()} EcoSustain Campus. All rights reserved.</span>
          <span>Smart · Traceable · Sustainable</span>
        </div>
      </footer>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Instrument+Sans:wght@400;500;600;700&display=swap');
        html, body { margin: 0; padding: 0; }
        .eco-root, .eco-root * { box-sizing: border-box; }
        .eco-root { position: relative; min-height: 100vh; display: flex; flex-direction: column; overflow-x: hidden; color: #0b2418;
          font-family: 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
          background:
            radial-gradient(900px 500px at 15% -10%, rgba(10, 66, 40, 0.12), transparent 60%),
            radial-gradient(800px 500px at 100% 20%, rgba(74, 140, 90, 0.14), transparent 60%),
            #faf7ee; }

        /* ---------- Girte hue patte ---------- */
        .eco-leaves { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
        .eco-leaf { position: absolute; top: 0; left: var(--left); width: var(--size); height: var(--size); border-radius: 0 100% 0 100%;
          opacity: 0; animation: eco-fall var(--dur) linear var(--delay) infinite; will-change: transform; }
        .eco-leaf::after { content: ''; position: absolute; top: 50%; left: 8%; width: 84%; height: 1px; background: rgba(255, 255, 255, 0.35); transform: rotate(-45deg); }
        .eco-tone0 { background: #0a4228; }
        .eco-tone1 { background: #2f7d4f; }
        .eco-tone2 { background: #7bb58a; }
        @keyframes eco-fall {
          0%   { transform: translate3d(0, -10vh, 0) rotate(0deg); opacity: 0; }
          10%  { opacity: 0.7; }
          50%  { transform: translate3d(var(--drift), 50vh, 0) rotate(180deg); }
          90%  { opacity: 0.7; }
          100% { transform: translate3d(calc(var(--drift) * -0.5), 110vh, 0) rotate(360deg); opacity: 0; }
        }

        /* Header aur main patton ke upar rahen */
        .eco-header, .eco-main, .eco-footer { position: relative; z-index: 1; }

        .eco-header { display: flex; align-items: center; gap: 12px; padding: 14px 20px; border-bottom: 1px solid rgba(10, 66, 40, 0.12);
          background: rgba(250, 247, 238, 0.85); backdrop-filter: blur(12px); }
        .eco-logo { flex-shrink: 0; display: block; width: 48px; height: 48px; object-fit: contain; border-radius: 12px; }
        .eco-brand { display: flex; flex-direction: column; gap: 4px; }
        .eco-brand-top { align-self: flex-start; padding: 3px 10px; background: #e3ead3; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #0a4228; }
        .eco-brand-name { font-family: 'Fraunces', Georgia, serif; font-size: 22px; font-weight: 700; line-height: 1.1; }

        .eco-home { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px; border: 1.5px solid #8f998a; border-radius: 999px; font-size: 14px; font-weight: 700; color: #0a4228; text-decoration: none; }
        .eco-home:hover { background: #f1efe3; }
        .eco-home:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }
        .eco-actions { display: flex; flex-direction: column; gap: 10px; }
        .eco-linkbtn { display: flex; align-items: center; justify-content: center; text-decoration: none; }

        .eco-main { flex: 1; display: flex; justify-content: center; align-items: flex-start; gap: 28px; padding: 20px 16px 32px; }
        .eco-card { width: 100%; max-width: 460px; flex-shrink: 0; padding: 26px 22px; background: rgba(253, 252, 248, 0.96); border: 1px solid #e3e0d2; border-radius: 28px;
          box-shadow: 0 20px 50px rgba(10, 66, 40, 0.1); display: flex; flex-direction: column; gap: 16px; }

        /* ---------- Side animations (sirf 1100px se bari screen par) ---------- */
        .eco-side { display: none; }
        @media (min-width: 1100px) {
          .eco-side { display: flex; flex-direction: column; align-items: center; gap: 10px; flex: 1; max-width: 280px; position: sticky; top: 24px; padding-top: 12px; }
        }
        .eco-art { width: 100%; height: auto; animation: eco-floaty 6s ease-in-out infinite; filter: drop-shadow(0 18px 26px rgba(10, 66, 40, 0.18)); }
        .eco-side-right .eco-art { animation-delay: -3s; }
        .eco-side-tag { padding: 8px 16px; background: #0a4228; color: #fff; font-size: 14px; font-weight: 700; border-radius: 999px; box-shadow: 0 8px 18px rgba(10, 66, 40, 0.25); }

        .eco-scanline { animation: eco-scan 2.2s ease-in-out infinite; }
        .eco-beam { opacity: 0.16; animation: eco-beam 2.2s ease-in-out infinite; }
        .eco-flash { opacity: 0; transform-box: fill-box; transform-origin: center; animation: eco-flash 3s ease-out infinite; }
        .eco-pin { transform-box: fill-box; transform-origin: bottom center; animation: eco-bounce 1.6s ease-in-out infinite; }
        .eco-sparkle { transform-box: fill-box; transform-origin: center; animation: eco-twinkle 2.4s ease-in-out infinite; }
        @keyframes eco-scan { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(53px); } }
        @keyframes eco-beam { 0%, 100% { opacity: 0.08; } 50% { opacity: 0.28; } }
        @keyframes eco-flash { 0%, 70% { opacity: 0; transform: scale(0.4); } 78% { opacity: 0.95; transform: scale(1.2); } 100% { opacity: 0; transform: scale(1.5); } }
        @keyframes eco-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @keyframes eco-twinkle { 0%, 100% { opacity: 0.35; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.15); } }
        @keyframes eco-floaty { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }

        @media (prefers-reduced-motion: reduce) {
          .eco-leaf, .eco-art, .eco-scanline, .eco-beam, .eco-flash, .eco-pin, .eco-sparkle { animation: none; }
          .eco-leaf { opacity: 0.4; }
        }

        .eco-badge { align-self: flex-start; display: flex; align-items: center; gap: 8px; padding: 7px 14px; background: #e3ead3; border-radius: 999px; font-size: 13px; font-weight: 700; }
        .eco-title { margin: 0; font-family: 'Fraunces', Georgia, serif; font-size: 28px; line-height: 1.15; }
        .eco-lead { margin: -6px 0 0; font-size: 15px; line-height: 1.55; color: #4d5b52; }

        .eco-form { display: flex; flex-direction: column; gap: 18px; }
        .eco-step { display: flex; flex-direction: column; gap: 10px; }
        .eco-step-h { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 700; }
        .eco-num { width: 24px; height: 24px; border-radius: 50%; background: #0a4228; color: #fff; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }

        .eco-drop { height: 150px; width: 100%; border: 2px dashed #8f998a; border-radius: 20px; background: #fff; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 8px; font: inherit; font-size: 15px; font-weight: 600; color: #0a4228; cursor: pointer; }
        .eco-drop:hover { background: #f6f8ee; }
        .eco-photo { width: 100%; max-height: 280px; object-fit: cover; border-radius: 20px; display: block; }
        .eco-video { width: 100%; max-height: 360px; object-fit: cover; border-radius: 20px; background: #000; }
        .eco-camrow { display: flex; flex-direction: column; gap: 10px; }
        .eco-cam-error { padding: 12px 14px; border: 1.5px solid #b3261e; border-radius: 16px; font-size: 14px; line-height: 1.5; color: #b3261e; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
        .eco-cam-error .eco-link-btn { color: #0a4228; }

        .eco-chip { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; border: 1.5px solid #dcd9c8; border-radius: 16px; font-size: 14px; line-height: 1.4; }
        .eco-chip-ok { border-color: #2e9b63; }
        .eco-chip-warn { border-color: #b3261e; }
        .eco-map { height: 300px; width: 100%; border-radius: 16px; border: 1.5px solid #dcd9c8; position: relative; z-index: 0; isolation: isolate; overflow: hidden; }
        .eco-link-btn { background: none; border: 0; padding: 0; font: inherit; font-weight: 700; color: #0a4228; text-decoration: underline; cursor: pointer; }

        .eco-select { width: 100%; height: 48px; padding: 0 14px; font: inherit; font-size: 15px; font-weight: 600; color: #0b2418; background: #fff; border: 1.5px solid #8f998a; border-radius: 16px; cursor: pointer; }
        .eco-select-empty { color: #4d5b52; font-weight: 500; }
        .eco-select:focus { outline: 3px solid #b7e33a; outline-offset: 1px; border-color: #0a4228; }

        .eco-textarea { width: 100%; min-height: 76px; padding: 12px 14px; font: inherit; font-size: 15px; color: #0b2418; background: #fff; border: 1.5px solid #8f998a; border-radius: 16px; resize: vertical; }
        .eco-textarea:focus { outline: 3px solid #b7e33a; outline-offset: 1px; border-color: #0a4228; }

        .eco-track { display: flex; flex-direction: column; gap: 10px; padding: 16px; background: #f3f6e8; border: 1.5px solid #cfd9b4; border-radius: 20px; }
        .eco-track-h { font-size: 16px; }
        .eco-track-form { display: flex; flex-direction: column; gap: 10px; }
        .eco-track-ok { margin: 0; font-size: 14px; line-height: 1.5; font-weight: 600; color: #0a4228; }
        .eco-input { width: 100%; height: 46px; padding: 0 14px; font: inherit; font-size: 15px; color: #0b2418; background: #fff; border: 1.5px solid #8f998a; border-radius: 16px; }
        .eco-input:focus { outline: 3px solid #b7e33a; outline-offset: 1px; border-color: #0a4228; }

        .eco-note { margin: 0; font-size: 13px; line-height: 1.5; color: #4d5b52; }
        .eco-error { margin: -8px 0 0; min-height: 20px; font-size: 14px; font-weight: 600; color: #b3261e; }
        .eco-submit { height: 50px; width: 100%; border: 0; border-radius: 25px; background: #0a4228; color: #fff; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer; }
        .eco-submit:hover:not(:disabled) { background: #0d5632; }
        .eco-submit:disabled { opacity: 0.45; cursor: not-allowed; }
        .eco-ghost { height: 46px; width: 100%; border: 1.5px solid #8f998a; border-radius: 23px; background: transparent; color: #0b2418; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; }
        .eco-ghost:hover:not(:disabled) { background: #f1efe3; }
        .eco-ghost:disabled { opacity: 0.45; cursor: not-allowed; }
        .eco-drop:focus-visible, .eco-ghost:focus-visible, .eco-submit:focus-visible, .eco-link-btn:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }
        /* ---------- Footer ---------- */
        .eco-footer { color: rgba(255, 255, 255, 0.8); background: #0b2418; }
        .eco-footer-inner { width: 100%; max-width: 1160px; margin: 0 auto; padding: 56px 24px 36px; display: grid; grid-template-columns: 1.6fr 1fr 1fr 1fr; gap: 36px; }
        .eco-footer-logo-row { display: flex; align-items: center; gap: 12px; }
        .eco-footer-logo { width: 48px; height: 48px; flex-shrink: 0; object-fit: cover; border-radius: 50%; background: #fff; box-shadow: 0 2px 8px rgba(10, 66, 40, 0.2); }
        .eco-footer-brand-name { font-size: 19px; font-weight: 800; color: #fff; }
        .eco-footer-brand p { max-width: 320px; margin: 16px 0 0; font-size: 14px; line-height: 1.7; }
        .eco-footer-col h4 { margin: 0 0 16px; font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; color: #7bb58a; }
        .eco-footer-col ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .eco-footer-col a, .eco-footer-col span { font-size: 14px; color: rgba(255, 255, 255, 0.75); text-decoration: none; transition: color 0.2s ease; }
        .eco-footer-col a:hover { color: #fff; }
        .eco-footer-col a:focus-visible { outline: 3px solid #b7e33a; outline-offset: 2px; }
        .eco-footer-bottom { width: 100%; max-width: 1160px; margin: 0 auto; padding: 20px 24px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 13px; color: rgba(255, 255, 255, 0.6); border-top: 1px solid rgba(255, 255, 255, 0.12); }
        @media (max-width: 860px) {
          .eco-footer-inner { grid-template-columns: 1fr 1fr; }
          .eco-footer-brand { grid-column: 1 / -1; }
        }
        @media (max-width: 520px) {
          .eco-footer-inner { grid-template-columns: 1fr; }
        }

        .eco-ok-ic { width: 60px; height: 60px; border-radius: 50%; background: #e3ead3; display: flex; align-items: center; justify-content: center; }
      `}</style>
    </div>
  );
}