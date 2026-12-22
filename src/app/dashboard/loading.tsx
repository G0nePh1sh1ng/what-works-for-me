export default function DashboardLoading() {
  return (
    <main aria-label="Loading dashboard" className="page-width content-page">
      <div className="skeleton" style={{ marginBottom: "1rem" }} />
      <div className="dashboard-grid">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </main>
  );
}
