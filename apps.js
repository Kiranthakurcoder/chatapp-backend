const express = require("express");
const http = require("http");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");
require("dotenv").config();
const UserModel = require("./models/user");

const connectDB = require("./config/mongAtlas-connection");

const authRoutes = require("./routes/AuthRouter");
const messageRoutes = require("./routes/MessageRouter");
const userRouter = require("./routes/UserRouter");

const app = express();
const server = http.createServer(app);

//  MIDDLEWARES

const allowedOrigins = [
  "http://localhost:5173",
  "https://peaceful-faloodeh-861c32.netlify.app",
  "https://heyllo-livid.vercel.app/",
  "https://mellow-entremet-ac8593.netlify.app/",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());

// SOCKET.IO SETUP

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

// attach io to request
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ONLINE USERS TRACKING

const onlineUsers = new Set();

io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  /* ===== JOIN ===== */
  socket.on("join", (userId) => {
    if (!userId) return;

    // prevent duplicate joins
    if (socket.userId === userId) return;

    socket.userId = userId;
    socket.join(userId);

    onlineUsers.add(userId);

    io.emit("onlineUsers", [...onlineUsers]);

    console.log(`📌 User ${userId} joined room`);
  });

  /* ===== GET ONLINE USERS ===== */
  socket.on("getOnlineUsers", () => {
    socket.emit("onlineUsers", [...onlineUsers]);
  });

  /* ===== SEND MESSAGE ===== */
  socket.on("sendMessage", ({ to, message }) => {
    if (!to || !message) return;

    io.to(to).emit("newMessage", message);
  });

  /* ===== TYPING ===== */
  socket.on("typing", ({ to, from }) => {
    if (!to || !from) return;
    socket.to(to).emit("typing", { from });
  });

  socket.on("stopTyping", ({ to, from }) => {
    if (!to || !from) return;
    socket.to(to).emit("stopTyping", { from });
  });

  /* ===== DISCONNECT ===== */
  socket.on("disconnect", async () => {
    console.log("❌ User disconnected:", socket.id);

    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit("onlineUsers", [...onlineUsers]);

      const lastSeen = new Date();

      try {
        await UserModel.findByIdAndUpdate(socket.userId, { lastSeen });
      } catch (err) {
        console.error("❌ lastSeen save error:", err);
      }

      socket.broadcast.emit("lastSeenUpdate", {
        userId: socket.userId,
        lastSeen,
      });
    }
  });
});

// ROUTES

app.use("/auth", authRoutes);
app.use("/user", userRouter);
app.use("/msg", messageRoutes);

app.get("/", (req, res) => {
  res.send("Chat Server is running...");
});

// DATABASE CONNECT

connectDB();

// SERVER START

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
