import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("Fase 15 — header keamanan", () => {
  it("respons API memuat header keamanan dasar dan tidak membocorkan X-Powered-By", async () => {
    const res = await request(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("body JSON lebih dari 100 KB ditolak", async () => {
    const besar = { identifier: "x".repeat(150 * 1024), password: "y" };
    const res = await request(createApp()).post("/api/auth/login").send(besar);
    expect(res.status).toBe(413);
  });
});
