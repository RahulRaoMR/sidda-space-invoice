import React from "react";
import ReactDOM from "react-dom/client";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import { LoginPage } from "./features/auth/pages/LoginPage";
import { SignUpPage } from "./features/auth/pages/SignUpPage";
import { SalesWorkspace } from "./features/sales/SalesWorkspace";
import { AuthProvider } from "./features/auth/context/AuthContext";
import { GuestRoute, ProtectedRoute } from "./features/auth/components/AuthRoute";
import "./styles/global.css";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/login",
    element: <GuestRoute><LoginPage /></GuestRoute>,
  },
  {
    path: "/signup",
    element: <GuestRoute><SignUpPage /></GuestRoute>,
  },
  {
    path: "/dashboard/*",
    element: <ProtectedRoute><SalesWorkspace /></ProtectedRoute>,
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>,
);
