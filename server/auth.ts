import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import type { User } from "@shared/schema";

// Remove sensitive fields before returning to client
function sanitizeUser(user: any) {
  if (!user) return user;
  const { password, ...safe } = user;
  return safe;
}

export function setupAuth(app: Express) {
  /**
   * IMPORTANT:
   * - Do NOT mount session() here.
   * - Session middleware is mounted in server/index.ts
   */
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);

        // NOTE: For production, use bcrypt.compare().
        if (!user || user.password !== password) {
          return done(null, false, { message: "Sai tài khoản hoặc mật khẩu" });
        }

        // Optional approval checks if you use them
        if ((user as any).approvalStatus === "pending") {
          return done(null, false, { message: "Tài khoản đang chờ duyệt" });
        }
        if ((user as any).approvalStatus === "rejected") {
          return done(null, false, { message: "Tài khoản đã bị từ chối" });
        }

        return done(null, user);
      } catch (err) {
        return done(err as any);
      }
    }),
  );

  passport.serializeUser((user, done) => {
    done(null, (user as User).id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || false);
    } catch (err) {
      done(err as any);
    }
  });

  // Register
  app.post("/api/register", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username } = req.body as any;
      const existing = await storage.getUserByUsername(username);
      if (existing) return res.status(400).send("Username already exists");

      // create user
      const user = await storage.createUser({
        ...(req.body as any),
        approvalStatus: "pending",
      });

      return res.json({
        message: "Đăng ký thành công! Tài khoản đang chờ duyệt.",
        pending: true,
        user: sanitizeUser(user),
      });
    } catch (err) {
      next(err);
    }
  });

  // Login (THIS must create Set-Cookie: sid=...)
  app.post("/api/login", (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(401).json({ message: info?.message || "Đăng nhập thất bại" });
      }

      req.login(user, (err) => {
        if (err) return next(err);

        // Touch session to ensure it's saved
        try {
          (req as any).session?.touch?.();
          // Optional: store minimal user for custom middlewares
          (req as any).session.user = { id: user.id, role: user.role };
        } catch {}

        return res.json(sanitizeUser(user));
      });
    })(req, res, next);
  });

  // Logout
  app.post("/api/logout", (req: Request, res: Response, next: NextFunction) => {
    req.logout((err) => {
      if (err) return next(err);

      const sess = (req as any).session;
      if (sess?.destroy) {
        sess.destroy(() => {
          res.clearCookie("sid", { path: "/" });
          res.sendStatus(200);
        });
      } else {
        res.clearCookie("sid", { path: "/" });
        res.sendStatus(200);
      }
    });
  });

  // Current user
  app.get("/api/user", (req: Request, res: Response) => {
    if (req.isAuthenticated && req.isAuthenticated()) {
      return res.json(sanitizeUser(req.user));
    }
    return res.status(401).send("Unauthorized");
  });
}
