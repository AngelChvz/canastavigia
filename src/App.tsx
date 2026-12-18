import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProgressContext, useProgress } from './lib/chapters';
import { HomePage } from './pages/Home';
import { ContextPage } from './pages/Context';
import { DataPage } from './pages/Data';
import { MethodologyPage } from './pages/Methodology';
import { ClusteringPage } from './pages/Clustering';
import { SensitivityPage } from './pages/Sensitivity';
import { ConclusionsPage } from './pages/Conclusions';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  const progress = useProgress();
  return (
    <ProgressContext.Provider value={progress}>
      <ScrollToTop />
      <Layout progress={progress}>
        <Routes>
          <Route path="/" element={<Navigate to="/inicio" replace />} />
          <Route path="/inicio" element={<HomePage />} />
          <Route path="/contexto" element={<ContextPage />} />
          <Route path="/datos" element={<DataPage />} />
          <Route path="/metodologia" element={<MethodologyPage />} />
          <Route path="/clustering" element={<ClusteringPage />} />
          <Route path="/sensibilidad" element={<SensitivityPage />} />
          <Route path="/conclusiones" element={<ConclusionsPage />} />
          <Route path="*" element={<Navigate to="/inicio" replace />} />
        </Routes>
      </Layout>
    </ProgressContext.Provider>
  );
}
