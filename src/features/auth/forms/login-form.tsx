import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthInput } from "@/features/auth/components/auth-input";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { ApiError } from "@/lib/api/http-client";
import { authApiWarmupService } from "@/features/auth/services/auth-api-warmup.service";

export const LoginForm = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    void authApiWarmupService.warm();
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }

    try {
      setIsSubmitting(true);
      await login({ email: email.trim(), password }, rememberMe);
      // Navigate explicitly after the session is stored. This avoids relying on
      // a later guard render and makes the completed login feel immediate.
      navigate(PATHS.APP.DASHBOARD, { replace: true });
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "No se pudo iniciar sesión. Inténtalo nuevamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-4">
        <AuthInput
          id="email"
          label="Usuario o correo electrónico"
          type="email"
          autoComplete="username"
          placeholder="usuario@empresa.pe"
          Icon={UserRound}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isSubmitting}
          required
        />
        <AuthInput
          id="password"
          label="Contraseña"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Ingresa tu contraseña"
          Icon={LockKeyhole}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={isSubmitting}
          required
          rightElement={
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowPassword((visible) => !visible)}
              className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface-muted focus-visible:outline-primary"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {showPassword ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
            </button>
          }
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <label
          htmlFor="remember"
          className="flex cursor-pointer items-center gap-2 text-sm text-muted"
        >
          <Checkbox
            id="remember"
            className="size-4 rounded border-line shadow-none focus-visible:ring-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(checked === true)}
            disabled={isSubmitting}
          />
          <span>Recordar sesión</span>
        </label>
        <Link
          to={PATHS.AUTH.FORGOT_PASSWORD}
          className="text-sm font-medium text-primary hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-10 w-full gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-deep shadow-sm hover:brightness-110 focus-visible:ring-primary"
      >
        {isSubmitting ? "Iniciando sesión..." : "Iniciar sesión"}
        <ArrowRight className="size-[18px]" aria-hidden="true" />
      </Button>
    </form>
  );
};
