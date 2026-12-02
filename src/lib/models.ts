export type TxType = 'income' | 'expense'
export type Source = 'cash' | 'bank' | 'ewallet'
export const SOURCES: Record<Source, string> = { cash: 'Tiền mặt', bank: 'Ngân hàng', ewallet: 'Ví điện tử' }
export interface Category { id: string; name: string; type: TxType; icon: string; color?: string | null; isDefault?: boolean }
export interface Tx { id: string; type: TxType; amount: number; occurredAt: string; categoryId: string | null; source: Source; note?: string | null }
export interface Goal { id: string; name: string; targetAmount: number; currentAmount: number; deadline?: string | null; completedAt?: string | null }
export interface GoalEntry { id: string; goalId: string; amount: number; createdAt: string }
export interface Budget { id: string; categoryId: string | null; limitAmount: number }
export interface Target { id: string; period: 'month' | 'year'; targetAmount: number }
export interface Bill { id: string; name: string; amount?: number | null; dueDay: number; remindDaysBefore: number }
export interface Notif { id: string; kind: string; title: string; body?: string | null; dedupeKey?: string | null; isRead: boolean; createdAt: string }

export interface LogEntry { t: string; msg: string }
export interface Pet {
  id: string; name: string; species: string; xp: number; coins: number
  streak: number; bestStreak: number; lastLogDay: string | null; rewardDay: string | null; rewardCount: number
  hunger: number; hungerAt: string; happy: number; happyAt: string; restedAt: string
  napUntil: string | null; awakeUntil: string | null; bedtime: string; wakeTime: string; remind: boolean
  owned: string[]; equipped: string | null; log: LogEntry[]; createdAt: string
}
