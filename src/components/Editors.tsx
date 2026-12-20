import { Check, ClipboardCheck, Save } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  belts,
  categories,
  classes,
  gradeIssue,
  rulebook,
  shiftDay,
} from '../lib/academy'
import type { AcademyData, Belt } from '../lib/academy'
import { Avatar, BeltTag, Empty, Modal } from './ui'
import { SearchBox } from './Workspace'
import type { Editor } from './Workspace'

type SaveAction = (fields: object) => Promise<void>
type FormProps = {
  data: AcademyData
  date: string
  editor: Editor
  save: SaveAction
  close: () => void
}
const field = (data: FormData, name: string) => String(data.get(name) ?? '')

export function EditDialog({ data, date, editor, save, close }: FormProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const commit: SaveAction = async (fields) => {
    setBusy(true)
    setError('')
    try {
      await save(fields)
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Não foi possível salvar.',
      )
    } finally {
      setBusy(false)
    }
  }
  const title =
    editor.type === 'student'
      ? editor.record
        ? 'Editar aluno'
        : 'Novo aluno'
      : editor.type === 'attendance'
        ? 'Chamada manual'
        : editor.type === 'promotion'
          ? 'Registrar graduação'
          : editor.record
            ? 'Editar lançamento'
            : 'Novo lançamento'
  const flags = { date, busy, error, commit, close }
  return (
    <Modal
      title={title}
      detail={
        editor.type === 'attendance'
          ? 'Escolha a turma e marque quem treinou.'
          : undefined
      }
      onClose={() => {
        if (!busy) close()
      }}
    >
      {editor.type === 'student' && <StudentForm editor={editor} {...flags} />}
      {editor.type === 'attendance' && (
        <AttendanceForm editor={editor} data={data} {...flags} />
      )}
      {editor.type === 'promotion' && <PromotionForm data={data} {...flags} />}
      {editor.type === 'entry' && (
        <EntryForm editor={editor} data={data} {...flags} />
      )}
    </Modal>
  )
}

type Flags = {
  date: string
  busy: boolean
  error: string
  commit: SaveAction
  close: () => void
}

function FormFooter({
  busy,
  error,
  close,
  disabled = false,
  label = 'Salvar registro',
}: Pick<Flags, 'busy' | 'error' | 'close'> & {
  disabled?: boolean
  label?: string
}) {
  return (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button
          type="button"
          className="button secondary"
          onClick={close}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          className="button primary"
          type="submit"
          disabled={busy || disabled}
        >
          <Save size={16} /> {busy ? 'Salvando…' : label}
        </button>
      </div>
    </>
  )
}

function StudentForm({
  editor,
  date,
  commit,
  ...flags
}: Flags & { editor: Extract<Editor, { type: 'student' }> }) {
  const { record } = editor
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const common = {
      name: field(values, 'name').trim(),
      email: field(values, 'email').trim(),
      phone: field(values, 'phone'),
      birthDate: field(values, 'birthDate'),
      active: field(values, 'active') === 'true',
    }
    void commit(
      record
        ? { action: 'editStudent', id: record.id, ...common }
        : {
            action: 'addStudent',
            ...common,
            belt: field(values, 'belt'),
            degree: Number(field(values, 'degree')),
            gradedOn: field(values, 'gradedOn') || null,
          },
    )
  }
  return (
    <form className="edit-form" onSubmit={submit}>
      <label>
        Nome completo
        <input
          name="name"
          defaultValue={record?.name}
          minLength={2}
          maxLength={100}
          required
        />
      </label>
      <div className="form-grid">
        <label>
          Nascimento
          <input
            type="date"
            name="birthDate"
            max={date}
            min="1900-01-01"
            defaultValue={record?.birthDate}
            required
          />
        </label>
        <label>
          Situação
          <select name="active" defaultValue={String(record?.active ?? true)}>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </label>
      </div>
      <div className="form-grid">
        <label>
          E-mail
          <input
            type="email"
            name="email"
            maxLength={160}
            defaultValue={record?.email}
          />
        </label>
        <label>
          Telefone
          <input
            type="tel"
            name="phone"
            maxLength={35}
            defaultValue={record?.phone}
          />
        </label>
      </div>
      {!record && (
        <>
          <div className="form-grid">
            <label>
              Faixa atual
              <select name="belt">
                {belts.map((belt) => (
                  <option key={belt}>{belt}</option>
                ))}
              </select>
            </label>
            <label>
              Grau atual
              <input
                name="degree"
                type="number"
                min={0}
                max={12}
                defaultValue={0}
                required
              />
            </label>
          </div>
          <label>
            Data da graduação atual (opcional)
            <input type="date" name="gradedOn" max={date} min="1900-01-01" />
          </label>
        </>
      )}
      <FormFooter {...flags} label="Salvar aluno" />
    </form>
  )
}

function AttendanceForm({
  editor,
  data,
  date,
  commit,
  ...flags
}: Flags & {
  data: AcademyData
  editor: Extract<Editor, { type: 'attendance' }>
}) {
  const [day, setDay] = useState(editor.record?.day ?? date)
  const [className, setClass] = useState(editor.record?.className ?? classes[0])
  const [search, setSearch] = useState('')
  const [overrides, setOverrides] = useState<Record<string, string[]>>({})
  const key = `${day}|${className}`
  const existing =
    data.sessions.find(
      (item) => item.day === day && item.className === className,
    )?.studentIds ?? []
  const selected = overrides[key] ?? existing
  const roster = data.students.filter(
    (student) =>
      (student.active || existing.includes(student.id)) &&
      student.name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const toggle = (id: string) =>
    setOverrides({
      ...overrides,
      [key]: selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    })
  return (
    <form
      className="edit-form"
      onSubmit={(event) => {
        event.preventDefault()
        void commit({
          action: 'attendance',
          day,
          className,
          studentIds: selected,
        })
      }}
    >
      <div className="form-grid">
        <label>
          Data
          <input
            type="date"
            max={date}
            min={shiftDay(date, -119)}
            value={day}
            required
            onChange={(event) => setDay(event.target.value)}
          />
        </label>
        <label>
          Turma
          <select
            value={className}
            onChange={(event) => setClass(event.target.value)}
          >
            {classes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="roster-head">
        <strong>
          <ClipboardCheck size={17} /> Lista de chamada
        </strong>
        <span>{selected.length} presentes</span>
      </div>
      <SearchBox label="Buscar aluno" value={search} setValue={setSearch} />
      <div className="roster">
        {roster.length ? (
          roster.map((student, index) => (
            <label className="roster-row" key={student.id}>
              <span className="person">
                <Avatar name={student.name} tone={index} />
                <strong>{student.name}</strong>
              </span>
              <BeltTag belt={student.belt} />
              <input
                type="checkbox"
                checked={selected.includes(student.id)}
                onChange={() => toggle(student.id)}
              />
            </label>
          ))
        ) : (
          <Empty
            title="Nenhum aluno na lista"
            detail="Cadastre alunos ativos ou altere a busca."
          />
        )}
      </div>
      <FormFooter {...flags} label="Salvar chamada" />
    </form>
  )
}

function PromotionForm({
  data,
  date,
  commit,
  ...flags
}: Flags & { data: AcademyData }) {
  const [studentId, setStudentId] = useState('')
  const [belt, setBelt] = useState<Belt>('Branca')
  const [degree, setDegree] = useState(0)
  const [day, setDay] = useState(date)
  const [champion, setChampion] = useState(false)
  const student = data.students.find((item) => item.id === studentId)
  const issue =
    student && day
      ? gradeIssue(belt, degree, student.birthDate, day, champion)
      : ''
  const is18 =
    student &&
    day &&
    Number(day.slice(0, 4)) - Number(student.birthDate.slice(0, 4)) === 18
  return (
    <form
      className="edit-form"
      onSubmit={(event) => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        void commit({
          action: 'promotion',
          studentId,
          belt,
          degree,
          day,
          champion,
          notes: field(values, 'notes'),
          reviewed: values.has('reviewed'),
        })
      }}
    >
      <label>
        Aluno
        <select
          value={studentId}
          required
          onChange={(event) => {
            const id = event.target.value
            const current = data.students.find((item) => item.id === id)
            setStudentId(id)
            setChampion(false)
            setBelt(belts.find((item) => item === current?.belt) ?? 'Branca')
            setDegree(current?.degree ?? 0)
          }}
        >
          <option value="">Selecione um aluno ativo</option>
          {data.students
            .filter((item) => item.active)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </select>
      </label>
      {student && (
        <div className="current-grade">
          <span>Graduação atual</span>
          <BeltTag belt={student.belt} degree={student.degree} />
        </div>
      )}
      <div className="form-grid">
        <label>
          Nova faixa
          <select
            value={belt}
            onChange={(event) => {
              const next = event.target.value as Belt
              setBelt(next)
              setDegree(
                next === 'Vermelha e preta'
                  ? 7
                  : next === 'Vermelha e branca'
                    ? 8
                    : next === 'Vermelha'
                      ? 9
                      : 0,
              )
            }}
          >
            {belts.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Novo grau
          <input
            type="number"
            min={0}
            max={12}
            value={degree}
            required
            onChange={(event) => setDegree(Number(event.target.value))}
          />
        </label>
      </div>
      <label>
        Data da graduação
        <input
          type="date"
          value={day}
          max={date}
          min={student?.gradedOn ?? student?.birthDate ?? '1900-01-01'}
          required
          onChange={(event) => setDay(event.target.value)}
        />
      </label>
      {belt === 'Preta' && is18 && (
        <label className="checkbox-line">
          <input
            type="checkbox"
            checked={champion}
            onChange={(event) => setChampion(event.target.checked)}
          />{' '}
          Campeão mundial adulto na faixa marrom.
        </label>
      )}
      {issue && (
        <p className="form-error" role="alert">
          {issue}
        </p>
      )}
      <label>
        Observações (opcional)
        <textarea
          name="notes"
          rows={2}
          maxLength={500}
          placeholder="Inclua exceções ou observações relevantes."
        />
      </label>
      <label className="checkbox-line">
        <input type="checkbox" name="reviewed" required />
        <span>
          Conferi carências, histórico e requisitos do{' '}
          <a href={rulebook} target="_blank" rel="noreferrer">
            regulamento CBJJ
          </a>
          .
        </span>
      </label>
      <FormFooter
        {...flags}
        disabled={Boolean(issue) || !student}
        label="Registrar graduação"
      />
    </form>
  )
}

function EntryForm({
  editor,
  data,
  date,
  commit,
  ...flags
}: Flags & { data: AcademyData; editor: Extract<Editor, { type: 'entry' }> }) {
  const { record } = editor
  const [status, setStatus] = useState(record?.status ?? 'open')
  const [localError, setLocalError] = useState('')
  return (
    <form
      className="edit-form"
      onSubmit={(event) => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        const amount = field(values, 'amount').trim().replace(',', '.')
        if (
          !/^\d{1,7}(\.\d{1,2})?$/.test(amount) ||
          Number(amount) <= 0 ||
          Number(amount) > 1_000_000
        ) {
          setLocalError(
            'Informe um valor de R$ 0,01 a R$ 1.000.000,00, sem separador de milhar.',
          )
          return
        }
        setLocalError('')
        void commit({
          action: 'entry',
          id: record?.id,
          studentId: field(values, 'studentId') || null,
          description: field(values, 'description'),
          kind: field(values, 'kind'),
          category: field(values, 'category'),
          cents: Math.round(Number(amount) * 100),
          dueOn: field(values, 'dueOn'),
          settledOn: field(values, 'settledOn') || null,
          status,
        })
      }}
    >
      <label>
        Descrição
        <input
          name="description"
          minLength={2}
          maxLength={140}
          defaultValue={record?.description}
          required
        />
      </label>
      <div className="form-grid">
        <label>
          Tipo
          <select name="kind" defaultValue={record?.kind ?? 'income'}>
            <option value="income">Receita</option>
            <option value="expense">Despesa</option>
          </select>
        </label>
        <label>
          Categoria
          <select
            name="category"
            defaultValue={record?.category ?? 'Mensalidade'}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Aluno vinculado (opcional)
        <select name="studentId" defaultValue={record?.studentId ?? ''}>
          <option value="">Sem vínculo</option>
          {data.students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name}
            </option>
          ))}
        </select>
      </label>
      <div className="form-grid">
        <label>
          Valor (R$)
          <input
            name="amount"
            inputMode="decimal"
            defaultValue={
              record ? (record.cents / 100).toFixed(2).replace('.', ',') : ''
            }
            placeholder="0,00"
            required
          />
        </label>
        <label>
          Vencimento
          <input
            type="date"
            name="dueOn"
            defaultValue={record?.dueOn ?? date}
            required
          />
        </label>
      </div>
      <div className="form-grid">
        <label>
          Situação
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="open">Em aberto</option>
            <option value="settled">Baixado</option>
            <option value="void">Cancelado</option>
          </select>
        </label>
        {status === 'settled' && (
          <label>
            Data da baixa
            <input
              name="settledOn"
              type="date"
              max={date}
              defaultValue={record?.settledOn ?? date}
              required
            />
          </label>
        )}
      </div>
      {status === 'settled' && (
        <p className="form-hint">
          <Check size={15} /> Este lançamento entra no saldo pela data da baixa.
        </p>
      )}
      <FormFooter
        {...flags}
        error={localError || flags.error}
        label="Salvar lançamento"
      />
    </form>
  )
}
