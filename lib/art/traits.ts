import { weighted, type Rng } from "@/lib/rng"
import type { ArtStyle, Traits } from "@/lib/market/types"

type Table = Record<string, readonly (readonly [string, number])[]>

/** Every trait here changes what is drawn, so filtering by trait filters by look. */
export const TRAIT_TABLES: Record<ArtStyle, Table> = {
  rizzlers: {
    Backdrop: [["Peach", 9], ["Sky", 9], ["Mint", 8], ["Lilac", 7], ["Butter", 6], ["Raspberry", 3]],
    Skin: [["Umber", 9], ["Sand", 9], ["Honey", 8], ["Rose", 8], ["Cocoa", 8], ["Lavender", 3], ["Gold", 1]],
    Hair: [["Quiff", 9], ["Curls", 9], ["Bob", 8], ["Buzz", 7], ["Beanie", 6], ["Bucket hat", 5], ["Crown", 1]],
    Eyes: [["Wink", 9], ["Side-eye", 8], ["Sleepy", 7], ["Shades", 5], ["Starry", 2]],
    Mouth: [["Smirk", 10], ["Grin", 7], ["Whistle", 5], ["Toothpick", 4], ["Rose", 2]],
    Outfit: [["Crewneck", 9], ["Turtleneck", 8], ["Collar", 7], ["Varsity", 5], ["Tuxedo", 2]],
  },
  tides: {
    Palette: [["Harbour", 8], ["Dusk", 7], ["Kelp", 6], ["Ember", 4], ["Bleach", 2]],
    Swell: [["Calm", 8], ["Rolling", 8], ["Choppy", 5], ["Storm", 2]],
    Light: [["Moon", 7], ["Low sun", 7], ["Overcast", 5], ["Eclipse", 1]],
    Depth: [["Shallow", 5], ["Open water", 8], ["Trench", 3]],
  },
  blocks: {
    District: [["Brickworks", 7], ["Marina", 7], ["Old Town", 6], ["Greenhouse", 5], ["Night Market", 3]],
    Hour: [["Noon", 8], ["Golden hour", 6], ["Dawn", 5], ["Midnight", 3]],
    Skyline: [["Low-rise", 7], ["Mixed", 8], ["Towers", 5], ["Lone spire", 2]],
    Park: [["None", 8], ["Corner", 6], ["Central", 3]],
  },
  ribbons: {
    Palette: [["Cherry Cola", 7], ["Swimming Pool", 7], ["Pistachio", 6], ["Marigold", 5], ["Ink", 2]],
    Weave: [["Loops", 8], ["Mixed", 7], ["Crossing", 5]],
    Grid: [["4 × 4", 6], ["5 × 5", 8], ["7 × 7", 4]],
    Thread: [["Single", 6], ["Double", 7], ["Triple", 3]],
  },
  garden: {
    Bloom: [["Daisy", 8], ["Dahlia", 7], ["Poppy", 6], ["Starflower", 4], ["Ghost orchid", 1]],
    Colour: [["Coral", 7], ["Cream", 7], ["Violet", 6], ["Sulphur", 5], ["Ice", 3]],
    Ground: [["Midnight", 8], ["Moss", 7], ["Plum", 6], ["Clay", 4]],
    Company: [["None", 7], ["Buds", 7], ["Fireflies", 5], ["Moon", 3]],
  },
  monuments: {
    Stone: [["Terracotta", 7], ["Sandstone", 7], ["Verdigris", 6], ["Cobalt", 4], ["Marble", 2]],
    Sky: [["Clear", 8], ["Evening", 7], ["Haze", 6], ["Night", 3]],
    Crown: [["Dome", 7], ["Pediment", 6], ["Battlement", 6], ["Garden", 2]],
    Sun: [["Rising", 7], ["High", 6], ["Hidden", 5], ["Twin", 1]],
  },
  critters: {
    Body: [["Bubblegum", 7], ["Lagoon", 7], ["Tangerine", 6], ["Moss", 6], ["Grape", 5], ["Chrome", 1]],
    Shape: [["Round", 8], ["Tall", 6], ["Horned", 5], ["Wide", 5]],
    Eyes: [["Two", 9], ["One", 5], ["Three", 3], ["Laser", 1]],
    Habitat: [["Soot", 7], ["Cloud", 7], ["Pond", 6], ["Lava", 3]],
  },
  stamps: {
    World: [["Gas giant", 7], ["Ringed", 6], ["Cratered", 7], ["Ice", 4], ["Ocean", 3]],
    Issue: [["Vermilion", 7], ["Teal", 7], ["Indigo", 6], ["Olive", 5], ["Gold foil", 1]],
    Value: [["5", 7], ["12", 7], ["40", 5], ["100", 2]],
    Postmark: [["Unused", 8], ["Cancelled", 6], ["First day", 2]],
  },
  moths: {
    Wing: [["Broad", 8], ["Swallowtail", 6], ["Folded", 5], ["Scalloped", 4]],
    Marking: [["Eyespots", 7], ["Bars", 7], ["Dust", 6], ["Crescent", 3]],
    Pigment: [["Rust", 7], ["Slate", 7], ["Moss", 6], ["Magenta", 4], ["Gilt", 1]],
    Paper: [["Ivory", 8], ["Blue", 6], ["Kraft", 5], ["Black", 2]],
  },
  kiln: {
    Form: [["Amphora", 7], ["Bottle", 7], ["Gourd", 6], ["Bowl", 5], ["Moon jar", 2]],
    Glaze: [["Celadon", 7], ["Oxblood", 6], ["Cobalt", 6], ["Tenmoku", 5], ["Persimmon", 3]],
    Pattern: [["Bands", 7], ["Drip", 7], ["Speckle", 6], ["Zigzag", 4]],
    Room: [["Plaster", 7], ["Sage", 6], ["Blush", 6], ["Dark", 3]],
  },
}

export function rollTraits(style: ArtStyle, rng: Rng): Traits {
  return Object.fromEntries(
    Object.entries(TRAIT_TABLES[style]).map(([trait, options]) => [trait, weighted(rng, options)])
  )
}
