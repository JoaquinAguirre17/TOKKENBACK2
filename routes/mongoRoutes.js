// routes/mongoRoutes.js

import express from "express";
import multer from "multer";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { allowRoles } from "../middlewares/roleMiddleware.js";

const storage = multer.memoryStorage();

const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 20,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);

    if (!allowedTypes.has(file.mimetype)) {
      return callback(
        new Error("Solo se permiten JPG, PNG o WebP")
      );
    }

    callback(null, true);
  },
});

const excelUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = new Set([
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ]);
    const allowedExtensions = /\.(xlsx|xls)$/i;

    if (
      !allowedTypes.has(file.mimetype) &&
      !allowedExtensions.test(file.originalname)
    ) {
      return callback(
        new Error("Solo se permiten archivos XLS o XLSX")
      );
    }

    callback(null, true);
  },
});

import {
  /* =====================================================
     PRODUCTOS
  ===================================================== */

  getProducts,
  getProductById,
  getProductBySlug,
  searchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductImage,
  getVariantImage,
  /* =====================================================
     ÓRDENES
  ===================================================== */

  createOrder,
  createWebOrderMP,
  confirmOrder,
  listOrders,
  getOrderById,
  downloadOrderPDF,
  downloadWebOrderPDF,
  deleteOrder,
  obtenerWebOrder,
  obtenerWebOrderByReference,

  /* =====================================================
     MERCADO PAGO
  ===================================================== */

  mercadoPagoWebhook,

  /* =====================================================
     CAJA
  ===================================================== */

  obtenerVentasCierreCaja,
  exportarVentasExcel,
  obtenerVentasPorMes,
  crearIngreso,

  /* =====================================================
     EXCEL
  ===================================================== */

  exportarProductosExcel,
  importarExcel,

  /* =====================================================
     AUTH
  ===================================================== */

  login,
  logout,
  checkSession,

  /* =====================================================
     CASH CLOSURE
  ===================================================== */

  getCashClosureModal,
  createCashClosure,

  /* =====================================================
     PERSONAL
  ===================================================== */

  getPersonalReport,
  getPersonalDetail,
  cerrarSesionesAbandonadas,

} from "../controllers/MongoController.js";


const router = express.Router();


/* =====================================================
   AUTH
===================================================== */

router.post(
  "/auth/login",
  login
);

router.post(
  "/auth/check-session",
  checkSession
);

router.post(
  "/auth/logout",
  authMiddleware,
  logout
);


/* =====================================================
   PRODUCTOS
===================================================== */

router.get(
  "/products",
  getProducts
);

router.get(
  "/products/search",
  searchProducts
);

router.get(
  "/products/slug/:slug",
  getProductBySlug
);

router.get(
  "/products/export-excel",
  authMiddleware,
  allowRoles("owner", "admin"),
  exportarProductosExcel
);

router.get(
  "/products/:id/image/:index",
  getProductImage
);

router.get(
  "/products/:id/variant/:variantId/image",
  getVariantImage
);

router.get(
  "/products/:id",
  getProductById
);

router.post(
  "/products",
  authMiddleware,
  allowRoles("owner", "admin"),
  imageUpload.array("images"),
  createProduct
);

router.put(
  "/products/:id",
  authMiddleware,
  allowRoles("owner", "admin"),
  imageUpload.array("images"),
  updateProduct
);

router.delete(
  "/products/:id",
  authMiddleware,
  allowRoles("owner", "admin"),
  deleteProduct
);
/* =====================================================
   CREAR ORDEN WEB + MERCADO PAGO
===================================================== */

router.post(
  "/orders/web-mp",
  createWebOrderMP
);


/* =====================================================
   WEBHOOK MERCADO PAGO
===================================================== */

router.post(
  "/orders/web-mp/webhook",
  mercadoPagoWebhook
);


/* =====================================================
   ORDEN WEB POR ID
===================================================== */

router.get(
  "/orders/web/:id",
  obtenerWebOrder
);


/* =====================================================
   ORDEN WEB POR EXTERNAL REFERENCE
===================================================== */

router.get(
  "/orders/web/reference/:externalReference",
  obtenerWebOrderByReference
);


/* =====================================================
   PDF ORDEN WEB
===================================================== */

router.get(
  "/orders/web/:id/pdf",
  downloadWebOrderPDF
);


/* =====================================================
   ÓRDENES POS
===================================================== */

router.post(
  "/orders/confirm",
  authMiddleware,
  allowRoles("owner", "admin", "vendedor"),
  confirmOrder
);

router.post(
  "/orders",
  authMiddleware,
  allowRoles("owner", "admin", "vendedor"),
  createOrder
);


/* =====================================================
   CAJA
===================================================== */

router.get(
  "/orders/cierre-caja",
  authMiddleware,
  allowRoles("owner", "admin"),
  obtenerVentasCierreCaja
);

router.post(
  "/orders/export-excel",
  authMiddleware,
  allowRoles("owner", "admin"),
  exportarVentasExcel
);

router.get(
  "/orders/cierre-mes",
  authMiddleware,
  allowRoles("owner", "admin"),
  obtenerVentasPorMes
);

router.post(
  "/ingresos",
  authMiddleware,
  allowRoles("owner", "admin"),
  crearIngreso
);


/* =====================================================
   CASH CLOSURE
===================================================== */

router.get(
  "/orders/cash-closure",
  authMiddleware,
  allowRoles("owner", "admin"),
  getCashClosureModal
);

router.post(
  "/cash-closure",
  authMiddleware,
  allowRoles("owner", "admin"),
  createCashClosure
);


/* =====================================================
   ÓRDENES POS - CONSULTAS
===================================================== */

router.get(
  "/orders/:id/pdf",
  authMiddleware,
  allowRoles("owner", "admin"),
  downloadOrderPDF
);

router.get(
  "/orders/:id",
  authMiddleware,
  allowRoles("owner", "admin", "vendedor"),
  getOrderById
);

router.delete(
  "/orders/:id",
  authMiddleware,
  allowRoles("owner", "admin"),
  deleteOrder
);

router.get(
  "/orders",
  authMiddleware,
  allowRoles("owner", "admin", "vendedor"),
  listOrders
);


/* =====================================================
   IMPORTAR PRODUCTOS EXCEL
===================================================== */

router.post(
  "/products/import-excel",
  authMiddleware,
  allowRoles("owner", "admin"),
  excelUpload.single("archivo"),
  importarExcel
);


/* =====================================================
   PERSONAL
===================================================== */

router.post(
  "/personal/cerrar-abandonadas",
  authMiddleware,
  allowRoles("owner", "admin"),
  cerrarSesionesAbandonadas
);

router.get(
  "/personal/report",
  authMiddleware,
  allowRoles("owner", "admin"),
  getPersonalReport
);

router.get(
  "/personal/detail/:username",
  authMiddleware,
  allowRoles("owner", "admin"),
  getPersonalDetail
);


/* =====================================================
   EXPORTAR
===================================================== */

export default router;