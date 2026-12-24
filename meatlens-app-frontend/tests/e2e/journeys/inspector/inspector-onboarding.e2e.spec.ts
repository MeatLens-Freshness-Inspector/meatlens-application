import { expect, test, type Page } from "@playwright/test";
import type { ApiSpy } from "../../../support/fixtures/app";
import { mockCommonApi, seedSignedInSession } from "../../../support/fixtures/app";

async function completeRequiredTutorial(page: Page): Promise<void> {
  await page.getByRole("button", { name: /i understand the reminder/i }).click();
  await page.getByRole("button", { name: /show my account details/i }).click();
  await page.getByRole("button", { name: /show my access code/i }).click();
  await page.getByRole("button", { name: /open help from profile/i }).click();
  await page.getByRole("button", { name: /show the camera mode action/i }).click();
  await page.getByRole("button", { name: /review inspection scope/i }).click();
  await page.getByRole("button", { name: /choose market/i }).click();
  await page.getByRole("button", { name: /review pre-scan protocol/i }).click();
  await page.getByRole("button", { name: /capture sample/i }).click();
  await page.getByRole("button", { name: /save record/i }).click();
  await page.getByRole("button", { name: /dispute result/i }).click();
  await page.getByRole("button", { name: /open record/i }).click();
  await page.getByRole("button", { name: /review saved result/i }).click();
  await page.getByRole("button", { name: /back to saved inspections/i }).click();
  await page.getByRole("button", { name: /export all inspections as pdf/i }).click();
  await page.getByRole("button", { name: /^message$/i }).click();
  await page.getByRole("button", { name: /^send$/i }).click();
}

test("requires inspectors to complete onboarding without a skip action", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
  });

  await page.goto("/inspect");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("button", { name: /skip for now/i })).toHaveCount(0);

  await page.goto("/history");
  await expect(page).toHaveURL(/\/onboarding$/);
});

test("redirects first-time inspectors to /onboarding before protected app routes", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
  });

  await page.goto("/inspect");

  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("button", { name: /i understand the reminder/i })).toBeVisible();
});

test("renders a simulated profile walkthrough instead of editable account inputs", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
  });

  await page.goto("/onboarding");
  await page.getByRole("button", { name: /i understand the reminder/i }).click();

  await expect(page.getByRole("textbox", { name: /full name/i })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: /email/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /show my account details/i })).toBeVisible();
});

test("advances through the strict guided tutorial in order", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
  });

  await page.goto("/onboarding");

  await expect(page.getByRole("button", { name: /show my account details/i })).toHaveCount(0);
  await page.getByRole("button", { name: /i understand the reminder/i }).click();

  await expect(page.getByRole("button", { name: /show my account details/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /choose market/i })).toHaveCount(0);
  await page.getByRole("button", { name: /show my account details/i }).click();

  await expect(page.getByRole("button", { name: /show my access code/i })).toBeVisible();
  await page.getByRole("button", { name: /show my access code/i }).click();
  await page.getByRole("button", { name: /open help from profile/i }).click();
  await page.getByRole("button", { name: /show the camera mode action/i }).click();
  await page.getByRole("button", { name: /review inspection scope/i }).click();
  await page.getByRole("button", { name: /choose market/i }).click();
  await expect(page.getByRole("button", { name: /review pre-scan protocol/i })).toBeVisible();
  await expect(page.getByText(/dagupan city slaughterhouse/i).first()).toBeVisible();
});

test("marks onboarding complete and opens Inspect after the required demos", async ({ page }) => {
  const spies: ApiSpy[] = [];

  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(
    page,
    {
      userId: "user-1",
      onboardingCompletedAt: null,
    },
    spies,
  );

  await page.goto("/onboarding");
  await completeRequiredTutorial(page);
  await page.getByRole("button", { name: /start inspecting/i }).click();

  await expect(page).toHaveURL(/\/inspect$/);
  await expect(page.getByRole("heading", { name: "Inspect" })).toBeVisible();

  const completionWrite = spies
    .filter((spy) => spy.method === "PUT" && spy.url.endsWith("/api/profiles/user-1"))
    .at(-1);

  expect(completionWrite?.postData ?? "").toContain("\"onboarding_completed_at\"");
});

test("lets completed inspectors bypass onboarding", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: "2026-05-31T03:00:00.000Z",
  });

  await page.goto("/inspect");

  await expect(page).toHaveURL(/\/inspect$/);
  await expect(page.getByRole("heading", { name: "Inspect" })).toBeVisible();
});

test("lets admins bypass inspector onboarding", async ({ page }) => {
  await seedSignedInSession(page, { userId: "admin-1" });
  await mockCommonApi(page, {
    userId: "admin-1",
    isAdmin: true,
    onboardingCompletedAt: null,
  });

  await page.goto("/inspect");

  await expect(page).toHaveURL(/\/inspect$/);
  await expect(page.getByRole("heading", { name: "Inspect" })).toBeVisible();
});

test("derives onboarding gating from the bootstrap payload without a separate profile read", async ({ page }) => {
  const spies: ApiSpy[] = [];

  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
    failProfileLoad: true,
  }, spies);

  await page.goto("/inspect");

  await expect(page).toHaveURL(/\/onboarding$/);
  expect(
    spies.some((spy) => spy.method === "GET" && spy.url.endsWith("/api/profiles/user-1")),
  ).toBe(false);
});

test("shows an Open Help action on the onboarding completion screen", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
  });

  await page.goto("/onboarding");
  await completeRequiredTutorial(page);

  await expect(page.getByRole("button", { name: /start inspecting/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /open help/i })).toBeVisible();
});

test("keeps inspectors on the completion screen when the completion write fails", async ({ page }) => {
  await seedSignedInSession(page, { userId: "user-1" });
  await mockCommonApi(page, {
    userId: "user-1",
    onboardingCompletedAt: null,
    failOnboardingCompletion: true,
  });

  await page.goto("/onboarding");
  await completeRequiredTutorial(page);
  await page.getByRole("button", { name: /start inspecting/i }).click();

  await expect(page.getByRole("button", { name: /start inspecting/i })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText(/failed to finish onboarding/i);
});
