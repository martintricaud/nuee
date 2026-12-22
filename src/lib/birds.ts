/**
 * The flock of the 2016 sketch: Reynolds boids, after Shiffman's port in The Nature of Code. Each bird
 * steers away from the birds within 25 pixels, towards the mean heading of the birds within 50 pixels, and
 * towards the centre of the birds within 50 pixels. A bird is added where the user clicks, and dies when it
 * leaves the canvas.
 */
import { alignment, cohesion, defBoid2, defFlock, separation } from '@thi.ng/boids'
import type { Boid, Flock, IBoidAccel } from '@thi.ng/boids'
import { HashGrid2 } from '@thi.ng/geom-accel'
import { defTimeStep } from '@thi.ng/timestep'

export type Pt = { readonly x: number; readonly y: number }

/** The weights of the three rules, and the maximum speed in pixels per second. */
export type Settings = {
  separation: number
  alignment: number
  cohesion: number
  maxSpeed: number
}

/** The values of 2016: a maximum speed of 3 pixels per frame at 60 frames per second. */
export const DEFAULTS: Settings = { separation: 1.5, alignment: 1, cohesion: 1, maxSpeed: 180 }

/** In pixels: how close a neighbour must be for each rule to see it. */
export const SEPARATION = 25
export const NEIGHBOURHOOD = 50

/**
 * The largest change of velocity a rule can make in one step, in pixels per second. A boid adds its force to
 * its velocity once per step, with no factor `dt`: the 0.05 pixels per frame per frame of 2016 become 3.
 */
export const MAX_FORCE = 3

/**
 * In pixels per second: each component of a newborn bird's velocity is drawn from minus this to this.
 * In 2016, it was drawn from -1 to 1 pixel per frame.
 */
export const START_SPEED = 60

/** In pixels: a bird dies once it is this far outside the canvas, its radius in 2016. */
export const MARGIN = 3

/** In pixels: the narrowest and the widest trail. */
export const WIDTHS = [1, 10] as const

export type Bird = {
  readonly boid: Boid
  /** The width of the bird's trail, in pixels, drawn at random when the bird is born. */
  readonly width: number
}

export type Birds = {
  /** The living birds, in the order they were born. */
  readonly all: () => readonly Bird[]
  /** Adds a bird at `at`, with a random heading and trail width drawn from `random`, from 0 to 1. */
  readonly add: (at: Pt, random?: () => number) => Bird
  /** Removes the birds outside the canvas, and returns them. */
  readonly removeOutside: (width: number, height: number) => readonly Bird[]
  /** Advances the flock to `now`, in milliseconds, in fixed steps of a 60th of a second. */
  readonly step: (now: number) => void
}

/** The position of a bird, between its last two steps when the frame falls between them. */
export const positionOf = (bird: Bird): Pt => {
  const [x, y] = bird.boid.pos.deref()
  return { x, y }
}

/** The velocity of a bird at its last step, in pixels per second. */
export const velocityOf = (bird: Bird): Pt => {
  const [x, y] = bird.boid.vel.curr
  return { x, y }
}

const key = (boid: Boid) => boid.pos.curr

/**
 * A `HashGrid2` holds a fixed number of items. This index replaces its grid by one twice as large when the
 * flock outgrows it, so that clicks can add any number of birds.
 */
const growingGrid = (): IBoidAccel => {
  let grid = new HashGrid2(key, NEIGHBOURHOOD, 64)
  return {
    build: (boids) => {
      if (boids.length > grid.entries.length) grid = new HashGrid2(key, NEIGHBOURHOOD, 2 * boids.length)
      grid.build(boids)
    },
    queryNeighborhood: (neighborhood) => grid.queryNeighborhood(neighborhood),
  }
}

/** The weights and the maximum speed are read from `settings` at each step, so they can change at any time. */
export const createBirds = (settings: Settings): Birds => {
  const accel = growingGrid()
  const flock: Flock = defFlock(accel)
  const time = defTimeStep()
  const behaviors = [
    separation(SEPARATION, () => settings.separation),
    alignment(NEIGHBOURHOOD, () => settings.alignment),
    cohesion(NEIGHBOURHOOD, () => settings.cohesion),
  ]
  const birds: Bird[] = []

  const add = (at: Pt, random: () => number = Math.random): Bird => {
    const velocity = [START_SPEED * (2 * random() - 1), START_SPEED * (2 * random() - 1)]
    const boid = defBoid2([at.x, at.y], velocity, {
      accel,
      behaviors,
      maxSpeed: settings.maxSpeed,
      maxForce: MAX_FORCE,
    })
    const bird = { boid, width: WIDTHS[0] + (WIDTHS[1] - WIDTHS[0]) * random() }
    birds.push(bird)
    flock.add(boid)
    return bird
  }

  const removeOutside = (width: number, height: number): readonly Bird[] => {
    const outside = (bird: Bird) => {
      const [x, y] = bird.boid.pos.curr
      return x < -MARGIN || y < -MARGIN || x > width + MARGIN || y > height + MARGIN
    }
    const removed = birds.filter(outside)
    for (const bird of removed) {
      birds.splice(birds.indexOf(bird), 1)
      flock.remove(bird.boid)
    }
    return removed
  }

  const step = (now: number) => {
    for (const { boid } of birds) boid.opts.maxSpeed = settings.maxSpeed
    time.update(now, [flock])
  }

  return { all: () => birds, add, removeOutside, step }
}
