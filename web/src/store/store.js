import { configureStore } from "@reduxjs/toolkit";
import userSessionReducer from "./slices/user_session";

const store = configureStore({
  reducer: {
    userSession: userSessionReducer,
  },
});

export default store;
