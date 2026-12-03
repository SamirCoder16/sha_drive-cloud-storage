import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { setSearchQuery, setSortBy } from "../../store/slices/drive_slice.js";
import { logoutUser } from "../../store/slices/user_session.js";
import {
  ArrowUpDownIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  User2Icon,
} from "lucide-react";
import { Dropdown, DropdownItem } from "../ui/Dropdown.jsx";
import { SORT_OPTIONS } from "../../assets/assets.jsx";

const Header = ({ onMobileMenuToggle }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.userSession);
  const { searchQuery, sortBy } = useSelector((state) => state.driveSlice);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-4">
      {/* left */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 md:hidden"
        >
          <MenuIcon className="size-5" />
        </button>
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <SearchIcon className="size-4 " />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            placeholder="Search files anf folders ..."
            className="w-full bg-slate-100 border border-slate-200 focus:bg-white focus:border-orange-600 focus:ring-1 focus:ring-orange-600
              rounded-xl text-sm text-slate-900 placeholder-slate-400 pl-10 pr-4 py-2 transition outline-none"
          />
          {searchQuery && (
            <button
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-500 hover:text-slate-900 font-medium"
              onClick={() => dispatch(setSearchQuery(""))}
            >
              Clear
            </button>
          )}
        </div>
      </div>
      {/* right */}
      <div className="flex items-center gap-2">
        <Dropdown
          trigger={
            <button
              type="button"
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border-slate-200 hover:bg-slate-200 tetx-slate-700 text-xs font-semibold rounded-xl transition"
            >
              <ArrowUpDownIcon className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">sort</span>
            </button>
          }
        >
          {SORT_OPTIONS.map((option) => (
            <DropdownItem
              key={option.value}
              onClick={() => dispatch(setSortBy(option.value))}
            >
              <span
                className={
                  sortBy === option.value ? "text-orange-600 font-semibold" : ""
                }
              >
                {option.label}
              </span>
            </DropdownItem>
          ))}
        </Dropdown>

        {/* user avatar */}
        <Dropdown
          trigger={
            <button
              type="button"
              className="size-9 rounded-full bg-orange-600 text-white font-semibold text-sm flex
            items-center justify-center border border-orange-700 hover:bg-orange-700 transition"
            >
              {user?.name ? (
                user?.name.charAt(0).toUpperCase()
              ) : (
                <User2Icon className="size-5" />
              )}
            </button>
          }
        >
          <div className="px-4 py-3 border-b border-slate-200">
            <p className="text-sm font-semibold text-slate-900">
              {user?.name || "User"}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {user?.email || "No email"}
            </p>
          </div>

          <DropdownItem
            icon={LogOutIcon}
            danger
            onClick={() => dispatch(logoutUser())}
          >
            Logout
          </DropdownItem>
        </Dropdown>
      </div>
    </header>
  );
};

export default Header;
