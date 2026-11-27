import "dotenv/config"
import express from "express"
import cors from "cors"
import jwt from "jsonwebtoken"
import { createServer } from "http"
import { randomUUID } from "crypto"
import { Server } from "socket.io"

import { connectDb } from "./db/init.js"
import { User } from "./db/models/user.js"
import postsRouter from "./routes/posts.js"
import usersRouter from "./routes/users.js"

const app = express()
const server = createServer(app)

const io = new Server(server,{
  cors: {
    origin: "*"
  }
})

const messages = []

app.use(cors())
app.use(express.json())

app.use("/api/posts",postsRouter)
app.use("/api/users",usersRouter)

app.get("/api/health",(req,res) => {
  res.json({
    message: "Backend running"
  })
})

io.use(async (socket,next) => {
  try {
    const token = socket.handshake.auth.token
    const decoded = jwt.verify(token,process.env.JWT_SECRET)

    const user = await User.findById(decoded.userId)

    if (!user) {
      return next(new Error("User not found"))
    }

    socket.username = user.username
    next()
  }
  catch {
    next(new Error("Please log in again"))
  }
})

io.on("connection", socket => {
  console.log(`${socket.username} connected`)

  socket.emit("chatHistory",messages)

  socket.on("sendMessage", text => {
    if (typeof text !== "string") return

    text = text.trim()

    if (!text || text.length > 500) return

    const message = {
      id: randomUUID(),
      username: socket.username,
      text,
      time: new Date().toISOString()
    }

    messages.push(message)

    if (messages.length > 50) {
      messages.shift()
    }

    io.emit("receiveMessage",message)
  })

  socket.on("disconnect",() => {
    console.log(`${socket.username} disconnected`)
  })
})

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing")
  }

  await connectDb()

  const port = process.env.PORT || 3000

  server.listen(port,"0.0.0.0",() => {
    console.log(`Server running on port ${port}`)
  })
}

start().catch(console.error)