import { expect, test, type Page, type BrowserContext, type Route } from "@playwright/test";
import {
  CERT_SLUG,
  TOPIC_ID,
  FakeBackend,
  advanceTo,
  answerCurrent,
  clickNext,
  dismissCookieBanner,
  readHeader,
  readTimerSec,
} from "./helpers/quiz-session-backend";

// Mobile/PWA Fix 1: barra inferiore, scorrimento dopo Avanti/Indietro,
// verifica risposta con rete instabile, conferma di Ricomincia.
// Backend completamente stubbato.

const MIXED = `/en/quiz/${CERT_SLUG}/mixed`;
const MOCK = `/en/quiz/${CERT_SLUG}/mock-exam`;
const CHECK = "**/api/backend/answers/check";
const offlineRoute = (route: Route) => route.abort("internetdisconnected");

async function setup(page: Page, context: BrowserContext, logged: boolean, url = MIXED) {
  const be = new FakeBackend(logged ? { user: { id: 42 } } : {});
  await be.seedBrowserSession(context);
  await be.install(page);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("quiz-nav-bar")).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(800);
  await dismissCookieBanner(page);
  await page.waitForTimeout(400);
  return be;
}

const answer = (page: Page, n: number) => page.getByRole("button", { name: new RegExp(`^Answer ${n} of \\d+`) });
const barTop = (page: Page) => page.getByTestId("quiz-nav-bar").evaluate((el) => el.getBoundingClientRect().top);

const MOBILE = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

for (const viewport of MOBILE) {
  for (const logged of [false, true]) {
    test.describe(`${viewport.width}px ${logged ? "autenticato" : "ospite"}`, () => {
      test.use({ viewport, isMobile: true, hasTouch: true, serviceWorkers: "block" });

      test("barra compatta: una riga, comandi da 44px, nulla resta coperto", async ({ page, context }) => {
        await setup(page, context, logged);
        const bar = await page.getByTestId("quiz-nav-bar").evaluate((el) => ({
          height: el.getBoundingClientRect().height,
          buttons: [...el.querySelectorAll("button")].filter((b) => b.offsetParent).map((b) => {
            const r = b.getBoundingClientRect();
            return { h: r.height, w: r.width, top: Math.round(r.top), right: r.right, left: r.left };
          }),
        }));
        expect(bar.height).toBeLessThanOrEqual(64);
        expect(new Set(bar.buttons.map((b) => b.top)).size).toBe(1);
        for (const b of bar.buttons) {
          expect(b.h).toBeGreaterThanOrEqual(44);
          expect(b.w).toBeGreaterThanOrEqual(44);
          expect(b.left).toBeGreaterThanOrEqual(0);
          expect(b.right).toBeLessThanOrEqual(viewport.width);
        }
        // la quarta risposta e la spiegazione possono scorrere sopra la barra
        await answerCurrent(page, 4);
        for (const target of [answer(page, 4).first(), page.getByText(/Explanation for question \d+/)]) {
          await target.evaluate((el) => el.scrollIntoView({ block: "end" }));
          await page.evaluate(() => window.scrollBy(0, 400));
          await target.evaluate((el) => {
            const bar = document.querySelector('[data-testid="quiz-nav-bar"]')!.getBoundingClientRect().top - 12;
            const bottom = el.getBoundingClientRect().bottom;
            if (bottom > bar) window.scrollBy(0, bottom - bar);
          });
          expect(await target.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual((await barTop(page)) - 8);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

        // azioni secondarie raggiungibili da "Altro"
        await page.getByTestId("quiz-more-actions").click();
        await expect(page.getByRole("button", { name: /^Restart$/ })).toBeVisible();
        await expect(page.getByRole("button", { name: /Unanswered|first unanswered/i })).toBeVisible();
      });

      test("Avanti e Indietro riportano la domanda in vista", async ({ page, context }) => {
        await setup(page, context, logged);
        const question = page.getByText(/^Synthetic question #\d+$/);
        for (const move of ["next", "back"] as const) {
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          // porta la domanda fuori schermo come dopo aver letto le ultime risposte
          await question.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom + 20));
          if (move === "next") await clickNext(page);
          else await page.getByRole("button", { name: /Back/ }).click();
          await page.waitForTimeout(300);
          const top = await question.evaluate((el) => el.getBoundingClientRect().top);
          const headerBottom = await page.evaluate(() => {
            const h = document.querySelector("header");
            return h && ["sticky", "fixed"].includes(getComputedStyle(h).position) ? h.getBoundingClientRect().bottom : 0;
          });
          expect(top).toBeGreaterThanOrEqual(headerBottom);
          expect(top).toBeLessThan(viewport.height / 2);
        }
      });

      test("rete assente: scelta conservata, Riprova, nessun doppione", async ({ page, context }) => {
        const be = await setup(page, context, logged);
        let attempts = 0;
        const offline = async (route: Route) => { attempts++; await route.abort("internetdisconnected"); };
        await page.route(CHECK, offline);
        await answerCurrent(page, 2);
        const error = page.getByTestId("answer-check-error");
        await expect(error).toBeVisible();
        expect(await error.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(await barTop(page));
        expect(await readHeader(page)).toMatchObject({ index: 1, answered: 1 });
        await expect(answer(page, 1)).toBeDisabled();

        // si va avanti e si torna: la domanda ricorda di non essere stata verificata
        await clickNext(page);
        await expect(error).toBeHidden();
        await page.getByRole("button", { name: /Back/ }).click();
        await expect(error).toBeVisible();

        await page.unroute(CHECK, offline);
        await error.getByRole("button", { name: "Retry" }).dblclick();
        await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
        await expect(error).toBeHidden();
        expect(attempts).toBe(1);
        expect(be.checkCalls).toHaveLength(1);
        expect(await readHeader(page)).toMatchObject({ index: 1, answered: 1 });
      });

      test("Ricomincia chiede conferma", async ({ page, context }) => {
        await setup(page, context, logged);
        await answerCurrent(page, 1);
        await clickNext(page);
        const open = async () => {
          await page.getByTestId("quiz-more-actions").click();
          await page.getByRole("button", { name: /^Restart$/ }).click();
        };
        await open();
        const dialog = page.getByTestId("restart-dialog");
        await expect(dialog).toBeVisible();
        const box = (await dialog.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        await dialog.getByRole("button", { name: "Cancel" }).click();
        await expect(dialog).toBeHidden();
        expect(await readHeader(page)).toMatchObject({ index: 2, answered: 1 });
        await open();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        expect(await readHeader(page)).toMatchObject({ index: 2, answered: 1 });
        await open();
        await page.getByTestId("restart-confirm").click();
        await expect.poll(() => readHeader(page)).toMatchObject({ index: 1, answered: 0 });
      });
    });
  }

  test.describe(`${viewport.width}px simulazione`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    test("Termina in barra e timer visibile dopo Avanti", async ({ page, context }) => {
      await setup(page, context, false, MOCK);
      const bar = page.getByTestId("quiz-nav-bar");
      await expect(bar.getByRole("button", { name: /Finish/ })).toBeVisible();
      expect(await bar.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(64);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await clickNext(page);
      await page.waitForTimeout(300);
      expect(await readTimerSec(page)).toBeGreaterThan(0);
      expect(await page.getByText(/Time remaining/).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    });
  });
}

test.describe("rete instabile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });

  test("richiesta appesa: attesa visibile, poi errore entro il timeout", async ({ page, context }) => {
    await setup(page, context, false);
    await page.route(CHECK, () => {});
    await answerCurrent(page, 1);
    await expect(page.getByTestId("answer-check-pending")).toBeVisible({ timeout: 3_000 });
    await expect(page.getByTestId("answer-check-error")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("answer-check-pending")).toBeHidden();
  });

  test("risposta normale: nessuno spinner e nessun avviso", async ({ page, context }) => {
    await setup(page, context, false);
    await answerCurrent(page, 1);
    await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
    await expect(page.getByTestId("answer-check-pending")).toHaveCount(0);
    await expect(page.getByTestId("answer-check-error")).toHaveCount(0);
  });

  test("l'avviso non riporta indietro lo scorrimento dell'utente", async ({ page, context }) => {
    await setup(page, context, false);
    await page.route(CHECK, offlineRoute);
    await answerCurrent(page, 2);
    await expect(page.getByTestId("answer-check-error")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByTestId("quiz-more-actions").click(); // forza un nuovo render
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("ritorno online: un solo nuovo tentativo automatico", async ({ page, context }) => {
    const be = await setup(page, context, true);
    await page.route(CHECK, offlineRoute);
    await answerCurrent(page, 2);
    await expect(page.getByTestId("answer-check-error")).toBeVisible();
    await page.unroute(CHECK, offlineRoute);
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
    expect(be.checkCalls).toHaveLength(1);
  });

  test("ricaricamento con verifica mancante: scelta ripristinata e Riprova funziona", async ({ page, context }) => {
    await setup(page, context, false);
    await page.route(CHECK, offlineRoute);
    await answerCurrent(page, 2);
    await expect(page.getByTestId("answer-check-error")).toBeVisible();
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.getByTestId("answer-check-error")).toBeVisible({ timeout: 30_000 });
    expect(await readHeader(page)).toMatchObject({ index: 1, answered: 1 });
    await dismissCookieBanner(page);
    await page.unroute(CHECK, offlineRoute);
    await page.getByTestId("answer-check-error").getByRole("button", { name: "Retry" }).click();
    await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
  });
});

for (const lang of ["it", "fr", "es"] as const) {
  test.describe(`320px ${lang}`, () => {
    test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    test("barra su una riga senza overflow, anche in simulazione", async ({ page, context }) => {
      for (const url of [`/${lang}/quiz/${CERT_SLUG}/mixed`, `/${lang}/quiz/${CERT_SLUG}/mock-exam`]) {
        await setup(page, context, false, url);
        const bar = await page.getByTestId("quiz-nav-bar").evaluate((el) => ({
          h: el.getBoundingClientRect().height,
          overflow: el.scrollWidth - el.clientWidth,
          out: [...el.querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().right > window.innerWidth).length,
        }));
        expect(bar.h).toBeLessThanOrEqual(64);
        expect(bar.overflow).toBeLessThanOrEqual(0);
        expect(bar.out).toBe(0);
      }
    });
  });
}

test.describe("browser senza dialog modale", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  test("Ricomincia usa la conferma nativa", async ({ page, context }) => {
    await context.addInitScript(() => { delete (HTMLDialogElement.prototype as unknown as Record<string, unknown>).showModal; });
    await setup(page, context, false);
    await answerCurrent(page, 1);
    let accept = false;
    page.on("dialog", (d) => void (accept ? d.accept() : d.dismiss()));
    for (const expected of [1, 0]) {
      await page.getByTestId("quiz-more-actions").click();
      await page.getByRole("button", { name: /^Restart$/ }).click();
      await expect.poll(async () => (await readHeader(page))?.answered).toBe(expected);
      accept = true;
    }
  });
});

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  test("tutte le azioni visibili, nessun menu Altro, Ricomincia con conferma", async ({ page, context }) => {
    await setup(page, context, false);
    const bar = page.getByTestId("quiz-nav-bar");
    await expect(page.getByTestId("quiz-more-actions")).toBeHidden();
    for (const name of [/Back/, /^Next/, /Review later/, /unanswered/i, /^Restart$/]) {
      await expect(bar.getByRole("button", { name })).toBeVisible();
    }
    await bar.getByRole("button", { name: /^Restart$/ }).click();
    await expect(page.getByTestId("restart-dialog")).toBeHidden(); // nulla da perdere
    await answerCurrent(page, 1);
    await bar.getByRole("button", { name: /^Restart$/ }).click();
    await expect(page.getByTestId("restart-dialog")).toBeVisible();
  });
});

test.describe("restart isolation", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });

  for (const logged of [false, true]) {
    for (const lateFailure of [false, true]) {
      test("old check cannot unlock or grade a new session (" + (logged ? "authenticated" : "guest") + ", " + (lateFailure ? "failure" : "success") + ")", async ({ page, context }) => {
        // Fixed shuffle seed keeps the same question at index 1 after restart.
        // Backend sampling runs in Node, outside this browser override.
        await context.addInitScript(() => { Math.random = () => 0.42; });
        await setup(page, context, logged);
        const question = page.getByText(/^Synthetic question #\d+$/);
        const questionBefore = await question.textContent();
        let releaseOld!: () => void;
        let releaseNew!: () => void;
        const old = new Promise<void>(resolve => { releaseOld = resolve; });
        const fresh = new Promise<void>(resolve => { releaseNew = resolve; });
        let requests = 0;
        await page.route(CHECK, async (route) => {
          const ordinal = ++requests;
          await (ordinal === 1 ? old : fresh);
          if (ordinal === 1 && lateFailure) await route.abort("internetdisconnected");
          else await route.fallback();
        });
        try {
          await answerCurrent(page, 2);
          await expect.poll(() => requests).toBe(1);
          await page.getByTestId("quiz-more-actions").click();
          await page.getByRole("button", { name: /^Restart$/ }).click();
          await page.getByTestId("restart-confirm").click();
          await expect.poll(() => readHeader(page)).toMatchObject({ index: 1, answered: 0 });
          await expect(question).toHaveText(questionBefore!);
          await expect(answer(page, 1)).toBeEnabled();
          await answerCurrent(page, 1);
          await expect.poll(() => requests).toBe(2);
          await expect(page.getByTestId("answer-check-pending")).toBeVisible();

          const oldDone = lateFailure
            ? page.waitForEvent("requestfailed", { predicate: r => r.url().endsWith("/answers/check") })
            : page.waitForResponse(r => r.url().endsWith("/answers/check"));
          releaseOld();
          await oldDone;
          await page.waitForTimeout(300);
          await expect(page.getByTestId("answer-check-pending")).toBeVisible();
          await expect(page.getByTestId("answer-check-error")).toHaveCount(0);
          await expect(page.getByText(/Explanation for question \d+/)).toHaveCount(0);
          await expect(answer(page, 1)).toBeDisabled();

          releaseNew();
          await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
          await expect(page.getByTestId("answer-check-pending")).toBeHidden();
          await expect.poll(() => readHeader(page)).toMatchObject({ index: 1, answered: 1 });
          expect(requests).toBe(2);
        } finally {
          releaseOld();
          releaseNew();
        }
      });
    }
  }

  test("authenticated topic restart closes old progress before its delayed PUT arrives", async ({ page, context }) => {
    await setup(page, context, true, "/en/quiz/topic/" + TOPIC_ID);
    type Progress = {
      seed: number; rev: number; qidsHash: number | null;
      currentIndex?: number; currentBlock?: number;
      state?: { marked: Record<string, number>; reviewLater: number[] };
      completed?: boolean;
    };
    let row: Progress | null = null;
    let oldPut: Progress | undefined;
    let completed = 0;
    let putDone = false;
    let release!: () => void;
    const hold = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/backend/me/quiz-progress/**", async route => {
      const req = route.request();
      const respond = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
      if (req.method() === "GET") return respond({ row });
      const body = req.postDataJSON() as Progress;
      if (req.method() === "POST" && new URL(req.url()).pathname.endsWith("/complete")) {
        completed++;
        if (!row || row.seed === body.seed) row = {
          seed: body.seed, rev: Math.max(row?.rev ?? 0, body.rev) + 1,
          qidsHash: null, currentIndex: 0, currentBlock: 0,
          state: { marked: {}, reviewLater: [] }, completed: true,
        };
        return respond({ closed: row.seed === body.seed, row });
      }
      if (req.method() === "PUT") {
        const first = !oldPut;
        if (first) { oldPut = body; await hold; }
        // Model the existing backend's same-seed tombstone and revision guard.
        if (!(row?.completed && row.seed === body.seed) && (!row || row.completed || body.rev >= row.rev)) row = body;
        await respond({ row });
        if (first) putDone = true;
        return;
      }
      return respond({});
    });
    try {
      await answerCurrent(page, 1);
      await expect(page.getByText(/Explanation for question \d+/)).toBeVisible();
      await expect.poll(() => oldPut?.seed, { timeout: 10_000 }).toBeDefined();
      await page.getByTestId("quiz-more-actions").click();
      await page.getByRole("button", { name: /^Restart$/ }).click();
      await page.getByTestId("restart-confirm").click();
      await expect.poll(() => readHeader(page)).toMatchObject({ index: 1, answered: 0 });
      await expect.poll(() => completed).toBe(1);
      release();
      await expect.poll(() => putDone).toBe(true);
      await expect.poll(() => row?.completed).toBe(true);
      await page.reload({ waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("quiz-nav-bar")).toBeVisible({ timeout: 60_000 });
      await expect.poll(() => readHeader(page)).toMatchObject({ index: 1, answered: 0 });
      await expect(answer(page, 1)).toBeEnabled();
    } finally { release(); }
  });
});
