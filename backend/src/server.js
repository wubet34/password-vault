import 'dotenv/config'

import express from 'express'
import cors from 'cors'
import db from './config/db.js'

import authRoutes from './routes/auth.js'
import passwordRoutes from './routes/passwords.js'

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ message: 'Password Manager API running' })
})

app.use('/auth', authRoutes)
app.use('/passwords', passwordRoutes)

const PORT = process.env.PORT || 3000

async function start() {
  // Bring older installations forward without dropping or rewriting saved data.
  await db.query(`
    ALTER TABLE passwords
      ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'Personal',
      ADD COLUMN IF NOT EXISTS site_url TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS favorite BOOLEAN NOT NULL DEFAULT FALSE
  `)

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

start().catch((error) => {
  console.error('Could not prepare the database:', error.message)
  process.exit(1)
})
