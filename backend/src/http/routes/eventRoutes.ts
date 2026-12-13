import { Router } from 'express';
import type { AuthService } from '../../services/AuthService';
import type { BookingService } from '../../services/BookingService';
import type { EventService } from '../../services/EventService';
import { authenticate, currentUser, requireAdmin } from '../middleware/authenticate';

/** All event routes require a signed-in user; mutations additionally require an admin. */
export function eventRoutes(authService: AuthService, eventService: EventService, bookingService: BookingService) {
  const router = Router();
  router.use(authenticate(authService));

  router.get('/', async (_req, res) => {
    res.json({ events: await eventService.listUpcoming() });
  });

  // Declared before "/:id" so "search" is not treated as an id.
  router.get('/search', async (req, res) => {
    res.json({ events: await eventService.search(req.query) });
  });

  router.get('/:id', async (req, res) => {
    res.json({ event: await eventService.getById(req.params.id) });
  });

  router.post('/', requireAdmin, async (req, res) => {
    res.status(201).json({ event: await eventService.create(req.body) });
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    res.json({ event: await eventService.update(req.params.id, req.body) });
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    await eventService.delete(req.params.id);
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, async (req, res) => {
    res.json({ event: await eventService.addSeats(req.params.id, req.body) });
  });

  router.post('/:id/book', async (req, res) => {
    const booking = await bookingService.book(currentUser(req).id, req.params.id, req.body);
    res.status(201).json({ booking });
  });

  return router;
}
