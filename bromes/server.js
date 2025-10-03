import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.static('public'));

const users = {}; // phone -> socket.id

io.on('connection', socket => {
  console.log('User connected:', socket.id);

  socket.on('register', phone => {
    users[phone] = socket.id;
    console.log('Registered:', phone);
  });

  socket.on('sendMessage', ({ to, message }) => {
    const toSocket = users[to];
    if (toSocket) io.to(toSocket).emit('receiveMessage', { from: socket.id, message });
  });

  socket.on('offer', ({ to, sdp }) => {
    const toSocket = users[to];
    if (toSocket) io.to(toSocket).emit('offer', { from: socket.id, sdp });
  });

  socket.on('answer', ({ to, sdp }) => {
    const toSocket = users[to];
    if (toSocket) io.to(toSocket).emit('answer', { from: socket.id, sdp });
  });

  socket.on('ice-candidate', ({ to, candidate }) => {
    const toSocket = users[to];
    if (toSocket) io.to(toSocket).emit('ice-candidate', { from: socket.id, candidate });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    for (let phone in users) if (users[phone] === socket.id) delete users[phone];
  });
});

httpServer.listen(3000, () => console.log('Server running on http://localhost:3000'));
