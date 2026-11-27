import { generateToken } from "../config/token.js";
import User from "../models/user.model.js";

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body || {};
    const apiKey = process.env.FIREBASE_WEB_API_KEY;

    if (!idToken || typeof idToken !== "string") {
      return res.status(400).json({ message: "Firebase ID token is required." });
    }
    if (!apiKey) {
      return res.status(503).json({ message: "Firebase authentication is not configured on the server." });
    }

    const firebaseResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    const firebaseData = await firebaseResponse.json();

    if (!firebaseResponse.ok || !firebaseData.users?.length) {
      return res.status(401).json({ message: "Invalid or expired Google sign-in token." });
    }

    const firebaseUser = firebaseData.users[0];
    const email = firebaseUser.email?.trim().toLowerCase();
    const name = firebaseUser.displayName?.trim() || email?.split("@")[0];

    if (!email || firebaseUser.emailVerified !== true) {
      return res.status(401).json({ message: "A verified Google email address is required." });
    }

    const user = await User.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, name } },
      { new: true, upsert: true, runValidators: true }
    );

    const token = await generateToken(user._id, res);
    return res.status(200).json({ user, token });
  } catch (error) {
    console.error("Google authentication failed:", error.message);
    return res.status(500).json({ message: "Unable to complete Google authentication." });
  }
};

export const logout = async (_req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  });
  return res.status(200).json({ message: "Logout successful." });
};
