import OpenAI from "openai";

import {
  obtenerAdminAuth,
  obtenerAdminDb,
} from "../../../lib/firebase-admin";

export const runtime = "nodejs";

function respuestaError(
  codigo: string,
  status: number
) {
  return Response.json(
    {
      ok: false,
      codigo,
    },
    { status }
  );
}

export async function POST(req: Request) {
  try {
    // 1. Verificar autenticación

    const authorization =
      req.headers.get("authorization");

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

    // 2. Validar los datos recibidos

    let body;

    try {
      body = await req.json();
    } catch {
      return respuestaError("DATOS_INVALIDOS", 400);
    }

    const {
      empresa,
      descripcion,
      objetivo,
      canalesSeleccionados,
    } = body ?? {};

    if (
      typeof empresa !== "string" ||
      !empresa.trim() ||
      empresa.length > 150 ||
      typeof descripcion !== "string" ||
      !descripcion.trim() ||
      descripcion.length > 3000 ||
      typeof objetivo !== "string" ||
      objetivo.length > 500 ||
      !Array.isArray(canalesSeleccionados) ||
      canalesSeleccionados.length > 5 ||
      !canalesSeleccionados.every(
        (canal: unknown) =>
          typeof canal === "string" &&
          canal.length <= 50
      )
    ) {
      return respuestaError("DATOS_INVALIDOS", 400);
    }

    // 3. Consultar perfil

    const db = obtenerAdminDb();

    const usuarioRef = db
      .collection("usuarios")
      .doc(decodedToken.uid);

    // 4. Reservar un crédito de forma atómica

    const resultado = await db.runTransaction(
      async (transaction) => {
        const usuarioDoc =
          await transaction.get(usuarioRef);

        if (!usuarioDoc.exists) {
          return "SIN_PERFIL";
        }

        const data = usuarioDoc.data();

        const plan = data?.plan;

        const estado =
          data?.estadoSuscripcion ??
          (plan === "free"
            ? "active"
            : "pending_payment");

        if (
          !["free", "basic", "professional"].includes(plan) ||
          estado !== "active"
        ) {
          return "SUSCRIPCION_INACTIVA";
        }

        const restantes =
          data?.publicacionesRestantes;

        if (
          typeof restantes !== "number" ||
          !Number.isInteger(restantes) ||
          restantes <= 0
        ) {
          return "SIN_CREDITOS";
        }

        transaction.update(usuarioRef, {
          publicacionesRestantes: restantes - 1,
        });

        return "AUTORIZADO";
      }
    );

    if (resultado !== "AUTORIZADO") {
      return respuestaError(resultado, 403);
    }

    // 5. Generar contenido

    try {
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const prompt = `
Eres un experto en marketing digital, redes sociales y generación de contenido comercial.

Información del negocio:

Empresa: ${empresa}

Descripción:
${descripcion}

Objetivo:
${objetivo}

Canales seleccionados:
${canalesSeleccionados.join(", ")}

Genera una propuesta profesional incluyendo:

1. Resumen estratégico.
2. Objetivo principal.
3. Una publicación para cada canal seleccionado.
4. Llamado a la acción.
5. 5 hashtags relevantes.
6. Recomendaciones para mejorar el alcance.

Devuelve el texto bien organizado y atractivo para el cliente.
`;

      const completion =
        await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "Eres un especialista en marketing digital para pequeñas y medianas empresas.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.8,
          max_tokens: 1500,
        });

      const contenido =
        completion.choices[0]?.message?.content;

      if (!contenido) {
        throw new Error("Respuesta vacía");
      }

      return Response.json({
        ok: true,
        result: contenido,
      });

    } catch (error) {
      console.error("Error de generación:", error);

      // Devolver el crédito reservado si falla
      try {
        const admin =
          await import("firebase-admin/firestore");

        await usuarioRef.update({
          publicacionesRestantes:
            admin.FieldValue.increment(1),
        });
      } catch (refundError) {
        console.error(
          "Error al devolver crédito:",
          refundError
        );
      }

      return respuestaError(
        "ERROR_GENERACION",
        500
      );
    }

  } catch (error) {
    console.error(
      "Error API generar:",
      error
    );

    return respuestaError("ERROR_SERVIDOR", 500);
  }
}