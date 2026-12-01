import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import { allowRoles } from "../middlewares/roleMiddleware.js";
import User from "../Models/User.js";

test("allowRoles rejects users without authentication", () => {
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };

  let nextCalled = false;
  allowRoles("owner")({}, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test("allowRoles accepts an authorized role", () => {
  const res = {
    statusCode: 200,
  };
  let nextCalled = false;

  allowRoles("owner", "admin")(
    { user: { rol: "admin" } },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});

test("authMiddleware validates a signed JWT", async () => {
  process.env.JWT_SECRET = "test-secret-at-least-32-characters";
  const { authMiddleware } =
    await import("../middlewares/authMiddleware.js");
  const token = jwt.sign(
    { id: "507f1f77bcf86cd799439011", rol: "admin", username: "test" },
    process.env.JWT_SECRET
  );

  const req = {
    headers: {
      authorization: `Bearer ${token}`,
    },
  };
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  let nextCalled = false;

  const originalFindById = User.findById;

  User.findById = () => ({
    select: async () => ({
      _id: "507f1f77bcf86cd799439011",
      username: "test",
      nombre: "Test",
      rol: "admin",
      activo: true,
    }),
  });

  try {
    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.rol, "admin");
  } finally {
    User.findById = originalFindById;
  }
});
