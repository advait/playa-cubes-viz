export function createAudio() {
  let ctx,
    master,
    analyser,
    input,
    stream,
    timer,
    next = 0,
    step = 0,
    mode = 'muted',
    generation = 0
  const samples = new Uint8Array(256)
  function silence() {
    clearInterval(timer)
    stream?.getTracks().forEach((t) => t.stop())
    input?.disconnect()
    master?.disconnect()
    stream = input = master = analyser = null
    mode = 'muted'
  }
  function voice(time, from, to, length, volume, type = 'sine') {
    const osc = ctx.createOscillator(),
      env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, time)
    osc.frequency.exponentialRampToValueAtTime(to, time + length)
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(volume, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, time + length)
    osc.connect(env).connect(master)
    osc.start(time)
    osc.stop(time + length + 0.02)
    osc.onended = () => {
      osc.disconnect()
      env.disconnect()
    }
  }
  function schedule() {
    while (next < ctx.currentTime + 0.15) {
      if (step % 4 === 0) voice(next, 142, 42, 0.3, 0.62)
      if (step % 8 === 4) voice(next, 241, 72, 0.12, 0.16, 'triangle')
      if (step % 4 === 2) voice(next, 6200, 2100, 0.036, 0.047, 'square')
      if (step % 2 === 0) {
        const note = [55, 55, 65.4, 49][Math.floor(step / 8) % 4]
        voice(next + 0.02, note * 1.5, note, 0.17, 0.2, 'triangle')
      }
      next += 60 / 112 / 4
      step++
    }
  }
  return {
    async set(value) {
      const rev = ++generation
      silence()
      if (value === 'muted') return
      ctx ??= new AudioContext()
      await ctx.resume()
      if (rev !== generation) return
      const source =
        value === 'mic'
          ? await navigator.mediaDevices.getUserMedia({ audio: true })
          : null
      if (rev !== generation) {
        source?.getTracks().forEach((t) => t.stop())
        return
      }
      analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      mode = value
      if (value === 'mic') {
        stream = source
        input = ctx.createMediaStreamSource(stream)
        input.connect(analyser)
      } else {
        master = ctx.createGain()
        master.gain.value = 0.44
        master.connect(analyser)
        analyser.connect(ctx.destination)
        next = ctx.currentTime + 0.025
        step = 0
        schedule()
        timer = setInterval(schedule, 30)
      }
    },
    bands(t, target) {
      if (mode === 'muted' || !analyser) {
        const beat = (t * 112) / 60
        target.set(
          Math.exp(-6 * (beat % 1)),
          Math.exp(-5 * ((beat + 0.5) % 1)),
          Math.exp(-8 * ((2 * beat) % 1)),
        )
        return
      }
      analyser.getByteFrequencyData(samples)
      const avg = (lo, hi) => {
        let sum = 0
        for (let i = lo; i < hi; i++) sum += samples[i]
        return sum / (255 * (hi - lo))
      }
      target.set(
        Math.min(1, avg(0, 4) * 1.45),
        Math.min(1, avg(4, 26) * 2.5),
        Math.min(1, avg(26, 146) * 6),
      )
    },
  }
}
