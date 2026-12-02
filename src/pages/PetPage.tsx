import { useEffect, useState } from 'react'
import { Flame, Pencil } from 'lucide-react'
import { btn2Cls, btnCls, Card, Field, inputCls } from '../components/ui'
import { useData } from '../store/data'
import { buy, cur, energy, feed, FEED_COST, HAPPY_RATE, HUNGER_RATE, isAsleep, nap, newPet, play, SHOP, SIZES, SPECIES, speech, stageIdx, STAGES, wake } from '../lib/pet'
import { dayKey, sameDay, sameMonth } from '../lib/date'
import { formatDateTime } from '../lib/format'
import type { Pet } from '../lib/models'

const Bar = ({ label, v, color }: { label: string; v: number; color: string }) => (
  <div><div className="mb-1 flex justify-between text-sm"><span>{label}</span><span className="text-mute">{Math.round(v)}%</span></div>
    <div className="h-2.5 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${color}`} style={{ width: v + '%' }} /></div></div>
)

function CreatePet() {
  const { savePet, toast } = useData()
  const [name, setName] = useState(''), [sp, setSp] = useState('cat'), [bed, setBed] = useState('22:30'), [wk, setWk] = useState('06:30')
  return (
    <div className="mx-auto max-w-md">
      <Card>
        <div className="mb-3 text-center"><div className="text-7xl" aria-hidden>🥚</div>
          <h1 className="mt-2 text-xl font-extrabold">Nhận nuôi một bé thú cưng</h1>
          <p className="text-sm text-mute">Bé lớn lên khi bạn ghi chép thu chi đều đặn. Chi tiêu hợp lý thì bé vui!</p></div>
        <Field label="Tên của bé"><input className={inputCls} value={name} maxLength={16} placeholder="Ví dụ: Mochi" onChange={e => setName(e.target.value)} /></Field>
        <div className="mb-1 text-sm text-mute">Loài</div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {Object.entries(SPECIES).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={sp === k} onClick={() => setSp(k)}
              className={`rounded-app border p-2 text-center ${sp === k ? 'border-accent bg-accent/10' : 'border-line'}`}><div className="text-3xl">{v.emoji}</div><div className="text-xs text-mute">{v.label}</div></button>))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giờ đi ngủ"><input type="time" className={inputCls} value={bed} onChange={e => setBed(e.target.value)} /></Field>
          <Field label="Giờ thức dậy"><input type="time" className={inputCls} value={wk} onChange={e => setWk(e.target.value)} /></Field>
        </div>
        <button className={btnCls + ' mt-2 w-full'} disabled={!name.trim()}
          onClick={async () => { await savePet(newPet(name.trim(), sp, bed, wk)); toast(`Chào mừng ${name.trim()}!`) }}>Nhận nuôi</button>
      </Card>
    </div>
  )
}

export default function PetPage() {
  const { pet, savePet, delPet, tx, goals, budgets, toast } = useData()
  const [now, setNow] = useState(new Date()), [editing, setEditing] = useState(false), [nm, setNm] = useState('')
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i) }, [])
  if (!pet) return <CreatePet />

  const asleep = isAsleep(pet, now)
  const hunger = cur(pet.hunger, pet.hungerAt, HUNGER_RATE, now), happy = cur(pet.happy, pet.happyAt, HAPPY_RATE, now), en = energy(pet, now)
  const si = stageIdx(pet.xp), stage = STAGES[si], next = STAGES[si + 1]
  const xpPct = next ? (pet.xp - stage.min) / (next.min - stage.min) * 100 : 100
  const age = Math.max(0, Math.floor((now.getTime() - new Date(pet.createdAt).getTime()) / 864e5))
  const acc = SHOP.find(x => x.id === pet.equipped)

  const totalB = budgets.find(b => b.categoryId === null)
  const sum = (l: typeof tx, type: string) => l.filter(t => t.type === type).reduce((a, t) => a + t.amount, 0)
  const thisM = tx.filter(t => sameMonth(new Date(t.occurredAt), now))
  const budgetPct = totalB ? sum(thisM, 'expense') / totalB.limitAmount * 100 : null
  const loggedToday = tx.some(t => sameDay(new Date(t.occurredAt), now))
  const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lmTx = tx.filter(t => sameMonth(new Date(t.occurredAt), lm)), lmInc = sum(lmTx, 'income'), lmExp = sum(lmTx, 'expense')
  const badges = [
    { i: '📝', l: 'Giao dịch đầu tiên', d: 'Ghi 1 giao dịch', ok: tx.length >= 1 },
    { i: '📚', l: 'Chăm ghi chép', d: 'Ghi 30 giao dịch', ok: tx.length >= 30 },
    { i: '🔥', l: 'Chuỗi 7 ngày', d: 'Ghi chép 7 ngày liên tiếp', ok: pet.bestStreak >= 7 },
    { i: '🏅', l: 'Chuỗi 30 ngày', d: 'Ghi chép 30 ngày liên tiếp', ok: pet.bestStreak >= 30 },
    { i: '🎯', l: 'Đạt mục tiêu', d: 'Hoàn thành 1 mục tiêu tiết kiệm', ok: goals.some(g => g.currentAmount >= g.targetAmount) },
    { i: '💰', l: 'Người tiết kiệm', d: 'Tháng trước tiết kiệm từ 20% thu nhập', ok: lmInc > 0 && (lmInc - lmExp) / lmInc >= 0.2 },
    { i: '🛡️', l: 'Giữ đúng hạn mức', d: 'Tháng trước chi không vượt hạn mức tổng', ok: !!totalB && lmExp > 0 && lmExp <= totalB.limitAmount },
    { i: '🌟', l: 'Thú cưng trưởng thành', d: 'Nuôi bé đến cấp Trưởng thành', ok: si >= 3 },
  ]

  const save = (p: Pet | null, fail: string) => (p ? savePet(p) : toast(fail))
  const guard = (fn: () => void) => (asleep ? toast(`${pet.name} đang ngủ, đừng làm phiền nhé 😴`) : fn())
  const sp = SPECIES[pet.species] ?? SPECIES.cat

  return (
    <div className="grid gap-4 md:grid-cols-2 md:items-start">
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            {editing ? (
              <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (nm.trim()) savePet({ ...pet, name: nm.trim() }); setEditing(false) }}>
                <input autoFocus aria-label="Tên mới" className={inputCls + ' !w-40 !py-1.5'} value={nm} maxLength={16} onChange={e => setNm(e.target.value)} />
                <button className={btnCls + ' !px-3 !py-1.5'}>Lưu</button></form>
            ) : (
              <h1 className="flex items-center gap-1 text-xl font-extrabold">{pet.name}
                <button aria-label="Đổi tên" className="p-1 text-mute hover:text-ink" onClick={() => { setNm(pet.name); setEditing(true) }}><Pencil size={14} /></button></h1>)}
            <div className="text-sm text-mute">{sp.label} · {stage.name} · {age} ngày tuổi</div>
          </div>
          <div className="text-right text-sm"><div className="font-bold">🪙 {pet.coins} xu</div>
            <div className="flex items-center justify-end gap-1 text-mute"><Flame size={14} />{pet.streak} ngày</div></div>
        </div>

        <div className="relative mx-auto my-2 grid h-44 w-44 place-items-center">
          <div className={`select-none leading-none ${asleep ? 'opacity-70' : si === 0 ? 'pet-bob' : 'pet-bob'}`} style={{ fontSize: SIZES[si] }} role="img" aria-label={si === 0 ? 'Quả trứng' : sp.label}>{si === 0 ? '🥚' : sp.emoji}</div>
          {acc && si > 0 && <span className="absolute text-4xl" style={acc.pos === 'face' ? { top: '42%' } : { top: '2%' }}>{acc.emoji}</span>}
          {asleep && <span className="pet-zz absolute right-2 top-4 text-3xl">💤</span>}
        </div>
        <div className="mx-auto max-w-xs rounded-app bg-bg px-4 py-2 text-center text-sm">{speech(pet, now, { budgetPct, loggedToday })}</div>

        <div className="mt-4 grid gap-3">
          <Bar label="Độ no" v={hunger} color="bg-orange-500" /><Bar label="Vui vẻ" v={happy} color="bg-pink-500" />
          <Bar label={asleep ? 'Năng lượng (đang ngủ)' : 'Năng lượng'} v={en} color="bg-accent" />
          <Bar label={next ? `Kinh nghiệm: ${pet.xp}/${next.min} (lên "${next.name}")` : `Kinh nghiệm: ${pet.xp} (cấp tối đa)`} v={xpPct} color="bg-income" />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className={btnCls + ' !py-2.5'} onClick={() => guard(() => save(feed(pet, now), `Cần ${FEED_COST} xu để cho ăn. Ghi chép giao dịch để kiếm xu nhé!`))}>🍖 Cho ăn (−{FEED_COST} xu)</button>
          <button className={btn2Cls + ' !py-2.5'} onClick={() => guard(() => savePet(play(pet, now)))}>🎾 Chơi cùng bé</button>
          {asleep ? <button className={btn2Cls + ' col-span-2 !py-2.5'} onClick={() => savePet(wake(pet, now))}>☀️ Đánh thức</button>
            : <button className={btn2Cls + ' col-span-2 !py-2.5'} onClick={() => savePet(nap(pet, now))}>😴 Cho ngủ trưa 30 phút</button>}
        </div>
      </Card>

      <div className="grid gap-4">
        <Card>
          <h2 className="mb-2 font-bold">Giờ giấc ngủ</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Đi ngủ lúc"><input type="time" className={inputCls} value={pet.bedtime} onChange={e => savePet({ ...pet, bedtime: e.target.value || pet.bedtime })} /></Field>
            <Field label="Thức dậy lúc"><input type="time" className={inputCls} value={pet.wakeTime} onChange={e => savePet({ ...pet, wakeTime: e.target.value || pet.wakeTime })} /></Field>
          </div>
          <label className="flex items-center justify-between gap-3"><span>Nhắc khi bé đói hoặc đến giờ ngủ</span>
            <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--accent))]" checked={pet.remind} onChange={e => savePet({ ...pet, remind: e.target.checked })} /></label>
          <p className="mt-2 text-sm text-mute">Trong giờ ngủ bé sẽ ngủ say. Bạn vẫn có thể đánh thức bé.</p>
        </Card>

        <Card>
          <h2 className="mb-2 font-bold">Cửa hàng phụ kiện</h2>
          {SHOP.map(it => {
            const owned = pet.owned.includes(it.id), on = pet.equipped === it.id
            return (
              <div key={it.id} className="flex items-center gap-3 border-t border-line py-2 first:border-0">
                <span className="text-2xl">{it.emoji}</span><span className="flex-1">{it.label}</span>
                {owned ? <button className={on ? btnCls + ' !px-3 !py-1.5' : btn2Cls + ' !px-3 !py-1.5'} onClick={() => savePet({ ...pet, equipped: on ? null : it.id })}>{on ? 'Đang đeo' : 'Đeo'}</button>
                  : <button className={btn2Cls + ' !px-3 !py-1.5'} onClick={() => save(buy(pet, it.id), 'Chưa đủ xu. Ghi chép giao dịch để kiếm thêm nhé!')}>🪙 {it.price}</button>}
              </div>)
          })}
          <p className="mt-2 text-sm text-mute">Kiếm xu: ghi giao dịch (tối đa 5 lần mỗi ngày), duy trì chuỗi ngày, hoàn thành mục tiêu tiết kiệm.</p>
        </Card>

        <Card>
          <h2 className="mb-2 font-bold">Hành trình trưởng thành</h2>
          <ol>{STAGES.map((st, i) => (
            <li key={st.name} className={`flex items-center gap-3 py-1.5 ${i <= si ? '' : 'text-mute'}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${i <= si ? 'bg-accent text-accent-fg' : 'bg-bg'}`}>{i <= si ? '✓' : i}</span>
              <span className="flex-1">{st.name}</span><span className="text-sm">{st.min} XP</span></li>))}</ol>
        </Card>

        <Card>
          <h2 className="mb-2 font-bold">Huy hiệu ({badges.filter(b => b.ok).length}/{badges.length})</h2>
          <div className="grid grid-cols-2 gap-2">
            {badges.map(b => (
              <div key={b.l} className={`rounded-app border border-line p-2 ${b.ok ? '' : 'opacity-45'}`}>
                <div className="text-2xl">{b.ok ? b.i : '🔒'}</div><div className="text-sm font-medium">{b.l}</div><div className="text-xs text-mute">{b.d}</div></div>))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 font-bold">Nhật ký nuôi</h2>
          <ul>{pet.log.map((e, i) => <li key={i} className="flex justify-between gap-3 border-t border-line py-1.5 text-sm first:border-0"><span>{e.msg}</span><span className="flex-none text-mute">{formatDateTime(e.t)}</span></li>)}</ul>
          <button className="mt-3 text-sm text-expense" onClick={() => confirm(`Thả ${pet.name} đi và nhận nuôi bé mới? Toàn bộ tiến trình của bé sẽ mất.`) && delPet(pet.id)}>Nhận nuôi bé mới</button>
        </Card>
      </div>
    </div>
  )
}
