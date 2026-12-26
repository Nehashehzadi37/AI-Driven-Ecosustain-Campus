import { supabaseAdmin } from '@/lib/supabaseAdmin';

const BUCKET = 'report-photos';

// Photo Supabase Storage mein save karta hai
// route.js ko { url, publicId } hi chahiye, wahi return hota hai
export async function savePhoto(buffer, id) {
  const path = `${id}.jpg`;

  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: 'image/jpeg', upsert: true });

  if (error) throw new Error(error.message);

  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);

  return { url: data.publicUrl, publicId: path };
}