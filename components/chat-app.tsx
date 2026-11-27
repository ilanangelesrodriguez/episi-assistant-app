"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  api,
  ApiError,
  type User,
  type Conversation,
  type Message,
} from "../lib/client";
import { Admin } from "./admin";
import {
  Avatar,
  Chip,
  Modal,
  AlertDialog,
  TextArea,
  toast,
} from "@heroui/react";
import { motion } from "framer-motion";
import {
  FiArrowUp,
  FiArrowUpRight,
  FiArrowRight,
  FiPlus,
  FiMessageSquare,
  FiEdit2,
  FiTrash2,
  FiLogOut,
  FiLock,
  FiMail,
  FiMenu,
  FiBookOpen,
  FiFileText,
  FiBriefcase,
  FiAward,
  FiShield,
  FiCopy,
  FiCheckCircle,
  FiUsers,
  FiCompass,
} from "react-icons/fi";
import { Brand, Action, Field, Loading, ErrorNotice } from "./ui";
const suggestions = [
  "¿Cómo solicito una reserva de matrícula?",
  "¿Cómo obtengo una constancia de estudios?",
  "¿Cuáles son los requisitos de prácticas preprofesionales?",
  "¿Cómo tramito mi grado de bachiller?",
];
export function ChatApp() {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [currentPassword, setCurrentPassword] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [change, setChange] = useState(false),
    [view, setView] = useState<"chat" | "admin">("chat"),
    [history, setHistory] = useState<Conversation[]>([]),
    [page, setPage] = useState(1),
    [hasMore, setHasMore] = useState(false),
    [active, setActive] = useState<Conversation | null>(null),
    [messages, setMessages] = useState<Message[]>([]),
    [messagePage, setMessagePage] = useState(1),
    [moreMessages, setMoreMessages] = useState(false),
    [draft, setDraft] = useState(""),
    [mobile, setMobile] = useState(false);
  const [editing, setEditing] = useState<Conversation | null>(null),
    [editTitle, setEditTitle] = useState(""),
    [deleting, setDeleting] = useState<Conversation | null>(null);
  const lock = useRef(false),
    bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    api<User>("auth/me")
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) setError(e.message);
      })
      .finally(() => setLoading(false));
  }, []);
  async function list() {
    const rows = await api<Conversation[]>("conversations");
    setHistory(rows);
    setPage(1);
    setHasMore(rows.length === 50);
    return rows;
  }
  useEffect(() => {
    if (!user || user.mustChangePassword) return;
    let live = true;
    setLoading(true);
    api<Conversation[]>("conversations")
      .then(async (rows) => {
        if (!live) return;
        setHistory(rows);
        setPage(1);
        setHasMore(rows.length === 50);
        setActive(rows[0] ?? null);
        const m = rows[0]
          ? await api<Message[]>("conversations/" + rows[0].id + "/messages")
          : [];
        if (live) {
          setMessages(m);
          setMessagePage(1);
          setMoreMessages(m.length === 100);
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [user?.id, user?.mustChangePassword]);
  useEffect(() => {
    if (messagePage === 1) bottom.current?.scrollIntoView({ block: "end" });
  }, [messages, messagePage]);
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (
        e instanceof ApiError &&
        e.status === 401 &&
        e.code === "UNAUTHORIZED"
      ) {
        setLoading(false);
        setUser(null);
        setHistory([]);
        setActive(null);
        setMessages([]);
        setChange(false);
      }
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function login(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      setUser(await api<User>("auth/login", "POST", { email, password }));
      setPassword("");
      setView("chat");
    });
  }
  function guest() {
    void run(async () => {
      setUser(await api<User>("auth/guest", "POST"));
      setView("chat");
    });
  }
  function logout() {
    void run(async () => {
      await api("auth/logout", "POST");
      setLoading(false);
      setUser(null);
      setHistory([]);
      setActive(null);
      setMessages([]);
      setDraft("");
      setChange(false);
      setView("chat");
    });
  }
  function changePassword(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await api("auth/password", "POST", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setChange(false);
      setUser(await api<User>("auth/me"));
    });
  }
  async function select(c: Conversation) {
    const m = await api<Message[]>("conversations/" + c.id + "/messages");
    setActive(c);
    setMessages(m);
    setMessagePage(1);
    setMoreMessages(m.length === 100);
    setDraft("");
    setMobile(false);
    setView("chat");
  }
  function newChat() {
    setActive(null);
    setMessages([]);
    setDraft("");
    setMessagePage(1);
    setMoreMessages(false);
    setMobile(false);
    setView("chat");
    setError("");
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const query = draft.trim();
    if (!query) return;
    await run(async () => {
      let c = active;
      if (!c) {
        c = await api<Conversation>("conversations", "POST");
        setActive(c);
        setHistory((h) => [c!, ...h]);
      }
      setDraft("");
      const requestId = crypto.randomUUID();
      setMessagePage(1);
      setMessages((old) => [
        ...old,
        {
          id: requestId,
          requestId,
          role: "user",
          content: query,
          status: "pending",
          sources: [],
          at: new Date().toISOString(),
        },
      ]);
      try {
        await api<Message[]>("conversations/" + c.id + "/messages", "POST", {
          query,
          requestId,
        });
      } catch (e) {
        if (
          e instanceof ApiError &&
          ["DIFY_LIMIT", "DIFY_CONFIG", "RATE_LIMIT", "BUSY"].includes(e.code)
        )
          setDraft(query);
        throw e;
      } finally {
        try {
          const rows = await list();
          setActive(rows.find((x) => x.id === c!.id) ?? c);
          const m = await api<Message[]>("conversations/" + c.id + "/messages");
          setMessages(m);
          setMoreMessages(m.length === 100);
        } catch {
          setError(
            "No se pudo actualizar el historial. Recarga antes de reenviar.",
          );
        }
      }
    });
  }
  const enter = {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35 },
  };
  const icons = [FiBookOpen, FiFileText, FiBriefcase, FiAward];
  const sidebar = (
    <>
      <Brand />
      <Action
        className="primary new-chat"
        disabled={busy || loading}
        onPress={newChat}
      >
        <FiPlus />
        Nueva conversación<span>＋</span>
      </Action>
      {user?.role === "admin" && (
        <Action
          variant="ghost"
          className="admin-link"
          disabled={busy || loading}
          onPress={() => {
            setView(view === "admin" ? "chat" : "admin");
            setMobile(false);
          }}
        >
          <FiUsers />
          {view === "admin" ? "Volver al asistente" : "Administrar usuarios"}
        </Action>
      )}
      <div className="history">
        <div className="section-label">
          <span>CONVERSACIONES</span>
          <FiMessageSquare />
        </div>
        {history.length === 0 && (
          <div className="empty-history">
            <FiMessageSquare />
            <p>Un espacio para tus dudas</p>
            <small>Tus conversaciones aparecerán aquí.</small>
          </div>
        )}
        {history.map((c) => (
          <div
            className={
              "history-row " +
              (active?.id === c.id && view === "chat" ? "selected" : "")
            }
            key={c.id}
          >
            <FiMessageSquare aria-hidden="true" />
            <Action
              variant="ghost"
              disabled={busy || loading}
              className="history-title"
              onPress={() => void run(() => select(c))}
            >
              {c.title}
            </Action>
            <div className="history-tools">
              <Action
                variant="ghost"
                isIconOnly
                disabled={busy || loading}
                aria-label={"Renombrar " + c.title}
                onPress={() => {
                  setMobile(false);
                  setEditing(c);
                  setEditTitle(c.title);
                }}
              >
                <FiEdit2 />
              </Action>
              <Action
                variant="ghost"
                isIconOnly
                disabled={busy || loading}
                aria-label={"Eliminar " + c.title}
                onPress={() => {setMobile(false);setDeleting(c);}}
              >
                <FiTrash2 />
              </Action>
            </div>
          </div>
        ))}
        {hasMore && (
          <Action
            variant="ghost"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                const rows = await api<Conversation[]>(
                  "conversations?page=" + (page + 1),
                );
                setHistory((h) => [
                  ...h,
                  ...rows.filter((r) => !h.some((x) => x.id === r.id)),
                ]);
                setPage((p) => p + 1);
                setHasMore(rows.length === 50);
              })
            }
          >
            Más conversaciones
          </Action>
        )}
      </div>
      <div className="sidebar-tip">
        <FiShield />
        <div>
          <strong>Tu espacio académico</strong>
          <small>Evita compartir información sensible en tus consultas.</small>
        </div>
      </div>
      <div className="account">
        <div className="account-info">
          <Avatar size="sm">
            <Avatar.Fallback>
              {user?.name.slice(0, 2).toUpperCase()}
            </Avatar.Fallback>
          </Avatar>
          <div>
            <strong>{user?.name}</strong>
            <small>
              {user?.role === "guest"
                ? "Invitado · acceso temporal"
                : user?.email}
            </small>
          </div>
        </div>
        <div className="account-actions">
          {user?.role !== "guest" && (
            <Action
              variant="ghost"
              isIconOnly
              aria-label="Cambiar contraseña"
              disabled={busy}
              onPress={() => {
                setMobile(false);
                setChange(true);
              }}
            >
              <FiLock />
            </Action>
          )}
          <Action variant="ghost" disabled={busy} onPress={logout}>
            <FiLogOut />
            Salir
          </Action>
        </div>
      </div>
    </>
  );
  if (!user)
    return (
      <main className="gate">
        <section className="gate-story">
          <Brand />
          <motion.div {...enter} className="story-content">
            <Chip className="story-chip" variant="soft">
              <span className="status-dot" /> ORIENTACIÓN UNIVERSITARIA
            </Chip>
            <h1>
              Tu siguiente paso,
              <br />
              <span>más claro.</span>
            </h1>
            <p>
              Menos dudas. Más tiempo para avanzar.
              <br />
              Encuentra orientación sobre los trámites de tu vida universitaria.
            </p>
            <div className="story-topics">
              {[
                "Matrícula y estudios",
                "Prácticas y constancias",
                "Grados y títulos",
              ].map((x, i) => {
                const Icon = icons[i];
                return (
                  <div key={x}>
                    <span>
                      <Icon />
                    </span>
                    {x}
                    <FiArrowUpRight />
                  </div>
                );
              })}
            </div>
            <div className="story-note">
              <FiCompass />
              <span>
                Pensado para acompañarte
                <br />
                <strong>en cada etapa de tu carrera.</strong>
              </span>
            </div>
          </motion.div>
          <footer>
            EPISI · Universidad Nacional del Santa
            <span>Hecho para tu vida universitaria</span>
          </footer>
        </section>
        <section className="gate-form-area">
          <motion.div {...enter} className="gate-card">
            <div className="mobile-brand">
              <Brand />
            </div>
            <div className="form-heading">
              <span className="form-symbol">
                <FiMessageSquare />
              </span>
              <p className="eyebrow">TU ASISTENTE ACADÉMICO</p>
              <h2>Bienvenido de nuevo</h2>
              <p>
                Un lugar para resolver tus dudas
                <br />y seguir avanzando.
              </p>
            </div>
            <ErrorNotice message={error} />
            {loading ? (
              <Loading>Verificando tu sesión…</Loading>
            ) : (
              <>
                <form className="form-grid" onSubmit={login}>
                  <Field
                    label="Correo electrónico"
                    type="email"
                    autoComplete="username"
                    placeholder="tu.correo@uns.edu.pe"
                    value={email}
                    onChange={setEmail}
                    icon={<FiMail />}
                  />
                  <Field
                    label="Contraseña"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={setPassword}
                    icon={<FiLock />}
                  />
                  <Action
                    type="submit"
                    className="primary login-button"
                    disabled={busy}
                  >
                    {busy ? (
                      <Loading>Ingresando…</Loading>
                    ) : (
                      <>
                        Iniciar sesión
                        <FiArrowRight />
                      </>
                    )}
                  </Action>
                </form>
                <div className="or">
                  <span />
                  ¿Solo tienes una consulta?
                  <span />
                </div>
                <Action
                  className="guest-button"
                  variant="secondary"
                  disabled={busy}
                  onPress={guest}
                >
                  <FiCompass />
                  Explorar como invitado
                  <FiArrowUpRight />
                </Action>
                <p className="access-note">
                  ¿Necesitas una cuenta? Solicítala al administrador.
                  <br />
                  El acceso de invitado es temporal y tiene consultas limitadas.
                </p>
              </>
            )}
            <div className="secure-note">
              <FiShield />
              Tu sesión se mantiene protegida
            </div>
          </motion.div>
          <small className="gate-footer">
            Servicio de orientación académica · EPISI UNS
          </small>
        </section>
      </main>
    );
  if (user.mustChangePassword || change)
    return (
      <main className="password-gate">
        <motion.div {...enter} className="gate-card">
          <Brand />
          <div className="form-symbol">
            <FiLock />
          </div>
          <h1>Una clave, un nuevo comienzo</h1>
          <p>
            {user.mustChangePassword
              ? "Reemplaza tu contraseña temporal para continuar."
              : "Elige una nueva contraseña para tu cuenta."}
          </p>
          <ErrorNotice message={error} />
          <form className="form-grid" onSubmit={changePassword}>
            <Field
              label="Contraseña actual"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={setCurrentPassword}
            />
            <Field
              label="Nueva contraseña"
              type="password"
              minLength={12}
              autoComplete="new-password"
              placeholder="Al menos 12 caracteres"
              value={newPassword}
              onChange={setNewPassword}
            />
            <Action type="submit" disabled={busy} className="primary">
              Guardar contraseña
              <FiCheckCircle />
            </Action>
          </form>
          {!user.mustChangePassword && (
            <Action
              variant="secondary"
              disabled={busy}
              onPress={() => setChange(false)}
            >
              Volver al chat
            </Action>
          )}
          <Action variant="ghost" disabled={busy} onPress={logout}>
            Cerrar sesión
          </Action>
        </motion.div>
      </main>
    );
  return (
    <main className="shell">
      <aside className="sidebar">{sidebar}</aside>
      <Modal.Backdrop isOpen={mobile} onOpenChange={setMobile} className="mobile-menu-backdrop">
          <Modal.Container className="mobile-menu-container" placement="top">
            <Modal.Dialog className="mobile-menu-dialog" id="mobile-navigation">
              <Modal.Heading className="sr-only">
                Historial y cuenta
              </Modal.Heading>
              <Modal.CloseTrigger
                className="sheet-close"
                aria-label="Cerrar menú"
              />
              <div className="sidebar sheet-sidebar">{sidebar}</div>
            </Modal.Dialog>
          </Modal.Container>
      </Modal.Backdrop>
      <section className="main">
        <header className="topbar">
          <Action
            className="menu"
            variant="ghost"
            isIconOnly
            onPress={() => setMobile(true)}
            aria-label="Abrir historial"
            aria-expanded={mobile}
            aria-controls={mobile ? 'mobile-navigation' : undefined}
          >
            <FiMenu />
          </Action>
          <div className="topbar-title">
            <span className="topbar-icon">
              <FiBookOpen />
            </span>
            <div>
              <strong>
                {view === "admin"
                  ? "Panel de administración"
                  : "Tu asistente universitario"}
              </strong>
              <small>EPISI · Orientación académica</small>
            </div>
          </div>
          <Chip className="role-chip" variant="soft">
            <span className="status-dot" />
            {user.role === "admin"
              ? "Administrador"
              : user.role === "guest"
                ? "Invitado"
                : "Estudiante"}
          </Chip>
        </header>
        {error && (
          <div className="top-alert">
            <ErrorNotice message={error} />
          </div>
        )}
        {view === "admin" ? (
          <Admin />
        ) : (
          <>
            <div className="thread">
              {loading ? (
                <Loading>Cargando tus conversaciones…</Loading>
              ) : messages.length === 0 ? (
                <motion.div {...enter} className="welcome">
                  <div className="welcome-mark">
                    <FiBookOpen />
                    <span>✦</span>
                  </div>
                  <Chip className="welcome-chip" variant="soft">
                    UN POCO DE CLARIDAD PARA TU DÍA
                  </Chip>
                  <h1>
                    Hola
                    {user.role !== "guest"
                      ? ", " + user.name.split(" ")[0]
                      : ""}
                    ,<br />
                    ¿qué resolvemos hoy?
                  </h1>
                  <p>
                    Desde tu primera matrícula hasta tu próximo gran paso.
                    <br />
                    Estoy aquí para orientarte.
                  </p>
                  <div className="suggestions">
                    {suggestions.map((s, i) => {
                      const Icon = icons[i];
                      return (
                        <motion.button
                          type="button"
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.98 }}
                          key={s}
                          disabled={busy}
                          onClick={() => {
                            setDraft(s);
                            document.getElementById("question")?.focus();
                          }}
                        >
                          <span className={"suggestion-icon tone-" + i}>
                            <Icon />
                          </span>
                          <span>
                            <small>
                              {
                                [
                                  "MATRÍCULA",
                                  "DOCUMENTOS",
                                  "PRÁCTICAS",
                                  "GRADOS Y TÍTULOS",
                                ][i]
                              }
                            </small>
                            <strong>{s}</strong>
                          </span>
                          <FiArrowUpRight className="suggestion-arrow" />
                        </motion.button>
                      );
                    })}
                  </div>
                  <small className="welcome-hint">
                    <FiMessageSquare />O escribe tu propia pregunta aquí abajo
                  </small>
                </motion.div>
              ) : (
                <div className="messages">
                  {moreMessages && (
                    <Action
                      variant="secondary"
                      disabled={busy}
                      onPress={() =>
                        void run(async () => {
                          if (!active) return;
                          const older = await api<Message[]>(
                            "conversations/" +
                              active.id +
                              "/messages?page=" +
                              (messagePage + 1),
                          );
                          setMessages((m) => [
                            ...older.filter(
                              (x) => !m.some((y) => x.id === y.id),
                            ),
                            ...m,
                          ]);
                          setMessagePage((p) => p + 1);
                          setMoreMessages(older.length === 100);
                        })
                      }
                    >
                      Cargar mensajes anteriores
                    </Action>
                  )}
                  {messages.map((m) => (
                    <motion.article
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={m.id}
                      className={"message " + m.role}
                    >
                      {m.role === "assistant" && (
                        <div className="message-avatar">
                          <FiBookOpen />
                        </div>
                      )}
                      <div className="message-body">
                        <div className="message-meta">
                          <strong>
                            {m.role === "user" ? "Tú" : "EPISI Assistant"}
                          </strong>
                          <time>
                            {new Date(m.at).toLocaleTimeString("es-PE", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </time>
                        </div>
                        {m.role === "assistant" ? (
                          <>
                            <div className="markdown">
                              <ReactMarkdown
                                skipHtml
                                remarkPlugins={[remarkGfm]}
                                components={{
                                  img: ({ alt }) => (
                                    <span>[Imagen omitida: {alt}]</span>
                                  ),
                                  a: ({ href, children }) => (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      {children}
                                    </a>
                                  ),
                                }}
                              >
                                {m.content}
                              </ReactMarkdown>
                            </div>
                            {m.sources?.length > 0 && (
                              <div className="sources">
                                {Array.from(
                                  new Set(m.sources.map((s) => s.document)),
                                ).map((s) => (
                                  <Chip key={s} size="sm" variant="soft">
                                    <FiFileText />
                                    <Chip.Label>{s}</Chip.Label>
                                  </Chip>
                                ))}
                              </div>
                            )}
                            <Action
                              variant="ghost"
                              size="sm"
                              className="copy-button"
                              onPress={() =>
                                void navigator.clipboard
                                  .writeText(m.content)
                                  .then(() =>
                                    toast.success("Respuesta copiada"),
                                  )
                                  .catch(() =>
                                    toast.danger(
                                      "No se pudo copiar. Selecciona el texto.",
                                    ),
                                  )
                              }
                            >
                              <FiCopy />
                              Copiar respuesta
                            </Action>
                          </>
                        ) : (
                          <p>{m.content}</p>
                        )}
                        {m.status !== "complete" && (
                          <small className="message-status">
                            {m.status === "pending"
                              ? "Procesando o pendiente de confirmar"
                              : m.status === "failed"
                                ? "No respondido"
                                : "Resultado no confirmado"}
                          </small>
                        )}
                      </div>
                    </motion.article>
                  ))}
                  {busy && (
                    <div className="thinking" role="status">
                      <span />
                      <span />
                      <span />
                      Preparando tu respuesta
                    </div>
                  )}
                  <div ref={bottom} />
                </div>
              )}
            </div>
            <form className="composer" onSubmit={submit}>
              {active?.state === "uncertain" && (
                <ErrorNotice message="El contexto no se pudo confirmar. Abre un nuevo chat para continuar." />
              )}
              <div className="composer-box">
                <label className="sr-only" htmlFor="question">
                  Escribe tu consulta
                </label>
                <TextArea
                  id="question"
                  placeholder="¿Qué te gustaría saber?"
                  rows={2}
                  maxLength={2000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      if (
                        !busy &&
                        !loading &&
                        draft.trim() &&
                        active?.state !== "uncertain"
                      )
                        e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <div className="composer-actions">
                  <small>
                    <FiShield />
                    <span>No compartas datos personales</span>
                  </small>
                  <div>
                    <small>{draft.length}/2000</small>
                    <Action
                      type="submit"
                      className="primary send-button"
                      isIconOnly
                      aria-label="Enviar consulta"
                      disabled={
                        busy ||
                        loading ||
                        !draft.trim() ||
                        active?.state === "uncertain"
                      }
                    >
                      <FiArrowUp />
                    </Action>
                  </div>
                </div>
              </div>
              <small className="disclaimer">
                EPISI te orienta. Confirma requisitos, plazos y tarifas en los
                canales oficiales de la UNS.
              </small>
            </form>
          </>
        )}
      </section>
      <Modal.Backdrop
        isOpen={!!editing}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(null);
        }}
      >
          <Modal.Container>
            <Modal.Dialog className="app-dialog">
              <Modal.CloseTrigger aria-label="Cerrar" />
              <Modal.Header>
                <Modal.Heading>Renombrar conversación</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <form
                  id="rename-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!editing) return;
                    void run(async () => {
                      await api("conversations/" + editing.id, "PATCH", {
                        title: editTitle.trim(),
                      });
                      const rows = await list();
                      if (active?.id === editing.id)
                        setActive(
                          rows.find((x) => x.id === editing.id) ?? active,
                        );
                      setEditing(null);
                      toast.success("Nombre actualizado");
                    });
                  }}
                >
                  <Field
                    label="Nombre del chat"
                    value={editTitle}
                    onChange={setEditTitle}
                    maxLength={120}
                  />
                </form>
              </Modal.Body>
              <Modal.Footer>
                <Action
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setEditing(null)}
                >
                  Cancelar
                </Action>
                <Action
                  type="submit"
                  form="rename-form"
                  className="primary"
                  disabled={busy || !editTitle.trim()}
                >
                  Guardar
                </Action>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      <AlertDialog.Backdrop
        isOpen={!!deleting}
        onOpenChange={(open) => {
          if (!open && !busy) setDeleting(null);
        }}
      >
          <AlertDialog.Container>
            <AlertDialog.Dialog className="app-dialog">
              <AlertDialog.Header>
                <span className="danger-icon">
                  <FiTrash2 />
                </span>
                <AlertDialog.Heading>
                  ¿Eliminar esta conversación?
                </AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Se eliminará «{deleting?.title}» y su contexto. Esta acción no
                  se puede deshacer.
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Action
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setDeleting(null)}
                >
                  Conservar chat
                </Action>
                <Action
                  variant="danger"
                  disabled={busy}
                  onPress={() => {
                    if (!deleting) return;
                    void run(async () => {
                      await api("conversations/" + deleting.id, "DELETE");
                      await list();
                      if (active?.id === deleting.id) newChat();
                      setDeleting(null);
                      toast.success("Conversación eliminada");
                    });
                  }}
                >
                  Eliminar conversación
                </Action>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
    </main>
  );
}
