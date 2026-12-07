"use client";

// Reciprocal plain links between the Italian EIPASS 7 Moduli User and EIPASS Standard landings.
// GA4 goes through trackEvent, which already honours the analytics consent and the privacy scrubbing.

import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { eipassStandardCopy, EIPASS_STANDARD_LANDING_PATH, EIPASS_STANDARD_LINK_EVENT, EIPASS_USER_LANDING_PATH } from "@/lib/eipass-standard";

const COPY = eipassStandardCopy();
const linkClass = "font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900";

/** Contextual pointer on the Italian EIPASS 7 Moduli User landing. */
export function EipassStandardPointer() {
  return (
    <p className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
      <Link
        href={EIPASS_STANDARD_LANDING_PATH}
        className={linkClass}
        onClick={() =>
          trackEvent(EIPASS_STANDARD_LINK_EVENT, { link_target: "standard_coming_soon", source_page: "eipass_user_landing" })
        }
      >
        EIPASS Standard (DigComp 2.2)
      </Link>{" "}
      {COPY.pointerText}
    </p>
  );
}

/** Contextual pointer on the Italian EIPASS Standard landing: plain link to EIPASS 7 Moduli User. */
export function EipassUserPointer() {
  return (
    <p className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
      <Link
        href={EIPASS_USER_LANDING_PATH}
        className={linkClass}
        onClick={() =>
          trackEvent(EIPASS_STANDARD_LINK_EVENT, { link_target: "eipass_user_landing", source_page: "eipass_standard_landing" })
        }
      >
        EIPASS 7 Moduli User
      </Link>{" "}
      è il percorso distinto con programma ed esami propri: quiz di preparazione su ICT, web, collaborazione, sicurezza, documenti, fogli di calcolo e presentazioni.
    </p>
  );
}
