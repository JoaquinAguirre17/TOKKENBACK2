// index.js / server.js

import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import bcrypt from "bcryptjs";
import multer from "multer";

import mongoRoutes from "./routes/mongoRoutes.js";
import User from "./Models/User.js";

dotenv.config();

const app = express();

/* ----------------------------------------------------
   SEED USUARIOS DE ARRANQUE OPCIONAL
----------------------------------------------------- */
const seedUsers = async () => {
  try {
    if (!process.env.BOOTSTRAP_USERS) {
      return;
    }

    let users;

    try {
      users = JSON.parse(process.env.BOOTSTRAP_USERS);
    } catch {
      throw new Error("BOOTSTRAP_USERS debe contener JSON válido");
    }

    if (!Array.isArray(users) || users.length === 0) {
      throw new Error("BOOTSTRAP_USERS debe ser una lista no vacía");
    }

    for (const user of users) {
      if (
        !user.username ||
        !user.password ||
        !["owner", "admin", "vendedor"].includes(user.rol)
      ) {
        throw new Error("Configuración de usuario de arranque inválida");
      }

      const exists = await User.findOne({
        username: user.username,
      });

      if (!exists) {

        const hashedPassword =
          await bcrypt.hash(
            user.password,
            10
          );

        await User.create({

          username: user.username,

          password: hashedPassword,

          nombre: user.nombre,

          rol: user.rol,

        });

        console.log(
          `✅ Usuario creado: ${user.username}`
        );

      }

    }

  } catch (error) {

    console.error(
      "❌ Error creando usuarios:",
      error
    );

  }

};

/* ----------------------------------------------------
   ✅ CORS
---------------------------------------------------- */

const allowedOrigins = [

  "https://tokkencba.com",

  "https://www.tokkencba.com",

  "http://localhost:5173"

];

app.use(cors({

  origin: function (origin, callback) {

    if (
      !origin ||
      allowedOrigins.includes(origin)
    ) {

      callback(null, true);

    } else {
      callback(
        new Error("CORS bloqueado")
      );

    }

  },

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS"
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization"
  ],

  credentials: true,

}));

// OPTIONS Render
app.options("*", cors());

/* ----------------------------------------------------
   BODY PARSER
---------------------------------------------------- */

app.use(
  express.json({
    limit: "5mb"
  })
);

/* ----------------------------------------------------
   HEALTH CHECK
---------------------------------------------------- */

app.get(
  "/health",
  (_, res) => res.send("ok")
);

/* ----------------------------------------------------
   MONGO
---------------------------------------------------- */

const {
  MONGO_URI,
  PORT = 10000
} = process.env;

console.log(
  "MONGO_URI (masked):",
  (MONGO_URI || "")
    .replace(/:(.*?)@/, "://***@")
);

/* ----------------------------------------------------
   START SERVER
---------------------------------------------------- */

(async () => {

  try {

    if (!process.env.JWT_SECRET) {
      throw new Error(
        "JWT_SECRET no está definida"
      );
    }

    if (!MONGO_URI) {

      throw new Error(
        "MONGO_URI no está definida"
      );

    }

    if (!process.env.MP_WEBHOOK_SECRET) {
      console.warn(
        "MP_WEBHOOK_SECRET no está definida; el webhook Mercado Pago quedará bloqueado"
      );
    }

    await mongoose.connect(
      MONGO_URI,
      {

        dbName: "TOKKENBD",

        serverSelectionTimeoutMS: 20000,

        socketTimeoutMS: 45000,

        retryWrites: true,

      }
    );

    console.log(
      "✅ Conectado a MongoDB"
    );

    // ✅ CREAR USUARIOS
    await seedUsers();
    /*await updatePasswords();*/

    // ✅ RUTAS
    app.use("/api", mongoRoutes);

    app.use((error, _req, res, next) => {
      if (!error) {
        return next();
      }

      if (
        error instanceof multer.MulterError ||
        error.message?.startsWith("Solo se permiten")
      ) {
        return res.status(400).json({
          error: error.message,
        });
      }

      return res.status(500).json({
        error: "Error interno del servidor",
      });
    });

    // ✅ SERVER
    app.listen(PORT, () => {

      console.log(
        `🚀 Servidor listo en http://localhost:${PORT}`
      );

    });

  } catch (err) {

    console.error(
      "❌ Error conectando Mongo:",
      err.message
    );

    process.exit(1);

  }

})();

/* ----------------------------------------------------
   ERRORES GLOBALES
---------------------------------------------------- */

process.on(
  "unhandledRejection",
  (reason) => {

    console.error(
      "UNHANDLED REJECTION:",
      reason
    );

    process.exit(1);

  }
);