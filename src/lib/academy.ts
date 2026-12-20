export const belts = [
  'Branca',
  'Cinza e branca',
  'Cinza',
  'Cinza e preta',
  'Amarela e branca',
  'Amarela',
  'Amarela e preta',
  'Laranja e branca',
  'Laranja',
  'Laranja e preta',
  'Verde e branca',
  'Verde',
  'Verde e preta',
  'Azul',
  'Roxa',
  'Marrom',
  'Preta',
  'Vermelha e preta',
  'Vermelha e branca',
  'Vermelha',
] as const

export const classes = [
  'Jiu-Jitsu Adulto',
  'Jiu-Jitsu Kids',
  'No-Gi',
  'Fundamentos',
] as const
export const categories = [
  'Mensalidade',
  'Matrícula',
  'Eventos',
  'Equipamentos',
  'Aluguel',
  'Contas',
  'Serviços',
  'Outros',
] as const
export const rulebook = 'https://cbjj.com.br/graduation-system'
export const colors: Record<string, string> = {
  Branca: '#e4e4e2',
  Cinza: '#a5a7ac',
  Amarela: '#e7c153',
  Laranja: '#e18e56',
  Verde: '#74af8c',
  Azul: '#729ded',
  Roxa: '#a587d8',
  Marrom: '#bb876b',
  Preta: '#8d919b',
  Vermelha: '#e07979',
}

export type Belt = (typeof belts)[number]
export type Student = {
  id: string
  name: string
  email: string
  phone: string
  birthDate: string
  belt: string
  degree: number
  active: boolean
  gradedOn: string | null
}
export type Session = {
  id: string
  day: string
  className: string
  studentIds: string[]
}
export type Promotion = {
  id: string
  studentId: string
  previousBelt: string
  previousDegree: number
  belt: string
  degree: number
  day: string
  notes: string
}
export type Entry = {
  id: string
  studentId: string | null
  description: string
  kind: string
  category: string
  cents: number
  dueOn: string
  settledOn: string | null
  status: string
}
export type Profile = {
  name: string
  email: string
  role: 'admin' | 'professor'
}
export type AcademyData = {
  profile: Profile
  students: Student[]
  sessions: Session[]
  promotions: Promotion[]
  entries?: Entry[]
}

const weekdayFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  timeZone: 'UTC',
})
const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
})
const longFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const moneyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const academyDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const today = () => {
  const parts = new Map(
    academyDate.formatToParts().map(({ type, value }) => [type, value]),
  )
  return `${parts.get('year')}-${parts.get('month')}-${parts.get('day')}`
}
const utc = (day: string) => new Date(`${day}T12:00:00Z`)
export const shiftDay = (day: string, offset: number) =>
  new Date(utc(day).getTime() + offset * 86_400_000).toISOString().slice(0, 10)
export const shortDate = (day: string) =>
  dateFormatter.format(utc(day)).replace('.', '')
export const longDate = (day: string) => longFormatter.format(utc(day))
export const weekday = (day: string) =>
  weekdayFormatter.format(utc(day)).replace('.', '')
export const money = (cents: number) => moneyFormatter.format(cents / 100)
export const count = (total: number) => total.toLocaleString('pt-BR')
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
export const beltGroup = (belt: string) => belt.split(' ')[0]

export function gradeIssue(
  belt: Belt,
  degree: number,
  birthDate: string,
  day: string,
  champion: boolean,
) {
  const age = Number(day.slice(0, 4)) - Number(birthDate.slice(0, 4))
  const minimum: Record<string, number> = {
    Cinza: 4,
    Amarela: 7,
    Laranja: 10,
    Verde: 13,
    Azul: 16,
    Roxa: 16,
    Marrom: 18,
    Preta: champion ? 18 : 19,
  }
  const group = beltGroup(belt)
  const minimumAge =
    belt === 'Vermelha e preta'
      ? 49
      : belt === 'Vermelha e branca'
        ? 56
        : belt === 'Vermelha'
          ? 66
          : (minimum[group] ?? 0)
  if (age < minimumAge)
    return `Idade mínima para esta faixa: ${minimumAge} anos no ano da graduação.`
  if (age >= 16 && ['Cinza', 'Amarela', 'Laranja', 'Verde'].includes(group))
    return 'A partir dos 16 anos, use o sistema de faixas juvenil/adulto.'
  if (belt === 'Vermelha e preta' && degree !== 7)
    return 'A faixa vermelha e preta corresponde ao 7º grau.'
  if (belt === 'Vermelha e branca' && degree !== 8)
    return 'A faixa vermelha e branca corresponde ao 8º grau.'
  if (belt === 'Vermelha' && degree !== 9)
    return 'A faixa vermelha corresponde ao 9º grau. O 10º é reservado aos pioneiros.'
  if (belt === 'Preta' && degree > 6) return 'A faixa preta possui até 6 graus.'
  if (
    age >= 16 &&
    ['Branca', 'Azul', 'Roxa', 'Marrom'].includes(belt) &&
    degree > 4
  )
    return 'Esta faixa possui até 4 graus.'
  if (age < 16 && degree > 12)
    return 'Registre um grau entre 0 e 12 no sistema infantil.'
  return ''
}

export function series(sessions: Session[], end: string, days: number) {
  const totals = new Map<string, number>()
  for (const session of sessions)
    totals.set(
      session.day,
      (totals.get(session.day) ?? 0) + session.studentIds.length,
    )
  return Array.from({ length: days }, (_, index) => {
    const day = shiftDay(end, index - days + 1)
    return { day, value: totals.get(day) ?? 0 }
  })
}

export function financeTotals(entries: Entry[], month: string, now: string) {
  return entries.reduce(
    (totals, entry) => {
      if (entry.status === 'settled' && entry.settledOn?.startsWith(month)) {
        if (entry.kind === 'income') totals.income += entry.cents
        else totals.expense += entry.cents
      }
      if (entry.status === 'open' && entry.dueOn.startsWith(month)) {
        if (entry.kind === 'income') totals.receivable += entry.cents
        else totals.payable += entry.cents
        if (entry.dueOn < now) totals.overdue += entry.cents
      }
      return totals
    },
    { income: 0, expense: 0, receivable: 0, payable: 0, overdue: 0 },
  )
}
