import jwt from "jsonwebtoken";

export const isAuth = (req, res, next) => {
  try {
    let token = req.cookies?.token;
    const authHeader = req.headers.authorization;

    if (!token && authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    }
    if (!token) {
      return res.status(401).json({ message: "Authentication required." });
    }
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");
      return res.status(503).json({ message: "Authentication service is not configured." });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.userId) {
      return res.status(401).json({ message: "Invalid authentication token." });
    }

    req.userId = payload.userId;
    return next();
  } catch (_error) {
    return res.status(401).json({ message: "Invalid or expired authentication token." });
  }
};
