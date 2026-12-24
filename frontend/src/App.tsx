import { Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireAuth, RequireRole, HomeRedirect } from './routes/guards';
import DashboardLayout from './components/DashboardLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';
import StatusPage from './pages/StatusPage';

export default function App() {
  return <Routes>
    <Route index element={<HomeRedirect/>}/>
    <Route element={<GuestOnly/>}>
      <Route path="/login" element={<LoginPage/>}/>
      <Route path="/register" element={<RegisterPage/>}/>
    </Route>
    <Route element={<RequireAuth/>}>
      <Route element={<DashboardLayout/>}>
        <Route element={<RequireRole role="USER"/>}>
          <Route path="/dashboard" element={<DashboardPage/>}/>
        </Route>
        <Route element={<RequireRole role="ADMIN"/>}>
          <Route path="/admin" element={<AdminPage/>}/>
        </Route>
        <Route path="/profile" element={<ProfilePage/>}/>
      </Route>
    </Route>
    <Route path="/forbidden" element={<StatusPage forbidden/>}/>
    <Route path="*" element={<StatusPage/>}/>
  </Routes>;
}
