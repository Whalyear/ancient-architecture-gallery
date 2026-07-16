import { useEffect, useRef } from 'react'

type Bead = {
  char: string
  x: number
  y: number
  previousX: number
  previousY: number
  homeX: number
  homeY: number
  ink: number
}

type Strand = {
  anchorX: number
  anchorY: number
  response: number
  drag: number
  beads: Bead[]
}

type Curtain = {
  strands: Strand[]
  gapY: number
}

const GRAVITY = 0.25
const BEND_STIFFNESS = 0.018
const RETURN_STRENGTH = 0.0065
const MAX_UPWARD_LIFT = 22
const CONSTRAINT_PASSES = 7
const SWING_AMPLITUDE = 2 / 3
const SOUND_MIN_INTERVAL = 70
const WIND_CHIME_SCALE = [1567.98, 1760, 2093, 2349.3, 2637, 3135.96]
const PENTATONIC_SCALE = [130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440]

function contourHeight(buildingId: string, progress: number) {
  const arch = Math.pow(Math.sin(progress * Math.PI), 1.35)

  // The first glyph is vertically centered on its anchor, so the baseline
  // starts below the eave to keep every character under the visible roof edge.
  if (buildingId === 'tiantan') return 23 + arch * 5
  if (buildingId === 'gugong') return 5 + arch * 12
  if (buildingId === 'tengwangge') return 5 + arch * 24

  const roofSteps = Math.max(0, Math.sin(progress * Math.PI * 3)) * 3
  return 5 + arch * 34 + roofSteps
}

function curtainWidthRatio(buildingId: string) {
  if (buildingId === 'tiantan') return 0.62
  if (buildingId === 'gugong') return 0.72
  if (buildingId === 'tengwangge') return 0.69
  return 0.627
}

function createCurtain(width: number, height: number, text: string, buildingId: string): Curtain {
  const fontSize = Math.max(6, Math.min(10, width / 60))
  const gapX = fontSize * 1.14
  const gapY = fontSize * 1.38
  const curtainWidth = Math.min(width * curtainWidthRatio(buildingId), 820)
  const columns = Math.max(24, Math.floor(curtainWidth / gapX))
  const maxAnchorY = buildingId === 'huipai' ? 42 : buildingId === 'tengwangge' ? 32 : 22
  const rows = Math.max(18, Math.floor((height - maxAnchorY - 12) / gapY))
  const originX = (width - (columns - 1) * gapX) / 2
  const strands: Strand[] = []

  for (let column = 0; column < columns; column += 1) {
    const beads: Bead[] = []
    const progress = columns === 1 ? 0.5 : column / (columns - 1)
    const x = originX + column * gapX
    const anchorY = contourHeight(buildingId, progress)
    const rawNoise = Math.sin((column + 1) * 12.9898) * 43758.5453
    const noise = rawNoise - Math.floor(rawNoise)
    const layer = noise * 0.68 + ((Math.sin(column * 0.72) + 1) / 2) * 0.32
    const centerDistance = Math.abs(column - (columns - 1) / 2) / ((columns - 1) / 2)
    const edgeProgress = Math.max(0, Math.min(1, (centerDistance - 0.45) / 0.55))
    const smoothEdge = edgeProgress * edgeProgress * (3 - 2 * edgeProgress)
    const edgeScale = 1 - smoothEdge * 0.65

    for (let row = 0; row < rows; row += 1) {
      const y = anchorY + row * gapY
      const index = row * columns + column
      beads.push({
        char: text[index % text.length],
        x,
        y,
        previousX: x,
        previousY: y,
        homeX: x,
        homeY: y,
        ink: 0.44 + ((row * 17 + column * 11) % 19) / 105,
      })
    }

    strands.push({
      anchorX: x,
      anchorY,
      response: (0.58 + layer * 0.78) * edgeScale,
      drag: 0.94 + layer * 0.014,
      beads,
    })
  }

  return { strands, gapY }
}

export function TextCurtain({ text, buildingId }: { text: string; buildingId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    if (!canvas || !stage) return

    const pointer = { x: -1000, y: -1000, dx: 0, dy: 0, active: false, pressure: 1 }
    let frame = 0
    let curtain: Curtain = { strands: [], gapY: 0 }
    let width = 0
    let height = 0
    let fontSize = 8
    let pointerRadius = 100
    let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let audioContext: AudioContext | null = null
    let audioMaster: GainNode | null = null
    let audioNoise: AudioBuffer | null = null
    let lastAudioAt = 0
    let lastGuqinAt = 0
    let lastWoodBlockAt = 0
    let lastXiaoAt = 0

    const context = canvas.getContext('2d')
    if (!context) return

    const ensureAudio = (): Promise<void> => {
      if (!audioContext) {
        const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext }
        const AudioContextClass = window.AudioContext || audioWindow.webkitAudioContext
        if (!AudioContextClass) return Promise.resolve()

        const target = new AudioContextClass()
        const master = target.createGain()
        const noise = target.createBuffer(1, target.sampleRate, target.sampleRate)
        const noiseData = noise.getChannelData(0)
        for (let index = 0; index < noiseData.length; index += 1) {
          noiseData[index] = Math.random() * 2 - 1
        }

        master.gain.value = 0.85
        master.connect(target.destination)
        audioContext = target
        audioMaster = master
        audioNoise = noise
      }

      if (audioContext.state === 'suspended') return audioContext.resume().catch(() => undefined)
      return Promise.resolve()
    }

    const playGuqinPluck = (intensity: number, position: number) => {
      if (!audioContext || !audioMaster || audioContext.state !== 'running') return

      const now = audioContext.currentTime
      const noteIndex = Math.min(PENTATONIC_SCALE.length - 1, Math.floor(position * PENTATONIC_SCALE.length))
      const frequency = PENTATONIC_SCALE[noteIndex]
      const pitchDrift = 1 + (Math.random() - 0.5) * 0.012
      const fundamental = audioContext.createOscillator()
      const harmonic = audioContext.createOscillator()
      const fundamentalMix = audioContext.createGain()
      const harmonicMix = audioContext.createGain()
      const bodyFilter = audioContext.createBiquadFilter()
      const envelope = audioContext.createGain()

      fundamental.type = 'triangle'
      fundamental.frequency.setValueAtTime(frequency * pitchDrift, now)
      fundamental.frequency.exponentialRampToValueAtTime(frequency * pitchDrift * 0.985, now + 0.86)
      harmonic.type = 'sine'
      harmonic.frequency.setValueAtTime(frequency * 2.01 * pitchDrift, now)
      harmonic.frequency.exponentialRampToValueAtTime(frequency * 1.98 * pitchDrift, now + 0.62)
      fundamentalMix.gain.value = 0.78
      harmonicMix.gain.value = 0.2
      bodyFilter.type = 'lowpass'
      bodyFilter.Q.value = 1.1
      bodyFilter.frequency.setValueAtTime(2100, now)
      bodyFilter.frequency.exponentialRampToValueAtTime(620, now + 0.72)
      envelope.gain.setValueAtTime(0.0001, now)
      envelope.gain.exponentialRampToValueAtTime(0.035 + intensity * 0.045, now + 0.006)
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.08)

      fundamental.connect(fundamentalMix)
      harmonic.connect(harmonicMix)
      fundamentalMix.connect(bodyFilter)
      harmonicMix.connect(bodyFilter)
      bodyFilter.connect(envelope)
      envelope.connect(audioMaster)
      fundamental.start(now)
      harmonic.start(now)
      fundamental.stop(now + 1.12)
      harmonic.stop(now + 0.86)
    }

    const playWoodBlock = (intensity: number, position: number) => {
      if (!audioContext || !audioMaster || audioContext.state !== 'running') return

      const now = audioContext.currentTime
      const body = audioContext.createOscillator()
      const edge = audioContext.createOscillator()
      const bodyGain = audioContext.createGain()
      const edgeGain = audioContext.createGain()
      const toneFilter = audioContext.createBiquadFilter()
      const base = 430 + position * 190

      body.type = 'sine'
      body.frequency.value = base
      edge.type = 'triangle'
      edge.frequency.value = base * 1.62
      bodyGain.gain.setValueAtTime(0.022 + intensity * 0.018, now)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      edgeGain.gain.setValueAtTime(0.01 + intensity * 0.012, now)
      edgeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)
      toneFilter.type = 'bandpass'
      toneFilter.frequency.value = 720
      toneFilter.Q.value = 1.8
      body.connect(bodyGain)
      edge.connect(edgeGain)
      bodyGain.connect(toneFilter)
      edgeGain.connect(toneFilter)
      toneFilter.connect(audioMaster)
      body.start(now)
      edge.start(now)
      body.stop(now + 0.18)
      edge.stop(now + 0.1)
    }

    const playXiaoBreath = (intensity: number, position: number) => {
      if (!audioContext || !audioMaster || !audioNoise || audioContext.state !== 'running') return

      const now = audioContext.currentTime
      const noteIndex = 5 + Math.min(4, Math.floor(position * 5))
      const frequency = PENTATONIC_SCALE[noteIndex]
      const flute = audioContext.createOscillator()
      const vibrato = audioContext.createOscillator()
      const vibratoDepth = audioContext.createGain()
      const breath = audioContext.createBufferSource()
      const breathFilter = audioContext.createBiquadFilter()
      const breathGain = audioContext.createGain()
      const fluteGain = audioContext.createGain()

      flute.type = 'sine'
      flute.frequency.value = frequency
      vibrato.type = 'sine'
      vibrato.frequency.value = 5.1
      vibratoDepth.gain.value = 2.1
      vibrato.connect(vibratoDepth)
      vibratoDepth.connect(flute.frequency)
      breath.buffer = audioNoise
      breathFilter.type = 'bandpass'
      breathFilter.frequency.value = 1250 + position * 520
      breathFilter.Q.value = 2.4
      breathGain.gain.setValueAtTime(0.0001, now)
      breathGain.gain.exponentialRampToValueAtTime(0.01 + intensity * 0.012, now + 0.07)
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72)
      fluteGain.gain.setValueAtTime(0.0001, now)
      fluteGain.gain.exponentialRampToValueAtTime(0.012 + intensity * 0.014, now + 0.09)
      fluteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78)
      breath.connect(breathFilter)
      breathFilter.connect(breathGain)
      breathGain.connect(audioMaster)
      flute.connect(fluteGain)
      fluteGain.connect(audioMaster)
      breath.start(now, Math.random() * 0.4, 0.82)
      flute.start(now)
      vibrato.start(now)
      breath.stop(now + 0.84)
      flute.stop(now + 0.8)
      vibrato.stop(now + 0.8)
    }

    const playBeadSound = (speed: number, position = 0.5) => {
      if (!audioContext || !audioMaster || !audioNoise || audioContext.state !== 'running') return

      const now = audioContext.currentTime
      const intensity = Math.max(0, Math.min(1, speed / 26))
      const noiseSource = audioContext.createBufferSource()
      const noiseFilter = audioContext.createBiquadFilter()
      const noiseGain = audioContext.createGain()

      noiseSource.buffer = audioNoise
      noiseSource.playbackRate.value = 0.85 + Math.random() * 0.3
      noiseFilter.type = 'bandpass'
      noiseFilter.frequency.value = 1400 + 1800 * intensity + Math.random() * 500
      noiseFilter.Q.value = 1.4
      noiseGain.gain.setValueAtTime(0, now)
      noiseGain.gain.linearRampToValueAtTime(0.05 + 0.12 * intensity, now + 0.012)
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
      noiseSource.connect(noiseFilter)
      noiseFilter.connect(noiseGain)
      noiseGain.connect(audioMaster)
      noiseSource.start(now, Math.random() * 0.5, 0.25)
      noiseSource.stop(now + 0.3)

      if (intensity <= 0.08) return

      const chimeIndex = Math.min(WIND_CHIME_SCALE.length - 1, Math.floor(position * WIND_CHIME_SCALE.length))
      const frequency = WIND_CHIME_SCALE[chimeIndex]
      const noteGain = 0.05 + 0.09 * intensity
      const pitchVariation = 1 + (Math.random() - 0.5) * 0.015
      const partials = [
        { ratio: 1, level: 1, decay: 0.9 },
        { ratio: 2.32, level: 0.55, decay: 0.55 },
        { ratio: 4.25, level: 0.28, decay: 0.32 },
        { ratio: 6.63, level: 0.14, decay: 0.18 },
      ]

      for (const partial of partials) {
        const oscillator = audioContext.createOscillator()
        const partialGain = audioContext.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.value = frequency * partial.ratio * pitchVariation
        partialGain.gain.setValueAtTime(0, now)
        partialGain.gain.linearRampToValueAtTime(noteGain * partial.level, now + 0.003)
        partialGain.gain.exponentialRampToValueAtTime(0.0001, now + partial.decay)
        oscillator.connect(partialGain)
        partialGain.connect(audioMaster)
        oscillator.start(now)
        oscillator.stop(now + partial.decay + 0.05)
      }

      if (Math.random() < 0.35) {
        const delay = 0.06 + Math.random() * 0.08
        const echoFrequency = WIND_CHIME_SCALE[Math.floor(Math.random() * WIND_CHIME_SCALE.length)]
        const echo = audioContext.createOscillator()
        const echoGain = audioContext.createGain()
        echo.type = 'sine'
        echo.frequency.value = echoFrequency * pitchVariation
        echoGain.gain.setValueAtTime(0, now + delay)
        echoGain.gain.linearRampToValueAtTime(noteGain * 0.5, now + delay + 0.003)
        echoGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.6)
        echo.connect(echoGain)
        echoGain.connect(audioMaster)
        echo.start(now + delay)
        echo.stop(now + delay + 0.65)
      }

      const wallClock = performance.now()
      if (wallClock - lastGuqinAt > 280 && Math.random() < 0.72) {
        playGuqinPluck(intensity, position)
        lastGuqinAt = wallClock
      }
      if (wallClock - lastWoodBlockAt > 430 && Math.random() < 0.38) {
        playWoodBlock(intensity, position)
        lastWoodBlockAt = wallClock
      }
      if (wallClock - lastXiaoAt > 1250 && intensity > 0.22 && Math.random() < 0.22) {
        playXiaoBreath(intensity, position)
        lastXiaoAt = wallClock
      }
    }

    const resize = () => {
      const bounds = stage.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = Math.max(1, Math.floor(bounds.width))
      height = Math.max(1, Math.floor(bounds.height))
      fontSize = Math.max(6, Math.min(10, width / 60))
      pointerRadius = Math.min(142, width * 0.3)
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      curtain = createCurtain(width, height, text, buildingId)
    }

    const isTouchingStrand = (x: number, y: number) => {
      const hitRadius = Math.max(5, fontSize * 0.56)
      const hitRadiusSquared = hitRadius * hitRadius

      for (const strand of curtain.strands) {
        for (let index = 0; index < strand.beads.length - 1; index += 1) {
          const start = strand.beads[index]
          const end = strand.beads[index + 1]
          const segmentX = end.x - start.x
          const segmentY = end.y - start.y
          const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY || 1
          const progress = Math.max(0, Math.min(1, ((x - start.x) * segmentX + (y - start.y) * segmentY) / segmentLengthSquared))
          const deltaX = x - (start.x + segmentX * progress)
          const deltaY = y - (start.y + segmentY * progress)
          if (deltaX * deltaX + deltaY * deltaY <= hitRadiusSquared) return true
        }
      }

      return false
    }

    const setPointer = (event: PointerEvent) => {
      void ensureAudio()
      const bounds = canvas.getBoundingClientRect()
      const nextX = event.clientX - bounds.left
      const nextY = event.clientY - bounds.top
      pointer.dx = pointer.active ? Math.max(-30, Math.min(30, nextX - pointer.x)) : 0
      pointer.dy = pointer.active ? Math.max(-30, Math.min(30, nextY - pointer.y)) : 0
      pointer.x = nextX
      pointer.y = nextY
      pointer.active = true
      pointer.pressure = event.pressure || 1

      const speed = Math.hypot(pointer.dx, pointer.dy)
      const now = performance.now()
      if (!reducedMotion && isTouchingStrand(pointer.x, pointer.y) && speed > 2.5 && now - lastAudioAt >= SOUND_MIN_INTERVAL) {
        playBeadSound(speed, width > 0 ? pointer.x / width : 0.5)
        lastAudioAt = now
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      setPointer(event)
      void ensureAudio().then(() => {
        if (!isTouchingStrand(pointer.x, pointer.y)) return
        playBeadSound(7, width > 0 ? pointer.x / width : 0.5)
        lastAudioAt = performance.now()
      })
    }

    const onPointerEnter = () => {
      void ensureAudio()
    }

    const clearPointer = () => {
      pointer.active = false
      pointer.dx = 0
      pointer.dy = 0
      pointer.x = -1000
      pointer.y = -1000
    }

    const integrateBeads = () => {
      for (const strand of curtain.strands) {
        for (let index = 1; index < strand.beads.length; index += 1) {
          const bead = strand.beads[index]
          const velocityX = (bead.x - bead.previousX) * strand.drag
          const velocityY = (bead.y - bead.previousY) * strand.drag
          bead.previousX = bead.x
          bead.previousY = bead.y
          bead.x += velocityX + (bead.homeX - bead.x) * RETURN_STRENGTH
          bead.y += velocityY + GRAVITY
        }
      }
    }

    const pushBeadsWithPointer = () => {
      if (!pointer.active) return
      const speed = Math.hypot(pointer.dx, pointer.dy)
      if (speed < 0.15) return

      for (const strand of curtain.strands) {
        for (let index = 1; index < strand.beads.length; index += 1) {
          const bead = strand.beads[index]
          const deltaX = bead.x - pointer.x
          const deltaY = bead.y - pointer.y
          const distance = Math.hypot(deltaX, deltaY) || 0.001
          if (distance >= pointerRadius) continue

          const falloff = Math.pow(1 - distance / pointerRadius, 2)
          const outwardX = deltaX / distance
          const outwardY = deltaY / distance
          const brush = Math.min(17, speed * 0.76)
          const response = strand.response * SWING_AMPLITUDE
          const verticalBrush = outwardY < 0 ? outwardY * brush * 0.045 : outwardY * brush * 0.11
          const pointerVertical = pointer.dy < 0 ? pointer.dy * 0.01 : pointer.dy * 0.025
          bead.x += (outwardX * brush + pointer.dx * 0.16) * falloff * pointer.pressure * response
          bead.y += (verticalBrush + pointerVertical) * falloff * pointer.pressure * response
          bead.previousX -= pointer.dx * 0.28 * falloff * response
          bead.previousY -= pointer.dy * 0.04 * falloff * response
        }
      }
    }

    const constrainStrands = () => {
      for (let pass = 0; pass < CONSTRAINT_PASSES; pass += 1) {
        for (const strand of curtain.strands) {
          const first = strand.beads[0]
          first.x = first.homeX
          first.y = first.homeY
          first.previousX = first.homeX
          first.previousY = first.homeY

          for (let index = 1; index < strand.beads.length; index += 1) {
            const previous = strand.beads[index - 1]
            const bead = strand.beads[index]
            const deltaX = bead.x - previous.x
            const deltaY = bead.y - previous.y
            const distance = Math.hypot(deltaX, deltaY) || 0.001
            const correction = (distance - curtain.gapY) / distance
            if (index > 1) {
              previous.x += deltaX * correction * 0.5
              previous.y += deltaY * correction * 0.5
            }
            bead.x -= deltaX * correction * 0.5
            bead.y -= deltaY * correction * 0.5
          }

          for (let index = 1; index < strand.beads.length - 1; index += 1) {
            const previous = strand.beads[index - 1]
            const bead = strand.beads[index]
            const next = strand.beads[index + 1]
            bead.x += ((previous.x + next.x) * 0.5 - bead.x) * BEND_STIFFNESS
            bead.y += ((previous.y + next.y) * 0.5 - bead.y) * BEND_STIFFNESS
          }

          for (let index = 1; index < strand.beads.length; index += 1) {
            const bead = strand.beads[index]
            const depth = index / (strand.beads.length - 1)
            const liftLimit = 6 + (MAX_UPWARD_LIFT - 6) * depth
            const ceiling = bead.homeY - liftLimit
            if (bead.y < ceiling) {
              bead.y += (ceiling - bead.y) * 0.7
              if (bead.previousY > bead.y) bead.previousY = bead.y
            }
          }
        }
      }
    }

    const drawCurtain = () => {
      context.clearRect(0, 0, width, height)
      context.font = `${fontSize}px "Noto Serif SC", "Songti SC", "STSong", serif`
      context.textAlign = 'center'
      context.textBaseline = 'middle'

      for (const strand of curtain.strands) {
        const beads = strand.beads
        context.beginPath()
        context.moveTo(strand.anchorX, strand.anchorY - curtain.gapY / 2)
        for (let index = 0; index < beads.length - 1; index += 1) {
          const bead = beads[index]
          const next = beads[index + 1]
          context.quadraticCurveTo(bead.x, bead.y, (bead.x + next.x) / 2, (bead.y + next.y) / 2)
        }
        const finalBead = beads[beads.length - 1]
        context.lineTo(finalBead.x, finalBead.y)
        context.strokeStyle = 'rgba(79, 56, 26, 0.08)'
        context.lineWidth = 0.5
        context.stroke()

        for (let index = 0; index < beads.length; index += 1) {
          const bead = beads[index]
          const previous = beads[Math.max(0, index - 1)]
          const next = beads[Math.min(beads.length - 1, index + 1)]
          const angle = Math.atan2(next.x - previous.x, next.y - previous.y) * 0.4
          const speed = Math.min(1, Math.hypot(bead.x - bead.previousX, bead.y - bead.previousY) / 8)
          context.save()
          context.translate(bead.x, bead.y)
          context.rotate(angle)
          context.globalAlpha = Math.min(0.78, bead.ink + speed * 0.13)
          context.fillStyle = '#533a1d'
          context.fillText(bead.char, 0, 0)
          context.restore()
        }
      }

      context.globalAlpha = 1
    }

    const tick = () => {
      integrateBeads()
      pushBeadsWithPointer()
      constrainStrands()
      drawCurtain()
      pointer.dx *= 0.78
      pointer.dy *= 0.78
      frame = requestAnimationFrame(tick)
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotionPreferenceChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches
      cancelAnimationFrame(frame)
      if (reducedMotion) drawCurtain()
      else frame = requestAnimationFrame(tick)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    canvas.addEventListener('pointermove', setPointer, { passive: true })
    canvas.addEventListener('pointerenter', onPointerEnter, { passive: true })
    canvas.addEventListener('pointerdown', onPointerDown, { passive: true })
    canvas.addEventListener('pointerleave', clearPointer, { passive: true })
    canvas.addEventListener('pointercancel', clearPointer, { passive: true })
    motionQuery.addEventListener('change', onMotionPreferenceChange)
    resize()
    if (reducedMotion) drawCurtain()
    else frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointermove', setPointer)
      canvas.removeEventListener('pointerenter', onPointerEnter)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointerleave', clearPointer)
      canvas.removeEventListener('pointercancel', clearPointer)
      motionQuery.removeEventListener('change', onMotionPreferenceChange)
      if (audioContext && audioContext.state !== 'closed') void audioContext.close()
    }
  }, [buildingId, text])

  return (
    <div className={`building-curtain building-curtain--${buildingId}`} ref={stageRef}>
      <canvas
        ref={canvasRef}
        className="building-curtain__canvas"
        aria-label="可互动并带声音的建筑文字珠帘。鼠标划过或手指触摸文字即可发声并拨动。"
        onTouchStart={(event) => event.stopPropagation()}
        onTouchEnd={(event) => event.stopPropagation()}
      />
    </div>
  )
}
