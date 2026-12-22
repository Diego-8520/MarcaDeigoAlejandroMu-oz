import { describe, expect, it } from "vitest";
import { brokenLinkMessage, contactHrefFromPath, sanitizeFromPath } from "./not-found";

describe("sanitizeFromPath", () => {
  it("acepta rutas internas", () => {
    expect(sanitizeFromPath("/proyectos/no-existe")).toBe("/proyectos/no-existe");
    expect(sanitizeFromPath("/algo?x=1")).toBe("/algo?x=1");
  });

  it("rechaza valores vacíos, externos o con caracteres raros", () => {
    expect(sanitizeFromPath(null)).toBeNull();
    expect(sanitizeFromPath("")).toBeNull();
    expect(sanitizeFromPath("https://evil.com")).toBeNull();
    expect(sanitizeFromPath("//evil.com")).toBeNull();
    expect(sanitizeFromPath("/a b")).toBeNull();
    expect(sanitizeFromPath("/<script>")).toBeNull();
  });

  it("rechaza rutas de más de 200 caracteres", () => {
    expect(sanitizeFromPath("/" + "a".repeat(199))).not.toBeNull();
    expect(sanitizeFromPath("/" + "a".repeat(200))).toBeNull();
  });
});

describe("contactHrefFromPath", () => {
  it("lleva al formulario con motivo otro y la ruta codificada", () => {
    expect(contactHrefFromPath("/algo-roto")).toBe("/contacto?motivo=otro&desde=%2Falgo-roto");
  });

  it("omite una ruta inválida", () => {
    expect(contactHrefFromPath("https://evil.com")).toBe("/contacto?motivo=otro");
  });
});

describe("brokenLinkMessage", () => {
  it("incluye la ruta", () => {
    expect(brokenLinkMessage("/x")).toBe("Hola Diego, llegué a una página que no existe (/x). Buscaba…");
  });
});
