import { ArrowUpRight, Inbox, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { beltGroup, colors, initials } from '../lib/academy'

export function Mark() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect x=".5" y=".5" width="39" height="39" rx="9" fill="#e9bd58" />
      <path
        d="M7 26V14h3l4 5 4-5h3v12h-3v-7l-4 4.5-4-4.5v7H7Z"
        fill="#191613"
      />
      <path
        d="M23 14h4.5c3.5 0 5.5 2.1 5.5 6s-2 6-5.5 6H23v-3h4.5c1.65 0 2.45-1 2.45-3s-.8-3-2.45-3H23v-3Z"
        fill="#191613"
      />
    </svg>
  )
}

export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return (
    <span aria-hidden="true" className={`avatar tone-${tone % 5}`}>
      {initials(name)}
    </span>
  )
}

export function BeltTag({ belt, degree }: { belt: string; degree?: number }) {
  const color = colors[beltGroup(belt)] ?? colors.Branca
  return (
    <span className="belt-tag" style={{ color, backgroundColor: `${color}17` }}>
      <i style={{ backgroundColor: color }} />
      {belt}
      {degree !== undefined && degree > 0 && (
        <span className="belt-degree">· {degree}º</span>
      )}
    </span>
  )
}

export function Empty({
  title = 'Nenhum registro encontrado',
  detail,
}: {
  title?: string
  detail?: string
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={22} />
      </div>
      <strong>{title}</strong>
      {detail && <p>{detail}</p>}
    </div>
  )
}

export function PanelHead({
  title,
  detail,
  children,
}: {
  title: string
  detail?: string
  children?: ReactNode
}) {
  return (
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </div>
  )
}

export function TextButton({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button type="button" className="text-button" onClick={onClick}>
      {children}
      <ArrowUpRight size={15} />
    </button>
  )
}

export function Modal({
  title,
  detail,
  onClose,
  children,
}: {
  title: string
  detail?: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="modal-head">
        <div>
          <h2 id="modal-title">{title}</h2>
          {detail && <p>{detail}</p>}
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Fechar"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
