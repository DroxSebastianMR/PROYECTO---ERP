import { LoginForm } from "@/features/auth/forms/login-form";

export const LoginPage = () => (
  <div className="space-y-6">
    <header className="space-y-1">
      <h1 className="font-heading text-2xl font-bold tracking-tight">Iniciar sesión</h1>
      <p className="text-sm text-muted">Ingresa tus credenciales para acceder al sistema.</p>
    </header>
    <LoginForm />
  </div>
);
