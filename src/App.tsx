import { AuthProvider } from "./contexts/AuthContext.tsx";
import { FactoryShell } from "./pages/FactoryShell.tsx";

export default function App() {
  return (
    <AuthProvider>
      <FactoryShell />
    </AuthProvider>
  );
}
