import { describe, expect, it } from 'vitest'
import { financeTotals, gradeIssue, series } from './academy'
import type { Entry } from './academy'

describe('graduação', () => {
  it('usa o ano de nascimento na idade e considera a exceção para preta aos 18', () => {
    expect(gradeIssue('Preta', 0, '2008-12-25', '2026-07-01', false)).toMatch(
      /19 anos/,
    )
    expect(gradeIssue('Preta', 0, '2008-12-25', '2026-07-01', true)).toBe('')
    expect(gradeIssue('Roxa', 0, '2010-12-25', '2026-01-01', false)).toBe('')
    expect(gradeIssue('Verde', 0, '2010-12-25', '2026-01-01', false)).toMatch(
      /juvenil\/adulto/,
    )
    expect(
      gradeIssue('Vermelha e preta', 6, '1970-04-10', '2026-01-01', false),
    ).toMatch(/7º grau/)
  })
})

describe('indicadores', () => {
  it('conta chamadas de turmas separadas na mesma data', () => {
    const day = '2026-12-01'
    expect(
      series(
        [
          {
            id: 'kids',
            day,
            className: 'Jiu-Jitsu Kids',
            studentIds: ['first'],
          },
          {
            id: 'nogi',
            day,
            className: 'No-Gi',
            studentIds: ['second', 'third'],
          },
        ],
        day,
        2,
      ).map((item) => item.value),
    ).toEqual([0, 3])
  })

  it('separa caixa por baixa e pendências por vencimento, ignorando cancelados', () => {
    const base: Entry = {
      id: 'test',
      studentId: null,
      description: 'Mensalidade',
      category: 'Mensalidade',
      kind: 'income',
      cents: 22500,
      status: 'open',
      dueOn: '2026-11-15',
      settledOn: null,
    }
    const rows: Entry[] = [
      { ...base, status: 'settled', settledOn: '2026-12-03' },
      { ...base, kind: 'expense', dueOn: '2026-12-05', cents: 11000 },
      { ...base, status: 'void', dueOn: '2026-12-08' },
    ]
    expect(financeTotals(rows, '2026-12', '2026-12-20')).toEqual({
      income: 22500,
      expense: 0,
      receivable: 0,
      payable: 11000,
      overdue: 11000,
    })
  })
})
