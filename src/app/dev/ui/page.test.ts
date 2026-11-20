import { afterEach, expect, it, vi } from "vitest";
import { notFound } from "next/navigation";
import { getMessages } from "@/i18n/server";
import DevUiPage from "./page";

vi.mock("next/navigation", () => ({ notFound: vi.fn(() => { throw new Error("404"); }) }));
vi.mock("@/i18n/server", () => ({ getMessages: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("renvoie 404 en production avant de charger le catalogue", async () => {
  vi.stubEnv("NODE_ENV", "production");
  await expect(DevUiPage()).rejects.toThrow("404");
  expect(notFound).toHaveBeenCalledOnce();
  expect(getMessages).not.toHaveBeenCalled();
});
