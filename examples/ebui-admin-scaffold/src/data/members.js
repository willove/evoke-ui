import { reactive } from 'vue'

const NAMES = [
  'Ava Lin',
  'Liam Chen',
  'Mia Wang',
  'Noah Zhao',
  'Zoe Zhou',
  'Ethan Wu',
  'Iris Xu',
  'Leo Sun',
  'Nina Gao',
  'Owen He',
  'Sara Qin',
  'Ryan Tang',
]

function stamp(index) {
  const day = String((index % 28) + 1).padStart(2, '0')
  const hour = String(9 + (index % 9)).padStart(2, '0')
  const minute = String((index * 17) % 60).padStart(2, '0')
  return `12-${day} ${hour}:${minute}`
}

let nextId = 25

export const members = reactive(
  Array.from({ length: 24 }, (_, i) => ({
    id: i + 1,
    name: `${NAMES[i % NAMES.length]} ${String.fromCharCode(65 + (i % 26))}`,
    email: `member${i + 1}@example.com`,
    role: i % 5 === 0 ? 'admin' : 'member',
    status: i % 8 === 7 ? 'disabled' : 'active',
    lastActive: stamp(i),
  })),
)

export function addMember(payload) {
  const id = nextId++
  const now = new Date()
  const time = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const record = {
    id,
    name: payload.name.trim(),
    email: payload.email.trim(),
    role: payload.role,
    status: 'active',
    lastActive: time,
  }
  members.unshift(record)
  return record
}

export function updateMember(id, patch) {
  const target = members.find((item) => item.id === id)
  if (target) Object.assign(target, patch)
}

export function removeMember(id) {
  const index = members.findIndex((item) => item.id === id)
  if (index >= 0) members.splice(index, 1)
}
