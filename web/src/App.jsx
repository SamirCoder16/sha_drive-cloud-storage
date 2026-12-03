import React, { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { useDispatch } from "react-redux";
import { getCurrentUser } from "./store/slices/user_session.js";
import DashboardLayout from "./components/layout/DashboardLayout.jsx";

// this is a lazy-loaded component for the Login page . it help to reduce the initial load time of the application by loading the component only when it is needed.
const LoginPage = React.lazy(() => import("./pages/Login"));
const DrivePage = React.lazy(() => import("./pages/Drive")); // This is dashboard page therefore I use lazy (code splitting)
const SharedFilePage = React.lazy(() => import("./pages/SharedFile.jsx"));
const TrashPage = React.lazy(() => import("./pages/Trash.jsx"));
const SharedWithMePage = React.lazy(() => import("./pages/SharedWithMe.jsx"));

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(getCurrentUser());
  }, [dispatch]); // dispatch getCurrentUser action when the component mounts

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage mode={"login"} />} />
        <Route path="/register" element={<LoginPage mode={"register"} />} />
        <Route path="/s/:token" element={<SharedWithMePage />} />

        {/* Protected Routes*/}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DrivePage />} />
            <Route path="/drive/:folderId" element={<DrivePage />} />
            <Route path="/shared" element={<SharedFilePage />} />
            <Route path="/trash" element={<TrashPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

export default App;
