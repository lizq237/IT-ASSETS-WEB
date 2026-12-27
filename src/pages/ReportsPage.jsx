import { BarChart3, Calendar, ClipboardList, Download, FileSpreadsheet, FileText, MapPin, Package, Wrench, X, } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/layout/DashboardLayout';
import api from '../services/api';
import { ADMIN_MENU } from './AdminTIDashboard';

const REPORT_TYPES = [{
    key: 'inventario',
    title: 'Inventario General',
    description: 'Listado completo de equipos registrados en la organización.',
    icon: Package,
    accent: 'bg-orange-50 text-sysbase-orange border-orange-100',
    csvTipo: 'inventario',
    pdfTipo: 'inventario',
},{
    key: 'ubicacion',
    title: 'Equipos por Ubicación / Responsable',
    description: 'Consulta los equipos asignados y su ubicación actual.',
    icon: MapPin,
    accent: 'bg-blue-50 text-blue-600 border-blue-100',
    csvTipo: 'inventario',
    pdfTipo: 'asignados',
},{
    key: 'incidencias',
    title: 'Incidencias',
    description: 'Historial de tickets de soporte por estado y fecha.',
    icon: ClipboardList,
    accent: 'bg-purple-50 text-purple-600 border-purple-100',
    csvTipo: 'incidencias',
    pdfTipo: 'incidencias',
},{
    key: 'mantenimiento',
    title: 'Mantenimiento',
    description: 'Equipos que se encuentran fuera de servicio o en revisión.',
    icon: Wrench,
    accent: 'bg-amber-50 text-amber-600 border-amber-100',
    csvTipo: 'inventario',
    pdfTipo: 'mantenimiento',
},];

const initialFilters = {
    status: '',
    category_id: '',
    location_id: '',
    desde: '',
    hasta: '',
};

export default function ReportsPage(){
    const [reporteActivo, setReporteActivo] = useState(null);
    const [filtros, setFiltros] = useState(initialFilters);
    const [categorias, setCategorias] = useState([]);
    const [ubicaciones, setUbicaciones] = useState([]);
    const [descargando, setDescargando] = useState(null);

    useEffect(() => {
        api.get('/categories').then(({ data }) => {
            const list = Array.isArray(data) ? data : data?.data || [];
            setCategorias(list);
        }).catch(() => {});

        api.get('/locations').then(({ data }) => {
            const list = Array.isArray(data) ? data : data?.data || [];
            setUbicaciones(list);
        }).catch(() => {});
    }, []);

    function abrirModal(reporte){
        setFiltros(initialFilters);
        setReporteActivo(reporte);
    }

    function cerrarModal(){
        if(descargando) return;
        setReporteActivo(null);
    }

    function actualizarFiltro(campo, valor){
        setFiltros((prev) => ({ ...prev, [campo]: valor }));
    }

    function extraerNombreArchivo(headers, fallback){
        const disposition = headers?.['content-disposition'] || headers?.['Content-Disposition'];
        if(!disposition) return fallback;
        const match = disposition.match(/filename="?([^"]+)"?/i);
        return match?.[1] || fallback;
    }

    async function descargar(formato){
        if(!reporteActivo) return;

        setDescargando(formato);
        const toastId = toast.loading(`Generando reporte ${formato.toUpperCase()}...`);

        try{
            const params = {};
            if(formato === 'csv'){
                params.tipo = reporteActivo.csvTipo;
                if(reporteActivo.key === 'mantenimiento'){
                    params.status = 'mantenimiento';
                }else if(filtros.status){
                    params.status = filtros.status;
                }
            }else{
                params.tipo = reporteActivo.pdfTipo;
                if(filtros.status && reporteActivo.key !== 'mantenimiento'){
                    params.status = filtros.status;
                }
            }

            if(filtros.category_id) params.category_id = filtros.category_id;
            if(filtros.location_id) params.location_id = filtros.location_id;
            if(filtros.desde) params.desde = filtros.desde;
            if(filtros.hasta) params.hasta = filtros.hasta;

            const endpoint = formato === 'csv' ? '/reports/export/csv' : '/reports/export/pdf';
            const response = await api.get(endpoint, {params, responseType: 'blob', });
            const blob = new Blob([response.data], {type: formato === 'csv' ? 'text/csv;charset=utf-8;' : 'application/pdf',});

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = extraerNombreArchivo(response.headers, `reporte-${reporteActivo.key}.${formato}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);

            toast.success('Descarga iniciada.', { id: toastId });
            setReporteActivo(null);
        }catch(error){
            console.error(error);
            toast.error('No se pudo generar el reporte.', { id: toastId });
        }finally{
            setDescargando(null);
        }
    }

    const opcionesEstado = useMemo(() => {
        if(reporteActivo?.key === 'incidencias'){
            return [
                {value: '', label: 'Todos los estados'},
                {value: 'abierto', label: 'Abierto'},
                {value: 'en_proceso', label: 'En proceso'},
                {value: 'resuelto', label: 'Resuelto'},
                {value: 'cerrado', label: 'Cerrado'},
            ];
        }

        if(reporteActivo?.key === 'mantenimiento'){
            return [{ value: 'mantenimiento', label: 'En mantenimiento' }];
        }return[
            {value: '', label: 'Todos los estados'},
            {value: 'activo', label: 'Activo'},
            {value: 'mantenimiento', label: 'En mantenimiento'},
            {value: 'baja', label: 'Dado de baja'},
        ];
    }, [reporteActivo]);

    return(
        <DashboardLayout items={ADMIN_MENU} brandLabel="Administrador de TI" breadcrumb="Análisis y exportación" pageTitle="Reportes">
            <div className="mb-6">
                <p className="text-sm text-slate-500">Descarga reportes de tu inventario e incidencias en formato CSV o PDF.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {REPORT_TYPES.map((reporte) => {
                    const Icon = reporte.icon;
                    return(
                        <div key={reporte.key} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className={`w-10 h-10 rounded-lg border flex items-center justify-center ${reporte.accent}`}>
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-semibold text-slate-800 text-lg">{reporte.title}</h3>
                                </div>
                                <p className="text-sm text-slate-500 leading-relaxed">{reporte.description}</p>
                            </div>

                            <div className="mt-6 flex justify-end">
                                <button type="button" onClick={() => abrirModal(reporte)} className="inline-flex items-center gap-2 rounded-lg bg-sysbase-orange px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition-colors shadow-sm">
                                    <Download className="w-4 h-4"/>Configurar y descargar
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {reporteActivo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={cerrarModal}>
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-slate-100 p-5 bg-slate-50">
                            <div className="flex items-center gap-3">
                                <BarChart3 className="w-5 h-5 text-sysbase-orange"/>
                                <div>
                                    <h3 className="font-bold text-slate-800">{reporteActivo.title}</h3>
                                    <p className="text-xs text-slate-500">Configura los filtros antes de exportar</p>
                                </div>
                            </div>
                            <button type="button" onClick={cerrarModal} disabled={!!descargando} className="text-slate-400 hover:text-slate-700 disabled:opacity-50">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                <select value={filtros.status} disabled={reporteActivo.key === 'mantenimiento'} onChange={(e) => actualizarFiltro('status', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-500 disabled:bg-slate-100 disabled:text-slate-500">
                                    {opcionesEstado.map((op) => (
                                        <option key={op.value} value={op.value}>{op.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                                    <select value={filtros.category_id} onChange={(e) => actualizarFiltro('category_id', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-500">
                                        <option value="">Todas</option>
                                        {categorias.map((cat) => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Ubicación</label>
                                    <select value={filtros.location_id} onChange={(e) => actualizarFiltro('location_id', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-500">
                                        <option value="">Todas</option>
                                        {ubicaciones.map((loc) => (
                                            <option key={loc.id} value={loc.id}>{loc.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Desde</label>
                                    <div className="relative">
                                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                                        <input type="date" value={filtros.desde} onChange={(e) => actualizarFiltro('desde', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-500"/>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Hasta</label>
                                    <div className="relative">
                                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                                        <input type="date" value={filtros.hasta} min={filtros.desde || undefined} onChange={(e) => actualizarFiltro('hasta', e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-500"/>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 flex flex-col sm:flex-row justify-end gap-3">
                            <button type="button" disabled={!!descargando} onClick={() => descargar('csv')} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50">
                                <FileSpreadsheet className="w-4 h-4 text-emerald-600"/>
                                {descargando === 'csv' ? 'Generando...' : 'Descargar CSV'}
                            </button>

                            <button type="button" disabled={!!descargando}onClick={() => descargar('pdf')} className="inline-flex items-center justify-center gap-2 rounded-lg bg-sysbase-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-50">
                                <FileText className="w-4 h-4"/>
                                {descargando === 'pdf' ? 'Generando...' : 'Descargar PDF'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}