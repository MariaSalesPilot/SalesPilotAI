import OpenAI from "openai";
import {
  obtenerAdminAuth,
  obtenerAdminDb,
} from "../../../lib/firebase-admin";

export const runtime = "nodejs";


const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
async function devolverCreditoVideo(
  usuarioId: string,
  solicitudId: string
) {
  const db = obtenerAdminDb();

  const usuarioRef = db
    .collection("usuarios")
    .doc(usuarioId);

  const videoRef = db
    .collection("generacionesVideo")
    .doc(`${usuarioId}_${solicitudId}`);

  await db.runTransaction(async (transaction) => {
    const videoDoc =
      await transaction.get(videoRef);

    const usuarioDoc =
      await transaction.get(usuarioRef);

    if (!videoDoc.exists || !usuarioDoc.exists) {
      return;
    }

    const video = videoDoc.data();

    if (
      video?.estado !== "procesando" ||
      video?.creditoReservado !== true
    ) {
      return;
    }

    const restantes =
      usuarioDoc.data()?.videosRestantes;

    if (
      typeof restantes !== "number" ||
      !Number.isInteger(restantes) ||
      restantes < 0
    ) {
      throw new Error("Contador de vídeos inválido");
    }

    transaction.update(usuarioRef, {
      videosRestantes: restantes + 1,
    });

    transaction.update(videoRef, {
      estado: "fallida",
      creditoReservado: false,
      creditoDevuelto: true,
      updatedAt: new Date().toISOString(),
    });
  });
}

export async function POST(req: Request) {
  let usuarioIdParaDevolucion: string | null = null;
let solicitudIdParaDevolucion: string | null = null;
  const db = obtenerAdminDb();

  try {

    // Verificar la identidad del usuario
    const authorization =
      req.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return Response.json(
        { codigo: "NO_AUTORIZADO" },
        { status: 401 }
      );
    }

    let decodedToken;

    try {
      const token = authorization.slice(7);

      decodedToken =
        await obtenerAdminAuth().verifyIdToken(token);
    } catch {
      return Response.json(
        { codigo: "NO_AUTORIZADO" },
        { status: 401 }
      );
    }

    // Obtener los datos de la solicitud
    const {
      formato,
      descripcion,
      duracion,
      cantidadImagenes,
      solicitudId,
      idioma,
    } = await req.json();

    // Validar los datos de la solicitud
    if (
      typeof formato !== "string" ||
      !formato.trim() ||
      typeof descripcion !== "string" ||
      !descripcion.trim() ||
      typeof duracion !== "string" ||
      !duracion.trim() ||
      typeof solicitudId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(solicitudId) ||
      !["es", "de", "en"].includes(idioma) ||
      typeof cantidadImagenes !== "number" ||
      !Number.isInteger(cantidadImagenes) ||
      cantidadImagenes < 0
    ) {
      return Response.json(
        {
          ok: false,
          codigo: "DATOS_INVALIDOS",
        },
        { status: 400 }
      );
    }

    // Obtener el perfil del usuario
 const usuarioRef = db
  .collection("usuarios")
  .doc(decodedToken.uid);

    const usuarioDoc = await usuarioRef.get();

    if (!usuarioDoc.exists) {
      return Response.json(
        {
          ok: false,
          codigo: "SIN_PERFIL",
        },
        { status: 403 }
      );
    }

    const datosUsuario = usuarioDoc.data();

    if (
      datosUsuario?.plan !== "professional" ||
      datosUsuario?.estadoSuscripcion !== "active"
    ) {
      return Response.json(
        {
          ok: false,
          codigo: "SUSCRIPCION_INACTIVA",
        },
        { status: 403 }
      );
    }

   // Reservar un crédito de vídeo sin duplicados

const videoRef = db
  .collection("generacionesVideo")
  .doc(`${decodedToken.uid}_${solicitudId}`);

const resultado = await db.runTransaction(
  async (transaction) => {
    const videoDoc =
      await transaction.get(videoRef);

    const usuarioDoc =
      await transaction.get(usuarioRef);

    // Evitar solicitudes repetidas
    if (videoDoc.exists) {
      const video = videoDoc.data();

      if (video?.estado === "completada") {
        return "SOLICITUD_COMPLETADA";
      }

      if (video?.estado === "procesando") {
        return "SOLICITUD_EN_PROCESO";
      }

      return "SOLICITUD_EXISTENTE";
    }

    if (!usuarioDoc.exists) {
      return "SIN_PERFIL";
    }

    const usuario = usuarioDoc.data();

    if (
      usuario?.plan !== "professional" ||
      usuario?.estadoSuscripcion !== "active"
    ) {
      return "SUSCRIPCION_INACTIVA";
    }

    const restantes = usuario?.videosRestantes;

        if (
          typeof restantes !== "number" ||
          !Number.isInteger(restantes) ||
          restantes <= 0
        ) {
          return "SIN_VIDEOS";
        }

        // Descontar un crédito
        transaction.update(usuarioRef, {
          videosRestantes: restantes - 1,
        });

        // Registrar solicitud
        transaction.create(videoRef, {
          usuarioId: decodedToken.uid,
          solicitudId,
          estado: "procesando",
          creditoReservado: true,
          createdAt: new Date().toISOString(),
        });

        return "AUTORIZADO";
      }
    );

    // Gestionar solicitudes existentes
    if (resultado !== "AUTORIZADO") {
      if (resultado === "SOLICITUD_COMPLETADA") {
        const videoDoc = await videoRef.get();
        const video = videoDoc.data();

        if (
          video?.estado === "completada" &&
          typeof video.resultado === "string"
        ) {
          return Response.json({
            ok: true,
            result: video.resultado,
            recuperada: true,
          });
        }
      }

      if (
        resultado === "SOLICITUD_EN_PROCESO" ||
        resultado === "SOLICITUD_EXISTENTE"
      ) {
        return Response.json(
          { ok: false, codigo: resultado },
          { status: 409 }
        );
      }

      return Response.json(
        { ok: false, codigo: resultado },
        { status: 403 }
      );
    }

    const idiomaGeneracion =
  idioma === "de"
    ? "alemán"
    : idioma === "en"
    ? "inglés"
    : "español";

    const prompt = `
    IMPORTANTE: Genera todo el contenido en ${idiomaGeneracion}.

    Eres un experto en Video Marketing.

    Información recibida:

    Formato:
    ${formato}

    Descripción del negocio:
    ${descripcion}

    Duración:
    ${duracion}

    Cantidad de imágenes:
    ${cantidadImagenes}

    Genera:

    1. Título del vídeo.
    2. Guion completo.
    3. Escena por escena.
    4. Texto para Instagram.
    5. Texto para Facebook.
    6. Texto para WhatsApp.
    7. Llamada a la acción.
    8. 5 hashtags.

    Devuelve el contenido bien estructurado.
    `;

    const completion =
      await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "Eres un especialista en Video Marketing y contenido para redes sociales.",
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
        throw new Error("Respuesta vacía de OpenAI");
      }

      // Guardar el resultado generado
      await videoRef.update({
        estado: "completada",
        resultado: contenido,
        creditoReservado: false,
        creditoDevuelto: false,
        updatedAt: new Date().toISOString(),
      });

      // Enviar resultado al usuario
      return Response.json({
        ok: true,
        result: contenido,
      });

  } catch (error) {
  console.error("Error generando vídeo:", error);

  // Devolver el crédito si la solicitud fue reservada
if (
  usuarioIdParaDevolucion &&
  solicitudIdParaDevolucion
) {
  try {
    await devolverCreditoVideo(
      usuarioIdParaDevolucion,
      solicitudIdParaDevolucion
    );
  } catch (refundError) {
    console.error(
      "Error al devolver crédito de vídeo:",
      refundError
    );
  }
}

  return Response.json(
    {
      ok: false,
      codigo: "ERROR_GENERACION_VIDEO",
    },
    { status: 500 }
  );
}
}