import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import AssetTimeline from './AssetTimeline';

export default function AssetDetailsModal({ asset, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  const fields = [
    ['Código', asset.code], ['Número de serie', asset.serial_number],
    ['Marca', asset.brand?.name], ['Modelo', asset.model],
    ['Categoría', asset.category?.name], ['Ubicación / aula', asset.location?.name],
    ['Fecha de compra', asset.purchase_date?.slice(0, 10)?.split('-').reverse().join('/')],
    ['Responsable actual', asset.assigned_user?.name || 'Sin asignar'],
    ['Estado', asset.status === 'baja' ? 'Dado de baja' : asset.status === 'mantenimiento' ? 'Mantenimiento' : 'Activo'],
  ];

  return (
    <dialog ref={dialog} aria-labelledby="asset-details-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-slate-800 shadow-xl backdrop:bg-black/50">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-sysbase-orange">Gestión de activos</p><h2 id="asset-details-title" className="text-xl font-bold">Ficha técnica del equipo</h2></div>
        <button type="button" autoFocus onClick={onClose} aria-label="Cerrar ficha" className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"><X className="h-5 w-5" /></button>
      </div>
      <div className="space-y-6 p-6">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value || 'No registrado'}</dd></div>)}
        </dl>
        <div className="border-t border-slate-200 pt-5"><AssetTimeline key={asset.id} assetId={asset.id} /></div>
      </div>
    </dialog>
  );
}
