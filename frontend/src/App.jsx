import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import ProtectedRoute from "./Components/ProtectedRoute";
const CandidateHistory = lazy(() => import("./Components/Candidate/CandidateHistory"));
const CandidateSchedule = lazy(() => import("./Components/Candidate/CandidateSchedule"));
const HRDashboard = lazy(() => import("./Components/HR/HRDashboard"));
const CandidateDashBoard = lazy(() => import("./Components/Candidate/CandidateDashBoard"));
import "./App.css";
const Practice = lazy(() => import("./Components/Candidate/Practice"));
import DemoVideo from "./DemoVideo";
const Feedback = lazy(() => import("./Components/HR/Feedback"));
const Home = lazy(() => import("./Components/Home"));
const Login = lazy(() => import("./Components/Login"));
const ErrorPage = lazy(() => import("./Components/ErrorPage"));
const AppLayout = lazy(() => import("./Components/Layout/AppLayout"));
const Questions = lazy(() => import("./Components/Questions"));
const AdminDashboard = lazy(() => import("./Components/Admin/AdminDashboard"));
const AdminQuestions = lazy(() => import("./Components/Admin/AdminQuestions"));
const InterviewRoom = lazy(() => import("./Components/InterviewRoom/InterviewRoom"));

const InterviewSchedule = lazy(() => import("./Components/HR/InterviewSchedule"));
const History = lazy(() => import("./Components/HR/History"));
const PreJoin = lazy(() => import("./Components/InterviewRoom/PreJoin"));
const JoinInterview = lazy(() => import("./Components/InterviewRoom/JoinInterview"));
const AiInterviewEntry = lazy(() => import("./Components/AiInterview/AiInterviewEntry"));
const AiInterviewRoom = lazy(() => import("./Components/AiInterview/AiInterviewRoom"));
const AiInterviewHistory = lazy(() => import("./Components/AiInterview/AiInterviewHistory"));
const AiInterviewDetail = lazy(() => import("./Components/AiInterview/AiInterviewDetail"));
const DsaTrackerPage = lazy(() => import("./pages/DsaTracker/DsaTrackerPage"));
const KnowledgeBasePage = lazy(() => import("./Components/KnowledgeBase/KnowledgeBasePage"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: "login", element: <Login /> },
      { path: "practice", element: <Practice /> },
      { path: "kb", element: <KnowledgeBasePage /> },
      { path: "dsa-tracker", element: <DsaTrackerPage /> },
      { path: "dsa-tracker/revision", element: <DsaTrackerPage /> },
      { path: "interview/:id", element: <InterviewRoom /> },
      { path: "prejoin/:meetingLink", element: <PreJoin /> },
      { path: "join/:meetingLink", element: <JoinInterview /> },
      { path: "feedback/:interviewId", element: <ProtectedRoute allowedRole="HR"><Feedback /></ProtectedRoute> },
      {
        path: "demoVideo",
        element: <DemoVideo />,
      },

      // Admin
      {
        path: "admin",
        element: (
          <ProtectedRoute allowedRole="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "admin/dashboard",
        element: (
          <ProtectedRoute allowedRole="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "admin/questions",
        element: (
          <ProtectedRoute allowedRole="ADMIN">
            <AdminQuestions />
          </ProtectedRoute>
        ),
      },

      // HR
      {
        path: "schedule/hr",
        element: (
          <ProtectedRoute allowedRole="HR">
            <InterviewSchedule />
          </ProtectedRoute>
        ),
      },

      // Candidate
      {
        path: "schedule/candidate",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <CandidateSchedule />
          </ProtectedRoute>
        ),
      },

      {
        path: "history/hr",
        element: (
          <ProtectedRoute allowedRole="HR">
            <History />
          </ProtectedRoute>
        ),
      },

      {
        path: "history/candidate",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <CandidateHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: "dashboard/hr",
        element: (
          <ProtectedRoute allowedRole="HR">
            <HRDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "dashboard/candidate",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <CandidateDashBoard />
          </ProtectedRoute>
        ),
      },

      // AI Interview Routes
      {
        path: "ai-interview",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <AiInterviewEntry />
          </ProtectedRoute>
        ),
      },
      {
        path: "ai-interview/room",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <AiInterviewRoom />
          </ProtectedRoute>
        ),
      },
      {
        path: "ai-interview/history",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <AiInterviewHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: "ai-interview/history/:sessionId",
        element: (
          <ProtectedRoute allowedRole="CANDIDATE">
            <AiInterviewDetail />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RouterProvider router={router} />
    </Suspense>
  );
}

export default App;