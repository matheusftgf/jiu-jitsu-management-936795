import {
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  GraduationCap,
  Users,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  beltGroup,
  colors,
  count,
  financeTotals,
  money,
  series,
  shortDate,
  weekday,
} from '../lib/academy'
import type { AcademyData } from '../lib/academy'
import { Avatar, BeltTag, Empty, PanelHead, TextButton } from './ui'

export type Section =
  'overview' | 'students' | 'attendance' | 'grading' | 'finance'

function Metric({
  label,
  value,
  note,
  icon,
  tone,
}: {
  label: string
  value: string
  note: string
  icon: ReactNode
  tone: string
}) {
  return (
    <div className="metric">
      <div className="metric-top">
        <span className={`metric-icon ${tone}`}>{icon}</span>
        <span className="metric-label">{label}</span>
      </div>
      <strong>{value}</strong>
      <span className="metric-note">{note}</span>
    </div>
  )
}

function AttendanceChart({ data, date }: { data: AcademyData; date: string }) {
  const [days, setDays] = useState(7)
  const points = series(data.sessions, date, days)
  const high = Math.max(8, ...points.map(({ value }) => value))
  const step = Math.ceil(high / 4 / (high > 20 ? 5 : 1)) * (high > 20 ? 5 : 1)
  const limit = step * 4
  return (
    <section className="panel attendance-chart">
      <PanelHead
        title="Frequência de treinos"
        detail="Presenças registradas por dia"
      >
        <select
          className="compact-select"
          aria-label="Período da frequência"
          value={days}
          onChange={(event) => setDays(Number(event.target.value))}
        >
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
        </select>
      </PanelHead>
      <div
        className="chart-body"
        role="img"
        aria-label={`Frequência: ${points.map((point) => `${shortDate(point.day)}: ${point.value}`).join('; ')}`}
      >
        <div className="chart-axis" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((line) => (
            <span key={line}>{step * line}</span>
          ))}
        </div>
        <div className="chart-content">
          <div className="chart-grid" aria-hidden="true">
            {[4, 3, 2, 1, 0].map((line) => (
              <span key={line} />
            ))}
          </div>
          <div
            className={`bars ${days === 30 ? 'dense-bars' : ''}`}
            aria-hidden="true"
          >
            {points.map((point, index) => (
              <div
                className="bar-col"
                key={point.day}
                title={`${shortDate(point.day)}: ${point.value} presenças`}
              >
                <span
                  className={`bar ${index === points.length - 1 ? 'bar-today' : ''}`}
                  style={{
                    height: `${Math.max(1, (point.value / limit) * 100)}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="chart-labels" aria-hidden="true">
            {points.map((point, index) => (
              <span key={point.day}>
                {days === 7
                  ? weekday(point.day)
                  : (index % 7 === 0 || index === 29) && point.day.slice(-2)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-foot">
        <i />
        {count(points.reduce((sum, item) => sum + item.value, 0))} presenças no
        período
      </div>
    </section>
  )
}

function BeltChart({
  data,
  go,
}: {
  data: AcademyData
  go: (section: Section) => void
}) {
  const active = data.students.filter((student) => student.active)
  const counts = Object.entries(colors)
    .map(([belt, color]) => ({
      belt,
      color,
      total: active.filter((student) => beltGroup(student.belt) === belt)
        .length,
    }))
    .filter((item) => item.total > 0)
  let start = 0
  const segments = counts.map(({ color, total }) => {
    const from = start
    start += (total / active.length) * 100
    return `${color} ${from}% ${start}%`
  })
  return (
    <section className="panel belt-chart">
      <PanelHead
        title="Distribuição de faixas"
        detail="Graduação dos alunos ativos"
      />
      {active.length ? (
        <div className="belt-chart-inner">
          <div
            className="donut"
            style={{ background: `conic-gradient(${segments.join(', ')})` }}
          >
            <div>
              <strong>{count(active.length)}</strong>
              <span>Alunos ativos</span>
            </div>
          </div>
          <ul className="legend">
            {counts.map(({ belt, color, total }) => (
              <li key={belt}>
                <i style={{ background: color }} />
                <span>{belt}</span>
                <strong>{total}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty
          title="Sem alunos ativos"
          detail="Cadastre alunos para ver a distribuição."
        />
      )}
      <div className="panel-foot">
        <TextButton onClick={() => go('grading')}>Ver graduações</TextButton>
      </div>
    </section>
  )
}

export function Overview({
  data,
  date,
  demo,
  go,
  takeAttendance,
}: {
  data: AcademyData
  date: string
  demo: boolean
  go: (section: Section) => void
  takeAttendance: () => void
}) {
  const month = date.slice(0, 7)
  const active = data.students.filter((student) => student.active).length
  const checkins = data.sessions
    .filter((session) => session.day.startsWith(month))
    .reduce((sum, session) => sum + session.studentIds.length, 0)
  const upgrades = data.promotions.filter((promotion) =>
    promotion.day.startsWith(month),
  ).length
  const finance = data.entries && financeTotals(data.entries, month, date)
  const roster = new Map(
    data.students.map((student) => [student.id, student.name]),
  )
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            <i /> CENTRAL DE GESTÃO
          </span>
          <h1>Visão geral</h1>
          <p>
            {demo
              ? 'Tudo o que acontece dentro e fora do tatame.'
              : `Olá, ${data.profile.name.split(' ')[0]}. Acompanhe a rotina da sua academia.`}
          </p>
          <button
            className="button primary"
            type="button"
            onClick={takeAttendance}
          >
            <ClipboardCheck size={17} /> Registrar presença{' '}
            <ArrowRight className="hero-arrow" size={16} />
          </button>
        </div>
        <span className="hero-index" aria-hidden="true">
          MD / JIU-JITSU
        </span>
      </section>
      <div className="section-label">
        <h2>Resumo da academia</h2>
        <span>
          <i /> {demo ? 'Dados demonstrativos' : 'Dados da academia'}
        </span>
      </div>
      <div className={`metrics ${finance ? '' : 'metrics-three'}`}>
        <Metric
          label="Alunos ativos"
          value={count(active)}
          note="Na academia"
          icon={<Users size={18} />}
          tone="gold"
        />
        <Metric
          label="Presenças"
          value={count(checkins)}
          note="Neste mês"
          icon={<CalendarCheck2 size={18} />}
          tone="green"
        />
        <Metric
          label="Graduações"
          value={count(upgrades)}
          note="Neste mês"
          icon={<GraduationCap size={19} />}
          tone="violet"
        />
        {finance && (
          <Metric
            label="Receita recebida"
            value={money(finance.income)}
            note="Neste mês · BRL"
            icon={<Wallet size={18} />}
            tone="gold"
          />
        )}
      </div>
      <div className="chart-layout">
        <AttendanceChart data={data} date={date} />
        <BeltChart data={data} go={go} />
      </div>
      <section className="panel recent-panel">
        <PanelHead
          title="Últimas graduações"
          detail="Faixas e graus registrados recentemente"
        >
          <TextButton onClick={() => go('grading')}>Ver histórico</TextButton>
        </PanelHead>
        {data.promotions.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Nova graduação</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {data.promotions.slice(0, 4).map((record, index) => (
                  <tr key={record.id}>
                    <td>
                      <div className="person">
                        <Avatar
                          name={roster.get(record.studentId) ?? 'Aluno'}
                          tone={index}
                        />
                        <strong>
                          {roster.get(record.studentId) ?? 'Aluno'}
                        </strong>
                      </div>
                    </td>
                    <td>
                      <BeltTag belt={record.belt} degree={record.degree} />
                    </td>
                    <td>{shortDate(record.day)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhuma graduação registrada"
            detail="As próximas graduações aparecem aqui."
          />
        )}
      </section>
    </>
  )
}
