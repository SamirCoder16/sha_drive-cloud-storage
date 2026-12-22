import React, { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import ErrorBoundary from "../common/ErrorBoundary";
import CreateFolderModel from "../folders/CreateFolderModel";

const DashboardLayout = () => {
  const location = useLocation();
  const [isMobileOpen, setImobileOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* sidebar */}
      <Sidebar
        isMobileopen={isMobileOpen}
        setIsMobileOpen={setImobileOpen}
        onCreateFolderClick={() => setIsCreateFolderOpen(true)}
      />
      {/* workspace */}
      <div className="md:pl-64 flex flex-col flex-1">
        {/* header */}
        <Header onMobileMenuToggle={() => setImobileOpen(!isMobileOpen)} />

        {/* main content */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      {/* Create Folder Modal */}
      <CreateFolderModel
        onClose={() => setIsCreateFolderOpen(false)}
        isOpen={isCreateFolderOpen}
      />
    </div>
  );
};
export default DashboardLayout;
