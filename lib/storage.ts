const SIGNED_URL_TTL_SECONDS = 60 * 60;

function getStorageConfig() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Supabase Storage belum dikonfigurasi.");
  }
  return {
    baseUrl: supabaseUrl.replace(/\/$/, ""),
    serviceKey,
    bucket: process.env.SUPABASE_STORAGE_BUCKET || "photos"
  };
}

function storageHeaders(serviceKey: string) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`
  };
}

async function getSignedUrl(path: string) {
  const { baseUrl, serviceKey, bucket } = getStorageConfig();
  const response = await fetch(
    `${baseUrl}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}`,
    {
      method: "POST",
      headers: { ...storageHeaders(serviceKey), "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: SIGNED_URL_TTL_SECONDS }),
      cache: "no-store"
    }
  );
  if (!response.ok) throw new Error(`Supabase gagal membuat signed URL (${response.status}).`);
  const result = await response.json() as { signedURL?: string };
  if (!result.signedURL) throw new Error("Supabase tidak mengembalikan signed URL.");
  return result.signedURL.startsWith("http") ? result.signedURL : `${baseUrl}/storage/v1${result.signedURL}`;
}

export async function uploadPhoto(data: Uint8Array, userId: string, fileName: string) {
  const { baseUrl, serviceKey, bucket } = getStorageConfig();
  const path = `${userId}/${fileName}`;
  const body = new Uint8Array(data.byteLength);
  body.set(data);
  const response = await fetch(
    `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}`,
    {
      method: "POST",
      headers: {
        ...storageHeaders(serviceKey),
        "Content-Type": "image/jpeg",
        "x-upsert": "false"
      },
      body: body.buffer,
      cache: "no-store"
    }
  );
  if (!response.ok) throw new Error(`Supabase gagal mengunggah foto (${response.status}).`);
  return { fileUrl: await getSignedUrl(path), fileName, storagePath: path };
}

export async function createPhotoSignedUrl(path: string) {
  return getSignedUrl(path);
}

export async function deleteStoredPhoto(path: string) {
  const { baseUrl, serviceKey, bucket } = getStorageConfig();
  const response = await fetch(`${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}`, {
    method: "DELETE",
    headers: { ...storageHeaders(serviceKey), "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [path] }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Supabase gagal menghapus foto (${response.status}).`);
}
