import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import RegressionPage from './pages/RegressionPage';
import EDAPage from './pages/EDAPage';
import ClassificationPage from './pages/ClassificationPage';
import TimeSeriesPage from './pages/TimeSeriesPage';
import CleaningPage from './pages/CleaningPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ComingSoonPage } from './pages/ComingSoonPage';
import './styles/global.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/regression" element={<RegressionPage />} />
          <Route path="/eda" element={<EDAPage />} />
          <Route path="/classification" element={<ClassificationPage />} />
          <Route path="/timeseries" element={<TimeSeriesPage />} />
          <Route path="/cleaning" element={<CleaningPage />} />
          <Route path="/benchmark" element={
            <ComingSoonPage title="Benchmark" icon="📊" description="Comparación de rendimiento entre modelos. En desarrollo." />
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
