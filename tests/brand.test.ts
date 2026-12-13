import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { brand } from "../lib/brand";

const BRAND_URL =
  /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/activity-media\/brand\/[a-z0-9-]+\.(png|webp)$/;

test("logo e ícones da marca apontam para o Storage público", () => {
  for (const url of [
    brand.logo,
    brand.logoOfficial,
    brand.icon192,
    brand.icon512,
    brand.iconMaskable512,
    brand.appleTouchIcon,
    brand.favicon64,
    brand.favicon32,
    brand.ogImage,
  ]) {
    assert.match(url, BRAND_URL);
  }
});

test("manifest usa a logo nova e o rosa da marca", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"),
  );
  assert.equal(manifest.theme_color, brand.pink);
  const srcs = manifest.icons.map((icon: { src: string }) => icon.src);
  assert.ok(srcs.includes(brand.icon192));
  assert.ok(srcs.includes(brand.icon512));
  assert.ok(srcs.includes(brand.iconMaskable512));
});
