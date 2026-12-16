import React, { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  LockKeyhole,
  Mail,
  Moon,
  Sun,
} from "lucide-react";
import { useLocale, type Language } from "../lib/i18n";
import { useTheme } from "./theme";
import { legalCopy } from "../domain/legal";
import { loginStyles } from "./loginStyles";

type LoginProps = {
  email: string;
  password: string;
  busy: boolean;
  error: string;
  message: string;
  plan?: "pro" | "business";
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  submit: () => Promise<void>;
  forgot: () => void;
};

export default function LoginView({
  email,
  password,
  busy,
  error,
  message,
  plan,
  setEmail,
  setPassword,
  submit,
  forgot,
}: LoginProps) {
  const { lang, setLang, t } = useLocale();
  const { toggle, dark } = useTheme();
  const [visible, setVisible] = useState(false);
  const l = (pt: string, en: string, es: string) =>
    lang === "pt" ? pt : lang === "en" ? en : es;
  const labels = legalCopy[lang];
  const blocked = busy || !email.trim() || !password;
  return (
    <div className="login-page" data-dark={dark} lang={lang}>
      <style>{loginStyles}</style>
      <div className="login-side">
        <header>
          <a href="/" className="login-wordmark">
            innexa <span>vitrine</span>
          </a>
          <div className="language">
            <Globe />
            <select
              aria-label={l("Idioma", "Language", "Idioma")}
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
            >
              <option value="pt">PT-BR</option>
              <option value="en">EN</option>
              <option value="es">ES</option>
            </select>
            <ChevronDown />
          </div>
          <button
            type="button"
            className="theme-switch"
            aria-label={l("Alternar tema", "Toggle theme", "Cambiar tema")}
            onClick={toggle}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <main>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blocked) void submit();
            }}
          >
            <h1>
              {l("Boas-vindas!", "Welcome back!", "¡Te damos la bienvenida!")}
            </h1>
            <p>
              {l(
                "Entre para gerenciar sua vitrine.",
                "Sign in to manage your storefront.",
                "Entra para gestionar tu vitrina.",
              )}
            </p>
            <label htmlFor="login-email">
              {lang === "pt" ? "E-mail" : t.email}
            </label>
            <div className="login-input">
              <Mail />
              <input
                id="login-email"
                name="email"
                autoComplete="email"
                type="email"
                required
                maxLength={254}
                value={email}
                placeholder={l(
                  "seu@email.com",
                  "you@email.com",
                  "tu@email.com",
                )}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="login-pass">
              <label htmlFor="login-password">{t.password}</label>
              <button type="button" onClick={forgot}>
                {t.forgot}
              </button>
            </div>
            <div className="login-input">
              <LockKeyhole />
              <input
                id="login-password"
                name="password"
                required
                autoComplete="current-password"
                type={visible ? "text" : "password"}
                value={password}
                placeholder={l(
                  "Digite sua senha",
                  "Enter your password",
                  "Escribe tu contraseña",
                )}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-label={
                  visible
                    ? l("Ocultar senha", "Hide password", "Ocultar contraseña")
                    : l("Mostrar senha", "Show password", "Mostrar contraseña")
                }
                onClick={() => setVisible((v) => !v)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {error && <div role="alert">{error}</div>}
            {message && <div role="status">{message}</div>}
            <button
              type="submit"
              className="login-submit"
              disabled={blocked}
              aria-busy={busy}
            >
              {busy ? t.loading : t.login}
              <ArrowRight />
            </button>
            <div className="register">
              {l(
                "Ainda não tem conta?",
                "Don’t have an account?",
                "¿Aún no tienes cuenta?",
              )}{" "}
              <a href={plan ? "/signup?plan=" + plan : "/signup"}>
                {plan
                  ? t.signup
                  : l(
                      "Criar conta grátis",
                      "Create a free account",
                      "Crear cuenta gratis",
                    )}
              </a>
            </div>
          </form>
        </main>
        <footer>
          <nav>
            <a href="/legal/privacy">{labels.privacy}</a>
            <a href="/legal/terms">{labels.terms}</a>
            <a href="/legal/cookies">Cookies</a>
          </nav>
          {l("Desenvolvido por", "Developed by", "Desarrollado por")}{" "}
          <a
            href="https://linktr.ee/otavioribeiro07"
            target="_blank"
            rel="noopener noreferrer"
          >
            Otávio Ribeiro
          </a>
        </footer>
      </div>
      <aside aria-hidden="true">
        <div className="login-poster">
          <h2>
            {l("Sua loja inteira", "Your whole shop", "Toda tu tienda")}
            <span>
              {l("em um só lugar.", "in one place.", "en un solo lugar.")}
            </span>
          </h2>
          <div className="login-phone">
            {lang !== "pt" && (
              <div className="order-copy">
                <b>{lang === "es" ? "Nuevo pedido" : "New order"}</b>
                {lang === "es" ? "Bolso caramelo" : "Tan handbag"} · R$ 189,90
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
