import {
  acceptInvite,
  AuthError,
  getUser,
  handleAuthCallback,
  login,
  logout,
  onAuthChange,
  requestPasswordRecovery,
  updateUser,
} from '@netlify/identity'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { longDate, today } from '../lib/academy'
import type { AcademyData } from '../lib/academy'
import { demoData, demoDay } from '../lib/demo'
import { EditDialog } from './Editors'
import { Overview } from './Overview'
import type { Section } from './Overview'
import { Avatar, Mark, Modal } from './ui'
import {
  AttendanceView,
  FinanceView,
  GradingView,
  StudentsView,
} from './Workspace'
import type { Editor } from './Workspace'

const nav = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'students', label: 'Alunos', icon: Users },
  { id: 'attendance', label: 'Presenças', icon: ClipboardCheck },
  { id: 'grading', label: 'Graduação CBJJ', icon: GraduationCap },
  { id: 'finance', label: 'Financeiro', icon: Wallet },
] as const

type AuthMode = 'login' | 'forgot' | 'invite' | 'reset'
class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function api(options?: RequestInit) {
  const response = await fetch('/api/academy', {
    cache: 'no-store',
    credentials: 'same-origin',
    ...options,
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body)
    throw new RequestError(
      body?.error ?? 'Não foi possível acessar o painel. Tente novamente.',
      response.status,
    )
  return body
}

let callbackJob: ReturnType<typeof handleAuthCallback> | undefined

export function Academy() {
  const [section, setSection] = useState<Section>('overview')
  const [data, setData] = useState<AcademyData>()
  const [editor, setEditor] = useState<Editor>()
  const [auth, setAuth] = useState<AuthMode>()
  const [token, setToken] = useState('')
  const [authError, setAuthError] = useState('')
  const [toast, setToast] = useState('')
  const [mobile, setMobile] = useState(false)
  const [alerts, setAlerts] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const visible = data ?? demoData
  const demo = !data
  const date = demo ? demoDay : today()
  const canSeeFinance = visible.profile.role === 'admin'

  const load = useCallback(async (signal?: AbortSignal) => {
    const live: AcademyData = await api({ signal })
    if (signal?.aborted) return
    setData(live)
    if (live.profile.role !== 'admin')
      setSection((previous) => (previous === 'finance' ? 'overview' : previous))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const unsubscribe = onAuthChange((event) => {
      if (event === 'logout') {
        setData(undefined)
        setEditor(undefined)
        setSection('overview')
      }
    })
    const initialize = async () => {
      try {
        const result = await (callbackJob ??= handleAuthCallback())
        if (controller.signal.aborted) return
        if (result?.type === 'invite') {
          setToken(result.token ?? '')
          setAuth('invite')
          return
        }
        if (result?.type === 'recovery') {
          setAuth('reset')
          return
        }
        if (await getUser()) await load(controller.signal)
      } catch (error) {
        if (controller.signal.aborted) return
        setAuthError(
          error instanceof RequestError
            ? error.message
            : 'O link não pôde ser aberto. Solicite um novo link para continuar.',
        )
        setAuth('login')
      }
    }
    void initialize()
    return () => {
      controller.abort()
      unsubscribe()
    }
  }, [load])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 4500)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const go = (next: Section) => {
    setSection(next)
    setMobile(false)
    setAlerts(false)
    setProfileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openAuth = () => {
    setAuthError('')
    setAuth('login')
    setProfileOpen(false)
  }
  const edit = (next: Editor) => {
    if (demo) openAuth()
    else setEditor(next)
  }
  const save = async (fields: object) => {
    try {
      await api({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
    } catch (error) {
      if (
        error instanceof RequestError &&
        (error.status === 401 || error.status === 403)
      ) {
        setData(undefined)
        setEditor(undefined)
        go('overview')
        setAuthError(error.message)
        setAuth('login')
      }
      throw error
    }
    setEditor(undefined)
    try {
      await load()
      setToast('Registro salvo com sucesso.')
    } catch (error) {
      if (error instanceof RequestError && [401, 403].includes(error.status)) {
        setData(undefined)
        go('overview')
        setAuthError(error.message)
        setAuth('login')
      }
      setToast('Registro salvo. Recarregue a página para atualizar a lista.')
    }
  }
  const signOut = async () => {
    try {
      await logout()
      setData(undefined)
      setEditor(undefined)
      go('overview')
      setToast('Você saiu da sua conta.')
    } catch {
      setToast('Não foi possível sair. Tente novamente.')
    }
  }
  const closeAuth = () => {
    if (auth === 'reset') void logout().catch(() => undefined)
    setAuth(undefined)
    setToken('')
  }

  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="mobile-scrim"
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? 'sidebar-open' : ''}`}>
        <button
          className="brand"
          type="button"
          onClick={() => go('overview')}
          aria-label="MD Gestão BJJ — Visão geral"
        >
          <Mark />
          <span>
            <strong>
              MD GESTÃO <b>BJJ</b>
            </strong>
            <small>ACADEMIA DE JIU-JITSU</small>
          </span>
        </button>
        <nav aria-label="Menu principal">
          <span className="nav-caption">ACADEMIA</span>
          {nav
            .filter((item) => item.id !== 'finance')
            .map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                className={`nav-link ${section === id ? 'current' : ''}`}
                aria-current={section === id ? 'page' : undefined}
                key={id}
                onClick={() => go(id)}
              >
                <Icon size={19} />
                <span>{label}</span>
                {section === id && <i />}
              </button>
            ))}
          {canSeeFinance && (
            <>
              <span className="nav-caption admin-caption">ADMINISTRAÇÃO</span>
              <button
                type="button"
                className={`nav-link ${section === 'finance' ? 'current' : ''}`}
                aria-current={section === 'finance' ? 'page' : undefined}
                onClick={() => go('finance')}
              >
                <Wallet size={19} />
                <span>Financeiro</span>
                <LockKeyhole size={13} className="nav-lock" />
              </button>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="club-card">
            <span className="club-icon">
              <ShieldCheck size={18} />
            </span>
            <div>
              <strong>Academia MD</strong>
              <small>Área da equipe</small>
            </div>
          </div>
          <button
            type="button"
            className="profile"
            onClick={() => (demo ? openAuth() : setProfileOpen(!profileOpen))}
            aria-expanded={!demo ? profileOpen : undefined}
          >
            <Avatar name={visible.profile.name} tone={0} />
            <span>
              <strong>{visible.profile.name}</strong>
              <small>
                {demo
                  ? 'Visualização demo'
                  : visible.profile.role === 'admin'
                    ? 'Administrador'
                    : 'Professor'}
              </small>
            </span>
            <ChevronDown size={16} />
          </button>
          {profileOpen && (
            <div className="profile-menu">
              <button type="button" onClick={() => void signOut()}>
                <LogOut size={16} /> Sair da conta
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-button mobile-menu"
              type="button"
              aria-label="Abrir menu"
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={22} />
            </button>
            <span className="crumb-root">Academia</span>
            <ChevronRight className="crumb-arrow" size={14} />
            <strong>{nav.find((item) => item.id === section)?.label}</strong>
          </div>
          <div className="toolbar">
            <span className="top-date">
              <CalendarDays size={16} />
              {longDate(date)}
            </span>
            <div className="tool-divider" />
            <div className="alert-wrap">
              <button
                className="icon-button bell"
                type="button"
                aria-label="Avisos"
                aria-expanded={alerts}
                onClick={() => setAlerts(!alerts)}
              >
                <Bell size={19} />
                {demo && <i />}
              </button>
              {alerts && (
                <div className="popover">
                  <div>
                    <strong>Avisos</strong>
                    <button
                      className="icon-button"
                      onClick={() => setAlerts(false)}
                      aria-label="Fechar avisos"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p>
                    {demo
                      ? 'Você está vendo dados fictícios. Entre com seu convite para acessar a academia.'
                      : 'Nenhum aviso novo.'}
                  </p>
                </div>
              )}
            </div>
            {demo ? (
              <button
                type="button"
                className="button secondary login-button"
                onClick={openAuth}
              >
                Entrar <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="icon-button exit-button"
                aria-label="Sair da conta"
                onClick={() => void signOut()}
              >
                <LogOut size={18} />
              </button>
            )}
          </div>
        </header>
        <main id="main" className="content">
          {section === 'overview' && (
            <Overview
              data={visible}
              date={date}
              demo={demo}
              go={go}
              takeAttendance={() => edit({ type: 'attendance' })}
            />
          )}
          {section === 'students' && (
            <StudentsView data={visible} edit={edit} />
          )}
          {section === 'attendance' && (
            <AttendanceView data={visible} edit={edit} />
          )}
          {section === 'grading' && <GradingView data={visible} edit={edit} />}
          {section === 'finance' && canSeeFinance && (
            <FinanceView data={visible} date={date} edit={edit} />
          )}
          <footer className="app-footer">
            <span>MD Gestão BJJ</span>
            <span>
              {demo
                ? 'Ambiente demonstrativo · Dados fictícios'
                : 'Painel exclusivo da equipe'}
            </span>
          </footer>
        </main>
      </div>
      {auth && (
        <AuthDialog
          key={auth}
          mode={auth}
          token={token}
          initialError={authError}
          close={closeAuth}
          change={(mode) => {
            setAuthError('')
            setAuth(mode)
          }}
          success={async () => {
            await load()
            setAuth(undefined)
            setToken('')
            go('overview')
            setToast('Acesso confirmado.')
          }}
        />
      )}
      {editor && data && (
        <EditDialog
          editor={editor}
          data={data}
          date={date}
          save={save}
          close={() => setEditor(undefined)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <ShieldCheck size={19} />
          {toast}
          <button
            className="icon-button"
            type="button"
            onClick={() => setToast('')}
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

function AuthDialog({
  mode,
  token,
  initialError,
  close,
  change,
  success,
}: {
  mode: AuthMode
  token: string
  initialError: string
  close: () => void
  change: (mode: AuthMode) => void
  success: () => Promise<void>
}) {
  const [error, setError] = useState(initialError)
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const [sent, setSent] = useState(false)
  const title =
    mode === 'login'
      ? 'Entre na sua conta'
      : mode === 'forgot'
        ? 'Recuperar acesso'
        : mode === 'invite'
          ? 'Aceitar convite'
          : 'Criar nova senha'

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    try {
      if (mode === 'forgot') {
        try {
          await requestPasswordRecovery(email)
        } catch (failure) {
          if (
            !(failure instanceof AuthError) ||
            (failure.status && failure.status >= 500)
          )
            throw failure
        }
        setSent(true)
        return
      }
      if (mode === 'invite') await acceptInvite(token, password)
      if (mode === 'reset') await updateUser({ password })
      if (mode === 'login') await login(email, password)
      if (mode === 'invite' || mode === 'reset') {
        change('login')
        return
      }
      await success()
    } catch (failure) {
      setError(
        failure instanceof RequestError
          ? failure.message
          : mode === 'login'
            ? 'Não foi possível entrar. Confira seu e-mail, sua senha e o convite.'
            : mode === 'forgot'
              ? 'Não foi possível solicitar o e-mail agora. Tente novamente mais tarde.'
              : 'Não foi possível definir a senha. Confira o link e tente novamente.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={title}
      detail={
        mode === 'login'
          ? 'Acesso por convite para administradores e professores.'
          : 'Use o e-mail autorizado pela equipe da academia.'
      }
      onClose={() => {
        if (!busy) close()
      }}
    >
      <form
        className="edit-form auth-form"
        onSubmit={(event) => void submit(event)}
      >
        {(mode === 'login' || mode === 'forgot') && !sent && (
          <label>
            E-mail
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              placeholder="voce@exemplo.com"
            />
          </label>
        )}
        {mode !== 'forgot' && (
          <label>
            Senha
            <span className="password">
              <input
                type={show ? 'text' : 'password'}
                name="password"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                minLength={mode === 'login' ? undefined : 8}
                required
                placeholder={
                  mode === 'login'
                    ? 'Digite sua senha'
                    : 'Pelo menos 8 caracteres'
                }
              />
              <button
                type="button"
                className="icon-button"
                aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {sent && (
          <p className="form-hint" role="status">
            Se este e-mail estiver autorizado, você receberá um link de
            recuperação.
          </p>
        )}
        {!sent && (
          <button
            className="button primary auth-submit"
            disabled={busy}
            type="submit"
          >
            {busy
              ? 'Aguarde…'
              : mode === 'login'
                ? 'Entrar no painel'
                : mode === 'forgot'
                  ? 'Enviar link de recuperação'
                  : 'Salvar senha'}{' '}
            <ArrowRight size={16} />
          </button>
        )}
        {mode === 'login' && (
          <button
            type="button"
            className="text-button auth-link"
            onClick={() => change('forgot')}
            disabled={busy}
          >
            Esqueci minha senha
          </button>
        )}
        {mode === 'forgot' && (
          <button
            type="button"
            className="text-button auth-link"
            onClick={() => change('login')}
            disabled={busy}
          >
            <ArrowLeft size={15} /> Voltar ao login
          </button>
        )}
      </form>
    </Modal>
  )
}
