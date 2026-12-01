import "dotenv/config";
import jwt from "jsonwebtoken";
import User from "../Models/User.js";
import UserSession from "../Models/UserSession.js";

const JWT_SECRET = process.env.JWT_SECRET;

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (token && JWT_SECRET) {
      let decoded;

      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch {
        decoded = null;
      }

      if (decoded) {
        const user = await User.findById(decoded.id)
          .select("_id username nombre rol activo");

        if (user && user.activo !== false) {
          req.user = {
            id: user._id,
            username: user.username,
            nombre: user.nombre,
            rol: user.rol,
          };
          return next();
        }
      }
    }

    const sessionId =
      req.body?.sessionId ||
      req.headers["x-session-id"];

    if (typeof sessionId !== "string" || !sessionId) {
      return res.status(401).json({
        error: "Autenticacion requerida",
      });
    }

    const session = await UserSession.findOne({
      sessionId,
      active: true,
    });

    if (!session) {
      return res.status(401).json({
        error: "Sesion invalida o expirada",
      });
    }

    if (
      !session.loginAt ||
      Date.now() - session.loginAt.getTime() >= 6 * 60 * 60 * 1000
    ) {
      session.active = false;
      session.logoutAt = new Date();
      await session.save();
      return res.status(401).json({
        error: "Sesion invalida o expirada",
      });
    }

    const user = await User.findById(session.userId)
      .select("_id username nombre rol activo");

    if (!user || user.activo === false) {
      session.active = false;
      session.logoutAt = new Date();
      await session.save();
      return res.status(401).json({
        error: "Usuario invalido o deshabilitado",
      });
    }

    req.user = {
      id: user._id,
      username: user.username,
      nombre: user.nombre,
      rol: user.rol,
    };

    next();
  } catch (error) {
    console.error("Error autenticando solicitud:", error.message);
    return res.status(500).json({
      error: "No se pudo validar la credencial",
    });
  }
};