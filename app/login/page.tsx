"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "../../lib/firebase";
import { signInWithEmailAndPassword, signOut, reload } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { translations } from "../translations";

export default function LoginPage() {

  const router = useRouter();

  const [language, setLanguage] =
    useState("es");

  const [email, setEmail] = useState("");
  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  useEffect(() => {

    const savedLanguage =
      localStorage.getItem(
        "salespilotLanguage"
      );

    if (savedLanguage) {
      setLanguage(savedLanguage);
    }

  }, []);

  const t =
    translations[
      language as keyof typeof translations
    ];

 const handleLogin = async (
  e: React.FormEvent
) => {
  e.preventDefault();

  setLoading(true);
  setMessage("");

  try {
    const userCredential =
      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

    const user = userCredential.user;

    // Actualizar el estado de verificación
    await reload(user);

    // Impedir el acceso si no verificó su correo
    if (!user.emailVerified) {
      await signOut(auth);

      setMessage(
        t.correoNoVerificado
      );

      return;
    }

    const perfil = await getDoc(
      doc(db, "usuarios", user.uid)
    );

    if (perfil.exists()) {
      const data = perfil.data();
      const plan = data.plan ?? "free";
      const estado =
        data.estadoSuscripcion ??
        (plan === "free"
          ? "active"
          : "pending_payment");

      if (
        (plan === "basic" ||
          plan === "professional") &&
        estado !== "active"
      ) {
        setMessage(t.loginRedirigiendoPago);
        router.push("/planes");
        return;
      }
    }

    setMessage(t.loginCorrecto);
    router.push("/app");

  } catch (error: any) {
    setMessage(
      error?.message ||
      t.errorGeneral
    );

  } finally {
    setLoading(false);
  }
};

  return (

    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

      <div className="w-full max-w-md bg-slate-900 rounded-2xl p-8">

        <h1 className="text-3xl font-bold mb-6 text-center">

          {t.iniciarSesion}

        </h1>

        <form
          onSubmit={handleLogin}
          className="space-y-4"
        >

          <input
            type="email"
            placeholder={
              t.correoElectronico
            }
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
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
              setPassword(e.target.value)
            }
            className="w-full p-3 rounded-lg bg-slate-800"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 p-3 rounded-lg font-semibold"
          >

            {loading
              ? t.entrando
              : t.iniciarSesion}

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

          <p className="mt-4 text-center">

            {message}

          </p>

        )}

      </div>

    </main>

  );
}