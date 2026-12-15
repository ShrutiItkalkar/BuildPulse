import { Link, Route, Routes } from "react-router-dom";
import { PublicLayout } from "./layouts/PublicLayout.jsx";
import { LandingPage } from "../features/landing/LandingPage.jsx";

function NotFoundPage() {
  return (
    <div className="space-y-4 py-12 text-center">
      <h1 className="text-2xl font-bold">Page Not Found</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The route you requested does not exist yet.
      </p>
      <Link
        to="/"
        className="inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        Back to Home
      </Link>
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
