import { Router } from 'express';
import type { AuthService } from '../../services/AuthService';
import { authenticate, currentUser } from '../middleware/authenticate';

export function authRoutes(authService: AuthService) {
  const router = Router();

  router.post('/register', async (req, res) => {
    res.status(201).json(await authService.register(req.body));
  });

  router.post('/login', async (req, res) => {
    res.json(await authService.login(req.body));
  });

  router.get('/me', authenticate(authService), (req, res) => {
    res.json({ user: currentUser(req) });
  });

  return router;
}
