import { between, int, pick, type Rng } from "@/lib/rng"
import type { ArtStyle, Traits } from "@/lib/market/types"
import { circle, ellipse, line, mix, n, path, poly, ramp, rect } from "./svg"

type Painter = (traits: Traits, r: Rng) => string

const INK = "#1d1424"

const rizzlers: Painter = (t, r) => {
  const bg = { Peach: "#ffb59a", Sky: "#8ec9f5", Mint: "#93dcb8", Lilac: "#c3aef5", Butter: "#fbd86b", Raspberry: "#e8336d" }[t.Backdrop]!
  const skin = { Umber: "#7a452c", Sand: "#efc198", Honey: "#d39254", Rose: "#f4b3a2", Cocoa: "#54301f", Lavender: "#a993ea", Gold: "#f2b91f" }[t.Skin]!
  const shade = mix(skin, INK, 0.22)
  const cloth = pick(r, ["#23408e", "#0f6b57", "#c22f4c", "#f4ede1", "#3a2a4d", "#e07a2c"])
  const hair = pick(r, ["#1f1520", "#4a2417", "#b0472a", "#e8c66a", "#e9e4ee", "#2f5fd0"])
  const hat = pick(r, ["#e0392f", "#1e7f6d", "#2b3fae", "#f0a72b"])
  let o = rect(0, 0, 400, 400, bg) + circle(200, 205, 165, mix(bg, "#ffffff", 0.3))
  if (t.Hair === "Bob") o += path("M100 190C95 95 145 62 200 62S305 95 300 190L306 290C306 306 270 306 262 292L138 292C130 306 94 306 94 290Z", hair)
  if (t.Hair === "Curls") for (const [x, y] of [[112, 180], [104, 140], [288, 180], [296, 140]]) o += circle(x, y, 27, hair)
  // Body
  const body = t.Outfit === "Tuxedo" ? "#201825" : cloth
  o += path("M50 400C50 338 108 312 168 304L232 304C292 312 350 338 350 400Z", body)
  o += path("M170 245H230V310C230 330 170 330 170 310Z", shade)
  if (t.Outfit === "Crewneck") o += line("M162 306C166 340 234 340 238 306", mix(cloth, INK, 0.25), 11)
  if (t.Outfit === "Turtleneck") o += rect(160, 280, 80, 48, mix(cloth, INK, 0.12), 'rx="14"') + line("M170 304H230", mix(cloth, INK, 0.3), 4)
  if (t.Outfit === "Collar") o += poly([[166, 300], [200, 342], [168, 366], [138, 314]], "#fffaf2") + poly([[234, 300], [200, 342], [232, 366], [262, 314]], "#fffaf2")
  if (t.Outfit === "Varsity") o += path("M50 400C50 350 86 326 122 314L132 400Z", "#fffaf2") + path("M350 400C350 350 314 326 278 314L268 400Z", "#fffaf2") + line("M164 306C168 336 232 336 236 306", "#fffaf2", 9) + `<text x="228" y="386" font-family="Georgia,serif" font-weight="700" font-size="42" fill="#fffaf2">R</text>`
  if (t.Outfit === "Tuxedo") o += poly([[168, 304], [232, 304], [200, 400]], "#fffaf2") + poly([[200, 338], [170, 322], [170, 356]], "#e8336d") + poly([[200, 338], [230, 322], [230, 356]], "#e8336d")
  // Head
  o += circle(124, 200, 19, shade) + circle(276, 200, 19, skin)
  o += rect(126, 92, 148, 190, skin, 'rx="70"')
  o += path("M126 162C126 240 150 282 200 282C160 262 146 220 146 120C134 132 126 146 126 162Z", shade, 'opacity=".55"')
  // Hair
  if (t.Hair === "Buzz") o += path("M126 168C124 112 156 86 200 86S276 112 274 168C262 132 240 124 200 124S138 132 126 168Z", hair)
  if (t.Hair === "Quiff") o += path("M122 172C108 104 142 70 178 74C196 40 274 40 290 88C300 122 284 146 276 172C270 142 258 128 232 130C194 134 150 122 138 138C130 148 126 158 122 172Z", hair)
  if (t.Hair === "Curls") for (const [x, y, s] of [[128, 118, 30], [156, 88, 32], [200, 76, 34], [244, 88, 32], [272, 118, 30], [178, 110, 24], [222, 110, 24]]) o += circle(x, y, s, hair)
  if (t.Hair === "Bob") o += path("M124 176C122 108 156 84 200 84S278 108 276 176C262 142 244 138 200 138S138 142 124 176Z", hair)
  if (t.Hair === "Beanie") o += path("M120 142C120 82 154 54 200 54S280 82 280 142Z", hat) + rect(112, 124, 176, 34, mix(hat, INK, 0.22), 'rx="15"') + circle(200, 50, 17, "#fffaf2")
  if (t.Hair === "Bucket hat") o += path("M142 72H258L276 132H124Z", hat) + path("M124 128H276L316 168C250 150 150 150 84 168Z", mix(hat, INK, 0.2))
  if (t.Hair === "Crown") o += path("M126 134L114 58L158 94L200 40L242 94L286 58L274 134Z", "#f7c531") + rect(126, 120, 148, 18, "#d9961a") + circle(200, 86, 9, "#e8336d")
  // Face
  const brow = t.Skin === "Cocoa" || t.Skin === "Umber" ? "#1b0f12" : mix(INK, skin, 0.12)
  const eye = (x: number, look = 0) => ellipse(x, 192, 17, 14, "#fffdf8") + circle(x + look, 193, 8, INK)
  if (t.Eyes === "Wink") o += eye(168, 3) + line("M216 196C224 184 242 184 250 194", brow, 7) + line("M150 164C160 154 176 156 184 162", brow, 7) + line("M216 170C226 164 240 166 248 172", brow, 7)
  if (t.Eyes === "Side-eye") o += eye(168, 8) + eye(232, 8) + line("M150 170L186 172", brow, 7) + line("M214 160C224 152 242 154 250 164", brow, 7)
  if (t.Eyes === "Sleepy") o += eye(168) + eye(232) + path("M149 192A19 16 0 0 1 187 192Z", shade) + path("M213 192A19 16 0 0 1 251 192Z", shade) + line("M150 166H184M216 166H250", brow, 6)
  if (t.Eyes === "Shades") o += path("M136 174H264V190C264 222 214 222 208 190H192C186 222 136 222 136 190Z", INK) + line("M150 200L166 182M222 200L238 182", "#ffffff", 5, 'opacity=".5"')
  if (t.Eyes === "Starry") for (const x of [168, 232]) o += star(x, 192, 21, 9, 5, "#fffdf8") + star(x, 192, 12, 5, 5, "#e8336d")
  o += line("M202 196C210 212 212 220 198 222", mix(skin, INK, 0.42), 6)
  if (t.Mouth === "Smirk") o += line("M176 248C194 256 218 252 232 236", brow, 7)
  if (t.Mouth === "Grin") o += path("M168 238H234C232 268 176 270 168 238Z", INK) + path("M173 240H230C228 250 177 251 173 240Z", "#fffdf8")
  if (t.Mouth === "Whistle") o += ellipse(204, 248, 9, 11, INK) + line("M286 226V196L304 190V220", INK, 5) + circle(280, 227, 8, INK) + circle(298, 221, 8, INK)
  if (t.Mouth === "Toothpick") o += line("M176 246C194 254 216 250 228 240", brow, 7) + line("M220 246L278 258", "#f7dfa8", 5)
  if (t.Mouth === "Rose") o += line("M172 248C192 256 214 252 232 240", brow, 7) + line("M160 254L262 240", "#1e7f4d", 6) + circle(276, 236, 20, "#e0253f") + line("M266 238C270 224 286 226 284 238C282 246 272 244 274 237", "#8d0f27", 4)
  return o
}

function star(cx: number, cy: number, outer: number, inner: number, points: number, fill: string) {
  const at: number[][] = []
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2
    const rad = i % 2 ? inner : outer
    at.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad])
  }
  return poly(at, fill)
}

const tides: Painter = (t, r) => {
  const p = {
    Harbour: ["#f3dcc0", "#8fc4c9", "#2f7f93", "#123b57", "#0a1c33"],
    Dusk: ["#ffc7a1", "#ef7f7c", "#a04a86", "#4b2b74", "#1c1440"],
    Kelp: ["#f0eab8", "#a6c26a", "#3f8a5e", "#14513f", "#08251f"],
    Ember: ["#ffe0a0", "#ff9d47", "#dd4428", "#7a1a2b", "#260a1b"],
    Bleach: ["#ffffff", "#e7edf0", "#c3ced6", "#93a4b1", "#5d6f7e"],
  }[t.Palette]!
  const amp = { Calm: 6, Rolling: 15, Choppy: 21, Storm: 34 }[t.Swell]!
  const layers = { Shallow: 9, "Open water": 14, Trench: 21 }[t.Depth]!
  const x0 = between(r, 110, 290)
  let o = rect(0, 0, 400, 400, p[0])
  if (t.Light === "Moon") o += circle(x0, 104, 44, t.Palette === "Bleach" ? p[2] : "#fffdf4") + circle(x0 + 17, 96, 38, p[0])
  if (t.Light === "Low sun") o += circle(x0, 138, 62, mix(p[1], "#ff5a36", 0.55))
  if (t.Light === "Eclipse") o += circle(x0, 100, 62, "#ffffff", 'opacity=".6"') + circle(x0, 100, 48, p[4])
  if (t.Light === "Overcast") for (let i = 0; i < 5; i++) o += rect(between(r, -40, 220), 34 + i * 21, between(r, 120, 250), 11, mix(p[0], p[1], 0.45), 'rx="5.5"')
  const f1 = between(r, 0.009, 0.016)
  const f2 = between(r, 0.024, 0.04)
  const phase = between(r, 0, 6)
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1)
    const base = 150 + Math.pow(k, 1.25) * 245
    let d = `M0 400L0 ${n(base)}`
    for (let x = 0; x <= 400; x += 12.5) {
      const y = base + Math.sin(x * f1 + phase + i * 0.75) * amp * (0.5 + k) + Math.sin(x * f2 + i * 1.9) * amp * 0.34
      d += `L${n(x)} ${n(y)}`
    }
    o += path(`${d}L400 400Z`, ramp(p.slice(1), k), `stroke="${ramp(p, k * 0.7)}" stroke-width="1.6"`)
  }
  return o
}

const blocks: Painter = (t, r) => {
  const walls = {
    Brickworks: ["#d8573c", "#efa07a", "#a83a36"],
    Marina: ["#f4f0e6", "#58a6c7", "#f2b84b"],
    "Old Town": ["#e9b872", "#d98a5b", "#f1dfb9"],
    Greenhouse: ["#7fbf8e", "#d5e8c4", "#4b917a"],
    "Night Market": ["#e8336d", "#6a45c4", "#f6a43c"],
  }[t.District]!
  const [sky, dark] = { Noon: ["#bfe2ee", 0.32], "Golden hour": ["#ffc987", 0.42], Dawn: ["#f3c1c6", 0.36], Midnight: ["#1a1b3d", 0.62] }[t.Hour] as [string, number]
  const night = t.Hour === "Midnight"
  let o = rect(0, 0, 400, 400, sky)
  o += circle(between(r, 60, 340), between(r, 50, 90), 24, night ? "#fff6d6" : "#fff3d0")
  const w = 40, h = 23, N = 4
  const px = (x: number, y: number) => 200 + (x - y) * w
  const py = (x: number, y: number) => 190 + (x + y) * h
  const ground = night ? "#33345f" : mix(sky, "#6d6a75", 0.45)
  o += poly([[200, 180], [372, 279], [200, 384], [28, 279]], mix(ground, INK, 0.35), 'transform="translate(0 9)"')
  o += poly([[200, 180], [372, 279], [200, 378], [28, 279]], ground)
  const spire = [int(r, 0, 2), int(r, 0, 2)]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = px(x, y), cy = py(x, y) + h
    const park = (t.Park === "Corner" && x === 3 && y >= 2) || (t.Park === "Central" && (x === 1 || x === 2) && (y === 1 || y === 2))
    if (park) {
      o += poly([[cx, cy - h], [cx + w, cy], [cx, cy + h], [cx - w, cy]], night ? "#2f6b57" : "#79b56a")
      o += rect(cx - 2, cy - 14, 4, 14, "#6b4430") + circle(cx, cy - 22, 13, night ? "#3f8f6c" : "#4c944f") + circle(cx - 4, cy - 26, 6, night ? "#58a883" : "#74b765")
      continue
    }
    let floors = { "Low-rise": int(r, 1, 3), Mixed: int(r, 1, 6), Towers: int(r, 4, 8), "Lone spire": int(r, 1, 2) }[t.Skyline]!
    if (t.Skyline === "Lone spire" && x === spire[0] && y === spire[1]) floors = 9
    const H = floors * 17, s = 0.86
    const W = w * s, D = h * s
    const c = night ? mix(pick(r, walls), "#141433", 0.42) : pick(r, walls)
    const left = mix(c, INK, dark * 0.5), right = mix(c, INK, dark)
    const top = cy - H
    o += poly([[cx - W, cy], [cx, cy + D], [cx, top + D], [cx - W, top]], left)
    o += poly([[cx + W, cy], [cx, cy + D], [cx, top + D], [cx + W, top]], right)
    o += poly([[cx, top - D], [cx + W, top], [cx, top + D], [cx - W, top]], mix(c, "#ffffff", night ? 0.08 : 0.3))
    for (let f = 0; f < floors; f++) for (const side of [-1, 1]) {
      const lit = night ? r() < 0.6 : r() < 0.12
      const glass = lit ? "#ffd766" : mix(side < 0 ? left : right, night ? INK : "#dff1fa", 0.4)
      const wy = top + 6 + f * 17
      for (const a of [0.24, 0.62]) o += poly([[cx + side * W * a, wy + D * (1 - a)], [cx + side * W * (a + 0.2), wy + D * (0.8 - a)], [cx + side * W * (a + 0.2), wy + D * (0.8 - a) + 8], [cx + side * W * a, wy + D * (1 - a) + 8]], glass)
    }
    if (floors > 7) o += line(`M${n(cx)} ${n(top)}V${n(top - 34)}`, right, 3) + circle(cx, top - 36, 4, "#ff3d5a")
  }
  return o
}

const ribbons: Painter = (t, r) => {
  const [bg, edge, ...inner] = {
    "Cherry Cola": ["#f6e3d7", "#5b1626", "#d62246", "#ffb3a7"],
    "Swimming Pool": ["#dff4f2", "#0d4a6b", "#1ba5b8", "#ffffff"],
    Pistachio: ["#24483a", "#0f261f", "#b9d77c", "#f7f3d8"],
    Marigold: ["#40215c", "#1f0e31", "#ffb01f", "#ff6a3d"],
    Ink: ["#f5f3f0", "#17131c", "#f5f3f0", "#17131c"],
  }[t.Palette]!
  const N = Number(t.Grid[0]), c = 400 / N
  const threads = { Single: 1, Double: 2, Triple: 3 }[t.Thread]!
  const band = c * 0.42
  const widths: [number, string][] = [[band, edge], [band * 0.74, inner[0]]]
  if (threads > 1) widths.push([band * 0.4, inner[1]])
  if (threads > 2) widths.push([band * 0.14, edge])
  let o = rect(0, 0, 400, 400, bg)
  // Each layer runs a little further past the cell edge than the one below, so
  // neighbouring cells join without a visible seam.
  const stroke = (d: (e: number) => string) => widths.map(([w, col], i) => `<path d="${d(0.3 + i * 0.7)}" fill="none" stroke="${col}" stroke-width="${n(w)}"/>`).join("")
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x * c, Y = y * c, h = c / 2
    const cross = t.Weave === "Crossing" ? r() < 0.55 : t.Weave === "Mixed" && r() < 0.25
    const flip = r() < 0.5
    const at = (a: number, b: number) => `${n(X + a)} ${n(Y + b)}`
    const N0 = (e: number) => at(h, -e)
    const S0 = (e: number) => at(h, c + e)
    const W0 = (e: number) => at(-e, h)
    const E0 = (e: number) => at(c + e, h)
    type End = typeof N0
    const arc = (from: End, a: string, sweep: 0 | 1, b: string, to: End) =>
      stroke((e) => `M${from(e)}L${a}A${n(h)} ${n(h)} 0 0 ${sweep} ${b}L${to(e)}`)
    if (cross) {
      const across = (e: number) => `M${W0(e)}L${E0(e)}`
      const down = (e: number) => `M${N0(e)}L${S0(e)}`
      o += flip ? stroke(across) + stroke(down) : stroke(down) + stroke(across)
    } else if (flip) {
      o += arc(N0, at(h, 0), 1, at(0, h), W0) + arc(E0, at(c, h), 0, at(h, c), S0)
    } else {
      o += arc(N0, at(h, 0), 0, at(c, h), E0) + arc(W0, at(0, h), 1, at(h, c), S0)
    }
  }
  return o
}

const garden: Painter = (t, r) => {
  const ground = { Midnight: "#14193a", Moss: "#1c3a2c", Plum: "#3a1636", Clay: "#a5492f" }[t.Ground]!
  const p = { Coral: ["#ff7a66", "#ffb8a3", "#c93a43"], Cream: ["#fbeecb", "#ffffff", "#d9bd7c"], Violet: ["#a98bf5", "#d7c8ff", "#6a47c9"], Sulphur: ["#f6d62f", "#fff2a0", "#cf9514"], Ice: ["#a8e4f0", "#eafcff", "#4ca6c4"] }[t.Colour]!
  const leaf = mix("#4fa36b", ground, 0.25)
  let o = rect(0, 0, 400, 400, ground)
  if (t.Company === "Moon") o += circle(316, 82, 42, "#fff4d2")
  if (t.Company === "Fireflies") for (let i = 0; i < 16; i++) { const x = between(r, 20, 380), y = between(r, 20, 330); o += circle(x, y, 9, "#ffe27a", 'opacity=".22"') + circle(x, y, 3, "#ffe98f") }
  const cx = 200 + between(r, -22, 22), cy = 164
  for (let i = 0; i < 7; i++) {
    const x = 20 + i * 60 + between(r, -16, 16), h = between(r, 60, 150), b = between(r, -30, 30)
    o += path(`M${n(x - 9)} 400Q${n(x + b)} ${n(400 - h * 0.6)} ${n(x + b)} ${n(400 - h)}Q${n(x + b + 13)} ${n(400 - h * 0.5)} ${n(x + 11)} 400Z`, mix(leaf, ground, 0.45))
  }
  o += line(`M${n(cx)} ${cy}C${n(cx + 28)} 260 ${n(cx - 24)} 320 200 404`, leaf, 9)
  for (const s of [-1, 1]) { const y = 296 + s * 22; o += path(`M198 ${y + 22}C${198 + s * 30} ${y - 38} ${198 + s * 96} ${y - 44} ${198 + s * 118} ${y - 30}C${198 + s * 96} ${y + 14} ${198 + s * 48} ${y + 32} 198 ${y + 22}Z`, leaf) + line(`M202 ${y + 18}Q${198 + s * 56} ${y - 8} ${198 + s * 100} ${y - 24}`, mix(leaf, ground, 0.4), 3) }
  if (t.Company === "Buds") for (const [x, y, s] of [[74, 214, 20], [330, 238, 17], [56, 108, 13]]) o += line(`M${x} ${y}Q${x + 10} ${y + 90} ${x < 200 ? x + 34 : x - 30} 404`, leaf, 5) + ellipse(x, y, s * 0.8, s * 1.25, p[0]) + path(`M${x - s * 0.8} ${y + 5}Q${x} ${y + s * 2.2} ${x + s * 0.8} ${y + 5}Q${x} ${y + s * 0.4} ${x - s * 0.8} ${y + 5}Z`, leaf)
  const ring = (count: number, len: number, width: number, fill: string, turn: number, tip: "round" | "point" | "notch") => {
    const shape = tip === "round" ? `M0 0C${-width} ${-len * 0.4} ${-width} ${-len} 0 ${-len}S${width} ${-len * 0.4} 0 0Z`
      : tip === "point" ? `M0 0C${-width} ${-len * 0.35} ${-width * 0.7} ${-len * 0.7} 0 ${-len}C${width * 0.7} ${-len * 0.7} ${width} ${-len * 0.35} 0 0Z`
      : `M0 0C${-width * 1.3} ${-len * 0.4} ${-width} ${-len * 1.1} ${-width * 0.2} ${-len * 0.93}Q0 ${-len * 0.84} ${width * 0.2} ${-len * 0.93}C${width} ${-len * 1.1} ${width * 1.3} ${-len * 0.4} 0 0Z`
    for (let i = 0; i < count; i++) o += `<path d="${shape}" fill="${fill}" transform="translate(${n(cx)} ${cy}) rotate(${n(turn + (360 / count) * i)})"/>`
  }
  const turn = between(r, 0, 40)
  if (t.Bloom === "Daisy") { ring(16, 122, 19, p[2], turn + 11, "round"); ring(16, 116, 18, p[0], turn, "round"); ring(16, 66, 7, p[1], turn, "round") }
  if (t.Bloom === "Dahlia") for (let i = 0; i < 6; i++) ring(18 - i * 2, 128 - i * 20, 21 - i * 2, ramp([p[2], p[0], p[1]], i / 5), turn + i * 9, "point")
  if (t.Bloom === "Poppy") { ring(5, 128, 74, p[2], turn + 36, "notch"); ring(5, 114, 68, p[0], turn, "notch"); ring(5, 52, 24, INK, turn, "round") }
  if (t.Bloom === "Starflower") { ring(8, 134, 24, p[2], turn + 22.5, "point"); ring(8, 124, 32, p[0], turn, "point"); ring(8, 78, 12, p[1], turn, "point") }
  if (t.Bloom === "Ghost orchid") { ring(3, 138, 40, p[1], 0, "point"); ring(3, 112, 60, p[0], 60, "notch"); ring(3, 56, 18, p[2], 0, "point") }
  const core = t.Bloom === "Dahlia" ? 13 : 25
  o += circle(cx, cy, core, t.Colour === "Sulphur" ? "#7a3417" : "#f4b52e") + circle(cx - 3, cy - 3, core * 0.62, t.Colour === "Sulphur" ? "#52200d" : "#dd8a16")
  for (let i = 0; i < 12; i++) o += circle(cx + Math.cos(i * 0.524) * core * 0.8, cy + Math.sin(i * 0.524) * core * 0.8, 2.2, "#fff0b8")
  return o
}

const monuments: Painter = (t, r) => {
  const c = { Terracotta: ["#d9623f", "#f09a6c", "#8d2f2a", "#ffe2c4"], Sandstone: ["#e3b566", "#f5da9f", "#a8743a", "#fff4d6"], Verdigris: ["#4f9d8d", "#97cdb9", "#235a58", "#e4f3df"], Cobalt: ["#3157c8", "#7e9cf0", "#182c78", "#dfe7ff"], Marble: ["#e4e0e6", "#ffffff", "#a49cae", "#5c5268"] }[t.Stone]!
  const sky = { Clear: "#9fd3ee", Evening: "#f7a58b", Haze: "#eadfcf", Night: "#1c1b40" }[t.Sky]!
  const sun = t.Sky === "Night" ? "#fff3cf" : t.Sky === "Evening" ? "#ffe08a" : "#ff6b45"
  const S = 80
  let o = rect(0, 0, 400, 400, sky)
  if (t.Sun === "Rising") o += circle(between(r, 100, 300), 250, 92, sun)
  if (t.Sun === "High") o += circle(between(r, 70, 330), 72, 40, sun)
  if (t.Sun === "Twin") o += circle(120, 90, 46, sun) + circle(262, 62, 24, sun)
  const mid = int(r, 1, 3)
  for (let i = 0; i < 5; i++) {
    const X = i * S
    const tall = Math.max(1, 4 - Math.abs(i - mid) - int(r, 0, 1))
    const tone = i % 2 ? c[0] : c[1], other = i % 2 ? c[1] : c[0]
    for (let j = 0; j < tall; j++) {
      const Y = 400 - (j + 1) * S
      o += rect(X, Y, S + 0.5, S + 0.5, tone)
      const kind = j === 0 ? pick(r, ["arch", "arch", "stairs", "columns"]) : pick(r, ["arch", "windows", "columns", "quarter", "disc", "plain"])
      if (kind === "arch") o += path(`M${X + 14} ${Y + S}V${Y + 40}A26 26 0 0 1 ${X + 66} ${Y + 40}V${Y + S}Z`, c[2]) + path(`M${X + 26} ${Y + S}V${Y + 44}A20 20 0 0 1 ${X + 66} ${Y + 44}V${Y + S}Z`, mix(c[2], INK, 0.45))
      if (kind === "stairs") for (let k = 0; k < 5; k++) o += rect(X + k * 16, Y + S - (k + 1) * 16, S - k * 16, 16, k % 2 ? c[3] : c[2])
      if (kind === "columns") { for (let k = 0; k < 4; k++) o += rect(X + 9 + k * 17, Y + 14, 10, S - 14, c[3]); o += rect(X, Y, S, 12, c[2]) }
      if (kind === "windows") for (let k = 0; k < 4; k++) o += rect(X + 16 + (k % 2) * 28, Y + 14 + (k > 1 ? 30 : 0), 18, 22, c[2], 'rx="9"')
      if (kind === "quarter") o += path(`M${X} ${Y + S}V${Y}A${S} ${S} 0 0 1 ${X + S} ${Y + S}Z`, other) + path(`M${X} ${Y + S}V${Y + 36}A44 44 0 0 1 ${X + 44} ${Y + S}Z`, c[2])
      if (kind === "disc") o += circle(X + 40, Y + 40, 28, c[2]) + circle(X + 40, Y + 40, 15, c[3])
    }
    const Y = 400 - tall * S
    if (t.Crown === "Dome") o += path(`M${X + 6} ${Y}A34 36 0 0 1 ${X + 74} ${Y}Z`, c[2]) + rect(X + 37, Y - 50, 6, 18, c[2])
    if (t.Crown === "Pediment") o += poly([[X, Y], [X + 40, Y - 36], [X + 80, Y]], c[2]) + poly([[X + 20, Y - 5], [X + 40, Y - 24], [X + 60, Y - 5]], c[3])
    if (t.Crown === "Battlement") for (let k = 0; k < 3; k++) o += rect(X + 4 + k * 28, Y - 18, 17, 18.5, tone)
    if (t.Crown === "Garden") for (let k = 0; k < 4; k++) o += circle(X + 12 + k * 19, Y - 7, 14, k % 2 ? "#2f7d4f" : "#57a661")
  }
  return o
}

const critters: Painter = (t, r) => {
  const c = { Bubblegum: "#ff77ae", Lagoon: "#2fb6bd", Tangerine: "#ff8a2e", Moss: "#78a83c", Grape: "#8a5be0", Chrome: "#cfd6de" }[t.Body]!
  const bg = { Soot: "#27222e", Cloud: "#e8edf4", Pond: "#b9e3cf", Lava: "#5c1420" }[t.Habitat]!
  const G = 16, u = 400 / G
  const [rx, ry] = { Round: [4.7, 4.7], Tall: [3.8, 5.6], Horned: [4.6, 4.4], Wide: [6, 3.7] }[t.Shape]!
  const cell = (x: number, y: number, fill: string) => rect(x * u, y * u, u + 0.4, u + 0.4, fill)
  let o = `<g shape-rendering="crispEdges">` + rect(0, 0, 400, 400, bg)
  for (let i = 0; i < 20; i++) o += cell(int(r, 0, 15), int(r, 0, 15), mix(bg, t.Habitat === "Soot" || t.Habitat === "Lava" ? "#ffffff" : INK, 0.06))
  const both = (x: number, y: number, fill: string) => { o += cell(7 - x, y, fill) + cell(8 + x, y, fill) }
  const cy = 8
  for (let y = 1; y < 15; y++) for (let x = 0; x < 8; x++) {
    const d = Math.hypot((x + 0.5) / rx, (y + 0.5 - cy) / ry)
    if (d > 1.02) continue
    if (d > 0.84 && r() < 0.16) continue
    const spot = r() < 0.13
    both(x, y, y > cy + ry * 0.45 ? mix(c, INK, 0.28) : y < cy - ry * 0.55 ? mix(c, "#ffffff", 0.32) : spot ? mix(c, INK, 0.16) : c)
  }
  if (t.Shape === "Horned") { both(3, 4, "#fff1c9"); both(4, 3, "#fff1c9"); both(4, 2, "#fff1c9") }
  else if (r() < 0.6) { const a = int(r, 1, 3); const top = Math.ceil(cy - ry); both(a, top, mix(c, INK, 0.3)); both(a, top - 1, mix(c, INK, 0.3)); both(a, top - 2, c) }
  const foot = Math.floor(cy + ry)
  both(2, foot, mix(c, INK, 0.4))
  both(2, foot - 1, mix(c, INK, 0.28))
  if (r() < 0.5) both(1, foot, mix(c, INK, 0.4))
  if (t.Eyes === "One") { for (let y = 6; y < 9; y++) both(0, y, "#ffffff"); both(1, 7, "#ffffff"); both(0, 7, INK) }
  else {
    const color = t.Eyes === "Laser" ? "#ff2742" : "#ffffff"
    for (const y of [6, 7]) { both(1, y, color); both(2, y, color) }
    both(1, 7, t.Eyes === "Laser" ? "#ffd0d6" : INK)
    if (t.Eyes === "Three") { both(0, 4, "#ffffff"); o += rect(8 * u - u / 2, 4 * u + u / 3, u, u * 0.67, INK) }
    if (t.Eyes === "Laser") for (let x = 3; x < 8; x++) both(x, 7, "#ff2742")
  }
  both(0, 10, INK)
  if (r() < 0.5) both(1, 9, INK)
  else both(1, 10, "#ffffff")
  return `${o}</g>`
}

const stamps: Painter = (t, r) => {
  const [c, light] = { Vermilion: ["#cf3a26", "#ffd9bf"], Teal: ["#0e6f74", "#c9ece3"], Indigo: ["#33399b", "#d5d9ff"], Olive: ["#656b1f", "#eeecc0"], "Gold foil": ["#a87413", "#fff0b8"] }[t.Issue]!
  const paper = "#fbf6ea"
  let o = rect(0, 0, 400, 400, mix(c, INK, 0.72)) + rect(46, 26, 308, 348, paper)
  for (let i = 0; i <= 14; i++) { o += circle(46 + i * 22, 26, 6.6, mix(c, INK, 0.72)) + circle(46 + i * 22, 374, 6.6, mix(c, INK, 0.72)) }
  for (let i = 1; i < 16; i++) { o += circle(46, 26 + i * 21.75, 6.6, mix(c, INK, 0.72)) + circle(354, 26 + i * 21.75, 6.6, mix(c, INK, 0.72)) }
  o += rect(70, 50, 260, 300, c)
  for (let i = 0; i < 38; i++) o += circle(between(r, 76, 324), between(r, 56, 300), between(r, 0.8, 2.4), light)
  const x = 200 + between(r, -14, 14), y = 176, R = between(r, 68, 84)
  const body = mix(c, light, 0.62), deep = mix(c, light, 0.32)
  o += `<clipPath id="p">${circle(x, y, R, "#000")}</clipPath>`
  const ringed = t.World === "Ringed"
  const tilt = `transform="rotate(-18 ${n(x)} ${y})"`
  if (ringed) o += ellipse(x, y, R * 1.52, R * 0.36, "none", `stroke="${light}" stroke-width="13" ${tilt}`)
  o += circle(x, y, R, body) + `<g clip-path="url(#p)">`
  if (t.World === "Gas giant" || ringed) for (let i = 0; i < 7; i++) o += rect(x - R * 1.3, y - R + i * R * 0.3 + between(r, -4, 4), R * 2.6, between(r, 6, 17), i % 2 ? light : deep, tilt)
  if (t.World === "Gas giant") o += ellipse(x + 20, y + 24, 23, 12, c, tilt)
  if (t.World === "Cratered") for (let i = 0; i < 12; i++) { const a = between(r, 0, 6.3), d = between(r, 0, R * 0.9), s = between(r, 5, 17); o += circle(x + Math.cos(a) * d, y + Math.sin(a) * d, s, deep) + circle(x + Math.cos(a) * d + s * 0.2, y + Math.sin(a) * d + s * 0.2, s * 0.72, mix(body, deep, 0.4)) }
  if (t.World === "Ice") { for (let i = 0; i < 9; i++) o += line(`M${n(x - R + between(r, 0, R * 2))} ${n(y - R)}L${n(x + between(r, -R, R))} ${n(y + between(r, -30, 30))}L${n(x - R + between(r, 0, R * 2))} ${n(y + R)}`, i % 2 ? deep : paper, 3); o += ellipse(x, y - R, R * 0.8, R * 0.36, paper) }
  if (t.World === "Ocean") { o += circle(x, y, R, deep); for (let i = 0; i < 6; i++) o += ellipse(x + between(r, -R, R), y + between(r, -R, R), between(r, 16, 40), between(r, 9, 22), light) }
  o += circle(x - R * 0.5, y - R * 0.4, R * 1.5, "none", `stroke="${mix(c, INK, 0.55)}" stroke-width="${n(R * 0.9)}" opacity=".32"`) + "</g>"
  if (ringed) o += `<path d="M${n(x - R * 1.52)} ${y}A${n(R * 1.52)} ${n(R * 0.36)} 0 0 0 ${n(x + R * 1.52)} ${y}" fill="none" stroke="${light}" stroke-width="13" ${tilt}/>`
  o += `<text x="84" y="334" font-family="Georgia,serif" font-weight="700" font-size="46" fill="${paper}">${t.Value}</text><text x="318" y="318" text-anchor="end" font-family="Georgia,serif" font-size="14" letter-spacing="2" fill="${paper}">ORBITAL</text><text x="318" y="334" text-anchor="end" font-family="Georgia,serif" font-size="14" letter-spacing="2" fill="${paper}">POST</text>`
  if (t.Postmark !== "Unused") {
    const ink = t.Postmark === "First day" ? "#e8336d" : INK
    o += `<g opacity=".78" transform="rotate(${int(r, -16, 14)} 280 92)">${circle(276, 92, 40, "none", `stroke="${ink}" stroke-width="4"`)}${circle(276, 92, 29, "none", `stroke="${ink}" stroke-width="2"`)}<text x="276" y="97" text-anchor="middle" font-family="monospace" font-weight="700" font-size="${t.Postmark === "First day" ? 13 : 15}" fill="${ink}">${t.Postmark === "First day" ? "1ST DAY" : "ORBIT"}</text>${[74, 86, 98, 110].map((v) => line(`M160 ${v}q12 -7 24 0t24 0t24 0`, ink, 3)).join("")}</g>`
  }
  return o
}

const moths: Painter = (t, r) => {
  const paper = { Ivory: "#f4ecdb", Blue: "#bcd3e6", Kraft: "#c99e6c", Black: "#1f1b24" }[t.Paper]!
  const p = { Rust: ["#b6472a", "#ec9a62", "#5a1c18"], Slate: ["#53657d", "#a9bccd", "#232d3f"], Moss: ["#6d8440", "#c3cf86", "#2e3b1d"], Magenta: ["#c42a72", "#ff9dbb", "#5c0f3d"], Gilt: ["#d29a1c", "#ffe28a", "#6d430a"] }[t.Pigment]!
  const upper = { Broad: "M6 170C40 90 130 60 176 74C182 130 150 196 60 214C30 218 12 208 6 200Z", Swallowtail: "M6 172C50 84 110 44 180 50C160 110 130 186 58 212C30 218 12 208 6 200Z", Folded: "M6 160C30 110 96 96 150 130C156 176 120 214 60 216C30 216 12 208 6 200Z", Scalloped: "M6 170C40 84 120 62 170 70Q186 92 172 108Q182 130 162 144Q166 168 140 176Q134 200 104 200Q80 218 60 214C30 218 12 208 6 200Z" }[t.Wing]!
  const lower = { Broad: "M6 200C60 200 128 206 134 250C130 306 70 320 34 288C16 268 8 240 6 214Z", Swallowtail: "M6 200C60 198 116 208 118 246C122 282 112 312 122 356C96 340 92 306 62 296C28 284 10 250 6 214Z", Folded: "M6 200C50 200 112 214 118 256C112 318 58 336 30 296C14 270 8 240 6 214Z", Scalloped: "M6 200C60 200 120 204 132 232Q136 252 122 262Q122 286 98 290Q86 310 64 300Q42 304 32 286C16 266 8 240 6 214Z" }[t.Wing]!
  const fringe = mix(p[2], paper, 0.12)
  let half = `<clipPath id="u"><path d="${upper}"/></clipPath><clipPath id="l"><path d="${lower}"/></clipPath>`
  half += path(lower, p[0], `stroke="${fringe}" stroke-width="6"`) + `<g clip-path="url(#l)">` + circle(24, 218, 58, p[2], 'opacity=".45"')
  const bars = int(r, 3, 5)
  const spot = (x: number, y: number, s: number) => circle(x, y, s, p[2]) + circle(x, y, s * 0.74, p[1]) + circle(x, y, s * 0.42, INK) + circle(x - s * 0.13, y - s * 0.15, s * 0.13, "#fff")
  if (t.Marking === "Bars") for (let i = 0; i < bars; i++) half += circle(0, 200, 56 + i * 28, "none", `stroke="${i % 2 ? p[2] : p[1]}" stroke-width="8"`)
  if (t.Marking === "Dust") for (let i = 0; i < 34; i++) half += circle(between(r, 10, 130), between(r, 206, 310), between(r, 1.5, 4.5), pick(r, [p[1], p[2]]))
  if (t.Marking === "Crescent") half += circle(76, 254, 26, p[1]) + circle(67, 249, 23, p[0])
  if (t.Marking === "Eyespots") half += spot(80, 256, 21)
  half += "</g>" + path(upper, p[0], `stroke="${fringe}" stroke-width="6"`) + `<g clip-path="url(#u)">`
  half += circle(6, 190, 66, p[2], 'opacity=".5"') + circle(0, 200, 194, "none", `stroke="${p[2]}" stroke-width="22" opacity=".55"`)
  if (t.Marking === "Bars") for (let i = 0; i < bars; i++) half += circle(0, 200, 84 + i * 25, "none", `stroke="${i % 2 ? p[2] : p[1]}" stroke-width="9"`)
  if (t.Marking === "Dust") for (let i = 0; i < 60; i++) half += circle(between(r, 14, 176), between(r, 66, 210), between(r, 1.5, 5), pick(r, [p[1], p[1], p[2]]))
  if (t.Marking === "Crescent") half += circle(112, 126, 33, p[1]) + circle(101, 118, 30, p[0])
  if (t.Marking === "Eyespots") half += spot(112, 130, between(r, 24, 31))
  half += "</g>"
  for (const d of ["M8 188Q70 130 158 92", "M8 194Q70 160 142 150", "M8 210Q60 236 100 288"]) half += line(d, p[2], 2, 'opacity=".5"')
  half += line("M4 138C16 96 34 78 60 70", mix(p[2], paper, 0.2), 4)
  for (let i = 0; i < 6; i++) half += line(`M${n(14 + i * 8)} ${n(106 - i * 7)}l12 6`, mix(p[2], paper, 0.2), 2)
  let o = rect(0, 0, 400, 400, paper)
  o += rect(18, 18, 364, 364, "none", `stroke="${mix(paper, t.Paper === "Black" ? "#ffffff" : INK, 0.22)}" stroke-width="2"`)
  const g = `<g transform="translate(200 -2)">${half}</g><g transform="translate(200 -2) scale(-1 1)">${half}</g>`
  o += g + ellipse(200, 172, 13, 29, p[2]) + ellipse(200, 236, 10, 50, mix(p[2], p[0], 0.35)) + circle(200, 140, 11, p[2])
  for (let i = 0; i < 5; i++) o += line(`M192 ${214 + i * 13}Q200 ${219 + i * 13} 208 ${214 + i * 13}`, p[1], 3)
  return o
}

const kiln: Painter = (t, r) => {
  const [wall, table] = { Plaster: ["#ece4d8", "#c9b69c"], Sage: ["#b9c6ae", "#7d8f74"], Blush: ["#f0c4b6", "#c98573"], Dark: ["#2b2530", "#17131b"] }[t.Room]!
  const [g, hi, clay] = { Celadon: ["#8fbfa6", "#d5ecdc", "#c98f63"], Oxblood: ["#8e1f27", "#d9584e", "#e2b48a"], Cobalt: ["#27469f", "#7f9ff0", "#f2ece0"], Tenmoku: ["#35211a", "#a35a28", "#d09a5f"], Persimmon: ["#e3682b", "#ffb072", "#6b3a26"] }[t.Glaze]!
  const profile = { Amphora: [[110, 34], [140, 24], [176, 62], [220, 84], [270, 64], [330, 34]], Bottle: [[74, 17], [130, 15], [180, 26], [226, 72], [290, 80], [330, 54]], Gourd: [[92, 20], [126, 40], [160, 42], [188, 28], [240, 82], [296, 84], [330, 52]], Bowl: [[196, 112], [236, 106], [280, 82], [312, 42], [330, 38]], "Moon jar": [[104, 38], [122, 42], [168, 96], [222, 112], [278, 96], [330, 42]] }[t.Form]!
  const side = (s: number, pts: number[][]) => pts.slice(1).map(([y, w], i) => { const [py, pw] = pts[i]; const m = (py + y) / 2; return `C${n(200 + s * pw)} ${m} ${n(200 + s * w)} ${m} ${n(200 + s * w)} ${y}` }).join("")
  const [topY, topW] = profile[0], [, footW] = profile[profile.length - 1]
  const shape = `M${200 + topW} ${topY}${side(1, profile)}L${200 - footW} 330${side(-1, [...profile].reverse())}Z`
  let o = rect(0, 0, 400, 400, wall) + rect(0, 292, 400, 108, table)
  const wx = between(r, 30, 90)
  o += poly([[wx, 0], [wx + 110, 0], [wx + 220, 292], [wx + 80, 292]], "#ffffff", 'opacity=".13"')
  o += ellipse(238, 334, footW + 74, 15, INK, 'opacity=".24"')
  if (t.Form === "Amphora") for (const s of [-1, 1]) o += line(`M${200 + s * 28} 126C${200 + s * 92} 116 ${200 + s * 94} 168 ${200 + s * 68} 192`, mix(g, INK, 0.2), 12)
  o += `<clipPath id="v"><path d="${shape}"/></clipPath>` + path(shape, clay) + `<g clip-path="url(#v)">`
  const start = topY, span = 330 - topY
  if (t.Pattern === "Drip") {
    let d = `M60 0V${n(start + span * 0.6)}`
    for (let x = 60; x < 340; x += 28) { const y = start + span * between(r, 0.55, 0.92); d += `C${x + 4} ${n(y)} ${x + 24} ${n(y)} ${x + 28} ${n(start + span * 0.55)}` }
    o += path(`${d}V0Z`, g)
  } else o += rect(60, 0, 280, start + span * 0.88, g)
  if (t.Pattern === "Bands") for (let i = 0; i < 6; i++) o += rect(60, start + span * (0.12 + i * 0.125), 280, between(r, 4, 14), i % 2 ? clay : hi)
  if (t.Pattern === "Speckle") for (let i = 0; i < 90; i++) o += circle(between(r, 80, 320), between(r, start, 326), between(r, 1, 3.6), r() < 0.5 ? hi : mix(g, INK, 0.4))
  if (t.Pattern === "Zigzag") for (const k of [0.42, 0.56, 0.7]) { let d = `M60 ${n(start + span * k)}`; for (let i = 1; i <= 20; i++) d += `L${60 + i * 14} ${n(start + span * k + (i % 2 ? -14 : 0))}`; o += line(d, k === 0.56 ? clay : hi, 6) }
  o += path(`M200 0H400V400H262C300 280 250 160 ${200 + topW * 0.4} 0Z`, INK, 'opacity=".2"')
  o += line(`M${200 - (t.Form === "Bowl" ? 82 : 46)} ${n(start + span * 0.72)}Q${200 - (t.Form === "Bowl" ? 90 : 62)} ${n(start + span * 0.55)} ${200 - (t.Form === "Bowl" ? 94 : 36)} ${n(start + span * 0.4)}`, "#ffffff", 9, 'opacity=".45"') + "</g>"
  o += ellipse(200, topY, topW, Math.max(4, topW * 0.13), mix(g, INK, 0.55))
  return o
}

export const PAINTERS: Record<ArtStyle, Painter> = {
  rizzlers, tides, blocks, ribbons, garden, monuments, critters, stamps, moths, kiln,
}
