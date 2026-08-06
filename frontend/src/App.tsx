import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Background } from "@/components/Background";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Features } from "@/components/features";
import { Cta } from "@/components/Cta";
import { Footer } from "@/components/Footer";
import { AuthPage } from "@/pages/AuthPage";
import { AuthCallback } from "@/pages/AuthCallback";
import { SetPassword } from "@/pages/SetPassword";
import { ResetPassword } from "@/pages/ResetPassword";
import { ForgotPassword } from "@/pages/ForgotPassword";
import { DashboardPage } from "@/pages/DashboardPage";
import { MeetingTranscriptPage } from "@/pages/MeetingTranscriptPage";
import { AuthProvider } from "@/context/AuthContext";

import { ProtectedRoute } from "@/components/ProtectedRoute";

function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Background />
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}


export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meetings/:id"
            element={
              <ProtectedRoute>
                <MeetingTranscriptPage />
              </ProtectedRoute>
            }
          />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

