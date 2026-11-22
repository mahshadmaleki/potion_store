import Header from "../components/Header";

function MainLayout({ children }) {
  return (
    <>
      <Header />

      <main className="bg-slate-50">
        {children}
      </main>

    </>
  );
}

export default MainLayout;