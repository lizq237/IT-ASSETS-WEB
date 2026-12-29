import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import AdminCategorias from './pages/AdminCategorias';
import AdminTIDashboard, { ADMIN_MENU } from './pages/AdminTIDashboard';
import AdminUsuarios from './pages/AdminUsuarios';
import AuditLogsPage from './pages/AuditLogsPage';
import ComingSoon from './pages/ComingSoon';
import EmployeeTicketsPage from './pages/EmployeeTicketsPage';
import InventoryPage from './pages/InventoryPage';
import LoginPage from './pages/LoginPage';
import NewInventoryItemPage from './pages/NewInventoryItemPage';
import ReportsPage from './pages/ReportsPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import TicketsKanbanPage from './pages/TicketsKanbanPage';

const ADMIN_PLACEHOLDERS = [
  { path: 'asignaciones',  title: 'Asignaciones',    roles: ['admin_ti', 'tecnico'] },
  { path: 'mantenimiento', title: 'Mantenimiento',   roles: ['admin_ti', 'tecnico'] },
  { path: 'ajustes',       title: 'Configuración',   roles: ['admin_ti'] },
];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/super-admin"
            element={
              <ProtectedRoute roles={['super_admin']}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Panel del admin_ti */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin_ti', 'tecnico', 'responsable']}>
                <AdminTIDashboard />
              </ProtectedRoute>
            }
          />

          {ADMIN_PLACEHOLDERS.map(({ path, title, roles }) => (
            <Route
              key={path}
              path={`/admin/${path}`}
              element={
                <ProtectedRoute roles={roles}>
                  <ComingSoon
                    items={ADMIN_MENU}
                    brandLabel="Administrador de TI"
                    title={title}
                  />
                </ProtectedRoute>
              }
            />
          ))}

          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute roles={['admin_ti']}>
                <AdminUsuarios />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/categorias"
            element={
              <ProtectedRoute roles={['admin_ti', 'tecnico', 'responsable']}>
                <AdminCategorias />
              </ProtectedRoute>
            }
          />

            <Route
                path="/admin/inventario"
                element={
                  <ProtectedRoute roles={['admin_ti', 'tecnico', 'responsable']}>
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />

          <Route
            path="/admin/inventario/nuevo"
            element={
              <ProtectedRoute roles={['admin_ti']}>
                <NewInventoryItemPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/inventario/:id/editar"
            element={
              <ProtectedRoute roles={['admin_ti']}>
                <NewInventoryItemPage />
              </ProtectedRoute>
            }
          />

          <Route path="/admin/tickets" element={
            <ProtectedRoute roles={['admin_ti', 'tecnico']}>
              <TicketsKanbanPage />
            </ProtectedRoute>
          } />

	  <Route path="/admin/mis-tickets" element={
    		<ProtectedRoute roles={['responsable']}>
      		<EmployeeTicketsPage />
    		</ProtectedRoute>
	      } />

          <Route path="*" element={<Navigate to="/login" replace />} />

          <Route path="/admin/auditoria" element={<ProtectedRoute roles={['admin_ti']}><AuditLogsPage/></ProtectedRoute>}/>

          <Route path="/admin/reportes"element={<ProtectedRoute roles={['admin_ti']}><ReportsPage/></ProtectedRoute>}/>

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}