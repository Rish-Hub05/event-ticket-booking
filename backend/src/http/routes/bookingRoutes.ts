import { Router } from 'express';
import type { AuthService } from '../../services/AuthService';
import type { BookingService } from '../../services/BookingService';
import { authenticate, currentUser } from '../middleware/authenticate';

export function bookingRoutes(authService: AuthService, bookingService: BookingService) {
  const router = Router();
  router.use(authenticate(authService));

  router.get('/me', async (req, res) => {
    res.json({ bookings: await bookingService.listForUser(currentUser(req).id) });
  });

  router.post('/:id/cancel', async (req, res) => {
    res.json({ booking: await bookingService.cancel(currentUser(req).id, req.params.id) });
  });

  return router;
}
