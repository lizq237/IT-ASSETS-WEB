
import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import { ADMIN_MENU } from './AdminTIDashboard';
import {
    getEmployeeAssets,
    getEmployeeTickets,
    createTicket
} from '../services/tickets';

const initialForm = {
    asset_id: '',
    title: '',
    description: '',
    priority: 'media'
};

const statusColors = {
    abierto: 'bg-orange-100 text-orange-700',
    en_proceso: 'bg-blue-100 text-blue-700',
    resuelto: 'bg-green-100 text-green-700',
    cerrado: 'bg-slate-200 text-slate-700'
};

const statusLabels = {
    abierto: 'Abierto',
    en_proceso: 'En proceso',
    resuelto: 'Resuelto',
    cerrado: 'Cerrado'
};

export default function EmployeeTicketsPage() {
    const [assets, setAssets] = useState([]);
    const [tickets, setTickets] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        Promise.all([
            getEmployeeAssets(controller.signal),
            getEmployeeTickets(controller.signal)
        ])
            .then(([assetsData, ticketsData]) => {
                setAssets(assetsData);
                setTickets(ticketsData);
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(
                        err.response?.data?.message ||
                        'No se pudo cargar la información.'
                    );
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const formElement = event.currentTarget;

        setError('');
        setSuccess('');

        if (image && image.size > 5 * 1024 * 1024) {
            setError('La fotografía no debe superar los 5 MB.');
            return;
        }

        if (image && !['image/jpeg', 'image/png'].includes(image.type)) {
            setError('Solo se permiten imágenes JPG o PNG.');
            return;
        }

        const data = new FormData();

        Object.entries(form).forEach(([key, value]) => {
            data.append(key, value);
        });

        if (image) {
            data.append('image', image);
        }

        setSaving(true);

        try {
            await createTicket(data);

            setSuccess('Ticket registrado correctamente.');
            setForm(initialForm);
            setImage(null);
            formElement.reset();

            try {
                const updatedTickets = await getEmployeeTickets();
                setTickets(updatedTickets);
            } catch {
                setError('El ticket se guardó, pero no se pudo actualizar el historial. Recarga la página.');
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'No se pudo registrar el ticket.'
            );
        } finally {
            setSaving(false);
        }
    }

    const inputStyle =
        'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-orange-500';

    return (
        <DashboardLayout
            items={ADMIN_MENU}
            brandLabel="Panel del cliente"
            breadcrumb="Soporte técnico"
            pageTitle="Mis tickets"
        >
            <div className="space-y-6">

                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Mis tickets
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Reporta incidencias y consulta el seguimiento
                        de tus equipos asignados.
                    </p>
                </div>

                {error && (
                    <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {success && (
                    <div role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
                        {success}
                    </div>
                )}

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h2 className="mb-5 text-lg font-semibold text-slate-800">
                        Reportar incidencia
                    </h2>

                    {loading ? (
                        <p className="text-sm text-slate-500">
                            Cargando equipos...
                        </p>
                    ) : assets.length === 0 ? (
                        <div className="rounded-lg bg-orange-50 p-4 text-sm text-orange-800">
                            No tienes equipos asignados disponibles.
                            Contacta al administrador de TI.
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Equipo asignado
                                </label>

                                <select
                                    name="asset_id"
                                    value={form.asset_id}
                                    onChange={handleChange}
                                    className={inputStyle}
                                    required
                                >
                                    <option value="">
                                        Selecciona un equipo
                                    </option>

                                    {assets.map(asset => (
                                        <option key={asset.id} value={asset.id}>
                                            {asset.code} - {asset.model}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Título de la incidencia
                                </label>

                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Ej. La computadora no enciende"
                                    maxLength={150}
                                    className={inputStyle}
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Descripción del problema
                                </label>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Describe detalladamente el problema..."
                                    rows={4}
                                    maxLength={2000}
                                    className={inputStyle}
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Prioridad
                                </label>

                                <select
                                    name="priority"
                                    value={form.priority}
                                    onChange={handleChange}
                                    className={inputStyle}
                                >
                                    <option value="baja">Baja</option>
                                    <option value="media">Media</option>
                                    <option value="alta">Alta</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Evidencia fotográfica (opcional)
                                </label>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png"
                                    onChange={event =>
                                        setImage(event.target.files[0] || null)
                                    }
                                    className={inputStyle}
                                />

                                <p className="mt-2 text-xs text-slate-500">
                                    Formatos JPG y PNG. Máximo 5 MB.
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-sysbase-orange px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                            >
                                {saving ? 'Registrando...' : 'Registrar ticket'}
                            </button>

                        </form>
                    )}

                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

                    <h2 className="mb-5 text-lg font-semibold text-slate-800">
                        Historial de mis tickets
                    </h2>

                    {loading ? (
                        <p className="text-sm text-slate-500">
                            Cargando tickets...
                        </p>
                    ) : tickets.length === 0 ? (
                        <p className="py-5 text-center text-sm text-slate-500">
                            Todavía no tienes tickets registrados.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500">
                                    <tr>
                                        <th className="p-3">Título</th>
                                        <th className="p-3">Prioridad</th>
                                        <th className="p-3">Estado</th>
                                        <th className="p-3">Fecha</th>
                                        <th className="p-3">Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {tickets.map(ticket => (
                                        <tr
                                            key={ticket.id || ticket._id}
                                            className="border-b border-slate-100"
                                        >
                                            <td className="p-3 font-medium">
                                                {ticket.title}
                                            </td>

                                            <td className="p-3 capitalize">
                                                {ticket.priority}
                                            </td>

                                            <td className="p-3">
                                                <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[ticket.status] || 'bg-slate-100'}`}>
                                                    {statusLabels[ticket.status] || ticket.status}
                                                </span>
                                            </td>

                                            <td className="p-3">
                                                {ticket.created_at
                                                    ? new Date(ticket.created_at).toLocaleDateString('es-MX')
                                                    : 'Sin fecha'}
                                            </td>

                                            <td className="p-3">
                                                <button
                                                    onClick={() => setSelected(ticket)}
                                                    className="font-medium text-sysbase-orange"
                                                >
                                                    Ver detalles
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                {selected && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="employee-ticket-title"
                            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
                        >
                            <div className="mb-5 flex items-center justify-between gap-4">
                                <h2 id="employee-ticket-title" className="text-xl font-bold">
                                    {selected.title}
                                </h2>

                                <button
                                    onClick={() => setSelected(null)}
                                    className="rounded-lg border px-3 py-1"
                                >
                                    Cerrar
                                </button>
                            </div>

                            <p className="mb-4 text-sm">
                                <strong>Estado: </strong>
                                {statusLabels[selected.status] || selected.status}
                            </p>

                            <h3 className="font-semibold">
                                Descripción
                            </h3>

                            <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm">
                                {selected.description}
                            </p>

                            <h3 className="mt-5 font-semibold">
                                Comentarios y seguimiento
                            </h3>

                            {(selected.comments || []).length === 0 && (
                                <p className="mt-2 text-sm text-slate-500">
                                    Todavía no hay comentarios.
                                </p>
                            )}

                            {(selected.comments || []).map((comment, index) => (
                                <div
                                    key={index}
                                    className="mt-3 rounded-lg border p-3 text-sm"
                                >
                                    <strong>{comment.user_name}</strong>
                                    <p className="mt-1 whitespace-pre-wrap break-words">
                                        {comment.message}
                                    </p>
                                </div>
                            ))}

                            {selected.resolution_notes && (
                                <div className="mt-5 rounded-lg bg-green-50 p-4 text-sm text-green-800">
                                    <strong>Nota de resolución</strong>
                                    <p className="mt-2 whitespace-pre-wrap break-words">
                                        {selected.resolution_notes}
                                    </p>
                                </div>
                            )}
                        </section>
                    </div>
                )}

            </div>
        </DashboardLayout>
    );
}
