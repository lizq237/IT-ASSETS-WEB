import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowLeft, Calendar, Hash, Laptop, MapPin, Save, Tag as TagIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import DashboardLayout from '../components/layout/DashboardLayout';
import api from '../services/api';
import { actualizarEquipo, obtenerEquipo, registrarEquipo } from '../services/inventory';
import { ADMIN_MENU } from './AdminTIDashboard';

// Registrar español para el calendario
registerLocale('es', es);

export default function NewInventoryItemPage() {
  const { id } = useParams();
  return <InventoryForm key={id ?? 'nuevo'} id={id} />;
}

function InventoryForm({ id }) {
  const navigate = useNavigate();
  const editando = id !== undefined;
  const [categorias, setCategorias] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [intento, setIntento] = useState(0);
  const [form, setForm] = useState({
    category_id: '',
    code: '',
    serial_number: '',
    brand_id: '',
    model: '',
    location_id: '',
    purchase_date: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function cargar() {
      try {
        const [cat, brand, loc, equipo] = await Promise.all([
          api.get('/categories', { signal }),
          api.get('/brands', { signal }),
          api.get('/locations', { signal }),
          editando ? obtenerEquipo(id, signal) : null,
        ]);
        if (signal.aborted) return;
        setCategorias(Array.isArray(cat.data) ? cat.data : cat.data.data);
        setMarcas(Array.isArray(brand.data) ? brand.data : brand.data.data);
        setUbicaciones(Array.isArray(loc.data) ? loc.data : loc.data.data);
        if (editando) {
          setForm({
            category_id: equipo.category_id,
            code: equipo.code,
            serial_number: equipo.serial_number ?? '',
            brand_id: equipo.brand_id ?? '',
            model: equipo.model ?? '',
            location_id: equipo.location_id ?? '',
            purchase_date: equipo.purchase_date ? parseISO(equipo.purchase_date.slice(0, 10)) : null,
          });
        }
      } catch (error) {
        if (signal.aborted) return;
        setErrorCarga([403, 404].includes(error.response?.status)
          ? 'El equipo no está disponible o no tienes permiso para consultarlo.'
          : 'No se pudo cargar el formulario. Comprueba tu conexión.');
      } finally {
        if (!signal.aborted) setCargando(false);
      }
    }

    cargar();
    return () => controller.abort();
  }, [editando, id, intento]);

  function reintentar() {
    setErrorCarga('');
    setCargando(true);
    setIntento(n => n + 1);
  }

  function handleCustomChange(name, value) {
    setForm(prev => ({ ...prev, [name]: value }));
    setErrores(prev => ({ ...prev, [name]: null }));
  }

  function handleChange(event) {
    handleCustomChange(event.target.name, event.target.value);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (guardando || cargando || errorCarga) return;
    if (!form.category_id) {
      setErrores({ category_id: ['Selecciona una categoría.'] });
      return;
    }

    setGuardando(true);
    setErrores({});
    const payload = {
      ...form,
      brand_id: form.brand_id || null,
      location_id: form.location_id || null,
      serial_number: form.serial_number.trim() || null,
      purchase_date: form.purchase_date ? format(form.purchase_date, 'yyyy-MM-dd') : null,
    };
    try {
      if (editando) {
        const result = await actualizarEquipo(id, payload);
        toast.success(result.message || 'Equipo actualizado correctamente.');
      } else {
        await registrarEquipo({ ...payload, status: 'activo' });
        toast.success('Equipo registrado exitosamente.');
      }
      navigate('/admin/inventario', { replace: true });
    } catch (error) {
      const { status, data } = error.response ?? {};
      if (status === 422) {
        setErrores(data.errors ?? {});
        toast.error('Revisa los campos marcados.');
      } else if (status === 403 || status === 404) {
        toast.error('El equipo ya no está disponible o no tienes permiso para guardar.');
      } else {
        toast.error('No se pudo guardar el equipo. Vuelve a intentarlo.');
      }
    } finally {
      setGuardando(false);
    }
  }

  const inputBase = "w-full bg-white border border-slate-300 text-slate-700 text-sm rounded-lg focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500 block pl-10 p-2.5 outline-none transition-all";
  const labelBase = "text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-2";
  const iconBase = "absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400";

  // Opciones para los selects
  const opcionesCategoria = categorias.map(c => ({ value: c.id, label: c.name }));
  const opcionesMarca = [
    { value: '', label: 'Sin marca' },
    ...marcas.map(m => ({ value: m.id, label: m.name })),
  ];
  const opcionesUbicacion = [
    { value: '', label: 'Sin ubicación' },
    ...ubicaciones.map(u => ({ value: u.id, label: u.name })),
  ];

  return(
    <DashboardLayout items={ADMIN_MENU} brandLabel="Administrador de TI" breadcrumb="Gestión de inventario" pageTitle={editando ? 'Editar equipo' : 'Registrar equipo'}>
      
      <div className="max-w-4xl mx-auto">
        <button disabled={guardando} onClick={() => navigate('/admin/inventario')} className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-orange-500 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4"/> Volver al inventario
        </button>

        {cargando ? (
          <p role="status" className="text-sm text-slate-500">Cargando formulario...</p>
        ) : errorCarga ? (
          <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-800">
            <p>{errorCarga}</p>
            <button type="button" onClick={reintentar} className="mt-3 font-semibold underline">Reintentar</button>
          </div>
        ) : (
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="bg-slate-50/50 border-b border-slate-100 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Laptop className="w-6 h-6 text-orange-500"/>
              Información del equipo
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              {editando ? 'El estado y el responsable se cambian desde Inventario.' : 'Ingresa los detalles del nuevo activo.'}{' '}
              Los campos con <span className="text-red-500 font-bold">*</span> son obligatorios.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8">
            <fieldset disabled={guardando} className="grid min-w-0 grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              {/*Categoría*/}
              <div>
                <label className={labelBase}><TagIcon className="w-4 h-4 text-slate-400"/> Categoría <span className="text-red-500">*</span></label>
                <CustomSelect options={opcionesCategoria} value={form.category_id} onChange={(val) => handleCustomChange('category_id', val)} placeholder="Selecciona una categoría" Icon={TagIcon}
                />
                {errores.category_id && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.category_id[0]}</p>}
              </div>

              {/*Código del equipo*/}
              <div>
                <label className={labelBase}><Hash className="w-4 h-4 text-slate-400"/> Código del equipo <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className={iconBase}><Hash className="w-4 h-4"/></div>
                  <input type="text" name="code" aria-label="Código del equipo" maxLength={255} value={form.code} onChange={handleChange} className={inputBase} placeholder="Ej. LAP-001" required />
                </div>
                {errores.code && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.code[0]}</p>}
              </div>

              {/*Número de serie*/}
              <div>
                <label className={labelBase}>Número de serie</label>
                <div className="relative">
                  <div className={iconBase}><Hash className="w-4 h-4"/></div>
                  <input type="text" name="serial_number" aria-label="Número de serie" maxLength={255} value={form.serial_number} onChange={handleChange} className={inputBase} placeholder="Ej. 45G-XXXX" />
                </div>
                {errores.serial_number && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.serial_number[0]}</p>}
              </div>

              {/*Marca (Actualizado)*/}
              <div>
                <label className={labelBase}><TagIcon className="w-4 h-4 text-slate-400" /> Marca</label>
                <CustomSelect options={opcionesMarca} value={form.brand_id} onChange={(val) => handleCustomChange('brand_id', val)} placeholder="Selecciona una marca" Icon={TagIcon} />
                {errores.brand_id && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.brand_id[0]}</p>}
              </div>

              {/*Modelo*/}
              <div>
                <label className={labelBase}><Laptop className="w-4 h-4 text-slate-400"/> Modelo <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className={iconBase}><Laptop className="w-4 h-4"/></div>
                  <input type="text" name="model" aria-label="Modelo" maxLength={255} value={form.model} onChange={handleChange} className={inputBase} placeholder="Ej. EliteBook 840" required />
                </div>
                {errores.model && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.model[0]}</p>}
              </div>

              {/*Ubicación (Actualizado)*/}
              <div>
                <label className={labelBase}><MapPin className="w-4 h-4 text-slate-400"/> Ubicación / Aula</label>
                <CustomSelect options={opcionesUbicacion} value={form.location_id} onChange={(val) => handleCustomChange('location_id', val)} placeholder="Selecciona una ubicación" Icon={MapPin} />
                {errores.location_id && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.location_id[0]}</p>}
              </div>

              {/*Fecha*/}
              <div>
                <label id="fecha-compra" className={labelBase}><Calendar className="w-4 h-4 text-slate-400"/> Fecha de compra</label>
                <div className="relative custom-datepicker">
                  <div className={iconBase}><Calendar className="w-4 h-4"/></div>
                  <DatePicker ariaLabelledBy="fecha-compra" selected={form.purchase_date} onChange={(date) => handleCustomChange('purchase_date', date)} locale="es" dateFormat="dd/MM/yyyy" className={inputBase} placeholderText="dd/mm/aaaa" showPopperArrow={false} isClearable/>
                </div>
                {errores.purchase_date && <p className="text-xs font-medium text-red-500 mt-1.5">{errores.purchase_date[0]}</p>}
              </div>

            </fieldset>

            <div className="flex flex-wrap justify-end gap-3 mt-10 pt-6 border-t border-slate-100">
              <button type="button" disabled={guardando} onClick={() => navigate('/admin/inventario')} className="px-5 py-2.5 rounded-lg text-sm font-semibold text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={guardando} className="flex items-center gap-2 bg-orange-500 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-orange-600 transition-colors disabled:opacity-60 shadow-md shadow-orange-500/20">
                <Save className="w-4 h-4"/>
                {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Guardar equipo'}
              </button>
            </div>
          </form>
        </div>
        )}
      </div>
    </DashboardLayout>
  );
}