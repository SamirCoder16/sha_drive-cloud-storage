import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import store from "./store/store.js";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#FFFFFF",
            color: "#F54900",
            border: "1px solid #F54900",
            padding: "12px 20px",
            borderRadius: "9999px", // Sleek pill shape
            fontWeight: "600",
            fontSize: "14px",
            boxShadow: "0 10px 25px -5px rgba(245, 73, 0, 0.15)", // Warm orange-tinted shadow
          },
          success: {
            iconTheme: {
              primary: "#F54900",
              secondary: "#FFFFFF",
            },
          },
        }}
      />
      <App />
    </BrowserRouter>
  </Provider>,
);
