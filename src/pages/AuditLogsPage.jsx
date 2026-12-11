import { Eye, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import CustomSelect from '../components/CustomSelect';
import DashboardLayout from '../components/layout/DashboardLayout';
import api from '../services/api';
import { ADMIN_MENU } from './AdminTIDashboard';

const actionLabels = {
    created: 'Creación',
    updated: 'Edición',
    deleted: 'Eliminación',
    assigned: 'Asignación',
    status_changed: 'Cambio de Estado',
};

const entityLabels = {
    Asset: 'Equipo',
    Ticket: 'Ticket',
    User: 'Usuario',
};

//traducimos ls campos de la base de datos
const fieldLabels = {
    id: 'ID',
    organization_id: 'Organización',
    category_id: 'Categoría',
    brand_id: 'Marca',
    location_id: 'Ubicación',
    assigned_user_id: 'Usuario Asignado',
    assigned_technician_id: 'Técnico Asignado',
    user_id: 'Usuario',
    asset_id: 'Equipo',
    code: 'Código',
    serial_number: 'Número de Serie',
    model: 'Modelo',
    status: 'Estado',
    purchase_date: 'Fecha de Registro',
    title: 'Título',
    description: 'Descripción',
    priority: 'Prioridad',
    name: 'Nombre',
    email: 'Correo',
    role: 'Rol',
};

export default function AuditLogsPage(){
    const[logs, setLogs] = useState([]);
    const[loading, setLoading] = useState(true);
    const[page, setPage] = useState(1);
    const[totalPages, setTotalPages] = useState(1);
    
    const[entityType, setEntityType] = useState('');
    const[action, setAction] = useState('');
    const[selectedLog, setSelectedLog] = useState(null);

    const fetchLogs = async () => {
        setLoading(true);
        try{
            const params = new URLSearchParams({ page });
            if(entityType) params.append('entity_type', entityType);
            if(action) params.append('action', action);

            const{ data } = await api.get(`/audit-logs?${params.toString()}`);
            setLogs(data.data);
            setTotalPages(data.last_page);
        }catch(error){
            console.error('Error cargando bitácora', error);
        }finally{
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [page, entityType, action]);

    const getActionBadge = (act) => {
        const styles = {
            created: 'bg-emerald-100 text-emerald-800',
            updated: 'bg-blue-100 text-blue-800',
            deleted: 'bg-red-100 text-red-800',
            assigned: 'bg-orange-100 text-orange-800',
            status_changed: 'bg-purple-100 text-purple-800',
        };
        return styles[act] || 'bg-slate-100 text-slate-800';
    };

    const formatDate = (iso) => new Date(iso).toLocaleString('es-MX');

    //función para traducir y renderizar los valores
    const renderValues = (values, isOld) => {
        if(!values) return <span className="text-slate-400 italic">Sin datos</span>;
        
        const cleanValues = { ...values };
        //Ocultamos campos técnicos (no aportan valor al usuario)
        delete cleanValues.updated_at;
        delete cleanValues.created_at;
        delete cleanValues.deleted_at;
        delete cleanValues.organization_id;

        // Filtrar valores nulos o vacíos
        const keys = Object.keys(cleanValues).filter(key => {
            const val = cleanValues[key];
            return val !== null && val !== undefined && val !== '';
        });

        if(keys.length === 0) return <span className="text-slate-400 italic">Sin información relevante</span>;

        return (
            <ul className="space-y-3 text-sm">
                {keys.map(key => {
                    //Buscamos latraducción, si no existe, capitalliza el nombre original
                    const label = fieldLabels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    const val = cleanValues[key];

                    return (
                        <li key={key} className="flex flex-col">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-0.5">{label}</span>
                            <span className={`font-mono text-sm ${isOld ? 'text-red-700' : 'text-emerald-700'}`}>{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
                        </li>
                    );
                })}
            </ul>
        );
    };

    return(
        <DashboardLayout items={ADMIN_MENU} brandLabel="Administrador de TI" breadcrumb="Seguridad" pageTitle="Bitácora de Auditoría">
            <div className="mb-6 flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex gap-3 w-full md:w-auto">
                    <div className="w-full md:w-48">
                        <CustomSelect options={[{ value: '', label: 'Todas las entidades' },{ value: 'Asset', label: 'Equipos' }, { value: 'Ticket', label: 'Tickets' }, { value: 'User', label: 'Usuarios' }, ]} value={entityType} onChange={setEntityType} placeholder="Entidad"/>
                    </div>
                    <div className="w-full md:w-48">
                        <CustomSelect options={[{ value: '', label: 'Todas las acciones' }, { value: 'created', label: 'Creación' }, { value: 'updated', label: 'Edición' }, { value: 'assigned', label: 'Asignación' }, { value: 'status_changed', label: 'Cambio de Estado' }, { value: 'deleted', label: 'Eliminación' },]} value={action} onChange={setAction} placeholder="Acción"/>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-6 py-4">Fecha / Hora</th>
                                <th className="px-6 py-4">Usuario</th>
                                <th className="px-6 py-4">Acción</th>
                                <th className="px-6 py-4">Entidad</th>
                                <th className="px-6 py-4 text-right">Detalle</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading && <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">Cargando registros...</td></tr>}
                            {!loading && logs.length === 0 && (<tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">No hay registros de auditoría.</td></tr>)}
                            {!loading && logs.map((log) => (
                                <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">{formatDate(log.created_at)}</td>
                                    <td className="px-6 py-4 font-medium text-slate-800">{log.user_name}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getActionBadge(log.action)}`}>{actionLabels[log.action] || log.action}</span>
                                    </td>
                                    <td className="px-6 py-4 font-medium">
                                        {entityLabels[log.entity_type] || log.entity_type} <span className="text-slate-400 text-xs">#{String(log.entity_id).slice(-4)}</span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button onClick={() => setSelectedLog(log)} className="inline-flex items-center gap-1 text-sysbase-orange hover:text-orange-700 font-medium transition-colors">
                                            <Eye className="w-4 h-4"/> Ver detalle
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {!loading && totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                        <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm disabled:opacity-50 hover:bg-slate-50 transition-colors">Anterior</button>
                        <span className="text-sm text-slate-500">Página {page} de {totalPages}</span>
                        <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm disabled:opacity-50 hover:bg-slate-50 transition-colors">Siguiente</button>
                    </div>
                )}
            </div>

            {/*Modal de Detalles*/}
            {selectedLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedLog(null)}>
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-slate-100 p-5 bg-slate-50">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800">Detalle del movimiento</h3>
                                <p className="text-sm text-slate-500">
                                    {actionLabels[selectedLog.action] || selectedLog.action} en {entityLabels[selectedLog.entity_type] || selectedLog.entity_type}
                                </p>
                            </div>
                            <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-700 bg-white p-2 rounded-lg border border-slate-200 shadow-sm"><X className="w-5 h-5"/></button>
                        </div>
                        
                        <div className="p-6">
                            <div className="mb-6 flex gap-6 text-sm bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div>
                                    <span className="text-slate-500 block text-xs uppercase font-semibold mb-1">Usuario</span>
                                    <span className="font-medium text-slate-800">{selectedLog.user_name}</span>
                                </div>
                                <div>
                                    <span className="text-slate-500 block text-xs uppercase font-semibold mb-1">Fecha</span>
                                    <span className="text-slate-800">{formatDate(selectedLog.created_at)}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-red-50/50 border border-red-100 rounded-xl p-5">
                                    <h4 className="text-xs font-bold text-red-800 mb-4 uppercase tracking-wider flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-red-500"></span> Valores anteriores
                                    </h4>
                                    {renderValues(selectedLog.old_values, true)}
                                </div>
                                <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-5">
                                    <h4 className="text-xs font-bold text-emerald-800 mb-4 uppercase tracking-wider flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Valores nuevos
                                    </h4>
                                    {renderValues(selectedLog.new_values, false)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}