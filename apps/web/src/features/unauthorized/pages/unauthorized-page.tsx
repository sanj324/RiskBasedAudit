export function UnauthorizedPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        background:
          "linear-gradient(135deg, rgba(20,33,61,0.06), rgba(245,158,11,0.08))"
      }}
    >
      <section
        style={{
          maxWidth: "42rem",
          width: "100%",
          background: "#ffffff",
          borderRadius: "1rem",
          padding: "2rem",
          boxShadow: "0 20px 40px rgba(15, 23, 42, 0.08)",
          border: "1px solid rgba(20, 33, 61, 0.08)"
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: "0.85rem",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#b45309"
          }}
        >
          Access Restricted
        </p>
        <h1
          style={{
            marginTop: "0.75rem",
            marginBottom: "0.75rem",
            fontSize: "2rem",
            lineHeight: 1.1,
            color: "#14213d"
          }}
        >
          You are not authorized to access this resource.
        </h1>
        <p
          style={{
            margin: 0,
            color: "#475569",
            lineHeight: 1.6
          }}
        >
          RBI Audit Nexus Pro applies role-based, module-level, action-level, and branch-scoped
          authorization. If you believe this access is required for your role, contact the audit
          administrator or system administrator.
        </p>
      </section>
    </main>
  );
}
