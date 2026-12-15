import { useMemo } from 'react';
import { NavLink, Route, Routes } from 'react-router';
import { InstallInvitation } from './presentation/components/install-invitation';
import { buildUseCases, UseCasesContext, type UseCases } from './presentation/container';
import { GetAppPage } from './presentation/pages/get-app.page';
import { MyBookingsPage } from './presentation/pages/my-bookings.page';
import { SlotsPage } from './presentation/pages/slots.page';

interface AppProps {
  useCases?: UseCases;
}

export function App({ useCases }: AppProps) {
  const container = useMemo(() => useCases ?? buildUseCases(), [useCases]);

  return (
    <UseCasesContext value={container}>
      <div className="layout">
        <header>
          <p className="brand">Salon Éclat</p>
          <nav aria-label="Navigation principale">
            <NavLink to="/">Réserver</NavLink>
            <NavLink to="/reservations">Mes réservations</NavLink>
            <NavLink to="/application">Application</NavLink>
          </nav>
        </header>

        <InstallInvitation />

        <main>
          <Routes>
            <Route path="/" element={<SlotsPage />} />
            <Route path="/reservations" element={<MyBookingsPage />} />
            <Route path="/application" element={<GetAppPage />} />
            <Route path="*" element={<SlotsPage />} />
          </Routes>
        </main>
      </div>
    </UseCasesContext>
  );
}
