import { configureStore } from "@reduxjs/toolkit";
import userSessionReducer from "./slices/user_session";
import driveSliceReducer from "./slices/drive_slice";

const store = configureStore({
  reducer: {
    userSession: userSessionReducer,
    driveSlice: driveSliceReducer,
  },
});

export default store;
