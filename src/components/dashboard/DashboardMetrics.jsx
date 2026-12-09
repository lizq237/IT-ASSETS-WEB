import {
    CheckCircle2,
    ClipboardList,
    Package,
    RefreshCw,
    Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import StatCard from '../layout/StatCard';


const ticketStates = [
  ['abierto', 'Abierto', 'bg-orange-500'],
  ['en_proceso', 'En proceso', 'bg-blue-500'],
  ['resuelto', 'Resuelto', 'bg-emerald-500'],
  ['cerrado', 'Cerrado', 'bg-slate-500'],
];

const ticketPriorities = [
  ['alta', 'Alta', 'bg-red-500'],
  ['media', 'Media', 'bg-amber-500'],
  ['baja', 'Baja', 'bg-emerald-500'],
];

function DistributionChart({ title, items }) {
  const total = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-slate-800">{title}</h3>

      <p className="mt-1 text-xs text-slate-500">
        Cantidad y porcentaje del total mostrado.
      </p>

      {total === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Sin registros en este periodo.
        </p>
      ) : (
        <ul className="mt-5 max-h-80 space-y-4 overflow-y-auto">
          {items.map(item => {
            const percentage = (item.total / total) * 100;

            return (
              <li key={item.id}>
                <div className="mb-1.5 flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words text-slate-600">
                    {item.label}
                  </span>

                  <span className="shrink-0 font-semibold text-slate-800">
                    {item.total.toLocaleString('es-MX')}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {percentage.toFixed(1)}%
                    </span>
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                >
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function groupedItems(counts, definitions) {
  const known = definitions.map(([id, label, color]) => ({
    id,
    label,
    color,
    total: Number(counts[id] ?? 0),
  }));

  // Incluye valores antiguos o no reconocidos para no ocultar registros.
  const extra = Object.entries(counts)
    .filter(([id]) => !definitions.some(([knownId]) => knownId === id))
    .map(([id, total]) => ({
      id,
      label: `Otro: ${id}`,
      color: 'bg-slate-400',
      total: Number(total),
    }));

  return [...known, ...extra];
}

export default function DashboardMetrics({
  endpoint,
  global = false,
}) {
  const [range, setRange] = useState('all');
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

    useEffect(() => {
    const controller = new AbortController();

    async function loadMetrics() {
      setLoading(true);
      setError('');
      setMetrics(null);

      try {
        const { data } = await api.get(endpoint, {
          params: { range },
          signal: controller.signal,
          timeout: 30000,
        });

        if (controller.signal.aborted) return;

        if (!data.data?.equipos || !data.data?.tickets) {
          throw new Error('Respuesta de métricas incompleta.');
        }

        setMetrics(data.data);

        // Confirma acciones del usuario, sin notificar la carga inicial.
        if (revision > 0) {
          toast.success('Métricas actualizadas.', {
            id: 'dashboard-metrics',
          });
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        let message = 'No se pudieron cargar las métricas. Intenta nuevamente.';

        if (err.response?.status === 403) {
          message = 'Tu cuenta no tiene permiso para consultar estas métricas.';
        } else if (err.code === 'ECONNABORTED') {
          message = 'La consulta tardó demasiado. Intenta nuevamente.';
        } else if (!err.response && err.request) {
          message = 'No se pudo conectar con el servidor. Revisa tu conexión.';
        }

        setError(message);

        toast.error(message, {
          id: 'dashboard-metrics',
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMetrics();

    return () => controller.abort();
  }, [endpoint, range, revision]);

    function reloadMetrics(nextRange = range) {
    if (loading) return;

    setLoading(true);
    setError('');
    setMetrics(null);
    setRange(nextRange);
    setRevision(value => value + 1);
  }

  const controls = (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            {global ? 'Métricas globales' : 'Métricas de la organización'}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {range === 'all'
              ? 'Todos los registros, con su estado actual.'
              : range === 'week'
                ? 'Registros creados desde el lunes de esta semana, con su estado actual.'
                : 'Registros creados desde el inicio del mes, con su estado actual.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Periodo de las métricas"
            className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1"
          >
            {[
              ['week', 'Semana actual'],
              ['month', 'Mes actual'],
              ['all', 'Todo'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={range === value}
                disabled={loading}
                onClick={() => {
                  if (value !== range) reloadMetrics(value);
                }}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${
                  range === value
                    ? 'bg-sysbase-orange text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => reloadMetrics()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw
              aria-hidden="true"
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            />
            {loading ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        El periodo aplica a las métricas de equipos y tickets de esta sección.
      </p>
    </div>
  );


    if (loading) {
    return (
      <section className="mb-8 space-y-5" aria-busy="true">
        {controls}

        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500"
        >
          <RefreshCw
            aria-hidden="true"
            className="h-4 w-4 animate-spin"
          />
          Consultando métricas...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mb-8 space-y-5">
        {controls}

        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={() => reloadMetrics()}
            className="rounded-lg bg-red-100 px-3 py-2 font-semibold"
          >
            Reintentar métricas
          </button>
        </div>
      </section>
    );
  }

  if (!metrics) return null;

  const { equipos, tickets } = metrics;

  const categories = (equipos.por_categoria ?? []).map(item => ({
    id: item.id ?? 'sin_categoria',
    label: item.nombre,
    total: Number(item.total),
    color: 'bg-orange-500',
  }));

  const locations = (equipos.por_ubicacion ?? []).map(item => ({
    id: item.id ?? 'sin_ubicacion',
    label: item.nombre,
    total: Number(item.total),
    color: 'bg-blue-500',
  }));

  const states = groupedItems(tickets.por_estado ?? {}, ticketStates);
  const priorities = groupedItems(
    tickets.por_prioridad ?? {},
    ticketPriorities
  );

  const scopeLabel = global
    ? 'en todas las organizaciones'
    : 'en tu organización';

  return (
    <section className="mb-8 space-y-5" aria-label="Métricas de equipos y tickets">
        {controls}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total de equipos"
          value={equipos.total}
          caption={scopeLabel}
          Icon={Package}
          accent="orange"
        />

        <StatCard
          label="Disponibles"
          value={equipos.disponibles}
          caption="activos y sin responsable asignado"
          Icon={CheckCircle2}
          accent="emerald"
        />

        <StatCard
          label="Tickets abiertos"
          value={tickets.por_estado?.abierto ?? 0}
          caption={scopeLabel}
          Icon={ClipboardList}
          accent="blue"
        />

        <StatCard
          label="En mantenimiento"
          value={equipos.por_estado?.mantenimiento ?? 0}
          caption="equipos con estado mantenimiento"
          Icon={Wrench}
        />
      </div>

      <p className="text-sm text-slate-500">
        Equipos dados de baja: {equipos.por_estado?.baja ?? 0}
        {' · '}
        Total de tickets: {tickets.total}
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DistributionChart title="Equipos por categoría" items={categories} />
        <DistributionChart title="Equipos por ubicación" items={locations} />
        <DistributionChart title="Tickets por estado" items={states} />
        <DistributionChart title="Tickets por prioridad" items={priorities} />
      </div>
    </section>
  );
}