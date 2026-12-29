import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { museInstructions } from "../muse-instructions";

const MUSE_API = path.resolve(__dirname, "../../../../app/api/muse");

/** Every folder with a route.ts under app/api/muse, as "/transactions/{id}". */
function museRoutes(dir = MUSE_API, prefix = ""): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [];
    const name = entry.name.startsWith("[") ? "{id}" : entry.name;
    const route = `${prefix}/${name}`;
    const own = fs.existsSync(path.join(dir, entry.name, "route.ts")) ? [route] : [];
    return [...own, ...museRoutes(path.join(dir, entry.name), route)];
  });
}

describe("museInstructions", () => {
  const text = museInstructions("https://app.example.com/");

  it("points Muse at this app's API without a doubled slash", () => {
    expect(text).toContain("Base: https://app.example.com/api/muse\n");
  });

  it("documents every Muse route", () => {
    const routes = museRoutes();
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) expect(text, route).toContain(` ${route}`);
  });

  it("never asks for the token in the chat", () => {
    expect(text).toContain("nunca o peça nem o mostre no chat");
  });
});
