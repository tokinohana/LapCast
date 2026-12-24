import { readFileSync } from "node:fs";

export const readFixture = (name) =>
  JSON.parse(readFileSync(new URL(`../../fixtures/${name}`, import.meta.url), "utf8"));
