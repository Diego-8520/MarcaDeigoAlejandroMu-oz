import { easeInOut, easeOut, lerp, seg } from "@/lib/scenes/timeline";
import { createWriter } from "./dom-writer";
import type { SceneFactory } from "./types";

/**
 * Escena 03 · Sistemas a la medida: archivos y chats regados → se alinean →
 * se vuelven las piezas de un panel → cada rol ve solo lo suyo. Hecha con
 * elementos HTML para que el texto del panel quede nítido a cualquier escala.
 * Los datos son ficticios.
 */

const CARD_BG = "#1b1b19";
const CARD_BG_DIM = "#161614";
const EDGE = "#2f2e2a";
const EDGE_ON = "#3a3935";
const SURFACE = "#121210";
const ALERT = "#ff6b5a";

function rnd(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const FILES = [
  ["ventas_final_v3.xlsx", "#1f9d55"],
  ["Grupo: Pedidos", "#25d366"],
  ["inventario.xlsx", "#1f9d55"],
  ["clientes_2024.xlsx", "#1f9d55"],
  ["Chat: Proveedor", "#25d366"],
  ["cuentas.docx", "#4c7dff"],
  ["pedidos_mayo.xlsx", "#1f9d55"],
  ["Chat: Bodega", "#25d366"],
  ["notas.txt", "#86837c"],
  ["facturas.pdf", "#e5484d"],
  ["Chat: Ventas", "#25d366"],
] as const;

/** Lugar de cada archivo dentro del panel final: [x, y, ancho, alto]. */
const DASH = [
  [28, 56, 120, 436],
  [164, 64, 138, 78],
  [314, 64, 138, 78],
  [464, 64, 138, 78],
  [614, 64, 138, 78],
  [164, 154, 438, 200],
  [614, 154, 138, 200],
  [164, 366, 588, 24],
  [164, 396, 588, 24],
  [164, 426, 588, 24],
  [164, 456, 588, 24],
] as const;

/** Piezas que el rol «bodega» no ve: ventas del mes (KPI 2) y la gráfica (5). */
const LOCKED = new Set([2, 5]);

const createSistemasScene: SceneFactory = (root, env) => {
  const { fonts, colors } = env;
  const big = env.compact ? 1.4 : 1;
  const r = rnd(5);
  const w = createWriter();

  const div = (css: Partial<CSSStyleDeclaration>, parent: HTMLElement = root) => {
    const d = document.createElement("div");
    Object.assign(d.style, css);
    parent.appendChild(d);
    return d;
  };

  const shell = div({ position: "absolute", left: "20px", top: "20px", width: "760px", height: "480px", border: `1px solid ${colors.line}`, borderRadius: "10px", background: SURFACE, opacity: "0" });
  const bar = div({ height: "28px", borderBottom: `1px solid ${colors.line}`, display: "flex", alignItems: "center", gap: "6px", padding: "0 10px" }, shell);
  for (let i = 0; i < 3; i++) div({ width: "8px", height: "8px", borderRadius: "50%", background: colors.line }, bar);
  const url = document.createElement("span");
  Object.assign(url.style, { marginLeft: "10px", color: colors.subtle, font: `500 9px ${fonts.mono}` });
  url.textContent = "tunegocio.app/panel";
  bar.appendChild(url);

  const pieces = FILES.map(([name, color], i) => {
    const d = div({ position: "absolute", left: "0", top: "0", display: "flex", alignItems: "center", gap: "8px", padding: "0 10px", background: CARD_BG, border: `1px solid ${EDGE}`, borderRadius: "6px", overflow: "hidden", willChange: "transform" });
    const ic = div({ flex: "none", width: "16px", height: "16px", borderRadius: "4px", background: color }, d);
    const lb = document.createElement("span");
    Object.assign(lb.style, { font: `500 ${11 * big}px ${fonts.mono}`, color: colors.ink, whiteSpace: "nowrap" });
    lb.textContent = name;
    d.appendChild(lb);
    const w = 150 + r() * 40;
    return { d, ic, lb, sc: { x: 30 + r() * 560, y: 20 + r() * 440, w, h: 34, rot: (r() - 0.5) * 28 }, row: { x: 180, y: 44 + i * 38, w: 440, h: 30 }, ds: DASH[i] };
  });

  const dash = div({ position: "absolute", inset: "0", pointerEvents: "none" });
  const T = (txt: string, left: number, top: number, css: Partial<CSSStyleDeclaration> = {}) => {
    const s = document.createElement("span");
    Object.assign(s.style, { position: "absolute", whiteSpace: "nowrap", left: `${left}px`, top: `${top}px` }, css);
    s.textContent = txt;
    dash.appendChild(s);
    return s;
  };
  const label = (size = 9) => ({ font: `500 ${size * big}px ${fonts.mono}`, color: colors.subtle, letterSpacing: "0.06em" });

  ["Inicio", "Pedidos", "Inventario", "Clientes", "Reportes"].forEach((n, i) =>
    T(n, 44, 92 + i * 28, { font: `${i === 1 ? 700 : 500} 12px ${fonts.display}`, color: i === 1 ? colors.signal : colors.muted }),
  );
  T("TU NEGOCIO", 44, 68, label());
  const kpis = (
    [
      ["PEDIDOS HOY", 48, false],
      ["VENTAS DEL MES", 24.6, true],
      ["POR DESPACHAR", 12, false],
      ["CLIENTES", 312, false],
    ] as const
  ).map(([l, val, money], i) => ({
    l: T(l, 176 + i * 150, 76, label()),
    v: T("0", 176 + i * 150, 96, { font: `800 26px ${fonts.display}`, color: colors.ink }),
    val,
    money,
  }));
  T("PEDIDOS · ÚLTIMOS 12 DÍAS", 178, 166, label());
  const bars = Array.from({ length: 12 }, (_, i) => {
    const h = 40 + Math.abs(Math.sin(i * 1.3)) * 90 + i * 4;
    return T("", 184 + i * 34, 340, { width: "20px", height: `${h}px`, background: i === 11 ? colors.signal : EDGE_ON, transformOrigin: "50% 100%", transform: "translateY(-100%) scaleY(0)", borderRadius: "3px 3px 0 0" });
  });
  T("STOCK BAJO", 626, 166, { ...label(), color: ALERT });
  ["Arroz · 3 u.", "Aceite · 5 u.", "Panela · 4 u."].forEach((s, i) => T(s, 626, 190 + i * 24, { font: `500 ${12 * big}px ${fonts.display}`, color: colors.ink }));
  const rows = [
    ["#1042", "Marta Gómez", "2 productos", "Enviado"],
    ["#1043", "Luis Pérez", "5 productos", "En bodega"],
    ["#1044", "Ana Ruiz", "1 producto", "Pagado"],
    ["#1045", "Jorge Mena", "3 productos", "Nuevo"],
  ].map((cells, i) =>
    cells.map((v, j) =>
      T(v, 176 + [0, 80, 280, 470][j], 370 + i * 30, {
        font: `${j === 1 ? 600 : 500} 11px ${j === 0 || j === 3 ? fonts.mono : fonts.display}`,
        color: j === 3 ? colors.signal : colors.ink,
      }),
    ),
  );
  const role = T("VIENDO COMO: BODEGA", 600, 30, { font: `500 ${9 * big}px ${fonts.mono}`, color: colors.paper, background: colors.signal, padding: "5px 8px", borderRadius: "4px" });
  const locks = [...LOCKED].map((i) => T("🔒 SOLO ADMINISTRACIÓN", DASH[i][0] + 12, DASH[i][1] + DASH[i][3] - 20, { font: `500 ${9 * big}px ${fonts.mono}`, color: colors.muted }));

  return {
    phases: [
      { at: 0, label: "Todo regado" },
      { at: 0.3, label: "Se reúne" },
      { at: 0.55, label: "Un solo sistema" },
      { at: 0.82, label: "Cada quien ve lo suyo" },
    ],
    // Los archivos flotan mientras siguen regados.
    idle: (p) => p < 0.5,
    draw(p, time) {
      w.style(shell, "opacity", easeOut(seg(p, 0.55, 0.62)));
      const perm = easeOut(seg(p, 0.84, 0.9));
      const dimLocked = String(1 - perm * 0.75);

      pieces.forEach((o, i) => {
        const t1 = easeInOut(seg(p, 0.28 + i * 0.008, 0.4 + i * 0.008));
        const t2 = easeInOut(seg(p, 0.55 + i * 0.008, 0.68 + i * 0.008));
        const float = (1 - t1) * Math.sin(time * 0.0011 + i * 1.7) * 5;
        const [dx, dy, dw, dh] = o.ds;
        const X = lerp(lerp(o.sc.x, o.row.x, t1), dx, t2);
        const Y = lerp(lerp(o.sc.y, o.row.y, t1) + float, dy, t2);
        const Wd = lerp(lerp(o.sc.w, o.row.w, t1), dw, t2);
        const Hd = lerp(lerp(o.sc.h, o.row.h, t1), dh, t2);
        const R = lerp(o.sc.rot, 0, t1);
        w.style(o.d, "transform", `translate(${X}px,${Y}px) rotate(${R}deg)`);
        w.style(o.d, "width", `${Wd}px`);
        w.style(o.d, "height", `${Hd}px`);
        const labelA = 1 - seg(p, 0.55 + i * 0.008, 0.6 + i * 0.008);
        w.style(o.lb, "opacity", labelA);
        w.style(o.ic, "opacity", labelA);
        w.style(o.d, "border-color", i === 5 && p > 0.62 ? EDGE_ON : EDGE);
        w.style(o.d, "opacity", LOCKED.has(i) ? dimLocked : "1");
        w.style(o.d, "background", i === 0 && p > 0.6 ? CARD_BG_DIM : CARD_BG);
      });

      w.style(dash, "opacity", seg(p, 0.66, 0.72));
      kpis.forEach((k, i) => {
        const v = k.val * easeOut(seg(p, 0.68 + i * 0.02, 0.8 + i * 0.02));
        w.text(k.v, k.money ? `$${v.toFixed(1).replace(".", ",")} M` : String(Math.round(v)));
        w.style(k.v, "opacity", i === 1 ? dimLocked : "1");
        w.style(k.l, "opacity", i === 1 ? dimLocked : "1");
      });
      bars.forEach((b, i) => {
        w.style(b, "transform", `translateY(-100%) scaleY(${easeOut(seg(p, 0.7 + i * 0.008, 0.78 + i * 0.008))})`);
        w.style(b, "opacity", dimLocked);
      });
      rows.forEach((row, i) => row.forEach((s) => w.style(s, "opacity", easeOut(seg(p, 0.72 + i * 0.015, 0.76 + i * 0.015)))));
      w.style(role, "opacity", perm);
      locks.forEach((l) => w.style(l, "opacity", perm));
    },
    destroy() {
      root.replaceChildren();
    },
  };
};

export default createSistemasScene;
