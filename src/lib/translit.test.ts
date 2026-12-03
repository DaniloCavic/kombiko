import { describe, expect, it } from "vitest";

import { toLatin } from "./translit";

describe("toLatin", () => {
  it.each([
    ["Булевар ослобођења", "Bulevar oslobođenja"],
    ["Нови Сад", "Novi Sad"],
    ["Футошка 10", "Futoška 10"],
    ["Љубљанска, Шабац", "Ljubljanska, Šabac"],
    ["ЏАКОВИЦА", "DŽAKOVICA"],
    ["Krunska 12", "Krunska 12"],
  ])("%s → %s", (cyr, lat) => expect(toLatin(cyr)).toBe(lat));
});
