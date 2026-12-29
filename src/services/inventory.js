
import api from './api';

export async function obtenerEquipos(signal) {
  const response = await api.get('/assets', { signal });
  return response.data;
}

export async function obtenerCategorias() {
  const response = await api.get('/categories');
  return response.data;
}

export async function registrarEquipo(datos) {
  const response = await api.post('/assets', datos);
  return response.data;
}

export async function obtenerHistorialEquipo(id, signal) {
  const { data } = await api.get(`/assets/${encodeURIComponent(id)}/history`, { signal });
  if (!Array.isArray(data?.data)) throw new Error('Respuesta de historial inválida.');
  return data.data;
}

export async function obtenerEquipo(id, signal) {
  const { data } = await api.get(`/assets/${encodeURIComponent(id)}`, { signal });
  if (String(data?.data?.id) !== String(id)) throw new Error('Ficha de equipo inválida.');
  return data.data;
}

export async function actualizarEquipo(id, datos) {
  const { data } = await api.put(`/assets/${encodeURIComponent(id)}`, datos);
  return data;
}
