import { describe, expect, it } from 'vitest'
import { DEFAULTS, MARGIN, NEIGHBOURHOOD, WIDTHS, createBirds, positionOf, velocityOf } from './birds'
import type { Bird } from './birds'

/** A seeded generator of numbers from 0 to 1 (mulberry32), so that each run draws the same birds. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const STEP = 1000 / 60

/** Runs the flock for `seconds` of simulated time, one frame at a time. */
const run = (step: (now: number) => void, seconds: number) => {
  for (let frame = 0; frame <= seconds * 60; frame++) step(frame * STEP)
}

const length = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y)

/** For each bird with neighbours, the cosine between its heading and the mean heading of its neighbours. */
const alignments = (birds: readonly Bird[]): number[] =>
  birds.flatMap((bird) => {
    const at = positionOf(bird)
    const neighbours = birds.filter((other) => {
      const there = positionOf(other)
      return other !== bird && Math.hypot(there.x - at.x, there.y - at.y) < NEIGHBOURHOOD
    })
    if (neighbours.length === 0) return []
    const own = velocityOf(bird)
    const sum = neighbours.map(velocityOf).reduce((a, b) => ({ x: a.x + b.x, y: a.y + b.y }))
    return [(own.x * sum.x + own.y * sum.y) / (length(own) * length(sum))]
  })

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length

describe('createBirds', () => {
  it('adds a bird at a point, with a trail from 1 to 10 pixels wide', () => {
    const random = seeded(1)
    const birds = createBirds({ ...DEFAULTS })
    const added = Array.from({ length: 100 }, () => birds.add({ x: 20, y: 30 }, random))
    expect(birds.all()).toEqual(added)
    expect(positionOf(added[0])).toEqual({ x: 20, y: 30 })
    expect(added.every(({ width }) => width >= WIDTHS[0] && width <= WIDTHS[1])).toBe(true)
    expect(new Set(added.map(({ width }) => width)).size).toBe(100)
  })

  it('draws the same birds from the same seed', () => {
    const draw = () => {
      const birds = createBirds({ ...DEFAULTS })
      const random = seeded(7)
      for (let i = 0; i < 10; i++) birds.add({ x: 100, y: 100 }, random)
      run(birds.step, 1)
      return birds.all().map((bird) => [positionOf(bird), bird.width])
    }
    expect(draw()).toEqual(draw())
  })

  it('removes the birds outside the canvas, and only them', () => {
    const birds = createBirds({ ...DEFAULTS })
    const inside = birds.add({ x: 50, y: 50 })
    const edge = birds.add({ x: 100 + MARGIN, y: 50 })
    const right = birds.add({ x: 100 + MARGIN + 1, y: 50 })
    const above = birds.add({ x: 50, y: -MARGIN - 1 })
    expect(birds.removeOutside(100, 100)).toEqual([right, above])
    expect(birds.all()).toEqual([inside, edge])
  })

  it('steps a flock that has outgrown its first grid', () => {
    const birds = createBirds({ ...DEFAULTS })
    const random = seeded(3)
    for (let i = 0; i < 200; i++) birds.add({ x: 640 * random(), y: 360 * random() }, random)
    expect(() => run(birds.step, 1)).not.toThrow()
  })

  it('aligns 60 birds near their maximum speed after 30 seconds', () => {
    const settings = { ...DEFAULTS }
    const birds = createBirds(settings)
    const random = seeded(2016)
    for (let i = 0; i < 60; i++) birds.add({ x: 640 * random(), y: 360 * random() }, random)
    // No bird is removed: the flock flies on past the canvas.
    run(birds.step, 30)
    const all = birds.all()
    expect(all).toHaveLength(60)
    expect(mean(alignments(all))).toBeGreaterThan(0.95)
    expect(mean(all.map((bird) => length(velocityOf(bird))))).toBeGreaterThanOrEqual(0.8 * settings.maxSpeed)
  })

  it('reads the maximum speed from the settings at each step', () => {
    const settings = { ...DEFAULTS }
    const birds = createBirds(settings)
    const random = seeded(5)
    for (let i = 0; i < 20; i++) birds.add({ x: 200 + 40 * random(), y: 200 + 40 * random() }, random)
    settings.maxSpeed = 30
    run(birds.step, 2)
    expect(birds.all().every((bird) => length(velocityOf(bird)) <= 30 + 1e-9)).toBe(true)
  })
})
