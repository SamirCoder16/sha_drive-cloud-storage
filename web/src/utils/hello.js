import { createContext, useState } from "react";
import api from "../config/api";

const AppContext = createContext();

const errorMsg = (err, fallBack) => {
  return err.response?.data?.error || fallBack;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);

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

  const value = {};

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
