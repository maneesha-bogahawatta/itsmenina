export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full flex-1 bg-[#f7f3e8]">{children}</div>;
}
