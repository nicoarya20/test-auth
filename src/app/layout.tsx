import React from "react";

async function getMe() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
    credentials: "include",
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return res.json();
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();

  return (
    <html>
      <body>
        <header>
          {me ? (
            <>
              <span>{me.email}</span>
              {/* Render role-based admin menu quick links */}
              {me.roles.includes('admin_kesehatan') && <a href="/admin/kesehatan">Kesehatan</a>}
              {me.roles.includes('admin_pendidikan') && <a href="/admin/pendidikan">Pendidikan</a>}
              {me.roles.includes('superadmin') && <a href="/admin/users">Users</a>}
            </>
          ) : (
            <a href="/login">Login</a>
          )}
        </header>
        {children}
      </body>
    </html>
  );
}
