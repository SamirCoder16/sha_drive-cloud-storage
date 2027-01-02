import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../config/api.js";

const getErrorMessage = (error, fallback) => {
  const response = error.response?.data;
  return (
    response?.error?.[0]?.msg ||
    response?.message ||
    (error.response ? fallback : `Unable to reach the server: ${error.message}`)
  );
};

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  authInitialized: false, // This flag indicates whether the authentication state has been initialized
};

// LOGIN
export const loginUser = createAsyncThunk(
  "userSession/loginUser",
  async ({ email, password }, { rejectWithValue }) => {
    // rejectWithValue is used to return a custom error message when the async thunk fails either it will return the error message from the server or a default error message.
    try {
      const { data } = await api.post("/api/auth/login", { email, password });
      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Invalid email or password"));
    }
  },
);
// REGISTER
export const registerUser = createAsyncThunk(
  "userSession/registerUser",
  async ({ name, email, password }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/api/auth/register", {
        name,
        email,
        password,
      });

      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to register user"));
    }
  },
);

export const getCurrentUser = createAsyncThunk(
  "userSession/getCurrentUser",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/api/auth/me");
      return data.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to get current user"));
    }
  },
);

export const logoutUser = createAsyncThunk(
  "userSession/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await api.post("/api/auth/logout");
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to logout user"));
    }
  },
);

const userSessionSlice = createSlice({
  initialState: initialState,
  name: "userSession",

  reducers: {
    // reducers only use for synchronous actions . update purpose only not for getting data from api
    clearError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    // LOGIN PENDING
    builder.addCase(loginUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });

    // LOGIN SUCCESS
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload;
      state.isAuthenticated = true;
      state.authInitialized = true;
    });

    // LOGIN FAILED
    builder.addCase(loginUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Invalid email or password";
    });

    // REGISTER PENDING
    builder.addCase(registerUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    // REGISTER SUCCESS
    builder.addCase(registerUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload;
      state.isAuthenticated = true;
      state.authInitialized = true;
    });

    // REGISTER FAILED
    builder.addCase(registerUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to register user";
    });

    // LOGOUT PENDING
    builder.addCase(logoutUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });

    // LOGOUT SUCCESS
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.loading = false;
      state.user = null;
      state.isAuthenticated = false;
      state.authInitialized = true;
    });

    // LOGOUT FAILED
    builder.addCase(logoutUser.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to logout user";
    });

    // GET CURRENT USER PENDING
    builder.addCase(getCurrentUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });

    // GET CURRENT USER SUCCESS
    builder.addCase(getCurrentUser.fulfilled, (state, action) => {
      state.loading = false;
      state.user = action.payload;
      state.isAuthenticated = true;
      state.authInitialized = true;
    });

    // GET CURRENT USER FAILED
    builder.addCase(getCurrentUser.rejected, (state, action) => {
      state.loading = false;
      state.user = null;
      state.isAuthenticated = false;
      state.authInitialized = true;
      state.error = action.payload || "Failed to get current user";
    });
  },
});

export const { clearError } = userSessionSlice.actions;
export default userSessionSlice.reducer;
