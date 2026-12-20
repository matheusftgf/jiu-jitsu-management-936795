import { classes, shiftDay } from './academy'
import type { AcademyData, Entry, Student } from './academy'

export const demoDay = '2026-12-16'

const names = [
  'Rafael Almeida',
  'Bruna Martins',
  'Lucas Ribeiro',
  'Mariana Costa',
  'Diego Nascimento',
  'Beatriz Souza',
  'Thiago Mendes',
  'Camila Rocha',
  'Victor Ferreira',
  'Aline Barbosa',
  'Gustavo Pinto',
  'Sofia Azevedo',
  'Matheus Cardoso',
  'Fernanda Lima',
  'Pedro Siqueira',
  'Júlia Andrade',
]
const given = [
  'André',
  'Amanda',
  'Caio',
  'Helena',
  'Rodrigo',
  'Luiza',
  'Henrique',
  'Isabela',
  'Vinícius',
  'Clara',
  'Renato',
  'Lorena',
  'João',
  'Lívia',
]
const family = [
  'Pereira',
  'Neves',
  'Teixeira',
  'Silveira',
  'Vieira',
  'Miranda',
  'Moraes',
  'Freitas',
  'Gomes',
]

const students: Student[] = Array.from({ length: 133 }, (_, index) => ({
  id: `demo-student-${index}`,
  name:
    names[index] ??
    `${given[index % given.length]} ${family[Math.floor(index / given.length) % family.length]}`,
  email: '',
  phone: '',
  birthDate: `${1981 + (index % 27)}-06-15`,
  belt: (
    [
      'Azul',
      'Roxa',
      'Branca',
      'Marrom',
      'Branca',
      'Azul',
      'Preta',
      'Branca',
      'Branca',
      'Roxa',
      'Azul',
      'Branca',
    ] as const
  )[index % 12],
  degree: index % 4,
  active: index < 128,
  gradedOn: shiftDay(demoDay, -40 - index),
}))

const sessions = Array.from({ length: 37 }, (_, index) => {
  const offset = Math.floor(index / 2)
  const counts = [26, 18, 36, 24, 42, 32, 20]
  const amount =
    index % 2
      ? Math.floor(counts[offset % 7] * 0.43)
      : Math.ceil(counts[offset % 7] * 0.57)
  return {
    id: `demo-session-${index}`,
    day: shiftDay(demoDay, -offset),
    className: classes[index % classes.length],
    studentIds: Array.from(
      { length: amount },
      (_, person) => students[(person + index * 6) % 128].id,
    ),
  }
})

const promotions = [1, 5, 2, 6, 9, 3, 0].map((studentIndex, index) => {
  const student = students[studentIndex]
  return {
    id: `demo-grade-${index}`,
    studentId: student.id,
    belt: student.belt,
    degree: student.degree,
    previousBelt: index === 0 ? 'Azul' : student.belt,
    previousDegree: 0,
    day: shiftDay(demoDay, -index - 1),
    notes: '',
  }
})

const entries: Entry[] = Array.from({ length: 81 }, (_, index) => ({
  id: `demo-entry-${index}`,
  studentId: students[index].id,
  description: 'Mensalidade · Dezembro',
  kind: 'income',
  category: 'Mensalidade',
  cents: 21000 + (index % 4) * 2000,
  dueOn: shiftDay(demoDay, index < 73 ? -6 : index - 77),
  settledOn: index < 73 ? shiftDay(demoDay, -index % 11) : null,
  status: index < 73 ? 'settled' : 'open',
}))
entries.push({
  id: 'demo-rent',
  studentId: null,
  description: 'Aluguel do tatame',
  kind: 'expense',
  category: 'Aluguel',
  cents: 348000,
  dueOn: '2026-12-05',
  settledOn: '2026-12-05',
  status: 'settled',
})

export const demoData: AcademyData = {
  profile: { name: 'Equipe MD', email: '', role: 'admin' },
  students,
  sessions,
  promotions,
  entries,
}
