import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextRequire = createRequire(require.resolve("next/package.json"));

test("release uses the patched Next 15.5 branch and its own fixed image decoder", () => {
  const [major, minor, patch] = nextRequire("next/package.json").version.split(".").map(Number);
  assert(major === 15 && minor === 5 && patch >= 29, "Image and response/cookie security advisories require Next >=15.5.29 on this branch");
  const [sMajor, sMinor, sPatch] = nextRequire("sharp").versions.sharp.split(".").map(Number);
  assert(sMajor > 0 || sMinor > 35 || (sMinor === 35 && sPatch >= 5), "Check Next's resolved decoder, not an unrelated root sharp");
});

test("Next's patched native decoder loads and processes an AVIF round trip", async () => {
  const sharp = nextRequire("sharp");
  const encoded = await sharp({create:{width:1,height:1,channels:3,background:{r:10,g:30,b:80}}}).avif().toBuffer();
  const decoded = await sharp(encoded).raw().toBuffer({resolveWithObject:true});
  assert.equal(decoded.info.width,1);
  assert.equal(decoded.info.height,1);
  assert.equal(decoded.info.channels,3);
});
