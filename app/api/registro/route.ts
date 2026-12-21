import { NextResponse } from "next/server";
import { createHash } from "crypto";

import {
  obtenerAdminAuth,
  obtenerAdminDb,
} from "../../../lib/firebase-admin";

export const runtime = "nodejs";

// Normalizar nombres de empresas
function normalizarEmpresa(nombre: string) {
  return nombre
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Respuestas traducibles
function respuestaError(
  codigo: string,
  status: number
) {
  return NextResponse.json(
    {
      ok: false,
      codigo,
    },
    { status }
  );
}

export async function POST(request: Request) {
  try {
    // Verificar identidad
    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respuestaError("NO_AUTORIZADO", 401);
    }

    let decodedToken;

    try {
      const token = authorization.slice(7);

      decodedToken =
        await obtenerAdminAuth().verifyIdToken(token);
    } catch {
      return respuestaError("NO_AUTORIZADO", 401);
    }

    // Leer datos
    let body;

    try {
      body = await request.json();
    } catch {
      return respuestaError("DATOS_INVALIDOS", 400);
    }

    const nombre =
      typeof body?.nombre === "string"
        ? body.nombre.trim()
        : "";

    const empresa =
      typeof body?.empresa === "string"
        ? body.empresa.trim()
        : "";

    const plan = body?.plan;

    if (
      !nombre ||
      nombre.length > 120 ||
      !empresa ||
      empresa.length > 150 ||
      !["free", "basic", "professional"].includes(plan)
    ) {
      return respuestaError("DATOS_INVALIDOS", 400);
    }

    const db = obtenerAdminDb();

    const usuarioRef = db
      .collection("usuarios")
      .doc(decodedToken.uid);

    const createdAt = new Date().toISOString();

    // PLAN GRATIS
    if (plan === "free") {
      const empresaNormalizada =
        normalizarEmpresa(empresa);

      const empresaId = createHash("sha256")
        .update(empresaNormalizada)
        .digest("hex");

      const empresaRef = db
        .collection("empresasGratis")
        .doc(empresaId);

      const resultado = await db.runTransaction(
        async (transaction) => {
          const empresaDoc =
            await transaction.get(empresaRef);

          const usuarioDoc =
            await transaction.get(usuarioRef);

          if (usuarioDoc.exists) {
            return "usuario_existente";
          }

          if (empresaDoc.exists) {
            return "empresa_duplicada";
          }

          transaction.create(empresaRef, {
            empresaNormalizada,
            usuarioId: decodedToken.uid,
            createdAt,
          });

          transaction.create(usuarioRef, {
            uid: decodedToken.uid,
            nombre,
            empresa,
            email: decodedToken.email || "",
            plan: "free",
            estadoSuscripcion: "active",
            publicacionesRestantes: 1,
            videosRestantes: 0,
            createdAt,
          });

          return "creado";
        }
      );

      if (resultado === "empresa_duplicada") {
        return respuestaError(
          "EMPRESA_DUPLICADA",
          409
        );
      }

      if (resultado === "usuario_existente") {
        return respuestaError(
          "USUARIO_EXISTENTE",
          409
        );
      }
    } else {
      // PLANES DE PAGO
      // Crear perfil sin conceder créditos todavía

      try {
        await usuarioRef.create({
          uid: decodedToken.uid,
          nombre,
          empresa,
          email: decodedToken.email || "",
          plan,
          estadoSuscripcion: "pending_payment",
          publicacionesRestantes: 0,
          videosRestantes: 0,
          createdAt,
        });
      } catch (error: unknown) {
        const codigo =
          typeof error === "object" &&
          error !== null &&
          "code" in error
            ? error.code
            : undefined;

        if (
          codigo === 6 ||
          codigo === "6" ||
          codigo === "already-exists"
        ) {
          return respuestaError(
            "USUARIO_EXISTENTE",
            409
          );
        }

        throw error;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        codigo: "REGISTRO_COMPLETADO",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error en registro seguro:",
      error instanceof Error
        ? error.message
        : "Error desconocido"
    );

    return respuestaError("ERROR_SERVIDOR", 500);
  }
}