import { reactive } from 'vue'

const BUYERS = [
  'Acme Studio',
  'Lumina Corp',
  'Northwind Co.',
  'Nebula Labs',
  'Vertex Works',
  'Aurora Design',
  'Solstice Inc.',
  'Kite Digital',
  'Mono Systems',
  'Harbor Group',
  'Cedar Cloud',
  'Orbit Retail',
]

const PLANS = ['Enterprise', 'Growth', 'Team', 'Starter']

let sequence = 1096

function makeOrder(index) {
  const stateCycle = ['paid', 'paid', 'pending', 'shipped']
  return {
    id: index + 1,
    no: `SO-2026${String(1000 + index)}`,
    buyer: BUYERS[index % BUYERS.length],
    plan: PLANS[index % PLANS.length],
    amount: 1280 + ((index * 1730) % 8600),
    state: stateCycle[index % stateCycle.length],
    remindedAt: '',
    channelIdx: index % 5,
    time: `12-${String(24 - (index % 18)).padStart(2, '0')} ${String(9 + (index % 10)).padStart(2, '0')}:${String((index * 11) % 60).padStart(2, '0')}`,
  }
}

export const orders = reactive(Array.from({ length: 24 }, (_, i) => makeOrder(i)))

export function addOrder(payload) {
  const no = `SO-2026${sequence++}`
  const now = new Date()
  const record = {
    id: sequence,
    no,
    buyer: payload.buyer.trim(),
    plan: payload.plan || 'Growth',
    amount: Number(payload.amount) || 0,
    state: payload.state || 'pending',
    remindedAt: '',
    channelIdx: payload.channelIdx ?? 1,
    time: `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  }
  orders.unshift(record)
  return record
}

export function updateOrder(id, patch) {
  const target = orders.find((item) => item.id === id)
  if (target) Object.assign(target, patch)
}

export function removeOrder(id) {
  const index = orders.findIndex((item) => item.id === id)
  if (index >= 0) orders.splice(index, 1)
}
