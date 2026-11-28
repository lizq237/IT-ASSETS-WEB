import { useEffect, useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { ADMIN_MENU } from './AdminTIDashboard';
import { addComment, getEvidence, getTickets } from '../services/tickets';

const columns = [
  ['abierto', 'Abierto', 'border-orange-400'],
  ['en_proceso', 'En Proceso', 'border-blue-500'],
  ['resuelto', 'Resuelto', 'border-emerald-500'],
  ['cerrado', 'Cerrado', 'border-slate-400'],
];
const priorities = { baja: 'bg-emerald-100 text-emerald-800', media: 'bg-amber-100 text-amber-800', alta: 'bg-red-100 text-red-800' };
const dateLabel = (value) => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleString('es-MX') : '—';

function TicketDetail({ ticket, close, onSaved }) {
  const [image, setImage] = useState('');
  const [imageError, setImageError] = useState('');
  const [message, setMessage] = useState('');
  const [resolution, setResolution] = useState(false);
  const [resolve, setResolve] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!ticket.has_evidence) return;
    const controller = new AbortController();
    let url;
    getEvidence(ticket.id, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setImage(url);
    }).catch(() => { if (!controller.signal.aborted) setImageError('No se pudo cargar la fotografía.'); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [ticket.id, ticket.has_evidence]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      await addComment(ticket.id, { message: message.trim(), is_resolution: resolution, resolve: resolution && resolve });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo guardar el comentario.');
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={close}>
      <section role="dialog" aria-modal="true" aria-labelledby="ticket-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="ticket-title" className="text-xl font-bold text-slate-800">{ticket.title}</h2>
          <button type="button" autoFocus onClick={close} className="rounded border border-slate-200 px-3 py-1 text-sm">Cerrar</button>
        </div>
        <dl className="my-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
          <div><dt className="font-semibold">Equipo</dt><dd>{ticket.asset?.code || 'No disponible'} · {ticket.asset?.model || '—'}</dd></div>
          <div><dt className="font-semibold">Ubicación</dt><dd>{ticket.asset?.location || '—'}</dd></div>
          <div><dt className="font-semibold">Reportante</dt><dd>{ticket.reporter?.name || 'No disponible'}</dd></div>
          <div><dt className="font-semibold">Fecha</dt><dd>{dateLabel(ticket.created_at)}</dd></div>
          <div><dt className="font-semibold">Estado</dt><dd>{columns.find(c => c[0] === ticket.status)?.[1] || ticket.status}</dd></div>
          <div><dt className="font-semibold">Prioridad</dt><dd className="capitalize">{ticket.priority}</dd></div>
        </dl>
        <h3 className="font-semibold">Descripción</h3>
        <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm">{ticket.description}</p>
        <h3 className="mt-5 font-semibold">Evidencia fotográfica</h3>
        {ticket.has_evidence ? (image ? <img src={image} alt="Evidencia del ticket" className="mt-2 max-h-80 w-full rounded-lg object-contain" /> : <p className="text-sm text-slate-500">{imageError || 'Cargando fotografía...'}</p>) : <p className="text-sm text-slate-500">Sin evidencia adjunta.</p>}
        <h3 className="mt-5 font-semibold">Comentarios</h3>
        {(ticket.comments || []).map((comment, index) => <div key={index} className="mt-2 rounded-lg border border-slate-200 p-3 text-sm"><strong>{comment.user_name}</strong> · {dateLabel(comment.created_at)}{comment.is_resolution && <span className="ml-2 text-emerald-700">Resolución</span>}<p className="whitespace-pre-wrap break-words">{comment.message}</p></div>)}
        {ticket.resolution_notes && <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm"><strong>Nota de resolución</strong><p className="whitespace-pre-wrap break-words">{ticket.resolution_notes}</p><p>{dateLabel(ticket.resolved_at)}</p></div>}
        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block text-sm font-semibold" htmlFor="ticket-comment">Nuevo comentario</label>
          <textarea id="ticket-comment" required maxLength={1000} value={message} onChange={e => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" rows={3} />
          {ticket.status !== 'cerrado' && <><label className="flex gap-2 text-sm"><input type="checkbox" checked={resolution} onChange={e => { setResolution(e.target.checked); if (!e.target.checked) setResolve(false); }} /> Registrar como nota de resolución</label>{resolution && <label className="flex gap-2 text-sm"><input type="checkbox" checked={resolve} onChange={e => setResolve(e.target.checked)} /> Cambiar estado a Resuelto</label>}</>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={busy || !message.trim()} className="rounded-lg bg-sysbase-orange px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Guardando...' : 'Guardar comentario'}</button>
        </form>
      </section>
    </div>
  );
}

export default function TicketsKanbanPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getTickets(controller.signal).then(data => { if (!controller.signal.aborted) { setTickets(data); setError(''); } }).catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'No se pudieron consultar los tickets.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);
  function refresh() { setSelected(null); setLoading(true); setError(''); setRevision(v => v + 1); }
  useEffect(() => {
    if (!selected) return;
    const handler = e => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selected]);
  const unknown = tickets.filter(t => !columns.some(c => c[0] === t.status));
  return (
    <DashboardLayout items={ADMIN_MENU} brandLabel={user?.role === 'admin_ti' ? 'Administrador de TI' : 'Panel Operativo'} breadcrumb="Soporte técnico" pageTitle="Tickets de soporte">
      <div className="mb-5 flex items-center justify-between gap-3"><p className="text-sm text-slate-500">Consulta y seguimiento de incidencias de tu organización.</p><button onClick={refresh} disabled={loading} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50">Actualizar</button></div>
      {loading ? <p className="text-sm text-slate-500">Cargando tickets...</p> : error ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p> : <><div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">{columns.map(([status, label, color]) => {
        const items = tickets.filter(t => t.status === status);
        return <section key={status} className={`min-w-0 rounded-xl border border-slate-200 border-t-4 ${color} bg-slate-100 p-3`}><h2 className="mb-3 flex justify-between font-semibold">{label}<span className="text-slate-500">{items.length}</span></h2>{!items.length && <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Sin tickets</p>}{items.map(ticket => <button type="button" key={ticket.id} onClick={() => setSelected(ticket)} className="mb-3 block w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm hover:border-orange-400"><p className="text-xs font-semibold text-sysbase-orange">{ticket.asset?.code || 'Equipo no disponible'}</p><h3 className="my-2 break-words font-semibold text-slate-800">{ticket.title}</h3><span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${priorities[ticket.priority] || 'bg-slate-100'}`}>{ticket.priority}</span><p className="mt-3 text-xs text-slate-500">{dateLabel(ticket.created_at)}</p><p className="mt-1 break-words text-xs text-slate-600">{ticket.reporter?.name || 'Reportante no disponible'}</p>{ticket.has_evidence && <p className="mt-2 text-xs text-slate-500">Con fotografía</p>}</button>)}</section>;
      })}</div>{unknown.length > 0 && <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">Hay {unknown.length} tickets con estado no reconocido. {unknown.map(t => <button key={t.id} onClick={() => setSelected(t)} className="ml-2 underline">{t.title}</button>)}</div>}</>}
      {selected && <TicketDetail key={selected.id} ticket={selected} close={() => setSelected(null)} onSaved={refresh} />}
    </DashboardLayout>
  );
}
