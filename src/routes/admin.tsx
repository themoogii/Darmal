import {createFileRoute} from "@tanstack/react-router";
import {LoadingState} from "../components/LoadingState";
import AdminPage           from "../pages/AdminPage";
import LoginPage           from "../pages/LoginPage";
import {SiteNav}           from "../components/Site";
import {useAuth}           from "../lib/auth";
import {adminSearch} from "../lib/admin-search";

export const Route = createFileRoute("/admin")({
  validateSearch: adminSearch,
  head: () => ({meta: [{title: "Удирдлага — Дармал"}]}),
  component: Admin,
});

function Admin() {
  const {user, loading} = useAuth();
  const s               = Route.useSearch();
  const navigate        = Route.useNavigate();

  let body;
  if (loading) {
    body = <main className="wrap"><LoadingState /></main>;
  } else if (!user) {
    body = <LoginPage />;
  } else if (user.role !== "admin") {
    body = (
      <main className="wrap f-page">
        <h1 className="f-title">Нэвтрэх эрхгүй</h1>
        <p className="f-lead">Энэ хэсгийг зөвхөн админ үзнэ.</p>
      </main>
    );
  } else {
    body = (
      <AdminPage s={s} onChange={(patch, replace = false) => void navigate({
        search: (prev) => ({...prev, ...patch}), replace, resetScroll: false,
      })} />
    );
  }
  return (
    <>
      <SiteNav />
      {body}
    </>
  );
}
