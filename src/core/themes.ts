/** Floor themes and palettes (framework-free). */

export interface Palette {
  bg: string
  wall: string
  floor: string
  hiddenDoor: string
  revealedDoor: string
  player: string
  shard: string
  exit: string
  bossDoor: string
}

export interface Theme {
  id: string
  name: string
  palette: Palette
}

export const THEMES: Theme[] = [
  {
    id: 'vault',
    name: 'Vault',
    palette: {
      bg: '#0d0f14',
      wall: '#2a2f3d',
      floor: '#171b26',
      hiddenDoor: '#6b4fa1',
      revealedDoor: '#3f8f5f',
      player: '#ffd166',
      shard: '#7ee0d2',
      exit: '#ff6b6b',
      bossDoor: '#c0392b',
    },
  },
  {
    id: 'shrine',
    name: 'Shrine',
    palette: {
      bg: '#120e1a',
      wall: '#3d2a4a',
      floor: '#1e1528',
      hiddenDoor: '#b06bd6',
      revealedDoor: '#4fae7a',
      player: '#ffe08a',
      shard: '#f2a7d8',
      exit: '#ff8a5c',
      bossDoor: '#e04f5f',
    },
  },
  {
    id: 'archive',
    name: 'Archive',
    palette: {
      bg: '#0b1414',
      wall: '#1f3a3a',
      floor: '#122020',
      hiddenDoor: '#3f8f8a',
      revealedDoor: '#5aa85a',
      player: '#f4d35e',
      shard: '#8ad0ff',
      exit: '#ff7b54',
      bossDoor: '#d64545',
    },
  },
]

export function themeForFloor(floor: number): Theme {
  const idx = ((floor - 1) % THEMES.length + THEMES.length) % THEMES.length
  return THEMES[idx]
}

export function paletteForFloor(floor: number): Palette {
  return themeForFloor(floor).palette
}
