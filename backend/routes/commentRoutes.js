import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware.js'
import { listComments, createComment, deleteComment } from '../controllers/commentController.js'

const router = Router()

router.get('/posts/:postId/comments', listComments)
router.post('/posts/:postId/comments', requireAuth, createComment)
router.delete('/comments/:id', requireAuth, deleteComment)

export default router
