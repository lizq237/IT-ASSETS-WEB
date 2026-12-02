import api from './api';

export async function getTickets(signal) {
  const { data } = await api.get('/tickets', { signal });
  return data;
}

export async function getEvidence(id, signal) {
  const { data } = await api.get(`/tickets/${encodeURIComponent(id)}/evidence`, {
    responseType: 'blob', signal,
  });
  return data;
}

export async function addComment(id, payload) {
  const { data } = await api.post(`/tickets/${encodeURIComponent(id)}/comments`, payload);
  return data;
}

export async function getEmployeeAssets(signal) {
    const { data } = await api.get('/employee/assets', { signal });
    return data;
}

export async function getEmployeeTickets(signal) {
    const { data } = await api.get('/employee/tickets', { signal });
    return data;
}

export async function createTicket(formData) {
    const { data } = await api.post('/employee/tickets', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return data;
}

export async function updateTicketStatus(id, status) {
  const { data } = await api.patch(
    `/tickets/${encodeURIComponent(id)}/status`,
    { status }
  );

  return data;
}

export async function assignTicket(ticketId, technicianId) {
  const { data } = await api.patch(
    `/tickets/${encodeURIComponent(ticketId)}/assign`,
    { technician_id: technicianId }
  );

  return data;
}