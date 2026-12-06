import {
  FolderPlusIcon,
  HardDriveIcon,
  HardDriveUploadIcon,
  PlusIcon,
  TrashIcon,
  UserIcon,
} from "lucide-react";
import { useRef } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { Dropdown, DropdownItem } from "../ui/Dropdown";
import { ProgressBar } from "../ui/ProgressBar";
import { formatBytes } from "../../assets/assets";
import { useDrive } from "../../hooks/useDrive";

const Sidebar = ({ onCreateFolderClick, isMobileopen, setIsMobileOpen }) => {
  const { isUploading, uploadfiles } = useDrive();

  const { user } = useSelector((state) => state.userSession);
  const { currentFolderId } = useSelector((state) => state.driveSlice);

  const location = useLocation();
  const fileInputRef = useRef(null);

  const storage_used = Number(user?.storage_used || 0);
  const storage_limit = Number(user?.storage_limit || 1073741824); // 1GB in bytes

  const percentageUsed = Math.min(
    100,
    Math.round((storage_used / storage_limit) * 100),
  );

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadfiles(e.target.files, currentFolderId);
      fileInputRef.current.value = null;
    }
  };

  const navItems = [
    { label: "My Drive", path: "/", icon: HardDriveIcon },
    { label: "Shared Files", path: "/shared", icon: UserIcon },
    { label: "Trash", path: "/trash", icon: TrashIcon },
  ];

  return (
    <>
      {/* mobile overlay backdrop */}
      {isMobileopen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-500 md:translate-x-0
         ${isMobileopen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-200">
          <img
            src="/logo.svg"
            alt="Logo"
            className="size-11"
            fetchPriority="high"
          />
          <div>
            <h1 className="text-2xl font-bold uppercase text-slate-800">
              Sha<span className="text-[#F54900]">Drive</span>
            </h1>
            <p className="text-xs text-slate-500 tracking-wider font-medium uppercase">
              Cloud Storage
            </p>
          </div>
        </div>
        {/* upload cta */}
        <div className="p-4">
          <input
            type="file"
            ref={fileInputRef}
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <Dropdown
            trigger={
              <button
                type="button"
                disabled={isUploading}
                className="w-full flex items-center justify-center gap-2 px-4 py-3
                 bg-orange-600 hover:bg-orange-700 text-white
                font-semibold text-sm rounded-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                <PlusIcon className="size-5" />
                <span>New File</span>
              </button>
            }
            align="left"
            className="w-32"
          >
            <DropdownItem
              icon={HardDriveUploadIcon}
              onClick={() => fileInputRef?.current.click()}
            >
              Upload File
            </DropdownItem>
            <DropdownItem icon={FolderPlusIcon} onClick={onCreateFolderClick}>
              Create Folder
            </DropdownItem>
          </Dropdown>
        </div>
        {/* navigation links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/" ||
                  location.pathname.startsWith("/drive")
                : location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "border-r-3 border-orange-500 bg-linear-to-r from-orange-50 to orange-100 text-orange-900"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon
                  className={`size-4.5 ${isActive ? "text-orange-600" : "text-slate-500"}`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Storage usage  */}
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-600">Storage used</span>
            <span className="text-slate-900 font-semibold">
              {percentageUsed}%
            </span>
          </div>
          <ProgressBar
            progress={percentageUsed}
            color={
              percentageUsed > 90
                ? "bg-red-600"
                : percentageUsed > 75
                  ? "bg-amber-500"
                  : "bg-orange-600"
            }
          />
          <p className="text-[11px] text-slate-500 mt-2">
            {formatBytes(storage_used)} of {formatBytes(storage_limit)} used
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
