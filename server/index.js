const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000", // ✅ Match your frontend port
        methods: ["GET", "POST"],
    },
});

let users = {}; // { socket.id: { username, room } }

io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join", ({ username, room }) => {
        socket.join(room);
        users[socket.id] = { username, room };
        console.log(`${username} joined ${room}`);

        // Broadcast user joined
        socket.to(room).emit("user-joined", username);

        // Send updated user list to room
        const roomUsers = Object.values(users)
            .filter(u => u.room === room)
            .map(u => u.username);
        io.to(room).emit("update-users", roomUsers);
    });

    socket.on("send-message", ({ room, message, username }) => {
        console.log(`Message from ${username} in ${room}: ${message}`);
        io.to(room).emit("receive-message", {
            message,
            username,
            timestamp: Date.now() // Add timestamp here
        });
    });

    socket.on("typing", ({ room, username }) => {
        socket.to(room).emit("user-typing", username);
    });

    socket.on("disconnect", () => {
        const user = users[socket.id];
        if (user) {
            io.to(user.room).emit("user-left", user.username);
            delete users[socket.id];

            // Send updated user list to room
            const roomUsers = Object.values(users)
                .filter(u => u.room === user.room)
                .map(u => u.username);
            io.to(user.room).emit("update-users", roomUsers);
        }
    });
});

server.listen(5000, () => {
    console.log("✅ Server running on port 5000");
});
