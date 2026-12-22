/** A look for each world, in the shelf palette. The picker and the table share these. */

export const themes = {
  meadow: {
    sky: [0xF5EFE4, 0xE6D5B8, 0x9DB08F],
    clear: 0xF5EFE4,
    island: 0xC9A77C,
    cliff: 0x9DB08F,
    tower: 0xE6D5B8,
    towerB: 0xF5EFE4,
    roof: 0x9DB08F,
    flag: 0xD4A857,
    cloud: 0xF5EFE4,
    stone: 0xE6D5B8,
    stoneB: 0xC9A77C,
    pillar: 0xF5EFE4,
    shadow: 0x5E4632,
    flowers: [0xC98A6A, 0xD4A857],
    decor: 'castle',
  },
  garden: {
    sky: [0xF5EFE4, 0xE3EBD8, 0x9DB08F],
    clear: 0xE6D5B8,
    island: 0x9DB08F,
    cliff: 0x5E4632,
    tower: 0xF5EFE4,
    towerB: 0xE6D5B8,
    roof: 0xC98A6A,
    flag: 0xD4A857,
    cloud: 0xF5EFE4,
    stone: 0xE6D5B8,
    stoneB: 0xC9A77C,
    pillar: 0xF5EFE4,
    shadow: 0x5E4632,
    flowers: [0xC98A6A, 0xD4A857, 0x9DB08F],
    decor: 'garden',
  },
  lake: {
    sky: [0xF5EFE4, 0xD7E1E6, 0x93AAB7],
    clear: 0xE6D5B8,
    island: 0x93AAB7,
    cliff: 0x5E4632,
    tower: 0xF5EFE4,
    towerB: 0xE6D5B8,
    roof: 0x93AAB7,
    flag: 0xD4A857,
    cloud: 0xF5EFE4,
    stone: 0xE6D5B8,
    stoneB: 0xC9A77C,
    pillar: 0xF5EFE4,
    shadow: 0x5E4632,
    flowers: [0x93AAB7, 0xC98A6A],
    water: 0x93AAB7,
    decor: 'lake',
  },
  stars: {
    sky: [0xE6D5B8, 0xC9A77C, 0x5E4632],
    clear: 0xE6D5B8,
    island: 0xC9A77C,
    cliff: 0x5E4632,
    tower: 0xF5EFE4,
    towerB: 0xE6D5B8,
    roof: 0x5E4632,
    flag: 0xD4A857,
    cloud: 0xF5EFE4,
    stone: 0xE6D5B8,
    stoneB: 0xC9A77C,
    pillar: 0xF5EFE4,
    shadow: 0x5E4632,
    flowers: [0xD4A857, 0xF5EFE4],
    decor: 'stars',
  },
};

export function themeFor(id) {
  return themes[id] || themes.meadow;
}

export function css(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}
