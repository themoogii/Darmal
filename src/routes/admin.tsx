import {Link, createFileRoute} from "@tanstack/react-router";
import AdminPage           from "../pages/AdminPage";
import LoginPage           from "../pages/LoginPage";
import {SiteNav}           from "../components/Site";
import {useAuth}           from "../lib/auth";
import type {SubmissionStatus} from "../server/types";

// The fonts designers sent in — for the admin only. The filter lives in
// the address.
interface AdminSearch {
  status?: SubmissionStatus;
}

const STATUSES: SubmissionStatus[] = ["new", "checking", "accepted", "rejected"];

export const Route = createFileRoute("/admin")({
  validateSearch : (s: Record<string, unknown>): AdminSearch => ({
    status: STATUSES.find((x) => x === s.status),
  }),
  component      : Admin,
});

function Admin() {
  const {user, loading} = useAuth();
  const {status}        = Route.useSearch();
  const navigate        = Route.useNavigate();

  let body;
  if (loading) {
    body = <main className="wrap"><p className="state">Ачааллаж байна…</p></main>;
  } else if (!user) {
    body = <LoginPage />;
  } else if (user.role !== "admin") {
    body = (
      <main className="wrap">
        <div className="state">
          Энэ хуудсыг зөвхөн админ үзнэ.
          <br />
          <Link className="pill" to="/">Нүүр хуудас</Link>
        </div>
      </main>
    );
  } else {
    body = (
      <AdminPage
        status   = {status ?? "all"}
        onStatus = {(next) => void navigate({
          search  : {status: next === "all" ? undefined : next},
          replace : true,
        })}
      />
    );
  }
  return (
    <>
      <SiteNav />
      {body}
    </>
  );
}
