export const allowRoles =
  (...roles) =>
  (req, res, next) => {

    if (!req.user) {
      return res.status(401).json({
        error: "Autenticacion requerida",
      });
    }

    if (
      !roles.includes(req.user.rol)
    ) {
      return res.status(403).json({
        error: "Sin permisos",
      });
    }

    next();

  };