// Plain Float32 inference keeps the browser demo independent of a server and a WASM runtime.
export function infer(image: Float32Array, weights: Float32Array) {
  let cursor = 0
  function take(length: number) {
    const part = weights.subarray(cursor, cursor + length)
    cursor += length
    return part
  }
  function block(
    x: Float32Array,
    n: number,
    channels: number,
    filters: number,
  ) {
    const kernel = take(filters * channels * 9),
      bias = take(filters)
    const pooled = new Float32Array((filters * n * n) / 4)
    for (let f = 0; f < filters; f++) {
      const plane = new Float32Array(n * n).fill(bias[f])
      for (let c = 0; c < channels; c++)
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const w = kernel[(f * channels + c) * 9 + (j + 1) * 3 + k + 1]
            for (let y = Math.max(0, -j); y < n - Math.max(0, j); y++) {
              let offset = c * n * n + (y + j) * n + k
              for (let a = Math.max(0, -k); a < n - Math.max(0, k); a++)
                plane[y * n + a] += w * x[offset + a]
            }
          }
      // Max with zero fuses ReLU and 2x2 max pooling.
      for (let y = 0; y < n; y += 2)
        for (let a = 0; a < n; a += 2) {
          const i = y * n + a
          pooled[(f * n * n) / 4 + (y * n) / 4 + a / 2] = Math.max(
            0,
            plane[i],
            plane[i + 1],
            plane[i + n],
            plane[i + n + 1],
          )
        }
    }
    return pooled
  }
  const first = block(image, 28, 1, 12)
  const last = block(first, 14, 12, 24)
  const head = take(11 * last.length),
    bias = take(11)
  if (cursor !== weights.length || image.length !== 784)
    throw Error('Wrong tensor shape')
  const logits = Array.from(bias, (v, i) =>
    last.reduce((s, x, j) => s + x * head[i * last.length + j], v),
  )
  const max = Math.max(...logits)
  const exp = logits.map((x) => Math.exp(x - max)),
    sum = exp.reduce((a, b) => a + b)
  return { first, logits, probs: exp.map((x) => x / sum) }
}

export type SmsModel = {
  weights: Record<string, number>
  bias: number
  metrics: {
    precision: number
    recall: number
    f1: number
    matrix: number[][]
    train: number
    test: number
  }
}
export function classify(text: string, model: SmsModel) {
  const terms = new Set(
    text
      .toLowerCase()
      .replace(/[0-9]+/g, ' numbertoken ')
      .match(/[a-z]{2,}/g),
  )
  const hits = [...terms]
    .filter((t) => Object.hasOwn(model.weights, t))
    .map((t) => ({
      name: t === 'numbertoken' ? 'numbers' : t,
      w: model.weights[t],
    }))
    .sort((a, b) => Math.abs(b.w) - Math.abs(a.w))
  const logit = hits.reduce((s, x) => s + x.w, model.bias)
  const score = 1 / (1 + Math.exp(-logit))
  return { hits, score }
}
