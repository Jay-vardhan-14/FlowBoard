import { Router, Request, Response } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { registerSchema, loginSchema, refreshSchema, updateProfileSchema } from '../schemas/auth.schema';
import * as authService from '../services/auth.service';
import { config } from '../config';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// --- Google OAuth Setup ---
if (config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        callbackURL: config.GOOGLE_CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const result = await authService.googleAuth({
            googleId: profile.id,
            email: profile.emails?.[0]?.value || '',
            fullName: profile.displayName || '',
            avatarUrl: profile.photos?.[0]?.value,
          });
          done(null, result as unknown as Express.User);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );
}

// POST /register
router.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  }
);

// POST /login
router.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.login(req.body);
    res.status(200).json(result);
  }
);

// POST /refresh
router.post(
  '/refresh',
  authRateLimiter,
  validate({ body: refreshSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const tokens = await authService.refreshToken(req.body.refreshToken);
    res.status(200).json(tokens);
  }
);

// GET /me
router.get(
  '/me',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    const user = await authService.getProfile(req.user!.userId);
    res.status(200).json({ user });
  }
);

// PATCH /me
router.patch(
  '/me',
  authenticate,
  validate({ body: updateProfileSchema }),
  async (req: Request, res: Response): Promise<void> => {
    const user = await authService.updateProfile(req.user!.userId, req.body);
    res.status(200).json({ user });
  }
);

// GET /google — initiate OAuth flow
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// GET /google/callback
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  (req: Request, res: Response): void => {
    const result = req.user as unknown as { tokens: { accessToken: string; refreshToken: string } };
    // Redirect to frontend with tokens as query params
    const params = new URLSearchParams({
      accessToken: result.tokens.accessToken,
      refreshToken: result.tokens.refreshToken,
    });
    res.redirect(`${config.CORS_ORIGIN}/auth/callback?${params.toString()}`);
  }
);

export default router;
