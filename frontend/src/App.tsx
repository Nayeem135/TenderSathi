// App decides which page to show for each URL.
// <Routes> looks at the address bar and shows the first <Route> that matches.
import { Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./auth";
import Layout from "./components/Layout";
import AboutPage from "./pages/AboutPage";
import DashboardPage from "./pages/DashboardPage";
import DiscoverPage from "./pages/DiscoverPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import ReportPage from "./pages/ReportPage";
import SavedPage from "./pages/SavedPage";
import TendersPage from "./pages/TendersPage";

export default function App() {
  return (
    <Routes>
      {/* Pages anyone can open. */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Pages that need a login. ProtectedRoute sends visitors without a
          token to /login. Layout adds the navigation bar around each page. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/tenders" element={<TendersPage />} />
          {/* :tenderId is a placeholder; /tenders/7/report shows tender 7. */}
          <Route path="/tenders/:tenderId/report" element={<ReportPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/about" element={<AboutPage />} />
        </Route>
      </Route>

      {/* Any other address goes to the dashboard. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
