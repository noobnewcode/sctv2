import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { ACCENTS, BACKGROUNDS, FONTS, bgKey, loadFont } from '../theme/ThemeApplier'
import { btn2Cls, Card, Seg } from '../components/ui'
import { useData } from '../store/data'
import InstallCard from '../components/InstallCard'
import { formatMoney } from '../lib/format'

const Row = ({ label, children }: { label: string; children: ReactNode }) =>
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-0">
    <span className="font-medium">{label}</span>{children}</div>
const H = ({ children }: { children: ReactNode }) => <h2 className="mb-1 mt-6 text-lg font-bold">{children}</h2>

function resizeImg(file: File, max = 1400): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => rej(new Error('Không đọc được ảnh.')); img.src = url
  })
}

export default function SettingsPage() {
  const { user, updateSettings } = useAuth()
  const { seedDemo, toast } = useData()
  const s = user!.settings, uid = user!.id
  const customHex = s.accent.startsWith('custom:') ? s.accent.slice(7) : '#2563eb'
  useEffect(() => { Object.keys(FONTS).forEach(loadFont) }, [])

  async function pickBg(f: File) {
    try {
      localStorage.setItem(bgKey(uid), await resizeImg(f))
      window.dispatchEvent(new Event('sct-bg')); updateSettings({ background: 'custom' }); toast('Đã đặt ảnh nền.')
    } catch { toast('Không lưu được ảnh (ảnh lỗi hoặc bộ nhớ đầy).') }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold">Cá nhân hóa</h1>

      <H>Màu sắc</H>
      <Card>
        <Row label="Chế độ màu">
          <Seg value={s.themeMode} onChange={v => updateSettings({ themeMode: v })} options={[['light', 'Sáng'], ['dark', 'Tối'], ['system', 'Theo hệ thống']]} />
        </Row>
        <Row label="Màu chủ đạo">
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(ACCENTS).map(([k, a]) => (
              <button key={k} aria-label={a.label} aria-pressed={s.accent === k} title={a.label} onClick={() => updateSettings({ accent: k })}
                className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-card ${s.accent === k ? 'ring-2 ring-ink' : ''}`} style={{ background: `rgb(${a.l.join(',')})` }} />))}
            <label title="Chọn màu tùy ý" className={`relative h-8 w-8 cursor-pointer overflow-hidden rounded-full ring-offset-2 ring-offset-card ${s.accent.startsWith('custom:') ? 'ring-2 ring-ink' : ''}`}
              style={{ background: 'conic-gradient(red,yellow,lime,aqua,blue,magenta,red)' }}>
              <input type="color" aria-label="Màu tùy ý" value={customHex} onChange={e => updateSettings({ accent: 'custom:' + e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          </div>
        </Row>
      </Card>

      <H>Ảnh nền</H>
      <Card>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {Object.entries(BACKGROUNDS).map(([k, b]) => (
            <button key={k} aria-pressed={s.background === k} onClick={() => updateSettings({ background: k })}
              className={`grid h-16 place-items-center rounded-app border border-line text-xs font-medium ${s.background === k ? 'ring-2 ring-accent' : ''}`}
              style={{ background: b.css || 'rgb(var(--bg))' }}><span className="rounded bg-card/85 px-1.5 py-0.5">{b.label}</span></button>))}
          <label className={`grid h-16 cursor-pointer place-items-center rounded-app border border-dashed border-line text-center text-xs font-medium ${s.background === 'custom' ? 'ring-2 ring-accent' : ''}`}>
            Ảnh của bạn…
            <input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) pickBg(f); e.target.value = '' }} />
          </label>
        </div>
        <Row label={`Độ mờ lớp phủ (${s.bgDim}%)`}>
          <input type="range" min={0} max={80} value={s.bgDim} aria-label="Độ mờ lớp phủ" onChange={e => updateSettings({ bgDim: +e.target.value })} className="w-44 accent-[rgb(var(--accent))]" />
        </Row>
        <p className="text-sm text-mute">Ảnh của bạn chỉ lưu trên thiết bị này. Tăng độ mờ nếu chữ khó đọc.</p>
      </Card>

      <H>Phông chữ</H>
      <Card>
        <div className="grid gap-2">
          {Object.entries(FONTS).map(([k, f]) => (
            <button key={k} aria-pressed={s.font === k} onClick={() => updateSettings({ font: k })}
              className={`rounded-app border px-3 py-2.5 text-left ${s.font === k ? 'border-accent bg-accent/10' : 'border-line hover:bg-bg'}`} style={{ fontFamily: `${f.family}, system-ui, sans-serif` }}>
              <span className="block text-base">{f.label}</span>
              <span className="block text-sm text-mute">Ăn sáng 35.000 ₫ · Lương tháng 22.000.000 ₫</span></button>))}
        </div>
        <Row label="Cỡ chữ">
          <Seg<string> value={String(s.fontScale)} onChange={v => updateSettings({ fontScale: +v })} options={[['90', 'Nhỏ'], ['100', 'Vừa'], ['112', 'Lớn'], ['125', 'Rất lớn']]} />
        </Row>
      </Card>

      <H>Hiển thị</H>
      <Card>
        <Row label="Mật độ"><Seg value={s.density} onChange={v => updateSettings({ density: v })} options={[['compact', 'Gọn'], ['comfortable', 'Thoải mái']]} /></Row>
        <Row label={`Độ bo góc (${s.radius}px)`}>
          <input type="range" min={0} max={24} value={s.radius} aria-label="Độ bo góc" onChange={e => updateSettings({ radius: +e.target.value })} className="w-44 accent-[rgb(var(--accent))]" /></Row>
        <Row label="Đơn vị tiền tệ">
          <div className="flex items-center gap-3"><span className="text-sm text-mute">{formatMoney(1250000, s.currency)}</span>
            <Seg value={s.currency} onChange={v => updateSettings({ currency: v })} options={[['VND', '₫'], ['USD', '$']]} /></div></Row>
      </Card>

      <H>Nhắc nhở</H>
      <Card>
        <Row label="Tổng kết chi tiêu cuối tuần (Chủ nhật 20:00)">
          <input type="checkbox" className="h-5 w-5 accent-[rgb(var(--accent))]" checked={s.weeklyReport} aria-label="Bật tổng kết tuần" onChange={e => updateSettings({ weeklyReport: e.target.checked })} /></Row>
        <p className="text-sm text-mute">Nhắc ghi chép hằng ngày, khoản định kỳ và thú cưng được cài ở trang <Link to="/thong-bao" className="text-accent">Thông báo</Link> và <Link to="/thu-cung" className="text-accent">Thú cưng</Link>.</p>
      </Card>

      <InstallCard />
      <Card className="mt-4">
        <div className="font-medium">Dữ liệu mẫu</div>
        <p className="my-2 text-sm text-mute">Thêm khoảng 40 giao dịch trong 6 tháng, 2 mục tiêu tiết kiệm và vài hạn mức để dùng thử.</p>
        <button className={btn2Cls} onClick={() => { if (confirm('Thêm dữ liệu mẫu vào tài khoản này?')) seedDemo() }}>Nạp dữ liệu mẫu</button>
      </Card>
      <p className="mt-3 text-sm text-mute">Cài đặt được lưu theo tài khoản của bạn.</p>
    </div>
  )
}
