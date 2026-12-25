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

async function signIn(browser: Browser, email: string, password = process.env.E2E_PASSWORD!, viewport = PHONE) {
  const page = await (await browser.newContext({ baseURL: process.env.E2E_BASE, viewport })).newPage();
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
  for (const name of ["Supervisors", "Settings"]) await expect(desk.getByRole("link", { name })).toHaveCount(0);
  for (const path of ["/admin/customers/new", "/admin/supervisors", "/admin/settings"]) {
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

  // no showroom yet: the page is the form for the first one, with its login email, and saving sends the invite
  const first = desk.locator("section[aria-labelledby=first-room]");
  await first.getByLabel(label("Showroom name")).fill("Marina showroom");
  await first.getByLabel(label("Emirate")).selectOption("Dubai");
  await first.getByLabel(label("Login email")).fill(customer.email);
  await first.getByRole("button", { name: "Save showroom" }).click();
  // the showroom's header shows its login: the email and its chip (the Login sheet repeats both, closed)
  await expect(desk.getByText(customer.email, { exact: true })).toBeVisible();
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
  const [invite] = await inbox(customer.email);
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
  // the customer heard about each step by email; under review and assigned are in the app only (§8)
  const subjects = (await inbox(customer.email)).map((m) => m.subject);
  expect(subjects).toEqual([
    "Your NAS Pixels service portal login", `Arun M. accepted ${ticket.no}`, `Work started on ${ticket.no}`, `${ticket.no} is resolved`,
  ]);
});
