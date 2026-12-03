/** Vremena za izbor iz liste („08:00“, „08:30“…): uvek 24-časovni prikaz, bez AM/PM. */
export function timeOptions(from = "00:00", to = "23:30", stepMinutes = 30): string[] {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const out: string[] = [];
  for (let m = toMin(from); m <= toMin(to); m += stepMinutes) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return out;
}
