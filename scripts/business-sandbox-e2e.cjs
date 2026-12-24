const fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict");
const { chromium } = require("@playwright/test");
if (process.env.BUSINESS_RUN_REAL_UI !== "1")
  throw Error("EXPLICIT_SANDBOX_UI_OPT_IN_REQUIRED");
const base = process.env.BUSINESS_SANDBOX_URL || "http://127.0.0.1:3104";
const origin = new URL(base);
if (
  origin.protocol !== "http:" ||
  origin.hostname !== "127.0.0.1" ||
  origin.pathname !== "/" ||
  origin.username ||
  origin.password
)
  throw Error("LOOPBACK_ONLY");
const privateDir = process.env.BUSINESS_TEST_STATE_DIR,
  artifactDir = process.env.BUSINESS_SCREENSHOTS_DIR,
  outboxDir = process.env.BUSINESS_LOCAL_OUTBOX;
for (const dir of [privateDir, artifactDir, outboxDir])
  if (!dir || !path.isAbsolute(dir))
    throw Error("EXPLICIT_ABSOLUTE_TEST_DIRECTORIES_REQUIRED");
fs.mkdirSync(artifactDir, { recursive: true });
const users = JSON.parse(
  fs.readFileSync(path.join(privateDir, "users.json"), "utf8"),
);
for (const user of Object.values(users))
  if (user.id < 900000000 || !user.email.endsWith("@example.invalid"))
    throw Error("SYNTHETIC_IDENTITIES_ONLY");
const backend = new URL(
  process.env.BUSINESS_TEST_BACKEND || "http://127.0.0.1:8084",
);
if (backend.protocol !== "http:" || backend.hostname !== "127.0.0.1")
  throw Error("LOCAL_BACKEND_ONLY");
const report = { checks: [], screenshots: [] };
let browser;
const check = (name, value) => {
  assert(value, name);
  report.checks.push(name);
  console.log("PASS " + name);
};
async function setup(context) {
  await context.route(
    /https:\/\/(?:api\.certifyquiz\.com|[^/]*google-analytics[^/]*|[^/]*googletagmanager[^/]*)\//,
    (r) => r.abort(),
  );
  await context.addInitScript(() => {
    localStorage.setItem(
      "cq_cookie_consent",
      JSON.stringify({ accepted: true }),
    );
  });
}
async function login(page, user, target) {
  await page.goto(base + "/it/login?redirect=" + encodeURIComponent(target), {
    waitUntil: "domcontentloaded",
  });
  const form = page
    .locator("form")
    .filter({ has: page.locator("input[type=password]") })
    .first();
  await form.locator("input[type=email]").fill(user.email);
  await form.locator("input[type=password]").fill(user.password);
  await form.locator("button[type=submit]").click();
  await page.waitForURL((u) => u.pathname === target.split("?")[0], {
    timeout: 90000,
  });
  await page.waitForSelector("[data-business-page]", { timeout: 90000 });
}
async function shot(page, name) {
  await page.screenshot({
    path: path.join(artifactDir, name + ".png"),
    fullPage: true,
  });
  report.screenshots.push(name + ".png");
}
async function variants(page, name) {
  for (const [size, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const dark of [false, true]) {
      await page.evaluate(
        (d) => document.documentElement.classList.toggle("dark", d),
        dark,
      );
      await page.waitForTimeout(150);
      check(
        name + " " + size + " " + (dark ? "dark" : "light") + " no overflow",
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await shot(
        page,
        "S1B4-" + name + "-" + size + "-" + (dark ? "dark" : "light"),
      );
    }
  }
}
(async () => {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const ownerContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await setup(ownerContext);
  const page = await ownerContext.newPage();
  page.setDefaultTimeout(60000);
  page.on("dialog", (d) => d.accept());
  await page.goto(base + "/it/aziende", { waitUntil: "domcontentloaded" });
  await page.locator(".b-total strong").waitFor({ timeout: 120000 });
  await variants(page, "commerciale");
  check(
    "five licence quote 24.50",
    /24,50/.test(await page.locator(".b-total strong").innerText()),
  );
  await login(page, users.owner, "/it/business/configure");
  await ownerContext.storageState({
    path: path.join(privateDir, "owner-browser-state.json"),
  });
  await page
    .locator(".b-config input[autocomplete=organization]")
    .fill("SYNTHETIC · Scuola Sandbox 1B.4");
  await page
    .locator(".b-path")
    .filter({ hasText: "Scuole e formazione" })
    .click();
  await page.locator(".b-config input[type=number]").fill("10");
  await page.locator(".b-total strong").filter({ hasText: "48,51" }).waitFor();
  check("marginal backend quote 10 seats", true);
  await page.locator(".b-config input[type=number]").fill("5");
  await page.locator(".b-total strong").filter({ hasText: "24,50" }).waitFor();
  await page.locator(".b-config input[type=checkbox]").uncheck();
  await page.locator(".b-config textarea").fill(users.student.email);
  const checkoutFile = path.join(privateDir, "checkout.json");
  let draft;
  const access = await page.evaluate(
    () =>
      localStorage.getItem("cq:access") || sessionStorage.getItem("cq:access"),
  );
  if (fs.existsSync(checkoutFile)) {
    draft = JSON.parse(fs.readFileSync(checkoutFile, "utf8"));
    await page.evaluate(
      (d) => sessionStorage.setItem("cq:business:draft:v1", JSON.stringify(d)),
      draft,
    );
    const state = await fetch(
      (process.env.BUSINESS_TEST_BACKEND || "http://127.0.0.1:8084") +
        "/api/business/orgs/" +
        draft.orgId +
        "/orders/" +
        draft.orderId,
      { headers: { authorization: "Bearer " + access } },
    ).then((r) => r.json());
    await page.goto(
      state.status === "paid"
        ? base + "/business/result?order=" + draft.orderId
        : draft.checkoutUrl,
    );
  } else {
    const before = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("cq:business:draft:v1") || "null"),
    );
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes("/checkout") && r.request().method() === "POST",
        { timeout: 120000 },
      ),
      page
        .getByRole("button", {
          name: "Continua al checkout di prova",
          exact: true,
        })
        .click(),
    ]);
    assert.equal(response.status(), 200, await response.text());
    const data = await response.json();
    draft = {
      ...before,
      orgId: new URL(response.url()).pathname.split("/")[4],
      orderId: data.orderId,
      checkoutUrl: data.url,
      ownerId: users.owner.id,
    };
    fs.writeFileSync(checkoutFile, JSON.stringify(draft), { mode: 0o600 });
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 120000 });
  }
  if (page.url().includes("checkout.stripe.com")) {
    await page
      .waitForLoadState("networkidle", { timeout: 30000 })
      .catch(() => {});
    let scope;
    for (let attempt = 0; attempt < 30 && !scope; attempt++) {
      for (const frame of page.frames()) {
        const card = frame.getByRole("button", {
          name: /^(Carta|Card|Carte|Tarjeta)$/,
          exact: true,
        });
        if (await card.count()) await card.click().catch(() => {});
        if (
          await frame
            .locator(
              '#payment-numberInput,#cardNumber,input[autocomplete="cc-number"]',
            )
            .first()
            .isVisible()
            .catch(() => false)
        ) {
          scope = frame;
          break;
        }
      }
      if (!scope) await page.waitForTimeout(500);
    }
    if (!scope)
      throw Error("HOSTED_CARD_FORM_NOT_AVAILABLE_USE_SAME_CHECKOUT_MANUALLY");
    const fill = async (selector, value) => {
      const field = scope.locator(selector).first();
      if (await field.count()) await field.fill(value);
    };
    await fill(
      'input[name="email"],input[autocomplete="email"]',
      users.owner.email,
    );
    await fill(
      '#payment-numberInput,#cardNumber,input[autocomplete="cc-number"]',
      "4242424242424242",
    );
    await fill(
      '#payment-expiryInput,#cardExpiry,input[autocomplete="cc-exp"]',
      "1239",
    );
    await fill(
      '#payment-cvcInput,#cardCvc,input[autocomplete="cc-csc"]',
      "123",
    );
    await fill(
      '#payment-nameInput,#billingName,input[autocomplete="cc-name"]',
      "SYNTHETIC Sandbox",
    );
    await scope
      .getByRole("button", { name: /^(Paga|Pay|Payer|Pagar)$/, exact: true })
      .click();
    await page.waitForURL(
      (u) => u.origin === base && u.pathname === "/business/result",
      { timeout: 120000 },
    );
  }
  await page
    .getByRole("heading", { name: "Payment confirmed", exact: true })
    .waitFor({ timeout: 120000 });
  check("hosted Stripe payment and authoritative local confirmation", true);
  report.orderId = draft.orderId;
  report.organizationId = draft.orgId;
  await variants(page, "conferma");
  const send = page.getByRole("button", {
    name: "Create invitations",
    exact: true,
  });
  if (await send.count()) await send.click();
  await page.goto(base + "/it/business/dashboard?org=" + draft.orgId);
  await page.locator(".b-stats strong").first().waitFor({ timeout: 90000 });
  check(
    "five actually paid seats",
    (await page.locator(".b-stats strong").first().innerText()) === "5",
  );
  await page
    .locator("td")
    .filter({ hasText: users.student.email })
    .first()
    .waitFor();
  await variants(page, "organizzazione");
  const outbox = fs
    .readdirSync(outboxDir)
    .map((f) =>
      JSON.parse(fs.readFileSync(path.join(privateDir, "outbox", f), "utf8")),
    )
    .filter((x) => x.to === users.student.email)
    .at(-1);
  assert(outbox);
  const inviteUrl = outbox.url;
  await page.goto(inviteUrl);
  await page
    .getByRole("button", { name: "Accept invitation", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Accept invitation", exact: true })
    .click();
  await page.getByRole("alert").filter({ hasText: "does not match" }).waitFor();
  check("mismatched authenticated email rejected", true);
  const studentContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  await setup(studentContext);
  const student = await studentContext.newPage();
  student.setDefaultTimeout(60000);
  await student.goto(inviteUrl);
  await student
    .getByRole("heading", { name: "Your invitation", exact: true })
    .waitFor();
  await variants(student, "invito");
  await login(student, users.student, "/business/invite");
  await student
    .getByRole("button", { name: "Accept invitation", exact: true })
    .click();
  await student
    .getByRole("heading", {
      name: "Organization access confirmed",
      exact: true,
    })
    .waitFor();
  check("invitation accepted by correct account", true);
  const me = await student.evaluate(async () => {
    const token =
      localStorage.getItem("cq:access") || sessionStorage.getItem("cq:access");
    return fetch("/api/backend/auth/me", {
      headers: { authorization: "Bearer " + token },
    }).then((r) => r.json());
  });
  check(
    "organization grants effective access without personal premium",
    me.user.organizationAccess === true &&
      me.user.personalPremium === false &&
      me.user.premium === true,
  );
  await student
    .getByRole("link", { name: "Start learning", exact: true })
    .click();
  await student.waitForURL(/quiz-home/);
  check("study entry reached", true);
  fs.writeFileSync(
    path.join(artifactDir, "S1B4-UI-E2E.json"),
    JSON.stringify(report, null, 2),
  );
  console.log("UI E2E complete");
})()
  .catch((e) => {
    fs.writeFileSync(
      path.join(privateDir, "ui-error.txt"),
      e.stack || e.message,
    );
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
  });
