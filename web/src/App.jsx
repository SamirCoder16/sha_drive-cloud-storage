import React from "react";
import { Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";

// this is a lazy-loaded component for the Login page . it help to reduce the initial load time of the application by loading the component only when it is needed.
const LoginPage = React.lazy(() => import("./pages/Login"));
const DrivePage = React.lazy(() => import("./pages/Drive")); // This is dashboard page therefore I use lazy (code splitting)

const App = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage mode={"login"} />} />
        <Route path="/register" element={<LoginPage mode={"register"} />} />

        {/* Drive page for dashboard */}
        <Route path="/" element={<DrivePage />} />
        <Route path="*" element={<NotFound />} />

      </Routes>
    </>
  );
};

export default App;
