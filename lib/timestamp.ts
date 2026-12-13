export function formatCaptureTimestamp(date = new Date()) {
  const time = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false, timeZone: "Asia/Jakarta"
  }).format(date);
  const dateText = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "long", year: "numeric", timeZone: "Asia/Jakarta"
  }).format(date);
  return { time, date: dateText, display: `${time} • ${dateText}`, iso: date.toISOString(), timezone: "Asia/Jakarta" };
}

export function buildPhotoName(userId: string, slot: number, date = new Date()) {
  const stamp = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hour12: false, timeZone: "Asia/Jakarta"
  }).format(date).replace(/[-T:\s]/g, "");
  const compact = stamp.length >= 15 ? stamp.slice(0, 8) + "_" + stamp.slice(8, 14) : stamp;
  return `photo_${userId}_slot${slot}_${compact}.jpg`;
}
