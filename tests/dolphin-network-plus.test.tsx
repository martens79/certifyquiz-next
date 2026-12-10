import { test } from "node:test";
import assert from "node:assert/strict";
import { packageDisplayName, packageFeatures } from "../src/lib/commercial-packages";
import { packageCertificationName } from "../src/lib/icdl-package";
import { NETWORK_PLUS_SLUG, isNetworkPlusSlug, networkPlusPackageNote } from "../src/lib/network-plus-package";
import { isPackageCertificationOfferedInLang } from "../src/lib/eipass-standard";
import NetworkPlus from "../src/certifications/data/NetworkPlus";
const langs = ["it", "en", "fr", "es"] as const;
test("Network+ Study: localized, active backend-driven scope only", () => {
  for (const lang of langs) {
    assert.equal(packageDisplayName("dolphin-study", packageCertificationName(NETWORK_PLUS_SLUG, "CompTIA Network+", lang), lang), "Dolphin Study · Network+");
    assert.ok(networkPlusPackageNote(NETWORK_PLUS_SLUG, lang)?.includes("N10-009"));
    assert.equal(networkPlusPackageNote("ccna", lang), undefined);
    assert.equal(isPackageCertificationOfferedInLang(NETWORK_PLUS_SLUG, lang), true);
    const f = packageFeatures("dolphin-study", { questionCount: 500, guidePages: 81, mapPages: 26 }, lang, ["quiz", "explanation", "progress", "review", "guide", "map"], true);
    assert.equal(f.length, 5);
    assert.ok(f[0].includes("500") && f[3].includes("81") && f[4].includes("26"));
    assert.ok(!f.some(x => /mock|simula|exam|lab|scenar/i.test(x)));
    const minimal = packageFeatures("dolphin-study", { questionCount: 500, guidePages: 81, mapPages: 26 }, lang, ["quiz", "explanation", "progress", "review"], true);
    assert.ok(!minimal.some(x => x.includes("81") || x.includes("26")));
  }
  assert.equal(isNetworkPlusSlug("network-plus"), false);
  assert.equal(packageCertificationName("ccna", "CCNA", "it"), "CCNA");
});
test("Network+ public blueprint agrees with the official N10-009 weights", () => {
  assert.deepEqual(NetworkPlus.examBlueprint.domains.map(d => d.percentage), [23,20,19,14,24]);
});
