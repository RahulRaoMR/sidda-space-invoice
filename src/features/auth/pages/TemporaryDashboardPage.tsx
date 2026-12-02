import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BrandMark } from "../components/BrandMark";
import { useAuth } from "../context/AuthContext";

export function TemporaryDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogout = async () => {
    setIsSubmitting(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="temporary-dashboard">
      <section className="temporary-dashboard-panel">
        <BrandMark />
        <h1>Welcome, {user?.fullName}</h1>
        <button className="primary-button" type="button" onClick={handleLogout} disabled={isSubmitting}>
          {isSubmitting ? "Logging out..." : "Logout"}
        </button>
      </section>
    </main>
  );
}
