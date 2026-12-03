import { createContext, useCallback, useEffect, useState } from "react";
import api from "../config/api";
import toast from "react-hot-toast";

const AppContext = createContext();

const ROOT_BREADCRUMB = [{ id: null, name: "Drive" }];
const errorMsg = (err, fallBack) => {
  return err.response?.data?.error || fallBack;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Upload global state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadState, setUploadState] = useState(0);

  // Drive view state
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [breadCrumbs, setBreadCrumbs] = useState(ROOT_BREADCRUMB);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [isDriveLoading, setIsDriveLoading] = useState(false);

  // Filter & sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name_asc");

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
      return data.user;
    } catch (error) {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const authAction = async (requestFn, successMsg, errorFallback) => {
    try {
      const { data } = await requestFn();
      setUser(data.user);

      if (successMsg) {
        toast.success(successMsg, {
          position: "top-right",
          autoClose: 5000,
        });
      }
    } catch (error) {
      toast.error(errorMsg(error, errorFallback));
      return false;
    }
  };

  const login = (email, password) => {
    return authAction(
      () => api.post("/api/auth/login", { email, password }),
      "Welcome Back!",
      "Invalid email or password",
    );
  };

  const register = (name, email, password) => {
    return authAction(
      () => api.post("/api/auth/register", { name, email, password }),
      "Account created successfully!",
      "Failed to create account",
    );
  };

  const fetchDriveContent = useCallback(() => {
    async (folderId = currentFolderId, search = searchQuery, sort = sortBy) => {
      if (!user) return;

      setIsDriveLoading(true);
      try {
        const parentParam = folderId || "null";
        const [folderRes, filesRes, detailRes] = await Promise.all([
          api.get(`/api/folders`, { params: { parent_id: parentParam } }),
          api.get(`/api/files`, {
            params: { folder_id: parentParam, search, sort },
          }),
          folderId
            ? api.get(`/api/folders/${folderId}`, {
                params: { parent_id: parentParam },
              })
            : null,
        ]);

        setFolders(folderRes.data.folders);
        setFiles(filesRes.data.files);
        setBreadCrumbs(detailRes?.data?.breadcrumbs || ROOT_BREADCRUMB);
      } catch (error) {
        toast.error("Error loading Drive contents");
      } finally {
        setIsDriveLoading(false);
      }
    };
  }, [user, currentFolderId, searchQuery, sortBy]);

  const value = {
    user,
    isLoading,
    refreshUser,
    login,
    register,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
