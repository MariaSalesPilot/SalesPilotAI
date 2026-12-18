import { NextResponse } from "next/server";
import { createHash } from "crypto";

import {
  obtenerAdminAuth,
  obtenerAdminDb,
} from "../../../lib/firebase-admin";

export const runtime = "nodejs";

// Normalizar el nombre de la empresa
function normalizarEmpresa(nombre: string) {
  return nombre
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export async function POST(request: Request) {
  try {
    // Verificar la identidad del usuario
    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);

    const decodedToken =
      await obtenerAdminAuth().verifyIdToken(token);

    // Obtener los datos del registro
    const body = await request.json();

    const nombre =
      typeof body.nombre === "string"
        ? body.nombre.trim()
        : "";

    const empresa =
      typeof body.empresa === "string"
        ? body.empresa.trim()
        : "";

    const plan = body.plan;

    if (
      !nombre ||
      nombre.length > 120 ||
      !empresa ||
      empresa.length > 150
    ) {
      return NextResponse.json(
        { error: "Datos de registro no válidos" },
        { status: 400 }
      );
    }

    // Esta operación reserva únicamente el plan Gratis.
    if (plan !== "free") {
      return NextResponse.json(
        {
          error:
            "Esta operación es exclusiva del plan Gratis",
        },
        { status: 400 }
      );
    }

    const empresaNormalizada =
      normalizarEmpresa(empresa);

    const empresaId = createHash("sha256")
      .update(empresaNormalizada)
      .digest("hex");

    const db = obtenerAdminDb();

    const empresaRef = db
      .collection("empresasGratis")
      .doc(empresaId);

    const usuarioRef = db
      .collection("usuarios")
      .doc(decodedToken.uid);

    // Comprobar y reservar la empresa de forma atómica
    const resultado = await db.runTransaction(
      async (transaction) => {
        const empresaDoc =
          await transaction.get(empresaRef);

        const usuarioDoc =
          await transaction.get(usuarioRef);

        // Evitar registrar de nuevo al mismo usuario
        if (usuarioDoc.exists) {
          return "usuario_existente";
        }

        // La empresa ya utilizó su cuenta gratuita
        if (empresaDoc.exists) {
          return "empresa_duplicada";
        }

        // Reservar el beneficio gratuito
        transaction.create(empresaRef, {
          empresaNormalizada,
          usuarioId: decodedToken.uid,
          createdAt: new Date().toISOString(),
        });

        // Crear el perfil gratuito
        transaction.create(usuarioRef, {
          uid: decodedToken.uid,
          nombre,
          empresa,
          email: decodedToken.email || "",
          plan: "free",
          publicacionesRestantes: 1,
          videosRestantes: 0,
          createdAt: new Date().toISOString(),
        });

        return "creado";
      }
    );

    if (resultado === "empresa_duplicada") {
      return NextResponse.json(
        {
          error:
            "Esta empresa ya tiene una cuenta gratuita en SalesPilot AI.",
          codigo: "EMPRESA_DUPLICADA",
        },
        { status: 409 }
      );
    }

    if (resultado === "usuario_existente") {
      return NextResponse.json(
        {
          error:
            "Este usuario ya tiene un perfil registrado.",
          codigo: "USUARIO_EXISTENTE",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        mensaje: "Registro gratuito completado",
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

    return NextResponse.json(
      {
        error:
          "No se pudo completar el registro.",
      },
      { status: 500 }
    );
  }
}