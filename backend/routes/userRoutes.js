import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware.js'
import { getPublicProfile, getOwnProfile, updateOwnProfile } from '../controllers/userController.js'

const router = Router()

router.get('/me', requireAuth, getOwnProfile)
router.put('/me', requireAuth, updateOwnProfile)
router.get('/:id', getPublicProfile)

export default router
