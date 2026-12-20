import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { infer, classify } from './models.ts'
import { review, bank, retrieve } from './practice.ts'
const sms = JSON.parse(readFileSync('sms.json', 'utf8'))
assert.ok(
  classify('Congratulations! Claim your FREE cash prize now', sms).score > 0.5,
)
assert.ok(classify('Are we still meeting for lunch tomorrow?', sms).score < 0.5)
assert.equal(classify('Hello hello', sms).score, classify('Hello', sms).score)
assert.equal(classify('!!', sms).hits.length, 0)
for (const q of bank) {
  assert.ok(review(q, q[6]).every((m) => m.found))
  assert.ok(review(q, '').every((m) => !m.found))
}
assert.equal(
  retrieve('Frontend developer with React hooks', '')[0].q[0],
  'React',
)
assert.equal(retrieve('SQL Server query tuning', '')[0].q[0], 'SQL Server')
const weights = new Float32Array(
  new Uint8Array(readFileSync('vision.bin')).buffer,
)
const labels = JSON.parse(readFileSync('vision.json', 'utf8')).classes
const pixels = Float32Array.from({ length: 784 }, (_, i) =>
  Math.abs(Math.hypot((i % 28) - 14, Math.floor(i / 28) - 14) - 11) < 1 ? 1 : 0,
)
const result = infer(pixels, weights)
assert.ok(Math.abs(result.probs.reduce((a, b) => a + b) - 1) < 1e-6)
assert.equal(result.probs.length, 11)
assert.throws(() => infer(pixels, weights.slice(1)))
if (process.env.TEST_API === '1') {
  const post = (x) =>
    fetch('http://localhost:5181/api/sketch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(x),
    })
  assert.equal((await post([0])).status, 400)
  const fromApi = await (await post([...pixels])).json()
  assert.equal(fromApi.length, 11)
  for (const { name, probability } of fromApi)
    assert.ok(
      Math.abs(probability - result.probs[labels.indexOf(name)]) < 0.00001,
    )
  console.log('ONNX and TypeScript agree')
}
console.log('All three demos passed')
