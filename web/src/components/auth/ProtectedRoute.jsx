import React from "react";
import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../ui/Spinner";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, authInitialized } = useSelector(
    (state) => state.userSession,
  );
  const location = useLocation();

  // if the authentication state is not initialized yet,
  // we can show a loading indicator or return null
  if (!authInitialized) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" className="text-orange-600" />
        <p className="text-sm text-slate-500 font-medium">
          Loading ShaDrive . . .
        </p>
      </div>
    );
  }

  // if the user is not authenticated, redirect to the login page
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
