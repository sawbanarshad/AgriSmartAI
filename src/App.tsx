import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ChatWidget } from './components/chat/ChatWidget.tsx';
import { AgriProvider } from './context/AgriContext.tsx';
import { ChatProvider } from './context/ChatContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { CropDetailPage } from './pages/CropDetailPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ExplorerPage } from './pages/ExplorerPage.tsx';
import { FarmerAssistantPage } from './pages/FarmerAssistantPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ModelInsightsPage } from './pages/ModelInsightsPage.tsx';
import { ProfitabilityPage } from './pages/ProfitabilityPage.tsx';
import { RecommendPage } from './pages/RecommendPage.tsx';
import { ResultsPage } from './pages/ResultsPage.tsx';
import { SeasonalPlannerPage } from './pages/SeasonalPlannerPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { WeatherPage } from './pages/WeatherPage.tsx';

export default function App() {
  return (
    <ThemeProvider>
      <AgriProvider>
        <ChatProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/advisor" element={<FarmerAssistantPage />} />
              <Route path="/recommend" element={<RecommendPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/weather" element={<WeatherPage />} />
              <Route path="/explorer" element={<ExplorerPage />} />
              <Route path="/crops/:cropId" element={<CropDetailPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/profitability" element={<ProfitabilityPage />} />
              <Route path="/seasonal-planner" element={<SeasonalPlannerPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/model" element={<ModelInsightsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ChatWidget />
          </BrowserRouter>
        </ChatProvider>
      </AgriProvider>
    </ThemeProvider>
  );
}
