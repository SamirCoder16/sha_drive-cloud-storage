import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../config/api.js";

const ROOT_BREADCRUMB = [{ id: null, name: "Drive" }];

const initialState = {
  // upload global state
  isUploading: false,
  uploadstate: 0,

  // drive view state
  currentFolderId: null,
  breadCrumbs: ROOT_BREADCRUMB,
  folders: [],
  files: [],
  isDriveLoading: false,

  // filter and sort state
  searchQuery: "",
  sortBy: "name_asc",

  error: null,
};

export const fetchDriveContent = createAsyncThunk(
  "drive/fetchDriveContent",
  async (arg = null, { getState, rejectWithValue }) => {
    try {
      const options =
        typeof arg === "object" && arg !== null ? arg : { folderId: arg };
      const { folderId = null, search = "", sort = "name_asc" } = options;
      const { isAuthenticated } = getState().userSession;
      if (!isAuthenticated) {
        return rejectWithValue("User is not authenticated");
      }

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

      return {
        folders: folderRes?.data?.folders,
        files: filesRes?.data?.files,
        breadCrumbs: detailRes?.data?.breadcrumbs || ROOT_BREADCRUMB,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || "Error loading Drive contents",
      );
    }
  },
);

export const driveSlice = createSlice({
  name: "drive",
  initialState: initialState,

  reducers: {
    setCurrentFolderId: (state, action) => {
      state.currentFolderId = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setSortBy: (state, action) => {
      state.sortBy = action.payload;
    },
    setIsUploading: (state, action) => {
      state.isUploading = action.payload;
    },
    setUploadState: (state, action) => {
      state.uploadstate = action.payload;
    },
    resetDrive: (state, action) => {
      Object.assign(state, initialState); // this will reset the state to initialState
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchDriveContent.pending, (state) => {
        state.isDriveLoading = true;
        state.error = null;
      })
      .addCase(fetchDriveContent.fulfilled, (state, action) => {
        state.isDriveLoading = false;
        state.folders = action.payload.folders;
        state.files = action.payload.files;
        state.breadCrumbs = action?.payload?.breadCrumbs;
      })
      .addCase(fetchDriveContent.rejected, (state, action) => {
        state.isDriveLoading = false;
        state.error = action.payload || "Failed to load Drive";
      });
  },
});

export const {
  setCurrentFolderId,
  setSearchQuery,
  setSortBy,
  setIsUploading,
  setUploadState,
  resetDrive,
} = driveSlice.actions;

export default driveSlice.reducer;
