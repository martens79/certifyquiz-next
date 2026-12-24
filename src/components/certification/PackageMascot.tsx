import React from "react";

type MascotTier = "free" | "dolphin-study" | "octopus-complete" | "premium";

// Original vector illustrations. Decorative only: the adjacent plan name is
// the accessible label. Fixed intrinsic dimensions avoid layout shifts.
export default function PackageMascot({ tier }: { tier: MascotTier }) {
  return (
    <svg data-package-mascot={tier} width="40" height="40" viewBox="0 0 48 48" aria-hidden="true" focusable="false" className="size-10 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
      {tier === "free" && <>
        <circle cx="24" cy="24" r="23" fill="#E4EFE6" />
        <path d="M8 36 40 14" stroke="#71896D" strokeWidth="3" strokeLinecap="round" />
        <path d="M14 26c-3-7 1-13 9-14 8-1 14 4 14 12 0 7-5 12-13 12-5 0-8-3-10-10Z" fill="#A68C70" stroke="#695746" strokeWidth="1.4" />
        <path d="M14 24c-4-1-6-4-4-7l4-3M33 31c4 1 7-1 8-4" stroke="#A68C70" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="24" cy="23" rx="10" ry="9" fill="#F5E9D7" />
        <path d="M16 20c1-3 5-3 7 0l-2 4c-4 2-6-1-5-4Zm16 0c-1-3-5-3-7 0l2 4c4 2 6-1 5-4Z" fill="#88705C" />
        <circle cx="20" cy="21" r="1.25" fill="#293A35" /><circle cx="28" cy="21" r="1.25" fill="#293A35" />
        <path d="M22 26q2 2 4 0" stroke="#695746" strokeWidth="1.5" strokeLinecap="round" />
      </>}
      {tier === "dolphin-study" && <>
        <circle cx="24" cy="24" r="23" fill="#DDF5FA" />
        <path d="M9 35c6-1 8-4 9-7C9 17 20 7 31 12c5 2 7 5 8 8l5 2c1 1 0 3-2 3l-5 1c-4 7-10 9-16 7-2 5-6 7-12 6l3-4-3-4 5 1" fill="#48ACCF" stroke="#176783" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M19 13 16 6c5 1 8 3 10 5M24 28l-2 9c5-1 7-4 8-7" fill="#278BAE" stroke="#176783" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M22 28c6 4 13 0 15-3l5-1c-5 0-10-2-15 0" fill="#BCEAF2" />
        <circle cx="33" cy="19" r="1.5" fill="#173A56" />
        <path d="M35 23q2 1 4 0" stroke="#176783" strokeWidth="1.2" strokeLinecap="round" />
      </>}
      {tier === "octopus-complete" && <>
        <circle cx="24" cy="24" r="23" fill="#EEE6FA" />
        <path d="M13 26c-3 5-5 4-6 1M14 29c-3 8-8 9-10 5M17 31c-1 10-7 12-10 8M21 32c0 11-5 11-6 8M27 32c0 11 5 11 6 8M31 31c1 10 7 12 10 8M34 29c3 8 8 9 10 5M35 26c3 5 5 4 6 1" stroke="#8654B6" strokeWidth="4.3" strokeLinecap="round" />
        <path d="M12 22c0-9 5-15 12-15s12 6 12 15v5c0 5-5 8-12 8s-12-3-12-8v-5Z" fill="#A777D3" stroke="#68469B" strokeWidth="1.4" />
        <path d="M16 17q2-6 7-6" stroke="#DCC0F3" strokeWidth="2" strokeLinecap="round" />
        <circle cx="19" cy="23" r="2" fill="#302448" /><circle cx="29" cy="23" r="2" fill="#302448" />
        <path d="M21 28q3 3 6 0" stroke="#68469B" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="16" cy="27" r="1.4" fill="#D6A5D9" /><circle cx="32" cy="27" r="1.4" fill="#D6A5D9" />
      </>}
      {tier === "premium" && <>
        <circle cx="24" cy="24" r="23" fill="#F8E8B5" />
        <path d="M13 15 11 7l10 5h6l10-5-2 8c5 7 5 19-1 24-5 5-15 5-20 0-6-5-6-17-1-24Z" fill="#24466B" stroke="#17334F" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M13 28c-2 8 3 12 8 12l-3-11m17-1c2 8-3 12-8 12l3-11" fill="#487398" />
        <ellipse cx="24" cy="32" rx="7" ry="8" fill="#E2B957" />
        <path d="M24 17c-9-10-18 2-9 10 4 3 7 0 9-3 2 3 5 6 9 3 9-8 0-20-9-10Z" fill="#FFF2CC" />
        <circle cx="18" cy="21" r="3" fill="#24466B" /><circle cx="30" cy="21" r="3" fill="#24466B" />
        <circle cx="19" cy="20" r=".9" fill="#fff" /><circle cx="31" cy="20" r=".9" fill="#fff" />
        <path d="m21 25 3-3 3 3-3 4-3-4Z" fill="#CF922B" />
        <path d="M19 42v2m10-2v2" stroke="#B77D2B" strokeWidth="2.5" strokeLinecap="round" />
      </>}
    </svg>
  );
}
