// Where the visitor's light or dark choice is kept. "theme" is the key the site used before Ouro HX, so a choice
// made then still holds.
export const schemeKey = "theme";

// Side padding for the full-width bars (the family bar, the navbar and the family footer), so their contents line up
// with the page's container: the gutter, or the room beside the container on a wide screen.
export const gutters = "ps-[max(var(--gutter),calc(50%_-_var(--maxw)/2))] pe-[max(var(--gutter),calc(50%_-_var(--maxw)/2))]";

// The looks the theme picker offers; the first is the default, mendelow.me's own palette in global.css.
export const presets = [
  { name: "ouroboros", label: "Ouroboros", mood: "Warm paper by day, a serpent's night by dark" },
  { name: "pearl", label: "Pearl", mood: "Clean white, soft glass and one clear blue" },
  { name: "abyss", label: "Abyss", mood: "Pale aqua, then a cyan glow in the dark" },
  { name: "brass", label: "Brass", mood: "Ivory, walnut and polished brass" },
  { name: "coral", label: "Coral", mood: "Warm sand, kelp and coral" },
];
export const presetNames = presets.map(({ name }) => name);
