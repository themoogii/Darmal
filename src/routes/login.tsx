import {Navigate, createFileRoute} from "@tanstack/react-router";
import {LoadingState} from "../components/LoadingState";
import LoginPage           from "../pages/LoginPage";
import {SiteFoot, SiteNav} from "../components/Site";
import {useAuth}           from "../lib/auth";

// Sign-in is for the people who run the collection; visitors never need it.
export const Route = createFileRoute("/login")({
  head: () => ({meta: [{title: "Нэвтрэх — Дармал (Darmal)"}]}),
  component: Login,
});

function Login() {
  const {user, loading} = useAuth();
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/"} />;
  return (
    <>
      <SiteNav />
      {loading
        ? <main className="wrap"><LoadingState /></main>
        : <LoginPage />}
      <SiteFoot />
    </>
  );
}
