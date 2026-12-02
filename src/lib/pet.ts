import type { Pet } from './models'
import { dayKey } from './date'

export const SPECIES: Record<string, { label: string; emoji: string }> = {
  cat: { label: 'Mèo', emoji: '🐱' }, dog: { label: 'Chó', emoji: '🐶' }, rabbit: { label: 'Thỏ', emoji: '🐰' },
  panda: { label: 'Gấu trúc', emoji: '🐼' }, fox: { label: 'Cáo', emoji: '🦊' }, chick: { label: 'Gà con', emoji: '🐥' },
}
export const STAGES = [
  { min: 0, name: 'Quả trứng' }, { min: 30, name: 'Sơ sinh' }, { min: 120, name: 'Nhóc con' },
  { min: 300, name: 'Trưởng thành' }, { min: 600, name: 'Thủ lĩnh' }, { min: 1000, name: 'Huyền thoại' },
]
export const SIZES = [72, 80, 96, 112, 128, 144]
export const SHOP = [
  { id: 'bow', label: 'Nơ hồng', emoji: '🎀', price: 50, pos: 'head' },
  { id: 'glasses', label: 'Kính râm', emoji: '🕶️', price: 80, pos: 'face' },
  { id: 'hat', label: 'Mũ lịch lãm', emoji: '🎩', price: 120, pos: 'head' },
  { id: 'crown', label: 'Vương miện', emoji: '👑', price: 300, pos: 'head' },
]
export const FEED_COST = 10, HUNGER_RATE = 3, HAPPY_RATE = 2.5

export const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
export const stageIdx = (xp: number) => STAGES.reduce((a, s, i) => (xp >= s.min ? i : a), 0)
export const cur = (v: number, at: string, rate: number, now: Date) =>
  Math.max(0, Math.min(100, v - Math.max(0, (now.getTime() - new Date(at).getTime()) / 3.6e6) * rate))

export function inSleepWindow(p: Pet, now: Date) {
  const m = now.getHours() * 60 + now.getMinutes(), b = hm(p.bedtime), w = hm(p.wakeTime)
  return b === w ? false : b > w ? m >= b || m < w : m >= b && m < w
}
export function isAsleep(p: Pet, now: Date) {
  if (p.napUntil && new Date(p.napUntil) > now) return true
  if (p.awakeUntil && new Date(p.awakeUntil) > now) return false
  return inSleepWindow(p, now)
}
export function lastWake(p: Pet, now: Date) {
  const w = hm(p.wakeTime), d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(w / 60), w % 60)
  if (d > now) d.setDate(d.getDate() - 1)
  return d
}
export function energy(p: Pet, now: Date) {
  const rest = Math.max(lastWake(p, now).getTime(), new Date(p.restedAt).getTime())
  return Math.max(0, Math.min(100, 100 - Math.max(0, (now.getTime() - rest) / 3.6e6) * 4))
}

const lg = (p: Pet, msg: string): Pet => ({ ...p, log: [{ t: new Date().toISOString(), msg }, ...p.log].slice(0, 20) })

export function newPet(name: string, species: string, bedtime: string, wakeTime: string): Pet {
  const now = new Date().toISOString()
  return { id: crypto.randomUUID(), name, species, xp: 0, coins: 20, streak: 0, bestStreak: 0, lastLogDay: null, rewardDay: null,
    rewardCount: 0, hunger: 80, hungerAt: now, happy: 80, happyAt: now, restedAt: now, napUntil: null, awakeUntil: null,
    bedtime, wakeTime, remind: true, owned: [], equipped: null, log: [{ t: now, msg: 'Nhận nuôi bé' }], createdAt: now }
}

export function gain(p: Pet, xp: number, coins: number, msg: string): { pet: Pet; up: boolean } {
  const before = stageIdx(p.xp)
  let n = lg({ ...p, xp: p.xp + xp, coins: p.coins + coins }, msg)
  const after = stageIdx(n.xp)
  if (after > before) n = lg(n, `Lên cấp: ${STAGES[after].name}!`)
  return { pet: n, up: after > before }
}

// Thưởng khi ghi chép giao dịch: tối đa 5 lần/ngày, thêm thưởng chuỗi ngày liên tiếp
export function rewardForLog(p: Pet, now: Date): { pet: Pet; msg: string } {
  const day = dayKey(now), n = { ...p }
  let xp = 0, coins = 0
  const parts: string[] = []
  if (n.rewardDay !== day) { n.rewardDay = day; n.rewardCount = 0 }
  if (n.rewardCount < 5) { n.rewardCount++; xp += 2; coins += 3 }
  if (n.lastLogDay !== day) {
    const y = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
    n.streak = n.lastLogDay === y ? n.streak + 1 : 1
    n.bestStreak = Math.max(n.bestStreak, n.streak); n.lastLogDay = day; xp += 5; coins += 5
    const b = n.streak === 3 ? 10 : n.streak === 7 ? 30 : n.streak === 30 ? 100 : 0
    if (b) { coins += b; parts.push(`chuỗi ${n.streak} ngày +${b} xu`) }
  }
  if (!xp && !coins) return { pet: n, msg: '' }
  const r = gain(n, xp, coins, `Ghi chép giao dịch (+${xp} XP, +${coins} xu)`)
  return { pet: r.pet, msg: `🐾 ${p.name} +${xp} XP, +${coins} xu${parts.length ? ' · ' + parts.join(', ') : ''}${r.up ? ' · Lên cấp!' : ''}` }
}

export function feed(p: Pet, now: Date): Pet | null {
  if (p.coins < FEED_COST) return null
  const h = cur(p.hunger, p.hungerAt, HUNGER_RATE, now)
  return gain({ ...p, coins: p.coins - FEED_COST, hunger: Math.min(100, h + 40), hungerAt: now.toISOString() }, 3, 0, `Cho ăn (−${FEED_COST} xu)`).pet
}
export function play(p: Pet, now: Date): Pet {
  const h = cur(p.happy, p.happyAt, HAPPY_RATE, now)
  return gain({ ...p, happy: Math.min(100, h + 35), happyAt: now.toISOString() }, 4, 0, 'Chơi cùng bé').pet
}
export function nap(p: Pet, now: Date): Pet {
  const until = new Date(now.getTime() + 30 * 60000).toISOString()
  return lg({ ...p, napUntil: until, restedAt: until }, 'Cho đi ngủ trưa 30 phút')
}
export const wake = (p: Pet, now: Date): Pet =>
  lg({ ...p, napUntil: null, awakeUntil: new Date(now.getTime() + 30 * 60000).toISOString() }, 'Đánh thức bé')
export function buy(p: Pet, id: string): Pet | null {
  const it = SHOP.find(x => x.id === id)
  if (!it || p.owned.includes(id) || p.coins < it.price) return null
  return lg({ ...p, coins: p.coins - it.price, owned: [...p.owned, id], equipped: id }, `Mua ${it.label} (−${it.price} xu)`)
}

const TIPS = ['Ghi chép ngay sau khi tiêu sẽ nhớ chính xác hơn cuối ngày.', 'Thử quy tắc 50/30/20: nhu cầu, mong muốn, tiết kiệm.',
  'Đặt hạn mức cho danh mục hay chi quá tay nhất.', 'Mỗi lần nhận lương, chuyển ngay một phần vào mục tiêu tiết kiệm.',
  'Trước khi mua đồ không cần gấp, đợi 24 giờ rồi quyết định.']
export function speech(p: Pet, now: Date, ctx: { budgetPct: number | null; loggedToday: boolean }) {
  const si = stageIdx(p.xp)
  if (isAsleep(p, now)) return `${p.name} đang ngủ… zzZ 💤`
  if (si === 0) return 'Quả trứng đang ấm dần. Ghi chép thêm để trứng nở nhé!'
  if (cur(p.hunger, p.hungerAt, HUNGER_RATE, now) < 25) return 'Mình đói rồi… cho mình ăn nhé 🍖'
  if (ctx.budgetPct !== null && ctx.budgetPct >= 100) return 'Tháng này chi vượt hạn mức rồi, mình lo lắm 😟'
  if (ctx.budgetPct !== null && ctx.budgetPct >= 80) return 'Chi tiêu sắp chạm hạn mức, mình bớt mua sắm nhé?'
  if (!ctx.loggedToday) return 'Hôm nay bạn chưa ghi chép giao dịch nào đó!'
  if (cur(p.happy, p.happyAt, HAPPY_RATE, now) < 30) return 'Chơi với mình đi mà 🥺'
  if (p.streak >= 3) return `Chuỗi ${p.streak} ngày liên tiếp, giỏi quá! 🔥`
  return TIPS[now.getDate() % TIPS.length]
}
