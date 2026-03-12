import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '../lib/prisma'

const router = express.Router()

// User Registration
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body
    console.log('Registration request for email:', email)

    if (!email || !password) {
      console.log('Missing email or password:', { email: !!email, password: !!password })
      return res.status(400).json({ 
        error: 'Email and password are required' 
      })
    }

    if (password.length < 6) {
      console.log('Password too short:', password.length, 'characters')
      return res.status(400).json({ 
        error: 'Password must be at least 6 characters' 
      })
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      console.log('User already exists:', email)
      return res.status(400).json({ 
        error: 'User with this email already exists' 
      })
    }

    // For now, store password as plain text (will be hashed in production)
    const verificationToken = uuidv4()

    // Create user
    const user = await prisma.user.create({
      data: {
        id: uuidv4(),
        email,
        password, // TODO: Hash this password
        name: name || email.split('@')[0],
        verificationToken,
        emailVerified: true // Auto-verify for now
      }
    })

    console.log('User created successfully:', user.id)

    // TODO: Send verification email
    console.log(`Verification token for ${email}: ${verificationToken}`)

    res.json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified
      }
    })

  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Failed to register user' })
  }
})

// User Login with password
router.post('/auth', async (req, res) => {
  try {
    const { email, password } = req.body
    console.log('Auth request for email:', email)

    if (!email || !password) {
      console.log('Missing email or password for auth:', { email: !!email, password: !!password })
      return res.status(400).json({ 
        error: 'Email and password are required' 
      })
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      console.log('User not found for auth:', email)
      return res.status(401).json({ 
        error: 'Invalid email or password' 
      })
    }

    // Check password (plain text comparison for now)
    if (user.password !== password) {
      console.log('Password mismatch for:', email)
      return res.status(401).json({ 
        error: 'Invalid email or password' 
      })
    }

    // Generate simple token (for now)
    const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64')

    console.log('Auth successful for:', email)

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified
      }
    })

  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ error: 'Failed to login' })
  }
})

// Legacy login (backward compatibility)
router.post('/login', async (req, res) => {
  try {
    const { email, name } = req.body

    if (!email) {
      return res.status(400).json({ error: 'Email is required' })
    }

    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email }
    })

    // If user doesn't exist, create them
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: uuidv4(),
          email,
          name: name || email.split('@')[0],
          emailVerified: true
        }
      })
    }

    res.json({
      success: true,
      user
    })

  } catch (error) {
    console.error('User login error:', error)
    res.status(500).json({ error: 'Failed to login/create user' })
  }
})

// Email Verification
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body

    if (!token) {
      return res.status(400).json({ 
        error: 'Verification token is required' 
      })
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token }
    })

    if (!user) {
      return res.status(400).json({ 
        error: 'Invalid or expired verification token' 
      })
    }

    // Verify user
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        verificationToken: null
      }
    })

    res.json({
      success: true,
      message: 'Email verified successfully'
    })

  } catch (error) {
    console.error('Email verification error:', error)
    res.status(500).json({ error: 'Failed to verify email' })
  }
})

// Get user by ID
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        sessions: {
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json({
      success: true,
      user
    })

  } catch (error) {
    console.error('User fetch error:', error)
    res.status(500).json({ error: 'Failed to fetch user' })
  }
})

export { router as userRouter }
