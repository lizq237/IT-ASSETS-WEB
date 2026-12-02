import { CheckCircle2, Clock, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { addComment } from '../services/tickets';

const dateLabel = (value) =>
    value && !Number.isNaN(new Date(value).getTime())
        ? new Date(value).toLocaleString('es-MX')
        : '—';

    export default function TicketCommentsThread({
    ticket,
    onSaved,
    canEditStatus,
    mutationPendingRef,
    }){
        const [message, setMessage] = useState('');
        const [resolution, setResolution] = useState(false);
        const [resolve, setResolve] = useState(false);
        const [busy, setBusy] = useState(false);
        const [error, setError] = useState('');

    async function submit(event){
        event.preventDefault();
        if (mutationPendingRef.current || !message.trim()) return;

        mutationPendingRef.current = true;
        setBusy(true);
        setError('');

        try{
            await addComment(ticket.id, {
                message: message.trim(),
                is_resolution: ticket.status !== 'cerrado' && resolution,
                resolve:
                ticket.status !== 'cerrado' && canEditStatus && resolution && resolve,
        });
        mutationPendingRef.current = false;
        setMessage('');
        setResolution(false);
        setResolve(false);
        onSaved();
        }catch (err){
            setError(
                err.response?.data?.message || 'No se pudo guardar el comentario.',
        );
        }finally{
            mutationPendingRef.current = false;
            setBusy(false);
        }
    }

    return(
        <div className="space-y-6">
            {/*Nota de resolicion*/}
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

            {/* Historial de conversación */}
            <div>
                <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-400" /> Historial de conversación
                </h3>
                <div className="space-y-4">
                    {(ticket.comments || []).map((comment, index) => {
                        const isTech =
                        comment.role === 'tecnico' || comment.role === 'admin_ti';
                        return (
                            <div key={index} className={`flex flex-col ${isTech ? 'items-end' : 'items-start'}`}>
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
                                <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm ${ isTech ? 'bg-sysbase-dark text-white rounded-tr-sm' : 'bg-slate-100 text-slate-800 rounded-tl-sm'}`}>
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

            {/*formulario de respuesta*/}
            <div className="border-t border-slate-100 pt-4">
                <form onSubmit={submit} className="space-y-3">
                    <div className="flex items-center justify-between">
                        <label className="text-sm font-semibold text-slate-800" htmlFor="ticket-comment">
                            Añadir respuesta
                        </label>
                        {ticket.status !== 'cerrado' && (
                            <div className="flex gap-4">
                                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                    <input type="checkbox" checked={resolution} onChange={(e) => {setResolution(e.target.checked); if (!e.target.checked) setResolve(false);}} className="rounded text-sysbase-orange focus:ring-sysbase-orange"/>{' '}
                                        Nota de resolución
                                </label>
                                {resolution && canEditStatus && (
                                    <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                        <input type="checkbox" checked={resolve} onChange={(e) => setResolve(e.target.checked)} className="rounded text-emerald-500 focus:ring-emerald-500"/>{' '}
                                            Marcar como Resuelto
                                    </label>
                                )}
                        </div>
                        )}
                    </div>

                    <div className="flex gap-3 items-end">
                        <textarea id="ticket-comment" required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-sysbase-orange focus:ring-1 focus:ring-sysbase-orange resize-none bg-white" rows={2} placeholder="Escribe tu respuesta aquí..."/>
                            <button disabled={busy || !message.trim()} className="mb-0.5 rounded-lg bg-sysbase-orange px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50 transition-colors whitespace-nowrap">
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
        </div>
    );
}