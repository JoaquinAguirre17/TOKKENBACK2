import mongoose from "mongoose";
import Product from "../Models/Product.js";

export const adjustStock = async (session, items, factor) => {
  const ownsSession = !session;
  const activeSession = session || await mongoose.startSession();

  const applyAdjustments = async () => {
    for (const item of items) {
      const product = await Product
        .findById(item.productId)
        .session(activeSession);

      if (!product) {
        throw new Error(
          `Producto no encontrado: ${item.productId}`
        );
      }

      if (
        !Array.isArray(product.variants) ||
        product.variants.length === 0
      ) {
        throw new Error(
          `Producto sin variantes: ${product.title}`
        );
      }

      const quantity = Number(item.qty);

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new Error(
          `Cantidad inválida para ${product.title}`
        );
      }

      let variant = null;

      if (item.variantId) {
        variant = product.variants.find(
          (candidate) =>
            String(candidate._id) === String(item.variantId)
        );
      }

      if (!variant && item.variantSku) {
        variant = product.variants.find(
          (candidate) =>
            String(candidate.sku) === String(item.variantSku)
        );
      }

      if (!variant) {
        throw new Error(
          `Variante no encontrada para ${product.title}`
        );
      }

      const currentStock = Number(variant.stock || 0);
      const newStock = currentStock + quantity * factor;

      if (newStock < 0) {
        throw new Error(
          `Stock insuficiente para ${product.title} - variante ${variant.sku}`
        );
      }

      variant.stock = newStock;

      await product.save({
        session: activeSession,
      });
    }
  };

  if (!ownsSession) {
    await applyAdjustments();
    return;
  }

  try {
    await activeSession.withTransaction(applyAdjustments);
  } finally {
    await activeSession.endSession();
  }
};
