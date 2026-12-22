import { easeInOut, easeOut, lerp, seg } from "@/lib/scenes/timeline";
import { createWriter } from "./dom-writer";
import type { SceneFactory } from "./types";

/**
 * Escena 01 · Tu página web: boceto → plano → código → página en vivo →
 * avisos en el celular → el dueño edita el título. Todo en un SVG 800×520.
 * El restaurante es ficticio.
 */

const NS = "http://www.w3.org/2000/svg";
type Attrs = Record<string, string | number>;
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, parent: Element, text?: string): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}

/** Aleatorio determinista: el boceto sale igual en cada visita. */
function rnd(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const BOX = {
  nav: [90, 84, 640, 16],
  title: [90, 124, 300, 46],
  sub: [90, 184, 220, 14],
  btn: [90, 214, 130, 34],
  img: [430, 116, 280, 146],
  c1: [90, 290, 190, 156],
  c2: [300, 290, 190, 156],
  c3: [510, 290, 200, 156],
} as const;
type BoxKey = keyof typeof BOX;
const TAGS: Record<BoxKey, string> = { nav: "<nav>", title: "<h1>", sub: "<p>", btn: "<button>", img: "<img>", c1: "<article>", c2: "<article>", c3: "<article>" };

let instance = 0;

const createWebScene: SceneFactory = (root, env) => {
  const uid = `ws${++instance}`;
  const w = createWriter();
  const { fonts, colors } = env;
  const fs = (n: number) => (env.compact ? Math.max(n, 11) : n);

  const svg = el("svg", { viewBox: "0 0 800 520", width: 800, height: 520 }, root);
  svg.style.position = "absolute";
  svg.style.inset = "0";
  const defs = el("defs", {}, svg);
  const grad = (id: string, a: string, b: string) => {
    const g = el("linearGradient", { id: `${uid}-${id}`, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": a }, g);
    el("stop", { offset: 1, "stop-color": b }, g);
  };
  grad("food", "#f29a3b", "#b8381f");
  grad("c1", "#e7b65a", "#8a4a1c");
  grad("c2", "#f4e2b8", "#c9893d");
  grad("c3", "#9cc46a", "#3f6b2c");
  const clip = el("clipPath", { id: `${uid}-clip` }, defs);
  el("rect", { x: 60, y: 70, width: 680, height: 400 }, clip);

  const browser = el("g", {}, svg);
  browser.style.transformOrigin = "400px 260px";
  const G = {
    sketch: el("g", { fill: "none", stroke: colors.signal, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, browser),
    plan: el("g", { fill: "none", stroke: colors.subtle, "stroke-width": 1 }, browser),
    code: el("g", {}, browser),
    live: el("g", { "clip-path": `url(#${uid}-clip)` }, browser),
    frame: el("g", { fill: "none", stroke: colors.line }, browser),
    edit: el("g", {}, browser),
    cursor: el("g", {}, browser),
  };
  const phone = el("g", {}, svg);

  /* 1 · boceto a mano */
  const r = rnd(7);
  const j = () => (r() - 0.5) * 5;
  const wob = (x: number, y: number, w: number, h: number) => `M${x + j()} ${y + j()} L${x + w + j()} ${y + j()} L${x + w + j()} ${y + h + j()} L${x + j()} ${y + h + j()} Z`;
  // pathLength=1 evita medir cada trazo (getTotalLength fuerza un layout).
  const sketch: SVGPathElement[] = [];
  const add = (d: string) => sketch.push(el("path", { d, pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 }, G.sketch));
  add(wob(60, 30, 680, 440));
  add("M60 70 L740 71");
  [78, 94, 110].forEach((cx) => add(`M${cx - 4} 50 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0`));
  add("M90 92 L140 91 M600 92 L630 93 M645 92 L675 91 M690 92 L720 92");
  add("M90 140 Q120 128 150 142 T210 140 T270 142 T330 138 M90 160 Q130 150 170 162 T250 158");
  add("M90 190 L300 189");
  add(wob(...BOX.btn));
  add(wob(...BOX.img));
  add("M430 116 L710 262 M710 116 L430 262");
  (["c1", "c2", "c3"] as const).forEach((k) => {
    const [x, y, w, h] = BOX[k];
    add(wob(x, y, w, h));
    add(`M${x + 12} ${y + h - 34} L${x + w - 40} ${y + h - 34} M${x + 12} ${y + h - 18} L${x + w - 80} ${y + h - 18}`);
  });

  /* 2 · plano */
  const plan = Object.values(BOX).map(([x, y, w, h]) => el("rect", { x, y, width: w, height: h, "stroke-dasharray": "3 4", opacity: 0 }, G.plan));
  el("rect", { x: 60, y: 30, width: 680, height: 440 }, G.frame);
  el("line", { x1: 60, y1: 70, x2: 740, y2: 70 }, G.frame);
  [78, 94, 110].forEach((cx) => el("circle", { cx, cy: 50, r: 4, fill: colors.line, stroke: "none" }, G.frame));

  /* 3 · código */
  const code: ({ rect: SVGRectElement; w: number } | { tag: SVGTextElement })[] = [];
  (Object.keys(BOX) as BoxKey[]).forEach((k, bi) => {
    const [x, y, w, h] = BOX[k];
    const rr = rnd(bi + 3);
    code.push({ tag: el("text", { x: x + 6, y: y + 12, fill: colors.signal, "font-family": fonts.mono, "font-size": 9, opacity: 0 }, G.code, TAGS[k]) });
    const lines = Math.max(0, Math.floor((h - 18) / 10));
    for (let i = 0; i < lines; i++) {
      const lw = (w - 24) * (0.3 + rr() * 0.65);
      const fill = [colors.subtle, colors.muted, colors.signal, "#6e8bff"][Math.floor(rr() * 4)];
      code.push({ rect: el("rect", { x: x + 6 + (rr() < 0.3 ? 10 : 0), y: y + 18 + i * 10, width: 0, height: 4, fill, opacity: 0.8 }, G.code), w: lw });
    }
  });

  /* 4 · página en vivo (restaurante ficticio) */
  const bg = el("rect", { x: 60, y: 70, width: 680, height: 400, fill: "#f6efe3", opacity: 0 }, G.live);
  const parts: SVGElement[] = [];
  const lv = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, text?: string) => {
    const e = el(tag, { ...attrs, opacity: 0 }, G.live, text);
    parts.push(e);
    return e;
  };
  lv("text", { x: 90, y: 97, "font-family": fonts.display, "font-weight": 800, "font-size": fs(13), fill: "#2b1a10" }, "FOGÓN CALEÑO");
  lv("text", { x: 560, y: 97, "font-family": fonts.display, "font-size": 10, fill: "#6b5444" }, "Menú    Reservas    Contacto");
  const titleA = lv("text", { x: 90, y: 150, "font-family": fonts.display, "font-weight": 800, "font-size": 34, fill: "#2b1a10" }, "Sabor del");
  const titleB = lv("text", { x: 90, y: 180, "font-family": fonts.serif, "font-style": "italic", "font-size": 32, fill: "#b8381f" }, "Pacífico");
  lv("text", { x: 90, y: 202, "font-family": fonts.display, "font-size": 10, fill: "#6b5444" }, "Cocina tradicional en el barrio San Antonio, Cali");
  lv("rect", { x: 90, y: 214, width: 130, height: 34, rx: 17, fill: "#b8381f" });
  lv("text", { x: 155, y: 235, "text-anchor": "middle", "font-family": fonts.display, "font-weight": 700, "font-size": fs(11), fill: "#fff" }, "Reservar mesa");
  lv("rect", { x: 430, y: 116, width: 280, height: 146, rx: 6, fill: `url(#${uid}-food)` });
  lv("circle", { cx: 570, cy: 189, r: 52, fill: "#f6efe3" });
  lv("circle", { cx: 570, cy: 189, r: 38, fill: "#e9a24a" });
  lv("circle", { cx: 556, cy: 180, r: 9, fill: "#7a2d14" });
  lv("circle", { cx: 582, cy: 198, r: 7, fill: "#3f6b2c" });
  (
    [
      ["c1", "c1", "Sancocho de gallina", "$32.000"],
      ["c2", "c2", "Encocado de pescado", "$38.000"],
      ["c3", "c3", "Arroz atollado", "$29.000"],
    ] as const
  ).forEach(([k, g, name, price]) => {
    const [x, y, w, h] = BOX[k];
    lv("rect", { x, y, width: w, height: h, rx: 6, fill: "#fff" });
    lv("rect", { x: x + 8, y: y + 8, width: w - 16, height: h - 62, rx: 4, fill: `url(#${uid}-${g})` });
    lv("text", { x: x + 12, y: y + h - 34, "font-family": fonts.display, "font-weight": 700, "font-size": fs(11), fill: "#2b1a10" }, name);
    lv("text", { x: x + 12, y: y + h - 16, "font-family": fonts.mono, "font-size": fs(10), fill: "#b8381f" }, price);
  });

  /* 6 · a tu medida: lo que el cliente pide y la página que se ajusta */
  const ask = el("g", { opacity: 0 }, G.edit);
  el("rect", { x: 232, y: 210, width: 186, height: 44, rx: 10, fill: colors.paper, stroke: colors.signal, "stroke-width": 1.2 }, ask);
  el("path", { d: "M248 254 L244 264 L258 254 Z", fill: colors.paper, stroke: colors.signal, "stroke-width": 1.2, "stroke-linejoin": "round" }, ask);
  el("rect", { x: 247, y: 252, width: 14, height: 3, fill: colors.paper }, ask);
  el("text", { x: 244, y: 226, "font-family": fonts.mono, "font-size": fs(8), fill: colors.signal }, ask, "TÚ PIDES");
  el("text", { x: 244, y: 244, "font-family": fonts.display, "font-weight": 700, "font-size": fs(11), fill: colors.ink }, ask, "«Que se vea el plato del día»");
  const selBox = el("rect", { x: 84, y: 116, width: 312, height: 72, fill: "none", stroke: "#2d6bff", "stroke-width": 1.5, "stroke-dasharray": "4 3", opacity: 0 }, G.edit);
  const caret = el("rect", { x: 0, y: 124, width: 2, height: 30, fill: "#2d6bff", opacity: 0 }, G.edit);
  const saved = el("g", { opacity: 0 }, G.edit);
  el("rect", { x: 240, y: 426, width: 200, height: 30, rx: 15, fill: colors.paper }, saved);
  el("text", { x: 340, y: 445, "text-anchor": "middle", "font-family": fonts.mono, "font-size": fs(10), fill: colors.signal }, saved, "✓ HECHA A TU MEDIDA");

  /* cursor */
  const cursor = el("g", {}, G.cursor);
  el("path", { d: "M0 0 L0 18 L5 13 L9 22 L12 21 L8 12 L15 12 Z", fill: "#fff", stroke: colors.paper, "stroke-width": 1.2 }, cursor);
  const ring = el("circle", { cx: 155, cy: 231, r: 10, fill: "none", stroke: "#b8381f", "stroke-width": 2, opacity: 0 }, G.cursor);

  /* 5 · celular con avisos */
  el("rect", { x: 590, y: 110, width: 170, height: 340, rx: 26, fill: colors.paper, stroke: "#3a3935", "stroke-width": 2 }, phone);
  el("rect", { x: 598, y: 118, width: 154, height: 324, rx: 20, fill: "#121210" }, phone);
  el("rect", { x: 648, y: 124, width: 54, height: 12, rx: 6, fill: colors.paper }, phone);
  el("text", { x: 675, y: 190, "text-anchor": "middle", "font-family": fonts.display, "font-weight": 700, "font-size": 34, fill: colors.ink }, phone, "7:42");
  el("text", { x: 675, y: 208, "text-anchor": "middle", "font-family": fonts.display, "font-size": fs(10), fill: colors.subtle }, phone, "sábado, 14 de marzo");
  const toasts = (
    [
      ["GOOGLE", "Te encontraron", "«restaurante pacífico cali»"],
      ["WHATSAPP", "Nuevo mensaje", "«¿Hay mesa para 4 hoy?»"],
      ["FORMULARIO", "Reserva recibida", "Sábado · 8:00 p. m."],
    ] as const
  ).map(([src, title, body], i) => {
    const g = el("g", { opacity: 0 }, phone);
    const y = 226 + i * 62;
    el("rect", { x: 604, y, width: 142, height: 54, rx: 12, fill: "#1f1f1c", stroke: colors.line }, g);
    el("rect", { x: 612, y: y + 9, width: 14, height: 14, rx: 4, fill: i === 1 ? "#25d366" : colors.signal }, g);
    el("text", { x: 632, y: y + 20, "font-family": fonts.mono, "font-size": 7, fill: colors.subtle }, g, src);
    el("text", { x: 612, y: y + 35, "font-family": fonts.display, "font-weight": 700, "font-size": env.compact ? 11 : 9, fill: colors.ink }, g, title);
    el("text", { x: 612, y: y + 47, "font-family": fonts.display, "font-size": 8, fill: colors.muted }, g, body);
    return g;
  });

  // Ancho del título medido en un canvas aparte: getComputedTextLength forzaría layout.
  const meter = document.createElement("canvas").getContext("2d")!;
  const textWidth = (t: SVGTextElement) => {
    meter.font = t === titleA ? `800 34px ${fonts.display}` : `italic 32px ${fonts.serif}`;
    return meter.measureText(t.textContent ?? "").width;
  };

  /** Texto a medio editar: primero borra lo anterior, luego escribe lo nuevo. */
  const typed = (e: number, from: string, to: string) =>
    e < 0.4 ? from.slice(0, Math.round(from.length * (1 - e / 0.4))) : to.slice(0, Math.round((to.length * (e - 0.4)) / 0.6));

  return {
    phases: [
      { at: 0, label: "Boceto" },
      { at: 0.16, label: "Plano" },
      { at: 0.32, label: "Código" },
      { at: 0.48, label: "En vivo" },
      { at: 0.64, label: "Te escriben" },
      { at: 0.82, label: "A tu medida" },
    ],
    draw(p) {
      sketch.forEach((path, i) => {
        w.style(path, "stroke-dashoffset", String(1 - easeOut(seg(p, 0.01 + i * 0.005, 0.09 + i * 0.005))));
      });
      w.style(G.sketch, "opacity", String((1 - seg(p, 0.17, 0.23) * 0.85) * (1 - seg(p, 0.48, 0.53))));
      plan.forEach((e, i) => w.attr(e, "opacity", String(easeOut(seg(p, 0.16 + i * 0.007, 0.23 + i * 0.007)) * (1 - seg(p, 0.5, 0.54)))));
      w.style(G.frame, "opacity", String(seg(p, 0.2, 0.26)));

      const ci = seg(p, 0.3, 0.46);
      code.forEach((c, i) => {
        const a = (i / code.length) * 0.8;
        const t = easeOut(seg(ci, a, a + 0.2));
        if ("rect" in c) w.attr(c.rect, "width", String(c.w * t));
        else w.attr(c.tag, "opacity", String(t));
      });
      w.style(G.code, "opacity", String(1 - seg(p, 0.5, 0.54)));

      w.attr(bg, "opacity", String(easeOut(seg(p, 0.48, 0.55))));
      parts.forEach((e, i) => w.attr(e, "opacity", String(easeOut(seg(p, 0.49 + i * 0.002, 0.55 + i * 0.002)))));

      // Cursor: un visitante reserva mesa.
      const c1 = easeInOut(seg(p, 0.55, 0.62));
      w.attr(cursor, "transform", `translate(${lerp(520, 150, c1)} ${lerp(420, 228, c1)})`);
      w.style(G.cursor, "opacity", String(seg(p, 0.55, 0.57) * (1 - seg(p, 0.68, 0.7))));
      const click = seg(p, 0.62, 0.66);
      w.attr(ring, "opacity", String(click > 0 && click < 1 ? 1 - click : 0));
      w.attr(ring, "r", String(10 + click * 22));

      const pin = easeOut(seg(p, 0.64, 0.7));
      w.style(browser, "transform", `translateX(${-70 * pin}px) scale(${1 - 0.08 * pin})`);
      w.style(phone, "transform", `translateX(${(1 - pin) * 260}px)`);
      w.style(phone, "opacity", String(pin));
      toasts.forEach((g, i) => {
        const t = easeOut(seg(p, 0.69 + i * 0.035, 0.73 + i * 0.035));
        w.attr(g, "opacity", String(t));
        w.style(g, "transform", `translateY(${(1 - t) * -14}px)`);
      });

      // Llega el pedido del cliente y la página se rehace a su gusto.
      const asked = easeOut(seg(p, 0.82, 0.86));
      w.attr(ask, "opacity", String(asked));
      w.attr(ask, "transform", `translate(0 ${(1 - asked) * 10})`);
      const ed = seg(p, 0.87, 0.96);
      w.attr(selBox, "opacity", String(seg(p, 0.86, 0.88) * (1 - seg(p, 0.96, 0.98))));
      w.text(titleA, ed < 0.5 ? typed(ed * 2, "Sabor del", "Hoy hay") : "Hoy hay");
      w.text(titleB, ed < 0.5 ? "Pacífico" : typed((ed - 0.5) * 2, "Pacífico", "sancocho"));
      if (ed > 0 && ed < 1) {
        const target = ed < 0.5 ? titleA : titleB;
        w.attr(caret, "x", String(92 + textWidth(target)));
        w.attr(caret, "y", ed < 0.5 ? "124" : "154");
        w.attr(caret, "opacity", "1");
      } else w.attr(caret, "opacity", "0");
      w.attr(saved, "opacity", String(easeOut(seg(p, 0.95, 0.99))));
    },
    destroy() {
      root.replaceChildren();
    },
  };
};

export default createWebScene;
