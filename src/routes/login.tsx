import {Navigate, createFileRoute} from "@tanstack/react-router";
import {LoadingState} from "../components/LoadingState";
import LoginPage           from "../pages/LoginPage";
import {SiteFoot, SiteNav} from "../components/Site";
import {useAuth}           from "../lib/auth";

// A library return destination is explicit and cannot become an external redirect.
export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): {next?: "library"; mode?: "register"} => ({next: s.next === "library" ? "library" : undefined, mode: s.mode === "register" ? "register" : undefined}),
  head: () => ({meta: [{title: "Нэвтрэх — Дармал (Darmal)"}]}),
  component: Login,
});

function Login() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const {user, loading} = useAuth();
  if (user && s.next === "library") return <Navigate to="/fonts" />;
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} />;
  return (
    <>
      <SiteNav />
      {loading
        ? <main className="wrap"><LoadingState /></main>
        : <LoginPage mode={s.mode ?? "login"} onModeChange={mode => void navigate({search: prev => ({...prev, mode: mode === "register" ? "register" : undefined})})} />}
      <SiteFoot />
    </>
  );
}
