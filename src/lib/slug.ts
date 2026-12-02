const map: Record<string, string> = {
  č: "c",
  ć: "c",
  š: "s",
  ž: "z",
  đ: "dj",
  Č: "c",
  Ć: "c",
  Š: "s",
  Ž: "z",
  Đ: "dj",
};

/** „Brza Selidba Čačak" → „brza-selidba-cacak" (URL bez dijakritika). */
export function slugify(input: string, maxLength = 60): string {
  const base = input
    .replace(/[čćšžđČĆŠŽĐ]/g, (ch) => map[ch] ?? ch)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return base || "firma";
}

/** Prvi slobodan slug: „kombi", „kombi-2", „kombi-3"… */
export async function uniqueSlug(
  input: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(input);
  if (!(await isTaken(base))) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error("Could not find a free slug");
}
