
import { getUser, verifyRequestOrigin } from '@netlify/identity'
import { asc, desc, eq, gte, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../../db/index'
import {
  attendance,
  entries,
  promotions,
  sessions,
  students,
} from '../../db/schema'
import {
  belts,
  categories,
  classes,
  gradeIssue,
  shiftDay,
  today,
} from '../lib/academy'
import type { AcademyData } from '../lib/academy'

const uuid = z.uuid()
const day = z.iso.date().refine((value) => value >= '1900-01-01')
const belt = z.enum(belts)
const degree = z.number().int().min(0).max(12)
const active = z.boolean()
const contact = {
  name: z.string().trim().min(2).max(100),
  email: z.union([z.literal(''), z.email().max(160)]),
  phone: z.string().trim().max(35),
  birthDate: day,
  active,
}

const actionInput = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('addStudent'),
    ...contact,
    belt,
    degree,
    gradedOn: day.nullable(),
  }),
  z.object({ action: z.literal('editStudent'), id: uuid, ...contact }),
  z.object({
    action: z.literal('attendance'),
    day,
    className: z.enum(classes),
    studentIds: z.array(uuid).max(1000),
  }),
  z.object({
    action: z.literal('promotion'),
    studentId: uuid,
    belt,
    degree,
    day,
    notes: z.string().trim().max(500),
    champion: z.boolean(),
    reviewed: z.literal(true),
  }),
  z.object({
    action: z.literal('entry'),
    id: uuid.optional(),
    studentId: uuid.nullable(),
    description: z.string().trim().min(2).max(140),
    kind: z.enum(['income', 'expense']),
    category: z.enum(categories),
    cents: z.number().int().min(1).max(100_000_000),
    dueOn: day,
    settledOn: day.nullable(),
    status: z.enum(['open', 'settled', 'void']),
  }),
])

const response = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'Netlify-CDN-Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })

class InputError extends Error {
  constructor(
    message: string,
    readonly status = 422,
  ) {
    super(message)
  }
}

export async function academyApi(request: Request) {
  if (request.method === 'POST') {
    try {
      verifyRequestOrigin(request)
    } catch {
      return response({ error: 'Origem da solicitação não autorizada.' }, 403)
    }

    if (!request.headers.get('content-type')?.startsWith('application/json'))
      return response({ error: 'Envie dados em JSON.' }, 415)
  }

  try {
    const user = await getUser()

    if (!user)
      return response({ error: 'Entre na sua conta para continuar.' }, 401)

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
    const userEmail = user.email?.trim().toLowerCase()

    const authorized =
      !!adminEmail && !!userEmail && userEmail === adminEmail
        ? 'admin'
        : user.roles?.includes('admin')
          ? 'admin'
          : user.roles?.includes('professor')
            ? 'professor'
            : null

    if (!authorized)
      return response(
        {
          error:
            'Sua conta ainda não recebeu acesso de administrador ou professor.',
        },
        403,
      )

    const now = today()

    if (request.method === 'GET') {
      const db = getDb()

      const [roster, classesHeld, checkedIn, graduationHistory, ledger] =
        await Promise.all([
          db.select().from(students).orderBy(asc(students.name)),
          db
            .select()
            .from(sessions)
            .where(gte(sessions.day, shiftDay(now, -119)))
            .orderBy(desc(sessions.day), asc(sessions.className)),
          db
            .select({
              sessionId: attendance.sessionId,
              studentId: attendance.studentId,
            })
            .from(attendance)
            .innerJoin(sessions, eq(attendance.sessionId, sessions.id))
            .where(gte(sessions.day, shiftDay(now, -119))),
          db
            .select()
            .from(promotions)
            .orderBy(desc(promotions.day), desc(promotions.createdAt)),
          authorized === 'admin'
            ? db
                .select()
                .from(entries)
                .orderBy(desc(entries.dueOn), desc(entries.updatedAt))
            : Promise.resolve(undefined),
        ])

      const bySession = new Map<string, string[]>()

      for (const row of checkedIn) {
        const list = bySession.get(row.sessionId) ?? []
        list.push(row.studentId)
        bySession.set(row.sessionId, list)
      }

      const payload: AcademyData = {
        profile: {
          name: user.name || user.email?.split('@')[0] || 'Equipe MD',
          email: user.email ?? '',
          role: authorized,
        },
        students: roster.map(
          ({
            id,
            name,
            email,
            phone,
            birthDate,
            belt,
            degree,
            active,
            gradedOn,
          }) => ({
            id,
            name,
            email,
            phone,
            birthDate,
            belt,
            degree,
            active,
            gradedOn,
          }),
        ),
        sessions: classesHeld.map(({ id, day, className }) => ({
          id,
          day,
          className,
          studentIds: bySession.get(id) ?? [],
        })),
        promotions: graduationHistory.map(
          ({
            id,
            studentId,
            previousBelt,
            previousDegree,
            belt,
            degree,
            day,
            notes,
          }) => ({
            id,
            studentId,
            previousBelt,
            previousDegree,
            belt,
            degree,
            day,
            notes,
          }),
        ),
        ...(ledger
          ? {
              entries: ledger.map(
                ({
                  id,
                  studentId,
                  description,
                  kind,
                  category,
                  cents,
                  dueOn,
                  settledOn,
                  status,
                }) => ({
                  id,
                  studentId,
                  description,
                  kind,
                  category,
                  cents,
                  dueOn,
                  settledOn,
                  status,
                }),
              ),
            }
          : {}),
      }

      return response(payload)
    }

    const raw = await request.text()

    if (raw.length > 60_000)
      return response({ error: 'Solicitação muito grande.' }, 413)

    let json: unknown

    try {
      json = JSON.parse(raw)
    } catch {
      return response({ error: 'Dados inválidos.' }, 400)
    }

    const result = actionInput.safeParse(json)

    if (!result.success)
      return response({ error: 'Revise os campos antes de salvar.' }, 422)

    const { data } = result

    if (data.action === 'entry' && authorized !== 'admin')
      return response(
        { error: 'O financeiro é exclusivo da administração.' },
        403,
      )

    const db = getDb()

    switch (data.action) {
      case 'addStudent': {
        const {
          name,
          email,
          phone,
          birthDate,
          active,
          belt,
          degree,
          gradedOn,
        } = data

        if (
          birthDate > now ||
          (gradedOn && (gradedOn > now || gradedOn < birthDate))
        )
          throw new InputError('Revise as datas de nascimento e graduação.')

        await db.insert(students).values({
          name,
          email,
          phone,
          birthDate,
          active,
          belt,
          degree,
          gradedOn,
        })
        break
      }

      case 'editStudent': {
        const { id, name, email, phone, birthDate, active } = data

        if (birthDate > now)
          throw new InputError('A data de nascimento não pode estar no futuro.')

        const changed = await db
          .update(students)
          .set({ name, email, phone, birthDate, active })
          .where(eq(students.id, id))
          .returning({ id: students.id })

        if (!changed.length)
          throw new InputError('Aluno não encontrado.', 404)
        break
      }

      case 'attendance': {
        if (data.day > now || data.day < shiftDay(now, -119))
          throw new InputError('Selecione uma data nos últimos 120 dias.')

        const ids = [...new Set(data.studentIds)]

        await db.transaction(async (transaction) => {
          const [session] = await transaction
            .insert(sessions)
            .values({
              day: data.day,
              className: data.className,
              updatedBy: user.id,
            })
            .onConflictDoUpdate({
              target: [sessions.day, sessions.className],
              set: { updatedBy: user.id },
            })
            .returning({ id: sessions.id })

          if (!session)
            throw new InputError('Não foi possível registrar essa aula.')

          if (ids.length) {
            const roster = await transaction
              .select({ id: students.id, active: students.active })
              .from(students)
              .where(inArray(students.id, ids))

            const previous = await transaction
              .select({ id: attendance.studentId })
              .from(attendance)
              .where(eq(attendance.sessionId, session.id))

            const previousIds = new Set(previous.map((record) => record.id))

            if (
              roster.length !== ids.length ||
              roster.some(
                (student) => !student.active && !previousIds.has(student.id),
              )
            )
              throw new InputError(
                'A chamada só aceita alunos ativos ou já registrados nesta aula.',
              )
          }

          await transaction
            .delete(attendance)
            .where(eq(attendance.sessionId, session.id))

          if (ids.length)
            await transaction
              .insert(attendance)
              .values(
                ids.map((studentId) => ({ sessionId: session.id, studentId })),
              )
        })
        break
      }

      case 'promotion': {
        if (data.day > now)
          throw new InputError('A data da graduação não pode estar no futuro.')

        await db.transaction(async (transaction) => {
          const [student] = await transaction
            .select()
            .from(students)
            .where(eq(students.id, data.studentId))
            .for('update')

          if (!student?.active)
            throw new InputError('Selecione um aluno ativo.')

          if (
            data.day < student.birthDate ||
            (student.gradedOn && data.day < student.gradedOn)
          )
            throw new InputError(
              'A data é anterior à graduação atual ou ao nascimento.',
            )

          const issue = gradeIssue(
            data.belt,
            data.degree,
            student.birthDate,
            data.day,
            data.champion,
          )

          if (issue) throw new InputError(issue)

          if (
            belts.indexOf(data.belt) <
              belts.findIndex((item) => item === student.belt) ||
            (data.belt === student.belt && data.degree <= student.degree)
          )
            throw new InputError(
              'A nova graduação deve avançar a faixa ou o grau.',
            )

          await transaction.insert(promotions).values({
            studentId: student.id,
            previousBelt: student.belt,
            previousDegree: student.degree,
            belt: data.belt,
            degree: data.degree,
            day: data.day,
            notes: data.notes,
            recordedBy: user.id,
          })

          await transaction
            .update(students)
            .set({ belt: data.belt, degree: data.degree, gradedOn: data.day })
            .where(eq(students.id, student.id))
        })
        break
      }

      case 'entry': {
        const {
          id,
          studentId,
          description,
          kind,
          category,
          cents,
          dueOn,
          settledOn,
          status,
        } = data

        if (status === 'settled' && (!settledOn || settledOn > now))
          throw new InputError('Informe uma data de baixa válida.')

        if (
          studentId &&
          !(
            await db
              .select({ id: students.id })
              .from(students)
              .where(eq(students.id, studentId))
          ).length
        )
          throw new InputError('Aluno não encontrado.', 404)

        const values = {
          studentId,
          description,
          kind,
          category,
          cents,
          dueOn,
          settledOn: status === 'settled' ? settledOn : null,
          status,
          updatedBy: user.id,
          updatedAt: new Date(),
        }

        if (id) {
          if (
            !(
              await db
                .update(entries)
                .set(values)
                .where(eq(entries.id, id))
                .returning({ id: entries.id })
            ).length
          )
            throw new InputError('Lançamento não encontrado.', 404)
        } else {
          await db.insert(entries).values(values)
        }
        break
      }
    }

    return response({ ok: true })
  } catch (error) {
    if (error instanceof InputError)
      return response({ error: error.message }, error.status)

    console.error(
      'Academy request failed',
      error instanceof Error ? error.name : 'Unknown error',
    )

    return response(
      {
        error:
          'Não foi possível acessar os dados da academia. Tente novamente.',
      },
      500,
    )
  }
}
