// data.js — species, waters, bait and gear catalogue for The Saltglass Angler.
// All names and numbers are original. Economy rebalanced 2026-12-13 after an
// external code review + Monte Carlo simulation (see verification.md):
// rarity base weights [100, 28, 2.8, 0.45, 0.06], bait/weather/zone factors
// dampened so legendary fish stay under ~3% even in the best conditions, and
// a sensible playthrough reaches the 800c goal around day 5-7. Expected
// gross per cast: shallows ~7-10c, pier ~13-16c, moonpool ~13c by day and
// ~23-31c at night with good bait, against bait at 0/4/12c a cast.

export const TIMES = ['Dawn', 'Morning', 'Noon', 'Dusk', 'Night'];
export const WEATHERS = [
  { name: 'Glass calm', bite: 1.0, rare: 1.0, note: 'Flat water. Fish rise to look.' },
  { name: 'Sea breeze', bite: 1.15, rare: 1.1, note: 'A chop on the surface hides the line.' },
  { name: 'Warm rain', bite: 1.3, rare: 1.25, note: 'Rain rings everywhere. They feed boldly.' },
  { name: 'Cold snap', bite: 0.75, rare: 1.4, note: 'Slow bites, but the old ones stir.' },
];

// shape: body profile key used by art.js; hue: [body, belly, fin]
export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 0, kg: [0.05, 0.3], value: 4, fight: 0.35, zone: 0, shape: 'slim', hue: ['#c97b3f', '#f2d5a0', '#8a4f24'], spots: [0, 1, 2], times: [0, 1, 2, 3], blurb: 'A coin that learned to swim.' },
  { id: 'perch', name: 'Reed Perch', rarity: 0, kg: [0.2, 0.9], value: 8, fight: 0.55, zone: 0, shape: 'deep', hue: ['#5d8a4a', '#dfe8b8', '#37592c'], spots: [0], times: [0, 1, 3], blurb: 'Stripes like fence shadows.' },
  { id: 'dace', name: 'Silver Dace', rarity: 0, kg: [0.15, 0.7], value: 7, fight: 0.5, zone: 1, shape: 'slim', hue: ['#9fb6c4', '#eef4f6', '#5f7d8f'], spots: [0, 1, 2], times: [1, 2], blurb: 'Quick as a thrown spoon.' },
  { id: 'mullet', name: 'Harbour Mullet', rarity: 1, kg: [0.6, 2.2], value: 16, fight: 0.8, zone: 1, shape: 'round', hue: ['#6d7f8c', '#cfd8dc', '#42525e'], spots: [1], times: [1, 2, 3], blurb: 'Lips first, questions later.' },
  { id: 'bream', name: 'Lantern Bream', rarity: 1, kg: [0.5, 1.8], value: 18, fight: 0.75, zone: 1, shape: 'deep', hue: ['#b08a3e', '#f4e3b2', '#7a5a22'], spots: [0, 1], times: [3, 4], blurb: 'Glows faintly at dusk. Nobody knows why.' },
  { id: 'pike', name: 'Reed Pike', rarity: 2, kg: [1.2, 4.5], value: 28, fight: 1.25, zone: 0, shape: 'long', hue: ['#4a6b4f', '#cfe0b8', '#2c4631'], spots: [0], times: [0, 3], blurb: 'A green argument with teeth.' },
  { id: 'mackerel', name: 'Glass Mackerel', rarity: 1, kg: [0.4, 1.4], value: 20, fight: 1.0, zone: 1, shape: 'slim', hue: ['#2e7d8c', '#d8f0ee', '#1c5563'], spots: [1, 2], times: [1, 2], blurb: 'Runs in schools like poured mercury.' },
  { id: 'sole', name: 'Moon Sole', rarity: 2, kg: [0.8, 2.6], value: 30, fight: 0.9, zone: 2, shape: 'flat', hue: ['#8c7a5a', '#e8dcc0', '#5e4f36'], spots: [2], times: [4, 3], blurb: 'Both eyes on the moon side.' },
  { id: 'eel', name: 'Saltglass Eel', rarity: 2, kg: [0.7, 3.0], value: 34, fight: 1.35, zone: 2, shape: 'eel', hue: ['#3f6b6e', '#bfe0d8', '#26484a'], spots: [1, 2], times: [4], blurb: 'Ties itself in knots to spite you.' },
  { id: 'koi', name: 'Ember Koi', rarity: 3, kg: [1.0, 3.4], value: 70, fight: 1.15, zone: 1, shape: 'round', hue: ['#d95f2e', '#ffe3c2', '#9c3c18'], spots: [0, 2], times: [0, 3], blurb: 'Escaped from a rich garden years ago.' },
  { id: 'sturgeon', name: 'Old Sturgeon', rarity: 3, kg: [4.0, 11.0], value: 90, fight: 1.7, zone: 2, shape: 'long', hue: ['#5a5f6e', '#c9ccd6', '#383c48'], spots: [2], times: [2, 4], blurb: 'Older than the pier. Acts like it.' },
  { id: 'levi', name: 'The Pale Leviathan', rarity: 4, kg: [9.0, 18.0], value: 200, fight: 2.2, zone: 2, shape: 'long', hue: ['#dfe8ea', '#ffffff', '#9fb8bc'], spots: [2], times: [4], blurb: 'One per harbour. Maybe.' },
];
export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b9c4c9', '#7fc97f', '#5aa7e8', '#c07fe8', '#f2c14e'];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', unlockDay: 1, depth: 'Shallow', note: 'Perch and pike among the reeds. Gentle first water.', sky: ['#f7c98b', '#f2e3c2'], water: ['#3f9aa8', '#14586b'], deep: 0.8 },
  { id: 'pier', name: 'Lantern Pier', unlockDay: 2, depth: 'Mid-water', note: 'Mullet and mackerel under the harbour lights.', sky: ['#f2a56b', '#f7d9b0'], water: ['#2e7d96', '#0f4258'], deep: 1.0 },
  { id: 'moonpool', name: 'Moonpool Deep', unlockDay: 3, depth: 'Deep', note: 'Cold, dark, and honest about what lives there.', sky: ['#5a6fae', '#c9b8d9'], water: ['#1d5a7a', '#082c44'], deep: 1.3 },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', cost: 0, bite: 1.0, rare: 1.0, size: 1.0, note: 'Free. The minnows approve.' },
  { id: 'worm', name: 'Harbour Worm', cost: 4, bite: 1.35, rare: 1.4, size: 1.15, note: 'Faster bites, better fish.' },
  { id: 'glow', name: 'Glow Shrimp', cost: 12, bite: 1.15, rare: 2.0, size: 1.35, note: 'Rare fish cannot resist the light.' },
];

export const RODS = [
  { name: 'Bamboo Cane', cost: 0, cast: 1.0, tension: 1.0, window: 0.85, note: 'Bends like it means it.' },
  { name: 'Ashwood Rod', cost: 60, cast: 1.15, tension: 1.25, window: 0.95, note: 'Longer casts, kinder line.' },
  { name: 'Saltglass Rod', cost: 130, cast: 1.3, tension: 1.55, window: 1.1, note: 'You feel the fish think.' },
  { name: 'Lighthouse Rod', cost: 240, cast: 1.45, tension: 1.95, window: 1.3, note: 'Built from the old lamp frame.' },
];
export const REELS = [
  { name: 'Hand Line', cost: 0, speed: 1.0, note: 'Your palms do the work.' },
  { name: 'Brass Reel', cost: 50, speed: 1.3, note: 'Smooth, warm, trustworthy.' },
  { name: 'Tide Reel', cost: 140, speed: 1.65, note: 'Gears cut like wave teeth.' },
];
export const GOAL_COINS = 800;   // relight the lighthouse
export const GOAL_DAYS = 7;
export const CASTS_PER_DAY = 10;
