<script lang="ts">
  import { DEFAULTS, createBirds, positionOf } from './lib/birds'
  import type { Bird, Pt } from './lib/birds'

  // The canvas of the 2016 sketch is 640 by 360 pixels.
  const WIDTH = 640
  const HEIGHT = 360

  const TRAIL = 'black'
  const HEAD = 'rgb(204 102 0)'

  const settings = $state({ ...DEFAULTS })
  const birds = createBirds(settings)
  /** Where each bird's trail was drawn up to, at the last frame. */
  const drawn = new Map<Bird, Pt>()

  let trails = $state<HTMLCanvasElement>()
  let heads = $state<HTMLCanvasElement>()

  const add = (event: MouseEvent) => {
    const { left, top } = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const at = { x: event.clientX - left, y: event.clientY - top }
    drawn.set(birds.add(at), at)
  }

  /** Draws each trail from where it was drawn up to, onto a canvas that is never cleared. */
  const drawTrails = (context: CanvasRenderingContext2D) => {
    context.strokeStyle = TRAIL
    context.lineCap = 'round'
    for (const bird of birds.all()) {
      const from = drawn.get(bird) ?? positionOf(bird)
      const to = positionOf(bird)
      context.lineWidth = bird.width
      context.beginPath()
      context.moveTo(from.x, from.y)
      context.lineTo(to.x, to.y)
      context.stroke()
      drawn.set(bird, to)
    }
  }

  /** Draws each bird as the ellipse of 2016, as wide as its trail and half as high, on a canvas of its own. */
  const drawHeads = (context: CanvasRenderingContext2D) => {
    context.clearRect(0, 0, WIDTH, HEIGHT)
    context.fillStyle = HEAD
    for (const bird of birds.all()) {
      const { x, y } = positionOf(bird)
      context.beginPath()
      context.ellipse(x, y, bird.width / 2, bird.width / 4, 0, 0, 2 * Math.PI)
      context.fill()
    }
  }

  $effect(() => {
    const trailContext = trails?.getContext('2d')
    const headContext = heads?.getContext('2d')
    if (trailContext === undefined || trailContext === null) return
    if (headContext === undefined || headContext === null) return
    const step = (now: number) => {
      birds.step(now)
      for (const bird of birds.removeOutside(WIDTH, HEIGHT)) drawn.delete(bird)
      drawTrails(trailContext)
      drawHeads(headContext)
      frame = requestAnimationFrame(step)
    }
    let frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  })
</script>

<main>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sky" style:width="{WIDTH}px" style:height="{HEIGHT}px" onclick={add}>
    <canvas bind:this={trails} width={WIDTH} height={HEIGHT}></canvas>
    <canvas bind:this={heads} width={WIDTH} height={HEIGHT}></canvas>
  </div>
  <form onsubmit={(event) => event.preventDefault()}>
    <p>Click the canvas to add a bird. A bird that leaves the canvas dies.</p>
    <label>
      Separation weight
      <input type="range" min="0" max="5" step="0.1" bind:value={settings.separation} />
      <output>{settings.separation}</output>
    </label>
    <label>
      Alignment weight
      <input type="range" min="0" max="5" step="0.1" bind:value={settings.alignment} />
      <output>{settings.alignment}</output>
    </label>
    <label>
      Cohesion weight
      <input type="range" min="0" max="5" step="0.1" bind:value={settings.cohesion} />
      <output>{settings.cohesion}</output>
    </label>
    <label>
      Maximum speed, in pixels per second
      <input type="range" min="0" max="600" step="10" bind:value={settings.maxSpeed} />
      <output>{settings.maxSpeed}</output>
    </label>
  </form>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: system-ui, sans-serif;
  }

  main {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1rem;
  }

  .sky {
    position: relative;
    outline: 1px solid black;
  }

  canvas {
    position: absolute;
    inset: 0;
    display: block;
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 16rem;
    font-variant-numeric: tabular-nums;
  }

  form p {
    margin: 0;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
</style>
