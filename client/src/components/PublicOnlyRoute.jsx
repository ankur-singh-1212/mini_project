import { useAuth, homePathFor } from "../context/AuthContext";
import { Navigate } from "react-router-dom";

// Inverse of Protected: public pages (landing, login, register) must not be
// shown to a signed-in user — e.g. the PWA reopening at start_url "/" or
// pressing Back after login. While auth is restoring, show the same loading
// placeholder as Protected instead of flashing the public page; once a user
// is known, replace-redirect to their role home (replace, so Back doesn't
// bounce back onto the public page).
export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-ink-500">Loading...</div>;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return children;
}
