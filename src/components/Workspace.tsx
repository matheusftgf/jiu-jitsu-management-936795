import {
  ArrowDownToLine,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  belts,
  classes,
  count,
  financeTotals,
  money,
  rulebook,
  shortDate,
} from '../lib/academy'
import type { AcademyData, Entry, Session, Student } from '../lib/academy'
import { Avatar, BeltTag, Empty, PanelHead } from './ui'

export type Editor =
  | { type: 'student'; record?: Student }
  | { type: 'attendance'; record?: Session }
  | { type: 'promotion' }
  | { type: 'entry'; record?: Entry }

export function PageHeading({
  kicker,
  title,
  detail,
  children,
}: {
  kicker: string
  title: string
  detail: string
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">
          <i /> {kicker}
        </span>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  )
}

export function SearchBox({
  label,
  value,
  setValue,
}: {
  label: string
  value: string
  setValue: (value: string) => void
}) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  )
}

export function StudentsView({
  data,
  edit,
}: {
  data: AcademyData
  edit: (edit: Editor) => void
}) {
  const [search, setSearch] = useState('')
  const [belt, setBelt] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const list = data.students.filter(
    (student) =>
      `${student.name} ${student.email}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (!belt || student.belt === belt) &&
      (!status || student.active === (status === 'active')),
  )
  const last = Math.max(0, Math.ceil(list.length / 12) - 1)
  const current = Math.min(page, last)
  return (
    <>
      <PageHeading
        kicker="EQUIPE DO TATAME"
        title="Alunos"
        detail="Gerencie os cadastros, as faixas e a situação de cada aluno."
      >
        <button
          className="button primary"
          onClick={() => edit({ type: 'student' })}
        >
          <Plus size={17} /> Novo aluno
        </button>
      </PageHeading>
      <section className="panel">
        <PanelHead
          title="Lista de alunos"
          detail={`${count(list.length)} ${list.length === 1 ? 'aluno encontrado' : 'alunos encontrados'}`}
        />
        <div className="filters">
          <SearchBox
            label="Buscar por nome ou e-mail"
            value={search}
            setValue={(value) => {
              setSearch(value)
              setPage(0)
            }}
          />
          <select
            aria-label="Filtrar por faixa"
            value={belt}
            onChange={(event) => {
              setBelt(event.target.value)
              setPage(0)
            }}
          >
            <option value="">Todas as faixas</option>
            {belts.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por situação"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(0)
            }}
          >
            <option value="">Todas as situações</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
        {list.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>Faixa e grau</th>
                    <th>Situação</th>
                    <th>
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list
                    .slice(current * 12, current * 12 + 12)
                    .map((student, index) => (
                      <tr key={student.id}>
                        <td>
                          <div className="person">
                            <Avatar name={student.name} tone={index} />
                            <div>
                              <strong>{student.name}</strong>
                              {student.email && <small>{student.email}</small>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <BeltTag
                            belt={student.belt}
                            degree={student.degree}
                          />
                        </td>
                        <td>
                          <span
                            className={`pill ${student.active ? 'good' : 'neutral'}`}
                          >
                            <i />
                            {student.active ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="cell-action">
                          <button
                            className="icon-button"
                            aria-label={`Editar ${student.name}`}
                            onClick={() =>
                              edit({ type: 'student', record: student })
                            }
                          >
                            <Pencil size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <div className="panel-foot pagination">
              <span>
                Página {current + 1} de {last + 1}
              </span>
              <button
                className="button secondary"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                Anterior
              </button>
              <button
                className="button secondary"
                disabled={current === last}
                onClick={() => setPage(current + 1)}
              >
                Próxima
              </button>
            </div>
          </>
        ) : (
          <Empty detail="Cadastre um aluno ou altere os filtros." />
        )}
      </section>
    </>
  )
}

export function AttendanceView({
  data,
  edit,
}: {
  data: AcademyData
  edit: (edit: Editor) => void
}) {
  const [day, setDay] = useState('')
  const [className, setClassName] = useState('')
  const [expanded, setExpanded] = useState<string>()
  const list = data.sessions.filter(
    (item) =>
      (!day || item.day === day) &&
      (!className || item.className === className),
  )
  const names = new Map(
    data.students.map((student) => [student.id, student.name]),
  )
  return (
    <>
      <PageHeading
        kicker="ROTINA DE TREINO"
        title="Presenças"
        detail="Faça a chamada manualmente e consulte o histórico das turmas."
      >
        <button
          className="button primary"
          onClick={() => edit({ type: 'attendance' })}
        >
          <ClipboardCheck size={17} /> Fazer chamada
        </button>
      </PageHeading>
      <section className="panel">
        <PanelHead
          title="Histórico de chamadas"
          detail="Aulas registradas nos últimos 120 dias"
        />
        <div className="filters">
          <input
            type="date"
            aria-label="Filtrar por data da aula"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
          <select
            aria-label="Filtrar por turma"
            value={className}
            onChange={(event) => setClassName(event.target.value)}
          >
            <option value="">Todas as turmas</option>
            {classes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          {day && (
            <button className="button secondary" onClick={() => setDay('')}>
              Limpar data
            </button>
          )}
        </div>
        {list.length ? (
          <div className="session-list">
            {list.map((item) => (
              <div className="session-item" key={item.id}>
                <div className="session-row">
                  <span className="metric-icon gold">
                    <CalendarDays size={17} />
                  </span>
                  <button
                    className="session-name"
                    onClick={() =>
                      setExpanded(expanded === item.id ? undefined : item.id)
                    }
                    aria-expanded={expanded === item.id}
                  >
                    <strong>{item.className}</strong>
                    <span>
                      {shortDate(item.day)} · {item.studentIds.length} presentes
                    </span>
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Editar chamada de ${item.className} em ${shortDate(item.day)}`}
                    onClick={() => edit({ type: 'attendance', record: item })}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className={`icon-button expand ${expanded === item.id ? 'expanded' : ''}`}
                    aria-label={
                      expanded === item.id
                        ? 'Fechar lista'
                        : 'Abrir lista de presentes'
                    }
                    aria-expanded={expanded === item.id}
                    onClick={() =>
                      setExpanded(expanded === item.id ? undefined : item.id)
                    }
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
                {expanded === item.id && (
                  <div className="session-detail">
                    {item.studentIds.length ? (
                      item.studentIds.map((id) => (
                        <span className="pill good" key={id}>
                          <Check size={13} />
                          {names.get(id) ?? 'Aluno'}
                        </span>
                      ))
                    ) : (
                      <span>Nenhuma presença nesta chamada.</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="Nenhuma chamada encontrada"
            detail="Registre uma presença ou ajuste os filtros."
          />
        )}
      </section>
    </>
  )
}

export function GradingView({
  data,
  edit,
}: {
  data: AcademyData
  edit: (edit: Editor) => void
}) {
  const [search, setSearch] = useState('')
  const names = new Map(
    data.students.map((student) => [student.id, student.name]),
  )
  const grades = data.promotions.filter((item) =>
    names
      .get(item.studentId)
      ?.toLowerCase()
      .includes(search.trim().toLowerCase()),
  )
  return (
    <>
      <PageHeading
        kicker="EVOLUÇÃO NO TATAME"
        title="Graduação CBJJ"
        detail="Registre mudanças de faixa e grau e acompanhe a evolução de cada aluno."
      >
        <button
          className="button primary"
          onClick={() => edit({ type: 'promotion' })}
        >
          <GraduationCap size={19} /> Registrar graduação
        </button>
      </PageHeading>
      <aside className="guideline">
        <span className="metric-icon violet">
          <GraduationCap size={20} />
        </span>
        <div>
          <strong>Sistema Geral de Graduação</strong>
          <p>
            Conferimos idade e faixa. O professor verifica carências, histórico
            federativo e exceções no regulamento antes de registrar.
          </p>
        </div>
        <a
          className="button secondary"
          href={rulebook}
          target="_blank"
          rel="noreferrer"
        >
          Consultar CBJJ <ChevronRight size={15} />
        </a>
      </aside>
      <section className="panel">
        <PanelHead
          title="Histórico de graduações"
          detail="Mudanças de faixa e grau registradas na academia"
        />
        <div className="filters">
          <SearchBox
            label="Buscar aluno no histórico"
            value={search}
            setValue={setSearch}
          />
        </div>
        {grades.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Faixa anterior</th>
                  <th>Nova graduação</th>
                  <th>Data</th>
                  <th>Observações</th>
                </tr>
              </thead>
              <tbody>
                {grades.map((item, index) => (
                  <tr key={item.id}>
                    <td>
                      <div className="person">
                        <Avatar
                          name={names.get(item.studentId) ?? 'Aluno'}
                          tone={index}
                        />
                        <strong>{names.get(item.studentId) ?? 'Aluno'}</strong>
                      </div>
                    </td>
                    <td>
                      <BeltTag
                        belt={item.previousBelt}
                        degree={item.previousDegree}
                      />
                    </td>
                    <td>
                      <BeltTag belt={item.belt} degree={item.degree} />
                    </td>
                    <td>{shortDate(item.day)}</td>
                    <td className="notes-cell">{item.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhuma graduação encontrada"
            detail="Os registros aparecem aqui após a confirmação do professor."
          />
        )}
      </section>
    </>
  )
}

function exportEntries(
  rows: Entry[],
  names: Map<string, string>,
  month: string,
) {
  const safe = (value: string) =>
    `"${(/^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`
  const csv = [
    [
      'Descrição',
      'Aluno',
      'Tipo',
      'Categoria',
      'Valor (BRL)',
      'Vencimento',
      'Data da baixa',
      'Situação',
    ],
    ...rows.map((item) => [
      item.description,
      names.get(item.studentId ?? '') ?? '',
      item.kind === 'income' ? 'Receita' : 'Despesa',
      item.category,
      (item.cents / 100).toFixed(2).replace('.', ','),
      item.dueOn,
      item.settledOn ?? '',
      entryStatus(item),
    ]),
  ]
    .map((row) => row.map(safe).join(';'))
    .join('\r\n')
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `md-bjj-financeiro-${month || 'todos'}.csv`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function entryStatus(item: Entry, now?: string) {
  return item.status === 'void'
    ? 'Cancelado'
    : item.status === 'settled'
      ? 'Baixado'
      : now && item.dueOn < now
        ? 'Vencido'
        : 'Em aberto'
}

export function FinanceView({
  data,
  date,
  edit,
}: {
  data: AcademyData
  date: string
  edit: (edit: Editor) => void
}) {
  const [month, setMonth] = useState(date.slice(0, 7))
  const [kind, setKind] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const entries = data.entries ?? []
  const names = useMemo(
    () => new Map(data.students.map((student) => [student.id, student.name])),
    [data.students],
  )
  const totals = financeTotals(entries, month, date)
  const rows = entries.filter(
    (entry) =>
      (!month ||
        entry.dueOn.startsWith(month) ||
        entry.settledOn?.startsWith(month)) &&
      (!kind || entry.kind === kind) &&
      (!status ||
        (status === 'overdue'
          ? entryStatus(entry, date) === 'Vencido'
          : entry.status === status)) &&
      `${entry.description} ${names.get(entry.studentId ?? '') ?? ''}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  return (
    <>
      <PageHeading
        kicker="ÁREA ADMINISTRATIVA"
        title="Financeiro"
        detail="Acompanhe mensalidades, receitas, despesas e saldo em caixa."
      >
        <button
          className="button secondary"
          disabled={!rows.length}
          onClick={() => exportEntries(rows, names, month)}
        >
          <ArrowDownToLine size={17} /> Exportar CSV
        </button>
        <button
          className="button primary"
          onClick={() => edit({ type: 'entry' })}
        >
          <Plus size={17} /> Novo lançamento
        </button>
      </PageHeading>
      <div className="section-label finance-label">
        <span>
          <LockKeyhole size={14} /> Exclusivo da administração
        </span>
        <label>
          Competência{' '}
          <input
            type="month"
            value={month}
            aria-label="Mês do financeiro"
            onChange={(event) => setMonth(event.target.value)}
          />
        </label>
      </div>
      <div className="metrics finance-metrics">
        {[
          ['Recebido', totals.income, 'Entradas baixadas'],
          ['Pago', totals.expense, 'Saídas baixadas'],
          [
            'Saldo do período',
            totals.income - totals.expense,
            'Receitas menos despesas',
          ],
          [
            'Pendências vencidas',
            totals.overdue,
            `A receber ${money(totals.receivable)} · A pagar ${money(totals.payable)}`,
          ],
        ].map(([label, value, detail]) => (
          <div className="metric" key={label}>
            <span className="metric-label">{label}</span>
            <strong>{money(Number(value))}</strong>
            <span className="metric-note">{detail}</span>
          </div>
        ))}
      </div>
      <section className="panel">
        <PanelHead
          title="Lançamentos"
          detail="O saldo usa a data da baixa; as pendências usam o vencimento."
        />
        <div className="filters">
          <SearchBox
            label="Buscar lançamento ou aluno"
            value={search}
            setValue={setSearch}
          />
          <select
            aria-label="Filtrar por tipo"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="">Todos os tipos</option>
            <option value="income">Receitas</option>
            <option value="expense">Despesas</option>
          </select>
          <select
            aria-label="Filtrar por situação"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Todas as situações</option>
            <option value="open">Em aberto</option>
            <option value="overdue">Vencidos</option>
            <option value="settled">Baixados</option>
            <option value="void">Cancelados</option>
          </select>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Situação</th>
                  <th>
                    <span className="sr-only">Editar</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.description}</strong>
                      <small>
                        {item.category}
                        {item.studentId && names.has(item.studentId)
                          ? ` · ${names.get(item.studentId)}`
                          : ''}
                      </small>
                    </td>
                    <td>{shortDate(item.dueOn)}</td>
                    <td className={item.kind === 'income' ? 'credit' : 'debit'}>
                      {item.kind === 'income' ? '+' : '−'} {money(item.cents)}
                    </td>
                    <td>
                      <span
                        className={`pill ${item.status === 'settled' ? 'good' : item.status === 'void' ? 'neutral' : 'warning'}`}
                      >
                        <i />
                        {entryStatus(item, date)}
                      </span>
                    </td>
                    <td className="cell-action">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Editar ${item.description}`}
                        onClick={() => edit({ type: 'entry', record: item })}
                      >
                        <Pencil size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="Nenhum lançamento no período"
            detail="Adicione um lançamento ou ajuste os filtros."
          />
        )}
      </section>
    </>
  )
}
