export default function SidebarLayout({ title, children }) {
  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-800 text-white flex flex-col">
        <div className="p-6 text-2xl font-bold border-b border-gray-700">
          {title}
        </div>
        <nav className="flex-1 p-4 space-y-4">
          <a href="/citizen" className="block hover:text-yellow-400">Citizen</a>
          <a href="/technician" className="block hover:text-yellow-400">Technician</a>
          <a href="/admin" className="block hover:text-yellow-400">Admin</a>
          <a href="/" className="block hover:text-yellow-400">Login</a>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        {children}
      </main>
    </div>
  );
}
