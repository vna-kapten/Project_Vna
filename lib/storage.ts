export async function uploadPhoto(_dataUrl: string, fileName: string) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { fileUrl: `local://${fileName}`, fileName };
  }
  return { fileUrl: `supabase://${fileName}`, fileName };
}
