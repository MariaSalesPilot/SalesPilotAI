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
        solicitudId,
        idioma,
        empresa,
        descripcion,
        objetivo,
        canalesSeleccionados,
      } = body ?? {};

    if (
      typeof solicitudId !== "string" ||
      !["es", "de", "en"].includes(idioma) ||
      ! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(solicitudId) ||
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

    // 4. Reservar un crédito sin duplicar solicitudes

    const generacionRef = db
      .collection("generacionesIA")
      .doc(`${decodedToken.uid}_${solicitudId}`);

    const resultado = await db.runTransaction(
      async (transaction) => {
        // Leer primero los documentos
        const generacionDoc =
          await transaction.get(generacionRef);

        const usuarioDoc =
          await transaction.get(usuarioRef);

        // Comprobar si la solicitud ya existe
        if (generacionDoc.exists) {
          const generacion = generacionDoc.data();

          if (generacion?.estado === "completada") {
            return "SOLICITUD_COMPLETADA";
          }

          if (generacion?.estado === "procesando") {
            return "SOLICITUD_EN_PROCESO";
          }

          return "SOLICITUD_EXISTENTE";
        }

        // Comprobar usuario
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

        // Comprobar suscripción
        if (
          !["free", "basic", "professional"].includes(plan) ||
          estado !== "active"
        ) {
          return "SUSCRIPCION_INACTIVA";
        }

        // Comprobar créditos
        const restantes =
          data?.publicacionesRestantes;

        if (
          typeof restantes !== "number" ||
          !Number.isInteger(restantes) ||
          restantes <= 0
        ) {
          return "SIN_CREDITOS";
        }

        // Descontar un solo crédito
        transaction.update(usuarioRef, {
          publicacionesRestantes: restantes - 1,
        });

        // Registrar la solicitud
        transaction.create(generacionRef, {
          usuarioId: decodedToken.uid,
          solicitudId,
          estado: "procesando",
          creditoReservado: true,
          createdAt: new Date().toISOString(),
        });

        return "AUTORIZADO";
      }
    );

    // Comprobar solicitudes anteriores
      if (resultado !== "AUTORIZADO") {

        // Recuperar una generación ya completada
        if (resultado === "SOLICITUD_COMPLETADA") {

          const generacionDoc = await generacionRef.get();
          const generacion = generacionDoc.data();

          if (
            generacion?.estado === "completada" &&
            typeof generacion.resultado === "string"
          ) {
            return Response.json({
              ok: true,
              result: generacion.resultado,
              recuperada: true,
            });
          }

          return respuestaError("ERROR_SERVIDOR", 500);
        }

        // Una generación todavía está procesándose
        if (resultado === "SOLICITUD_EN_PROCESO") {
          return respuestaError(
            "SOLICITUD_EN_PROCESO",
            409
          );
        }

        // Otros estados de solicitudes existentes
        if (resultado === "SOLICITUD_EXISTENTE") {
          return respuestaError(
            "SOLICITUD_EXISTENTE",
            409
          );
        }

        return respuestaError(resultado, 403);
      }

    // 5. Generar contenido

    try {
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const idiomaGeneracion =
      idioma === "de"
        ? "alemán"
        : idioma === "en"
        ? "inglés"
        : "español";

      const prompt = ` IMPORTANTE: Genera toda la propuesta y las publicaciones en ${idiomaGeneracion}.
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

      // Guardar la generación completada
      await generacionRef.update({
        estado: "completada",
        resultado: contenido,
        creditoReservado: false,
        creditoDevuelto: false,
        updatedAt: new Date().toISOString(),
      });

      // Devolver el resultado al usuario
      return Response.json({
        ok: true,
        result: contenido,
      });

    } catch (error) {
      console.error("Error de generación:", error);

      // Devolver el crédito reservado si falla
            try {
        await db.runTransaction(async (transaction) => {
          const generacionDoc =
            await transaction.get(generacionRef);

          if (!generacionDoc.exists) {
            return;
          }

          const generacion = generacionDoc.data();

          // No devolver créditos dos veces
          if (
            generacion?.estado !== "procesando" ||
            generacion?.creditoReservado !== true
          ) {
            return;
          }

          const usuarioDoc =
            await transaction.get(usuarioRef);

          if (!usuarioDoc.exists) {
            return;
          }

          const restantes =
            usuarioDoc.data()?.publicacionesRestantes;

          if (
            typeof restantes !== "number" ||
            !Number.isInteger(restantes) ||
            restantes < 0
          ) {
            throw new Error("Contador de créditos inválido");
          }

          // Devolver el crédito
          transaction.update(usuarioRef, {
            publicacionesRestantes: restantes + 1,
          });

          // Registrar la devolución
          transaction.update(generacionRef, {
            estado: "fallida",
            creditoReservado: false,
            creditoDevuelto: true,
            updatedAt: new Date().toISOString(),
          });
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