import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, History, Package, Pencil, RefreshCw, Trash2, UserPlus, Wrench } from 'lucide-react';
import { obtenerHistorialEquipo } from '../services/inventory';

const tipos = {
  alta: { label: 'Alta', Icon: Package, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  edicion: { label: 'Edición', Icon: Pencil, color: 'bg-sky-50 text-sky-700 border-sky-200' },
  asignacion: { label: 'Asignación', Icon: UserPlus, color: 'bg-blue-50 text-blue-700 border-blue-200' },
  transferencia: { label: 'Transferencia', Icon: UserPlus, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  activo: { label: 'Activo', Icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  mantenimiento: { label: 'Mantenimiento', Icon: Wrench, color: 'bg-orange-50 text-orange-700 border-orange-200' },
  baja: { label: 'Baja', Icon: Trash2, color: 'bg-slate-100 text-slate-700 border-slate-200' },
  ticket_abierto: { label: 'Ticket abierto', Icon: ClipboardList, color: 'bg-red-50 text-red-700 border-red-200' },
  ticket_en_proceso: { label: 'Ticket en proceso', Icon: Wrench, color: 'bg-blue-50 text-blue-700 border-blue-200' },
  ticket_resuelto: { label: 'Ticket resuelto', Icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ticket_cerrado: { label: 'Ticket cerrado', Icon: ClipboardList, color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

function fechaExacta(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? date.toLocaleString('es-MX', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' })
    : 'Fecha no registrada';
}

export default function AssetTimeline({ assetId }) {
  return <TimelineContent key={assetId} assetId={assetId} />;
}

function TimelineContent({ assetId }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    obtenerHistorialEquipo(assetId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setEvents(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.response?.data?.message || 'No se pudo consultar el historial.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [assetId, revision]);

  function retry() {
    setError('');
    setLoading(true);
    setRevision(value => value + 1);
  }

  return (
    <section aria-label="Historial de movimientos" className="space-y-4">
      <div className="flex items-center gap-2">
        <History className="h-5 w-5 text-sysbase-orange" />
        <h3 className="text-lg font-semibold text-slate-800">Historial de movimientos</h3>
      </div>
      <p className="text-xs text-slate-500">Del más reciente al más antiguo. Los movimientos anteriores a la bitácora pueden no estar disponibles.</p>
      {loading ? (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-slate-50 p-4 text-sm text-slate-500"><RefreshCw className="h-4 w-4 animate-spin" /> Cargando historial...</p>
      ) : error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> {error}</p>
          <button type="button" onClick={retry} className="mt-2 font-semibold underline">Reintentar</button>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No hay movimientos registrados para este equipo.</div>
      ) : (
        <ol className="ml-4 border-l border-slate-200 pl-6">
          {events.map(event => {
            const { label, Icon, color } = tipos[event.type] || { label: event.type, Icon: History, color: 'bg-slate-100 text-slate-700 border-slate-200' };
            return (
              <li key={event.id} className="relative pb-5 last:pb-0">
                <span className={`absolute -left-[41px] top-1 flex h-8 w-8 items-center justify-center rounded-full border ${color}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>
                    <time dateTime={event.date} className="text-xs text-slate-500">{fechaExacta(event.date)}</time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{event.description}</p>
                  <p className="mt-2 text-xs text-slate-500"><strong>Ejecutado por:</strong> {event.responsible || 'No registrado'}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
