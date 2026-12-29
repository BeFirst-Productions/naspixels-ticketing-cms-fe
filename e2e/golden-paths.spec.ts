// The golden paths of Backend/docs/SCAFFOLD.md step 12, in order on one new customer, each person in their own browser:
// the desk adds a customer and its showroom, whose login signs in; the showroom reports a fault and the desk assigns it;
// the technician fixes it and the showroom closes it with a rating. Runs against the throwaway stack that playwright.config.ts starts.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1280, height: 900 };
const tag = Date.now().toString(36);
const customer = { company: `Golden Path ${tag}`, email: `golden-${tag}@example.com`, password: `gp-${randomUUID()}` };
const serial = `GP-${tag}`;
const ticket = { id: "", no: "" };
// what the security policy (next.config.ts) blocked in any page of these tests
const refused: string[] = [];

async function signIn(browser: Browser, email: string, password = process.env.E2E_PASSWORD!, viewport = PHONE, userAgent?: string) {
  const page = await (await browser.newContext({ baseURL: process.env.E2E_BASE, viewport, userAgent })).newPage();
  page.on("console", (m) => { if (m.text().includes("Content Security Policy")) refused.push(m.text()); });
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname !== "/login");
  return page;
}

// the messages the API "sent" to one address (Backend/api/test/e2e-server.ts writes them to a file)
const inbox = async (to: string) => (await readFile(process.env.E2E_OUTBOX!, "utf8")).split("\n").filter(Boolean)
  .map((l) => JSON.parse(l) as { to: string; subject: string; text: string }).filter((m) => m.to === to);

// a phone-camera-like JPEG, drawn in the page
const photo = async (page: Page, name: string) => ({
  name, mimeType: "image/jpeg",
  buffer: Buffer.from(await page.evaluate(() => {
    const c = Object.assign(document.createElement("canvas"), { width: 1600, height: 1200 });
    const x = c.getContext("2d")!;
    for (let i = 0; i < 600; i++) { x.fillStyle = `hsl(${(i * 37) % 360},60%,${30 + (i % 40)}%)`; x.fillRect((i * 977) % 1600, (i * 613) % 1200, 80, 60); }
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  }), "base64"),
});

test("an admin and a supervisor both open the desk, and the profile names their role", async ({ browser }) => {
  for (const role of ["Admin", "Supervisor"]) {
    const page = await signIn(browser, `${role.toLowerCase()}@example.com`, undefined, DESK);
    await page.waitForURL(/\/admin$/);
    await page.goto("/admin/profile");
    await expect(page.locator("dt", { hasText: "Role" }).locator("xpath=following-sibling::dd[1]")).toHaveText(role);
  }
});

test("only the admin adds companies, technicians and supervisors, and manages staff logins", async ({ browser }) => {
  const admin = await signIn(browser, "admin@example.com", undefined, DESK);
  for (const role of ["technician", "supervisor"]) {
    const who = `${role}-${tag}@example.com`;
    await admin.goto("/admin");
    await admin.getByRole("navigation", { name: "Main" }).getByRole("link", { name: role === "technician" ? "Technicians" : "Supervisors" }).click();
    await admin.getByRole("button", { name: `Add ${role}` }).first().click();
    const sheet = admin.getByRole("dialog", { name: `Add a ${role}` });
    await sheet.getByLabel("Full name").fill(`New ${role}`);
    await sheet.getByLabel("Login email").fill(who);
    await sheet.getByRole("button", { name: `Add ${role}` }).click();
    await expect(sheet).toBeHidden();
    await expect(admin.getByText(who).first()).toBeVisible();
    const temp = (await inbox(who))[0].text.match(/Temporary password: (\S+)/)![1];
    expect(new URL((await signIn(browser, who, temp)).url()).pathname).toBe("/change-password");

    // the badge is in the row first, then again in the row's closed login sheet
    const row = admin.getByRole("row", { name: new RegExp(who) });
    const manage = async (action: string) => {
      await row.getByRole("button", { name: `Login for New ${role}` }).click();
      const login = admin.getByRole("dialog", { name: `Login for New ${role}` });
      await login.getByRole("button", { name: action }).click();
      await expect(login).toBeHidden();
    };
    await manage("Resend invite");
    await expect.poll(async () => (await inbox(who)).length).toBe(2);
    await manage("Deactivate login");
    await expect(row.getByText("Deactivated", { exact: true }).first()).toBeVisible();
    const refused = await (await browser.newContext({ baseURL: process.env.E2E_BASE, viewport: PHONE })).newPage();
    await refused.goto("/login");
    await refused.getByLabel("Email").fill(who);
    await refused.getByLabel("Password", { exact: true }).fill((await inbox(who))[1].text.match(/Temporary password: (\S+)/)![1]);
    const answer = refused.waitForResponse("**/api/auth/login");
    await refused.getByRole("button", { name: "Sign in" }).click();
    expect((await answer).status()).toBe(403);
    await manage("Reactivate login");
    await expect(row.getByText("Invite sent", { exact: true }).first()).toBeVisible();
  }

  const desk = await signIn(browser, "supervisor@example.com", undefined, DESK);
  await desk.goto("/admin/customers");
  await expect(desk.getByRole("table")).toBeVisible();
  await expect(desk.getByRole("link", { name: "Add company" })).toHaveCount(0);
  await desk.getByRole("table").getByRole("link").first().click();
  await expect(desk.getByRole("heading", { name: "Company" })).toBeVisible();
  await expect(desk.getByRole("button", { name: "Edit details" })).toBeVisible();
  await expect(desk.getByRole("button", { name: "Add showroom" })).toHaveCount(0);
  await desk.goto("/admin/technicians");
  await expect(desk.getByRole("table")).toBeVisible();
  await expect(desk.getByRole("button", { name: /^(Add|Login) / })).toHaveCount(0);
  for (const name of ["Supervisors", "Notifications", "Settings"]) await expect(desk.getByRole("link", { name })).toHaveCount(0);
  for (const path of ["/admin/customers/new", "/admin/supervisors", "/admin/notifications", "/admin/settings"]) {
    await desk.goto(path);
    await desk.waitForURL(/\/admin$/);
  }
});

test("the desk adds a company and its first showroom, whose login signs in, sets a password and sees its product", async ({ browser }) => {
  const desk = await signIn(browser, "admin@example.com", undefined, DESK);
  await desk.goto("/admin/customers/new");
  const label = (text: string) => new RegExp(`^${text}( optional)?$`);
  await desk.getByLabel(label("Company name")).first().fill(customer.company);
  await desk.getByLabel(label("Company address")).first().fill("Dubai Marina");
  await desk.getByRole("button", { name: "Save", exact: true }).click();
  await desk.waitForURL(/\/admin\/customers\/[0-9a-f-]{36}$/);

  // no showroom yet: the page is the form for the first one, with its login email, and saving sends nothing
  const first = desk.locator("section[aria-labelledby=first-room]");
  await first.getByLabel(label("Showroom name")).fill("Marina showroom");
  await first.getByLabel(label("Emirate")).selectOption("Dubai");
  await first.getByLabel(label("Login email")).fill(customer.email);
  await first.getByRole("button", { name: "Save showroom" }).click();
  // the showroom's header shows its login: the email and its chip (the Login sheet repeats both, closed)
  await expect(desk.getByText(customer.email, { exact: true })).toBeVisible();
  await expect(desk.getByText("Invite not sent", { exact: true }).first()).toBeVisible();
  expect(await inbox(customer.email)).toEqual([]);
  // the desk sends it by hand
  await desk.getByRole("button", { name: "Send invite to Marina showroom" }).click();
  await desk.getByRole("dialog", { name: "Login for Marina showroom" }).getByRole("button", { name: "Send invite" }).click();
  await expect(desk.getByText("Invite sent", { exact: true }).first()).toBeVisible();

  await desk.getByRole("button", { name: "Add device to Marina showroom" }).click();
  const sheet = desk.getByRole("dialog", { name: "Add a device to Marina showroom" });
  // a device not in the Devices list yet: "+ Add new device", first in the dropdown, adds it there without leaving this form
  await sheet.getByLabel(label("Serial number")).fill(serial);
  await sheet.getByLabel(label("Device")).selectOption({ label: "+ Add new device" });
  const fresh = desk.getByRole("dialog", { name: "New device" });
  await fresh.getByLabel(label("Device name")).fill(`Golden panel ${tag}`);
  await fresh.getByLabel(label("Model")).fill("NP-IN P2.5");
  await fresh.getByRole("button", { name: "Add to the list" }).click();
  await expect(fresh).toBeHidden();
  await expect(sheet.getByLabel(label("Device")).locator("option:checked")).toHaveText(`Golden panel ${tag}, NP-IN P2.5`);
  await expect(sheet.getByLabel(label("Serial number"))).toHaveValue(serial);
  await sheet.getByRole("button", { name: "Add device" }).click();
  await expect(desk.getByText(serial)).toBeVisible();
  const [invite, ...more] = await inbox(customer.email);
  expect(more).toEqual([]);
  const temp = invite.text.match(/Temporary password: (\S+)/)![1];

  const page = await signIn(browser, customer.email, temp);
  await page.waitForURL(/\/change-password$/);
  await expect(page.getByLabel("Current password")).toHaveCount(0);
  await page.getByLabel("New password", { exact: true }).fill(customer.password);
  await page.getByLabel("New password again").fill(customer.password);
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL(/\/portal$/);
  await page.goto("/portal/products");
  await expect(page.getByText(serial)).toBeVisible();
  // the temporary password is spent
  const again = await (await browser.newContext({ baseURL: process.env.E2E_BASE })).newPage();
  await again.goto("/login");
  await again.getByLabel("Email").fill(customer.email);
  await again.getByLabel("Password", { exact: true }).fill(temp);
  await again.getByRole("button", { name: "Sign in" }).click();
  await expect(again.getByRole("status").filter({ hasText: /\w/ })).toBeVisible();
  expect(new URL(again.url()).pathname).toBe("/login");
});

test("the customer reports a fault with a photo, and the desk reviews and assigns it", async ({ browser }) => {
  const page = await signIn(browser, customer.email, customer.password);
  await page.goto("/portal/products");
  await page.locator('main a[href^="/portal/products/"]').first().click();
  await page.getByRole("link", { name: "Report an issue" }).last().click();
  await page.getByLabel("What is wrong").selectOption({ label: "Dead pixels" });
  await page.getByLabel("Describe the issue").fill("A block of dark pixels in the lower right corner since this morning.");
  await page.locator("input[type=file]").setInputFiles([await photo(page, "IMG_101.jpg")]);
  await page.getByRole("button", { name: "Send complaint" }).click();
  await expect(page.getByRole("heading", { name: "Complaint sent" })).toBeVisible();
  ticket.no = await page.locator("main strong.ref").innerText();
  await page.getByRole("link", { name: "Track this ticket" }).click();
  await page.waitForURL(/\/portal\/tickets\/[0-9a-f-]{36}$/);
  ticket.id = page.url().split("/").pop()!;
  await expect(page.locator('img[alt^="Photos of the problem"]')).toHaveCount(1);

  const desk = await signIn(browser, "supervisor@example.com", undefined, DESK);
  await desk.goto("/admin/tickets");
  await desk.getByRole("link", { name: new RegExp(ticket.no) }).first().click();
  await desk.waitForURL(`**/admin/tickets/${ticket.id}`);
  const tech = desk.locator('section[aria-labelledby="next"] select').first();
  await tech.selectOption((await tech.locator("option", { hasText: "Arun" }).getAttribute("value"))!);
  await desk.getByLabel("Priority").selectOption("high");
  await desk.getByRole("button", { name: "Assign technician" }).click();
  await expect(desk.getByText("Assigned to Arun M.")).toBeVisible();
  // the customer's open page follows without a reload
  await expect(page.locator("section[aria-labelledby=progress]")).toContainText("Technician assigned, current step");
  await expect(page.locator("section[aria-labelledby=tech]")).toContainText("Arun M.");
});

test("the technician accepts, starts and resolves the job, and the customer confirms and rates it", async ({ browser }) => {
  const tech = await signIn(browser, "arun@example.com");
  await tech.getByRole("link", { name: new RegExp(ticket.no) }).first().click();
  await tech.waitForURL(`**/tech/jobs/${ticket.id}`);
  const tomorrow = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date(Date.now() + 864e5));
  await tech.locator("#accept-when").fill(`${tomorrow}T10:00`);
  await tech.getByRole("button", { name: "Accept job" }).click();
  await expect(tech.getByText("Technician accepted the job")).toBeVisible();
  await tech.getByRole("button", { name: "Start work" }).click();
  await expect(tech.getByText("Work started")).toBeVisible();
  const work = tech.locator('section[aria-labelledby="work"]');
  await work.locator("fieldset").nth(1).locator("input[type=file]").setInputFiles([await photo(tech, "IMG_201.jpg")]);
  await tech.getByLabel("Work notes").fill("Replaced one module and recalibrated the cabinet.");
  await tech.getByLabel("How it was fixed").selectOption("onsite");
  await tech.getByRole("button", { name: "Mark as resolved" }).click();
  await expect(tech.getByRole("heading", { name: "Resolution" })).toBeVisible();

  const page = await signIn(browser, customer.email, customer.password);
  await page.goto(`/portal/tickets/${ticket.id}`);
  await page.getByRole("button", { name: "Confirm the fix" }).click();
  await expect(page.getByRole("heading", { name: "Rate this repair" })).toBeVisible();
  await page.getByText("Very good", { exact: true }).click();
  await page.getByRole("button", { name: "Send rating" }).click();
  await expect(page.getByRole("heading", { name: "Your rating" })).toBeVisible();
  await expect(page.locator(".badge").first()).toHaveText("Closed");
  // email is for signing in only; the ticket's steps are alerts in the app
  expect((await inbox(customer.email)).map((m) => m.subject)).toEqual(["Your NAS Pixels service portal login"]);
  await page.goto("/portal/alerts");
  for (const title of [`Arun M. accepted ${ticket.no}`, `Work started on ${ticket.no}`, `${ticket.no} is resolved`]) {
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
  }
});

test("a person turns on notifications, gets one on the device, and a tap opens the ticket", async ({ browser }) => {
  const page = await signIn(browser, "arun@example.com");
  const context = page.context();
  await context.grantPermissions(["notifications"], { origin: process.env.E2E_BASE });
  const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-${tag}`;
  // stands in for the browser's push service, which a test profile can't reach
  await context.addInitScript((address) => {
    const b64 = (n: number) => btoa(String.fromCharCode(...new Uint8Array(n).fill(4))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
    // kept across page loads, as a browser keeps a subscription
    const bytes = (k: string) => Uint8Array.from(atob(k.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)).buffer;
    const key = () => sessionStorage.getItem("push-key");
    const sub = () => ({ endpoint: address, options: { applicationServerKey: bytes(key()!) }, unsubscribe: async () => { sessionStorage.removeItem("push-key"); return true; },
      toJSON: () => ({ endpoint: address, keys: { p256dh: b64(65), auth: b64(16) } }) }) as unknown as PushSubscription;
    PushManager.prototype.getSubscription = async () => (key() ? sub() : null);
    PushManager.prototype.subscribe = async (o) => {
      sessionStorage.setItem("push-key", o!.applicationServerKey as string);
      return sub();
    };
  }, endpoint);
  await page.goto("/tech/jobs");
  const banner = page.getByRole("region", { name: "Notifications" });
  await banner.getByRole("button", { name: "Turn on notifications" }).click();
  await expect(banner).toHaveCount(0);

  // the desk comments on his job, and his device hears of it
  const desk = await signIn(browser, "admin@example.com", undefined, DESK);
  const res = await desk.request.post(`/api/tickets/${ticket.id}/comments`, { headers: { origin: process.env.E2E_BASE! }, data: { note: "Thank you for the quick repair." } });
  expect(res.status()).toBe(200);
  await expect.poll(async () => (await inbox(endpoint)).at(-1)).toMatchObject({ subject: `Admin commented on ${ticket.no}`, text: `/tech/jobs/${ticket.id}` });

  // what the push service would hand to the service worker
  // (one still starting up would drop it)
  await page.evaluate(async () => { const { active } = await navigator.serviceWorker.ready; while (active!.state !== "activated") await new Promise((r) => setTimeout(r, 50)); });
  // what the worker shows is kept there: under load, a private Chrome window loses its own list of shown notifications
  const worker = context.serviceWorkers()[0];
  await worker.evaluate(() => {
    const sw = self as unknown as { registration: ServiceWorkerRegistration; shown: Notification[] };
    const show = sw.registration.showNotification.bind(sw.registration);
    sw.shown = [];
    sw.registration.showNotification = async (...a) => { await show(...a); sw.shown = await sw.registration.getNotifications(); };
  });
  const cdp = await context.newCDPSession(page);
  const registration = new Promise<string>((done) => cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations: [r] }) => r && done(r.registrationId)));
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.deliverPushMessage", { origin: process.env.E2E_BASE!, registrationId: await registration, data: JSON.stringify({ title: "New job", body: "Lines on the left", url: `/tech/jobs/${ticket.id}` }) });
  const shown = () => worker.evaluate(() => (self as unknown as { shown: Notification[] }).shown.map((n) => [n.title, n.body]));
  await expect.poll(shown).toEqual([["New job", "Lines on the left"]]);
  await worker.evaluate(() => {
    const sw = self as unknown as { shown: Notification[]; dispatchEvent: (e: Event) => boolean };
    const [notification] = sw.shown;
    const Tap = (self as unknown as { NotificationEvent: new (t: string, o: object) => Event }).NotificationEvent;
    sw.dispatchEvent(new Tap("notificationclick", { notification }));
  });
  await page.waitForURL(`**/tech/jobs/${ticket.id}`);

  // an admin writes to him, and his device and Alerts get it
  await desk.goto("/admin");
  await desk.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Notifications" }).click();
  await expect(desk.getByRole("region", { name: "Who has notifications on" }).getByRole("listitem").filter({ hasText: "Arun M." })).toContainText("1 device");
  await desk.getByRole("button", { name: "Send notification" }).click();
  await expect(desk.getByText("Choose who gets it.")).toBeVisible();
  const all = desk.getByRole("checkbox", { name: "Select all" }), techs = desk.getByRole("checkbox", { name: "Technicians" });
  await all.check();
  await expect(techs).toBeChecked();
  await desk.getByRole("button", { name: "Choose from technicians" }).click();
  await desk.getByRole("checkbox", { name: "Faisal R." }).uncheck();
  expect(await techs.evaluate((e: HTMLInputElement) => e.indeterminate)).toBe(true);
  await expect(desk.getByRole("checkbox", { name: "Showrooms" })).toBeChecked();
  await all.click();
  await expect(techs).toBeChecked();
  await all.uncheck();
  await desk.getByRole("checkbox", { name: "Arun M." }).check();
  await desk.getByLabel("Title").fill("Office closed on Friday");
  await desk.getByLabel("Message").fill("Call the duty phone for urgent jobs.");
  await desk.getByRole("button", { name: "Send notification" }).click();
  await expect(desk.getByText("Notification sent.")).toBeVisible();
  await expect(desk.getByText(/^0 of \d+ chosen$/)).toBeVisible();
  await expect(desk.getByRole("region", { name: "Sent" }).getByRole("listitem").first()).toContainText("To Arun M.: 1 person, 1 device.");
  await expect.poll(async () => (await inbox(endpoint)).at(-1)).toMatchObject({ subject: "Office closed on Friday", text: "/tech/alerts" });
  // the box keeps the latest 5; See all opens every one of them
  const box = desk.getByRole("region", { name: "Sent" });
  await expect(box.getByRole("link", { name: /See all/ })).toHaveCount(0);
  // (20 is the most one admin can send in 10 minutes; the API test covers the pages)
  for (let i = 1; i <= 19; i++) {
    expect((await desk.request.post("/api/messages", { headers: { origin: process.env.E2E_BASE! }, data: { to: ["supervisors"], title: `Notice ${i}` } })).status()).toBe(200);
  }
  await desk.reload();
  await expect(box.getByRole("listitem")).toHaveCount(5);
  await box.getByRole("link", { name: "See all 20 sent notifications" }).click();
  await desk.waitForURL("**/admin/notifications/sent");
  await expect(desk.getByRole("list", { name: "Sent notifications" }).getByRole("listitem")).toHaveCount(20);
  await expect(desk.getByText("Office closed on Friday")).toBeVisible();
  await page.goto("/tech/alerts");
  await expect(page.getByRole("listitem").filter({ hasText: "Office closed on Friday" })).toContainText("Call the duty phone");

  // the profile turns it off again
  await page.goto("/tech/profile");
  await page.getByRole("region", { name: "Notifications" }).getByRole("button", { name: "Turn off" }).click();
  await expect(page.getByRole("button", { name: "Turn on notifications" })).toHaveCount(1);
});

test("a long ticket list comes in pages, and keeps its search", async ({ browser }) => {
  // two showrooms, since one person may file 30 tickets in 10 minutes
  for (const email of ["service@example.com", "facilities@example.org"]) {
    const { request } = await signIn(browser, email);
    const [[device], [category]] = await Promise.all(["devices", "categories"].map(async (x) => (await request.get(`/api/${x}`)).json()));
    for (let i = 0; i < 26; i++) {
      const res = await request.post("/api/tickets", { headers: { origin: process.env.E2E_BASE! }, data: { deviceId: device.id, categoryId: category.id, description: `Paging sample ${i} from the tests` } });
      expect(res.status()).toBe(200);
    }
  }
  const desk = await signIn(browser, "admin@example.com", undefined, DESK);
  await desk.goto("/admin/tickets?q=paging+sample");
  const pages = desk.getByRole("navigation", { name: "Pages" });
  await expect(pages).toContainText("1 to 50 of 52");
  await expect(pages.getByRole("link", { name: "Previous" })).toHaveCount(0);
  await pages.getByRole("link", { name: "Next" }).click();
  await expect(pages).toContainText("51 to 52 of 52");
  await expect(desk.locator("tbody tr")).toHaveCount(2);
  await expect(pages.getByRole("link", { name: "Next" })).toHaveCount(0);
  await pages.getByRole("link", { name: "Previous" }).click();
  await expect(pages).toContainText("1 to 50 of 52");
});

test("a phone is asked to add the app after signing in: Android installs it, an iPhone gets the steps", async ({ browser }) => {
  const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36";
  const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
  // what Chrome sends when the app can be installed; the person accepts
  const offer = (page: Page) => page.evaluate(() => {
    dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
      prompt: async () => { document.title = "asked by the browser"; }, userChoice: Promise.resolve({ outcome: "accepted" }),
    }));
  });
  const ask = (page: Page) => page.getByRole("dialog", { name: "Add to Home Screen" });

  // every role, the desk included
  const android = await signIn(browser, "admin@example.com", undefined, PHONE, ANDROID);
  await expect(async () => { await offer(android); await expect(ask(android)).toBeVisible({ timeout: 500 }); }).toPass();
  await ask(android).getByRole("button", { name: "Cancel" }).click();
  await expect(ask(android)).toHaveCount(0);
  await android.reload();
  await android.waitForLoadState("networkidle").catch(() => {});
  await offer(android);
  await expect(ask(android)).toHaveCount(0);
  // the next sign-in asks again
  await android.context().clearCookies();
  await android.goto("/login");
  await android.getByLabel("Email").fill("admin@example.com");
  await android.getByLabel("Password", { exact: true }).fill(process.env.E2E_PASSWORD!);
  await android.getByRole("button", { name: "Sign in" }).click();
  await android.waitForURL(/\/admin$/);
  await expect(async () => { await offer(android); await expect(ask(android)).toBeVisible({ timeout: 500 }); }).toPass();
  await ask(android).getByRole("button", { name: "Add" }).click();
  await expect(android).toHaveTitle("asked by the browser");
  await expect(ask(android)).toHaveCount(0);

  const iphone = await signIn(browser, "service@example.com", undefined, PHONE, IPHONE);
  await ask(iphone).getByRole("button", { name: "Add" }).click();
  await expect(ask(iphone).getByRole("listitem")).toHaveCount(3);
  await ask(iphone).getByRole("button", { name: "Done" }).click();
  await expect(ask(iphone)).toHaveCount(0);

  // a computer isn't asked
  const desk = await signIn(browser, "admin@example.com", undefined, DESK);
  await expect(desk.getByRole("heading", { level: 1 })).toBeVisible();
  await offer(desk);
  await expect(ask(desk)).toHaveCount(0);
});

test("the security policy lets the app and R2 through, and nothing else", async ({ browser }) => {
  // every page above ran without breaking it
  expect(refused).toEqual([]);
  const page = await signIn(browser, "admin@example.com");
  await page.route(/cloudflarestorage\.com|example\.net/, (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: "ok" }));
  const reach = (url: string) => page.evaluate((u) => fetch(u).then(() => true, () => false), url);
  expect(await reach("https://bucket.account.r2.cloudflarestorage.com/photo.jpg")).toBe(true);
  expect(await reach("https://example.net/steal")).toBe(false);
});
