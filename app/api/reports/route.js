import { NextResponse } from 'next/server';
import { randomUUID, randomInt } from 'crypto';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { savePhoto } from '@/lib/photoStorage';

export const runtime = 'nodejs';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

// O, 0, I, 1, L jaise confusing characters nahi hain
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function makeShortCode(len = 6) {
  let s = '';
  for (let i = 0; i < len; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

const num = (v) => {
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export async function POST(req) {
  try {
    const form = await req.formData();

    // ---- Validation ----
    const photo = form.get('photo');
    if (!photo || typeof photo === 'string' || !photo.type.startsWith('image/')) {
      return NextResponse.json({ error: 'A photo is required.' }, { status: 400 });
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return NextResponse.json({ error: 'Photo is too large.' }, { status: 400 });
    }

    const binId = String(form.get('binId') || '').trim();
    if (binId && !/^[A-Za-z0-9_-]{1,40}$/.test(binId)) {
      return NextResponse.json({ error: 'Invalid bin ID.' }, { status: 400 });
    }

    const area = String(form.get('place') || '').trim();
    if (!area || area.length > 60) {
      return NextResponse.json({ error: 'Campus area is required.' }, { status: 400 });
    }

    const lat = num(form.get('lat'));
    const lng = num(form.get('lng'));
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: 'A valid location is required.' }, { status: 400 });
    }

    const accuracy = num(form.get('accuracy'));
    const note = String(form.get('note') || '').trim().slice(0, 200);
    const clientTime = new Date(String(form.get('clientTime') || ''));

    // ---- Photo Cloudinary par ----
    const id = randomUUID();
    const buffer = Buffer.from(await photo.arrayBuffer());

    let saved;
    try {
      saved = await savePhoto(buffer, id);
    } catch (e) {
      console.error('PHOTO UPLOAD ERROR:', e);
      return NextResponse.json(
        { error: `Photo upload failed: ${e?.message || 'unknown error'}` },
        { status: 500 }
      );
    }

    // ---- Record Supabase ma (short code ke saath) ----
    const baseRow = {
      id,
      status: 'pending',
      bin_id: binId || null,
      area,
      lat,
      lng,
      accuracy_m: accuracy !== null ? Math.round(accuracy) : null,
      location_source: String(form.get('locationSource') || '').slice(0, 20) || null,
      photo_url: saved.url,
      photo_public_id: saved.publicId,
      note: note || null,
      client_time: Number.isNaN(clientTime.getTime()) ? null : clientTime.toISOString(),
    };

    let row = null;
    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await supabaseAdmin
        .from('reports')
        .insert({ ...baseRow, short_code: makeShortCode() })
        .select('id, short_code, server_time')
        .single();

      if (!error) {
        row = data;
        break;
      }
      lastError = error;
      if (error.code !== '23505') break; // sirf duplicate code par dobara try karo
    }

    if (!row) {
      console.error('SUPABASE INSERT ERROR:', lastError);
      return NextResponse.json(
        {
          error: `Database error: ${lastError?.message}${lastError?.details ? ' | ' + lastError.details : ''}${lastError?.hint ? ' | ' + lastError.hint : ''}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: row.id, shortCode: row.short_code, serverTime: row.server_time });
  } catch (err) {
    console.error('Report error:', err);
    return NextResponse.json(
      { error: `Could not send your report: ${err?.message || 'unknown error'}` },
      { status: 500 }
    );
  }
}