"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api, type User } from "../lib/client";
import { Avatar, Chip, Modal, toast } from "@heroui/react";
import {
  FiUserPlus,
  FiUsers,
  FiChevronLeft,
  FiChevronRight,
  FiKey,
  FiMail,
  FiUser,
} from "react-icons/fi";
import { Action, Field, ErrorNotice } from "./ui";
export function Admin() {
  const [users, setUsers] = useState<User[]>([]),
    [page, setPage] = useState(1),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [reset, setReset] = useState<User | null>(null),
    [newPassword, setNewPassword] = useState("");
  async function load(p = page) {
    setUsers(await api<User[]>("admin/users?page=" + p));
  }
  useEffect(() => {
    let live = true;
    api<User[]>("admin/users?page=" + page)
      .then((v) => {
        if (live) setUsers(v);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [page]);
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function create(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await api("admin/users", "POST", { name, email, password });
      setName("");
      setEmail("");
      setPassword("");
      setNotice("Cuenta creada. Debe cambiar la contraseña al ingresar.");
      if (page !== 1) setPage(1);
      else await load(1);
    });
  }
  return (
    <section className="admin">
      <header>
        <p className="eyebrow">ESPACIO DE ADMINISTRACIÓN</p>
        <h1>Personas que avanzan contigo</h1>
        <p>
          Crea cuentas y administra el acceso al asistente. Las conversaciones
          son privadas.
        </p>
      </header>
      <ErrorNotice message={error} />
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <div className="admin-grid">
        <form className="panel form-grid" onSubmit={create}>
          <h2>
            <FiUserPlus />
            Agregar usuario
          </h2>
          <Field
            label="Nombre completo"
            value={name}
            onChange={setName}
            maxLength={120}
            placeholder="Nombre y apellidos"
            icon={<FiUser />}
          />
          <Field
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="correo@uns.edu.pe"
            icon={<FiMail />}
          />
          <Field
            label="Contraseña temporal"
            type="password"
            minLength={12}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            placeholder="Al menos 12 caracteres"
            icon={<FiKey />}
          />
          <small>
            La persona deberá cambiar su contraseña al ingresar por primera vez.
          </small>
          <Action type="submit" className="primary" disabled={busy}>
            <FiUserPlus />
            Crear cuenta
          </Action>
        </form>
        <div className="panel">
          <h2>
            <FiUsers />
            Usuarios registrados
            <Chip size="sm" variant="soft">
              {users.length}
            </Chip>
          </h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <Avatar size="sm">
                          <Avatar.Fallback>
                            {u.name.slice(0, 2).toUpperCase()}
                          </Avatar.Fallback>
                        </Avatar>
                        <div>
                          <strong>{u.name}</strong>
                          <small>{u.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{u.role === "admin" ? "Administrador" : "Usuario"}</td>
                    <td>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={u.active ? "success" : "warning"}
                        className="status-chip"
                      >
                        {u.active ? "Activo" : "Suspendido"}
                      </Chip>
                      {u.mustChangePassword && (
                        <small>Cambio de clave pendiente</small>
                      )}
                    </td>
                    <td>
                      {u.role === "user" && (
                        <div className="actions">
                          <Action
                            variant="ghost"
                            disabled={busy}
                            onPress={() =>
                              void run(async () => {
                                await api("admin/users/" + u.id, "PATCH", {
                                  active: !u.active,
                                });
                                await load();
                                toast.success("Estado actualizado");
                              })
                            }
                          >
                            {u.active ? "Suspender" : "Activar"}
                          </Action>
                          <Action
                            variant="ghost"
                            disabled={busy}
                            onPress={() => {
                              setReset(u);
                              setNewPassword("");
                            }}
                          >
                            <FiKey />
                            Restablecer
                          </Action>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && (
              <p className="admin-empty">
                No hay usuarios para mostrar en esta página.
              </p>
            )}
          </div>
          <div className="pagination-row">
            <Action
              variant="secondary"
              disabled={page === 1 || busy}
              onPress={() => setPage((p) => p - 1)}
            >
              <FiChevronLeft />
              Anterior
            </Action>
            <span>Página {page}</span>
            <Action
              variant="secondary"
              disabled={users.length < 50 || busy}
              onPress={() => setPage((p) => p + 1)}
            >
              Siguiente
              <FiChevronRight />
            </Action>
          </div>
        </div>
      </div>
      <Modal.Backdrop
        isOpen={!!reset}
        onOpenChange={(open) => {
          if (!open && !busy) setReset(null);
        }}
      >
          <Modal.Container>
            <Modal.Dialog className="app-dialog">
              <Modal.CloseTrigger aria-label="Cerrar" />
              <Modal.Header>
                <Modal.Heading>Restablecer contraseña</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p>
                  Asigna una nueva contraseña temporal a {reset?.name}. Sus
                  sesiones activas serán revocadas.
                </p>
                <form
                  id="reset-password"
                  className="form-grid"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reset) return;
                    void run(async () => {
                      await api(
                        "admin/users/" + reset.id + "/password",
                        "POST",
                        { password: newPassword },
                      );
                      setReset(null);
                      setNewPassword("");
                      await load();
                      toast.success("Contraseña restablecida");
                    });
                  }}
                >
                  <Field
                    label="Nueva contraseña temporal"
                    type="password"
                    minLength={12}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={setNewPassword}
                  />
                </form>
              </Modal.Body>
              <Modal.Footer>
                <Action
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setReset(null)}
                >
                  Cancelar
                </Action>
                <Action
                  type="submit"
                  form="reset-password"
                  className="primary"
                  disabled={busy}
                >
                  Guardar contraseña
                </Action>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
    </section>
  );
}
