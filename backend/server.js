
import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import pool from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import postRoutes from './routes/postRoutes.js'
import commentRoutes from './routes/commentRoutes.js'
import userRoutes from './routes/userRoutes.js'

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}))

app.use(express.json())

// Health check + PostgreSQL connection test
app.get('/api/health', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW()')

    res.status(200).json({
      success: true,
      message: 'Blog Auth API is running',
      database: 'Connected',
      serverTime: result.rows[0].now
    })
  } catch (error) {
    console.error('Database connection failed:', error.message)

    res.status(500).json({
      success: false,
      message: 'Database connection failed'
    })
  }
})

// Auth routes
app.use('/api/auth', authRoutes)

// Post routes
app.use('/api/posts', postRoutes)

// Comment routes
app.use('/api', commentRoutes)

// User profile routes
app.use('/api/users', userRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`Blog Auth API running at http://localhost:${PORT}`)
})
