"use client";

import { useEffect, useState } from "react";
import { auth } from "../../lib/firebase";

import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  deleteUser,
  type User,
} from "firebase/auth";

import { translations } from "../translations";

export default function RegisterPage() {
  const [language, setLanguage] =
    useState("es");

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [password, setPassword] =
   
  useState("");
  const [plan, setPlan] =
  useState("free");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");
  const [registroExitoso, setRegistroExitoso] =
    useState(false);

useEffect(() => {
  // Recuperar el idioma guardado
  const savedLanguage =
    localStorage.getItem(
      "salespilotLanguage"
    );

  if (savedLanguage) {
    setLanguage(savedLanguage);
  }

  // Obtener el plan seleccionado desde la URL
  const params = new URLSearchParams(
    window.location.search
  );

  const selectedPlan = params.get("plan");

  // Reconocer únicamente los planes válidos
  if (
    selectedPlan === "free" ||
    selectedPlan === "basic" ||
    selectedPlan === "professional"
  ) {
    setPlan(selectedPlan);
  }
}, []);

  const t =
    translations[
      language as keyof typeof translations
    ];

  const handleRegister = async (
  e: React.FormEvent
) => {
  e.preventDefault();

  setLoading(true);
  setMessage("");
  setRegistroExitoso(false);

  let usuarioCreado: User | null = null;
  let registroCompletado = false;

  try {
    // 1. Crear usuario en Firebase Authentication
    const userCredential =
      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

    const user = userCredential.user;
    usuarioCreado = user;

    // 2. Obtener token para la API
    const token = await user.getIdToken();

    // 3. Registrar los tres planes mediante la API

      const response = await fetch("/api/registro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre,
          empresa,
          plan,
        }),
      });

      const resultado = await response.json();

      if (!response.ok) {
        const mensajes: Record<string, string> = {
          EMPRESA_DUPLICADA: t.empresaDuplicada,
          USUARIO_EXISTENTE: t.usuarioExistente,
          DATOS_INVALIDOS: t.registroDatosInvalidos,
          NO_AUTORIZADO: t.registroNoAutorizado,
          SOLO_PLAN_GRATIS: t.registroSoloGratis,
          ERROR_SERVIDOR: t.registroErrorServidor,
        };

        throw new Error(
          mensajes[resultado.codigo] ||
          t.registroErrorServidor
        );
      }

    registroCompletado = true;

    // 5. Enviar correo de verificación
    await sendEmailVerification(user);

    // 6. Cerrar sesión después del registro
    await signOut(auth);

    const esPlanDePago =
      plan === "basic" ||
      plan === "professional";

    setMessage(
      esPlanDePago
        ? t.registroPendienteConfirmacionPago
        : t.registroPendienteConfirmacion
    );
    setRegistroExitoso(true);

    setNombre("");
    setEmpresa("");
    setEmail("");
    setPassword("");

  } catch (error: unknown) {
    // Eliminar únicamente cuentas nuevas cuyo
    // registro no se haya completado
    if (usuarioCreado && !registroCompletado) {
      try {
        await deleteUser(usuarioCreado);
      } catch (cleanupError) {
        console.error(
          "No se pudo eliminar la cuenta incompleta:",
          cleanupError
        );
      }
    }

    setMessage(
      error instanceof Error
        ? error.message
        : t.errorGeneral
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

      <div className="w-full max-w-md bg-slate-900 rounded-2xl p-8">

        <h1 className="text-3xl font-bold mb-6 text-center">
          {t.registerTitle}
        </h1>

        <form
          onSubmit={handleRegister}
          className="space-y-4"
        >

          <input
            type="text"
            placeholder={t.nombre}
            value={nombre}
            onChange={(e) =>
              setNombre(
                e.target.value
              )
            }
            className="w-full p-3 rounded-lg bg-slate-800"
            required
          />
          <input
          type="text"
          placeholder={t.nombreEmpresa}
          value={empresa}
          onChange={(e) =>
            setEmpresa(e.target.value)
          }
          className="w-full p-3 rounded-lg bg-slate-800"
          required
        />

          <input
            type="email"
            placeholder={
              t.correoElectronico
            }
            value={email}
            onChange={(e) =>
              setEmail(
                e.target.value
              )
            }
            className="w-full p-3 rounded-lg bg-slate-800"
            required
          />

          <input
            type="password"
                        placeholder={
              t.contrasena
            }
            value={password}
            onChange={(e) =>
              setPassword(
                e.target.value
              )
            }
            className="w-full p-3 rounded-lg bg-slate-800"
            required
          />
          <div>

              <label className="block mb-2">
                {t.seleccionaPlan}
              </label>

              <select
                value={plan}
                onChange={(e) =>
                  setPlan(e.target.value)
                }
                className="w-full p-3 rounded-lg bg-slate-800"
              >

                <option value="free">
                  {t.planGratis}
                </option>

                <option value="basic">
                  {t.planBasico}
                </option>

                <option value="professional">
                  {t.planProfesional}
                </option>
                
              </select>

            </div>

          {(plan === "basic" ||
            plan === "professional") && (
            <p className="text-sm text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 leading-relaxed">
              {t.registroAvisoPagoDespues}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-600 hover:bg-cyan-700 p-3 rounded-lg font-semibold"
          >

            {loading
              ? t.registrando
              : t.crearCuenta}

          </button>

        </form>
        <div className="mt-6 text-center">

          <button
            onClick={() => window.location.href = "/"}
            className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-lg font-semibold"
          >
            {t.volverInicio}
          </button>

        </div>
        {message && (
          <p className="mt-4 text-center text-sm leading-relaxed">
            {message}
          </p>
        )}

        {registroExitoso && (
            <div className="mt-6 text-center flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/login";
                }}
                className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-semibold"
              >
                {t.registroIrALogin}
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/";
                }}
                className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-lg font-semibold"
              >
                {t.volverInicio}
              </button>
            </div>
          )}
      </div>

    </main>
  );
}