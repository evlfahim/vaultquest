import { describe, it, expect } from 'vitest'
import { THEMES, themeForFloor, paletteForFloor } from '../src/core/themes'

describe('themes', () => {
  it('has three distinct themes', () => {
    expect(THEMES.length).toBe(3)
    const ids = new Set(THEMES.map((t) => t.id))
    expect(ids.size).toBe(3)
  })

  it('cycles themes by floor', () => {
    expect(themeForFloor(1).id).toBe('vault')
    expect(themeForFloor(2).id).toBe('shrine')
    expect(themeForFloor(3).id).toBe('archive')
    expect(themeForFloor(4).id).toBe('vault')
  })

  it('palettes differ across themes', () => {
    const bgs = new Set(THEMES.map((t) => t.palette.bg))
    expect(bgs.size).toBe(3)
  })

  it('paletteForFloor returns the theme palette', () => {
    expect(paletteForFloor(2)).toBe(themeForFloor(2).palette)
  })
})
