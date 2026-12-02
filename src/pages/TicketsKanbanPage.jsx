import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Search,
  UserCog,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import CustomSelect from '../components/CustomSelect'; // Para el selector de técnicos
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api'; //pra traer los técnicos
import {
  addComment,
  assignTicket,
  getEvidence,
  getTickets,
  updateTicketStatus,
} from '../services/tickets';
import { ADMIN_MENU } from './AdminTIDashboard';

const columns = [
  ['abierto', 'Abierto', 'border-orange-400'],
  ['en_proceso', 'En Proceso', 'border-blue-500'],
  ['resuelto', 'Resuelto', 'border-emerald-500'],
  ['cerrado', 'Cerrado', 'border-slate-400'],
];
const priorities = {
  baja: 'bg-emerald-100 text-emerald-800',
  media: 'bg-amber-100 text-amber-800',
  alta: 'bg-red-100 text-red-800',
};
const dateLabel = (value) =>
  value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleString('es-MX')
    : '—';

function TicketDetail({
  ticket,
  close,
  onSaved,
  technicians,
  user,
  onStatusChange,
  savingStatus,
  canEditStatus,
  mutationPendingRef,
}) {
  const [image, setImage] = useState('');
  const [imageError, setImageError] = useState('');
  const [message, setMessage] = useState('');
  const [resolution, setResolution] = useState(false);
  const [resolve, setResolve] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedTech, setSelectedTech] = useState(
    ticket.assigned_technician_id || '',
  );
  const [assigning, setAssigning] = useState(false);

  const operationBusy = busy || assigning || savingStatus;

  function closeDetail() {
    if (!mutationPendingRef.current) close();
  }

  const techOptions = technicians.map((t) => ({ value: t.id, label: t.name }));

  useEffect(() => {
    if (!ticket.has_evidence) return;
    const controller = new AbortController();
    let url;
    getEvidence(ticket.id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setImage(url);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setImageError('No se pudo cargar la fotografía.');
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [ticket.id, ticket.has_evidence]);

  async function submit(event) {
    event.preventDefault();
    if (mutationPendingRef.current || !message.trim()) return;
    mutationPendingRef.current = true;
    setBusy(true);
    setError('');
    try {
      await addComment(ticket.id, {
        message: message.trim(),
        is_resolution: ticket.status !== 'cerrado' && resolution,
        resolve:
          ticket.status !== 'cerrado' && canEditStatus && resolution && resolve,
      });
      mutationPendingRef.current = false;
      onSaved();
    } catch (err) {
      setError(
        err.response?.data?.message || 'No se pudo guardar el comentario.',
      );
    } finally {
      mutationPendingRef.current = false;
      setBusy(false);
    }
  }

  async function handleAssign() {
    if (!selectedTech || mutationPendingRef.current) return;
    mutationPendingRef.current = true;
    setAssigning(true);
    try {
      await assignTicket(ticket.id, selectedTech);
      mutationPendingRef.current = false;
      onSaved(); // Recarga la lista y cierra el modal.
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al asignar técnico');
    } finally {
      mutationPendingRef.current = false;
      setAssigning(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      onClick={closeDetail}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/50 p-6">
          <div>
            <div className="flex items-center gap-3">
              <h2
                id="ticket-title"
                className="text-xl font-bold text-slate-800"
              >
                {ticket.title}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${priorities[ticket.priority]}`}
              >
                {ticket.priority}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Ticket #{ticket.id} · Reportado el {dateLabel(ticket.created_at)}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            disabled={operationBusy}
            onClick={closeDetail}
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-600 border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors"
          >
            Cerrar
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <dt className="font-semibold text-slate-500 mb-1">Equipo</dt>
              <dd className="font-medium text-slate-800">
                {ticket.asset?.code || '—'}
              </dd>
              <dd className="text-xs text-slate-500">
                {ticket.asset?.model || ''}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500 mb-1">Ubicación</dt>
              <dd className="text-slate-800">
                {ticket.asset?.location || '—'}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500 mb-1">Reportante</dt>
              <dd className="text-slate-800">{ticket.reporter?.name || '—'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500 mb-1">
                <label htmlFor="ticket-status">Estado</label>
              </dt>
              <dd>
                <select
                  id="ticket-status"
                  value={ticket.status}
                  disabled={!canEditStatus || operationBusy}
                  onChange={(event) =>
                    onStatusChange(ticket, event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm disabled:opacity-50"
                >
                  {!columns.some(([value]) => value === ticket.status) && (
                    <option value={ticket.status} disabled>
                      {ticket.status}
                    </option>
                  )}
                  {columns.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {savingStatus && (
                  <p role="status" className="mt-1 text-xs text-slate-500">
                    Guardando estado...
                  </p>
                )}
              </dd>
            </div>
          </dl>

          {/*Asignacion del tecnico (Solo es visible para el admin_ti y si el ticket sigue activo)*/}
          {user?.role === 'admin_ti' &&
            ticket.status !== 'resuelto' &&
            ticket.status !== 'cerrado' && (
              <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <UserCog className="w-5 h-5 text-sysbase-orange" />
                  <h3 className="font-semibold text-slate-800">
                    Asignación de Técnico
                  </h3>
                </div>
                <div className="flex gap-3 items-end">
                  <fieldset disabled={operationBusy} className="min-w-0 flex-1">
                    <CustomSelect
                      options={techOptions}
                      value={selectedTech}
                      onChange={setSelectedTech}
                      placeholder="Seleccionar técnico..."
                    />
                  </fieldset>
                  <button
                    type="button"
                    onClick={handleAssign}
                    disabled={
                      operationBusy ||
                      !selectedTech ||
                      String(selectedTech) ===
                        String(ticket.assigned_technician_id)
                    }
                    className="rounded-lg bg-sysbase-orange px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50 transition-colors"
                  >
                    {assigning ? 'Asignando...' : 'Asignar'}
                  </button>
                </div>
              </div>
            )}

          <div>
            <h3 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-400" /> Descripción
              del problema
            </h3>
            <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
              {ticket.description}
            </p>
          </div>

          {ticket.has_evidence && (
            <div>
              <h3 className="font-semibold text-slate-800 mb-2">
                Evidencia adjunta
              </h3>
              {image ? (
                <img
                  src={image}
                  alt="Evidencia"
                  className="max-h-72 w-full rounded-xl object-contain bg-slate-100 border border-slate-200"
                />
              ) : (
                <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-lg">
                  {imageError || 'Cargando fotografía...'}
                </p>
              )}
            </div>
          )}

          {ticket.resolution_notes && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <strong className="text-emerald-800">Nota de resolución</strong>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-emerald-700">
                {ticket.resolution_notes}
              </p>
              <p className="mt-2 text-xs text-emerald-600 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {dateLabel(ticket.resolved_at)}
              </p>
            </div>
          )}

          <div>
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-400" /> Historial de
              conversación
            </h3>
            <div className="space-y-4">
              {(ticket.comments || []).map((comment, index) => {
                const isTech =
                  comment.role === 'tecnico' || comment.role === 'admin_ti';
                return (
                  <div
                    key={index}
                    className={`flex flex-col ${isTech ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {comment.user_name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {dateLabel(comment.created_at)}
                      </span>
                      {comment.is_resolution && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          RESOLUCIÓN
                        </span>
                      )}
                    </div>
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm ${isTech ? 'bg-sysbase-dark text-white rounded-tr-sm' : 'bg-slate-100 text-slate-800 rounded-tl-sm'}`}
                    >
                      {comment.message}
                    </div>
                  </div>
                );
              })}
              {(!ticket.comments || ticket.comments.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">
                  No hay comentarios aún. Sé el primero en responder.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 p-6">
          <form onSubmit={submit} className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                className="text-sm font-semibold text-slate-800"
                htmlFor="ticket-comment"
              >
                Añadir respuesta
              </label>
              {ticket.status !== 'cerrado' && (
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resolution}
                      onChange={(e) => {
                        setResolution(e.target.checked);
                        if (!e.target.checked) setResolve(false);
                      }}
                      className="rounded text-sysbase-orange focus:ring-sysbase-orange"
                    />{' '}
                    Nota de resolución
                  </label>
                  {resolution && canEditStatus && (
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={resolve}
                        onChange={(e) => setResolve(e.target.checked)}
                        className="rounded text-emerald-500 focus:ring-emerald-500"
                      />{' '}
                      Marcar como Resuelto
                    </label>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3 items-end">
              <textarea
                id="ticket-comment"
                required
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-sysbase-orange focus:ring-1 focus:ring-sysbase-orange resize-none bg-white"
                rows={2}
                placeholder="Escribe tu respuesta aquí..."
              />
              <button
                disabled={operationBusy || !message.trim()}
                className="mb-0.5 rounded-lg bg-sysbase-orange px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {busy ? 'Enviando...' : 'Enviar'}
              </button>
            </div>
            {error && (
              <p role="alert" className="text-xs text-red-600 font-medium">
                {error}
              </p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
}

export default function TicketsKanbanPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [revision, setRevision] = useState(0);
  const [savingStatus, setSavingStatus] = useState(false);
  const mutationPendingRef = useRef(false);
  const [draggedTicketId, setDraggedTicketId] = useState(null);

  function canChangeStatus(ticket) {
    return (
      user?.role === 'admin_ti' ||
      (user?.role === 'tecnico' &&
        ticket.assigned_technician_id != null &&
        String(ticket.assigned_technician_id) === String(user.id))
    );
  }

  async function changeTicketStatus(ticket, newStatus) {
    if (mutationPendingRef.current || ticket.status === newStatus) {
      return;
    }

    if (!canChangeStatus(ticket)) {
      toast.error('No tienes permisos para cambiar el estado de este ticket.');
      return;
    }

    const previousStatus = ticket.status;

    mutationPendingRef.current = true;
    setSavingStatus(true);

    // Reflejar el movimiento inmediatamente en el tablero y el modal.
    setTickets((current) =>
      current.map((item) =>
        item.id === ticket.id ? { ...item, status: newStatus } : item,
      ),
    );

    setSelected((current) =>
      current?.id === ticket.id ? { ...current, status: newStatus } : current,
    );

    try {
      const response = await updateTicketStatus(ticket.id, newStatus);

      if (!response?.ticket?.status) {
        throw new Error('Respuesta incompleta del servidor.');
      }

      // Conservar también los datos del equipo y reportante del listado.
      setTickets((current) =>
        current.map((item) =>
          item.id === ticket.id ? { ...item, ...response.ticket } : item,
        ),
      );

      setSelected((current) =>
        current?.id === ticket.id
          ? { ...current, ...response.ticket }
          : current,
      );

      toast.success('Estado actualizado.');
    } catch (err) {
      // Restaurar el estado anterior si falla la petición.
      setTickets((current) =>
        current.map((item) =>
          item.id === ticket.id ? { ...item, status: previousStatus } : item,
        ),
      );

      setSelected((current) =>
        current?.id === ticket.id
          ? { ...current, status: previousStatus }
          : current,
      );

      toast.error(
        err.response?.data?.message ||
          'No se pudo confirmar el cambio. Actualiza el tablero antes de reintentar.',
      );
    } finally {
      mutationPendingRef.current = false;
      setSavingStatus(false);
    }
  }

  //esstados para los Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterTech, setFilterTech] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getTickets(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setTickets(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(
            err.response?.data?.message ||
              'No se pudieron consultar los tickets.',
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  function startDragging(event, ticket) {
    if (loading || mutationPendingRef.current || !canChangeStatus(ticket)) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(ticket.id));
    setDraggedTicketId(ticket.id);
  }

  function allowDrop(event) {
    if (draggedTicketId === null || mutationPendingRef.current) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }

  function dropTicket(event, newStatus) {
    event.preventDefault();

    const ticketId = event.dataTransfer.getData('text/plain');
    const ticket = tickets.find(
      (item) => item.id === draggedTicketId && String(item.id) === ticketId,
    );

    setDraggedTicketId(null);

    if (!ticket || loading || mutationPendingRef.current) {
      return;
    }

    void changeTicketStatus(ticket, newStatus);
  }

  function refresh() {
    if (mutationPendingRef.current) return;
    setSelected(null);
    setLoading(true);
    setError('');
    setRevision((value) => value + 1);
  }

  useEffect(() => {
    if (user?.role === 'admin_ti') {
      api
        .get('/users')
        .then((res) => {
          const techs = (res.data.data || res.data).filter(
            (u) => u.role === 'tecnico',
          );
          setTechnicians(techs);
        })
        .catch((err) => console.error('Error al cargar técnicos', err));
    }
  }, [user]);

  useEffect(() => {
    if (!selected) return;
    const handler = (e) => {
      if (e.key === 'Escape' && !mutationPendingRef.current) setSelected(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selected]);

  //filtrado
  const filteredTickets = tickets.filter((t) => {
    const matchSearch =
      !searchTerm ||
      (t.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.asset?.code?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchPriority = !filterPriority || t.priority === filterPriority;
    const matchTech =
      !filterTech || String(t.assigned_technician_id) === String(filterTech);
    return matchSearch && matchPriority && matchTech;
  });
  const unknown = filteredTickets.filter(
    (ticket) => !columns.some(([status]) => status === ticket.status),
  );

  return (
    <DashboardLayout
      items={ADMIN_MENU}
      brandLabel={
        user?.role === 'admin_ti' ? 'Administrador de TI' : 'Panel Operativo'
      }
      breadcrumb="Soporte técnico"
      pageTitle="Tickets de soporte"
    >
      {/*seccion de filtros*/}
      <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar por título o equipo..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:border-orange-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <div className="w-full md:w-48">
              <CustomSelect
                options={[
                  { value: '', label: 'Todas las Prioridades' },
                  { value: 'alta', label: 'Alta' },
                  { value: 'media', label: 'Media' },
                  { value: 'baja', label: 'Baja' },
                ]}
                value={filterPriority}
                onChange={setFilterPriority}
                placeholder="Prioridad"
              />
            </div>

            {user?.role === 'admin_ti' && (
              <div className="w-full md:w-48">
                <CustomSelect
                  options={[
                    { value: '', label: 'Todos los Técnicos' },
                    ...technicians.map((t) => ({ value: t.id, label: t.name })),
                  ]}
                  value={filterTech}
                  onChange={setFilterTech}
                  placeholder="Técnico"
                />
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading || savingStatus}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50 hover:bg-slate-50 transition-colors w-full md:w-auto"
        >
          Actualizar Tablero
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 text-center py-10">
          Cargando tickets...
        </p>
      ) : error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map(([status, label, color]) => {
            const items = filteredTickets.filter((t) => t.status === status);
            return (
              <section
                key={status}
                onDragOver={allowDrop}
                onDrop={(event) => dropTicket(event, status)}
                className={`min-w-0 rounded-xl border border-slate-200 border-t-4 ${color} bg-slate-100 p-3 flex flex-col`}
              >
                <h2 className="mb-3 flex justify-between font-semibold text-slate-700 px-1">
                  {label}
                  <span className="text-slate-500 bg-white rounded-full px-2 text-sm">
                    {items.length}
                  </span>
                </h2>
                <div className="flex-1 overflow-y-auto min-h-[200px]">
                  {!items.length && (
                    <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 bg-slate-50/50">
                      Sin tickets
                    </p>
                  )}
                  {items.map((ticket) => (
                    <button
                      type="button"
                      key={ticket.id}
                      draggable={
                        !loading && !savingStatus && canChangeStatus(ticket)
                      }
                      onDragStart={(event) => startDragging(event, ticket)}
                      onDragEnd={() => setDraggedTicketId(null)}
                      onClick={() => setSelected(ticket)}
                      className={`mb-3 block w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-orange-400 transition-colors ${
                        !savingStatus && canChangeStatus(ticket)
                          ? 'cursor-grab active:cursor-grabbing'
                          : ''
                      } ${draggedTicketId === ticket.id ? 'opacity-50' : ''}`}
                    >
                      <p className="text-xs font-semibold text-sysbase-orange">
                        {ticket.asset?.code || 'Equipo no disponible'}
                      </p>
                      <h3 className="my-2 break-words font-semibold text-slate-800 leading-tight">
                        {ticket.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${priorities[ticket.priority] || 'bg-slate-100'}`}
                      >
                        {ticket.priority}
                      </span>
                      <p className="mt-3 text-xs text-slate-500">
                        {dateLabel(ticket.created_at)}
                      </p>
                      <p className="mt-1 break-words text-xs font-medium text-slate-700">
                        {ticket.reporter?.name || 'Reportante no disponible'}
                      </p>
                      {ticket.has_evidence && (
                        <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                          Con fotografía
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {!loading && !error && unknown.length > 0 && (
        <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">
          Hay {unknown.length} tickets con estado no reconocido.
          {unknown.map((ticket) => (
            <button
              type="button"
              key={ticket.id}
              onClick={() => setSelected(ticket)}
              className="ml-2 underline"
            >
              {ticket.title}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <TicketDetail
          key={selected.id}
          ticket={selected}
          close={() => setSelected(null)}
          onSaved={refresh}
          technicians={technicians}
          user={user}
          onStatusChange={changeTicketStatus}
          savingStatus={savingStatus}
          canEditStatus={canChangeStatus(selected)}
          mutationPendingRef={mutationPendingRef}
        />
      )}
    </DashboardLayout>
  );
}
