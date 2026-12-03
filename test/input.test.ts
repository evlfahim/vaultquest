import { describe, it, expect } from 'vitest'
import { keyToDirection, keyToRecallIndex, keyToAction, swipeToDirection } from '../src/ui/input'

describe('keyboard mapping', () => {
  it('maps arrows and WASD to directions', () => {
    expect(keyToDirection('ArrowUp')).toBe('up')
    expect(keyToDirection('w')).toBe('up')
    expect(keyToDirection('W')).toBe('up')
    expect(keyToDirection('ArrowDown')).toBe('down')
    expect(keyToDirection('s')).toBe('down')
    expect(keyToDirection('ArrowLeft')).toBe('left')
    expect(keyToDirection('a')).toBe('left')
    expect(keyToDirection('ArrowRight')).toBe('right')
    expect(keyToDirection('d')).toBe('right')
  })
  it('returns null for unmapped keys', () => {
    expect(keyToDirection('x')).toBeNull()
    expect(keyToDirection('Enter')).toBeNull()
  })
  it('maps digit keys to recall indices', () => {
    expect(keyToRecallIndex('1')).toBe(0)
    expect(keyToRecallIndex('9')).toBe(8)
    expect(keyToRecallIndex('0')).toBeNull()
    expect(keyToRecallIndex('a')).toBeNull()
  })
  it('maps R to restart', () => {
    expect(keyToAction('r')).toBe('restart')
    expect(keyToAction('R')).toBe('restart')
    expect(keyToAction('x')).toBeNull()
  })
})

describe('touch swipe mapping', () => {
  it('returns null below threshold', () => {
    expect(swipeToDirection(5, 5)).toBeNull()
    expect(swipeToDirection(19, 19)).toBeNull()
  })
  it('maps dominant axis', () => {
    expect(swipeToDirection(50, 10)).toBe('right')
    expect(swipeToDirection(-50, 10)).toBe('left')
    expect(swipeToDirection(10, 50)).toBe('down')
    expect(swipeToDirection(10, -50)).toBe('up')
  })
})
