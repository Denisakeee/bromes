const socket = io();
let myPhone = null;
let currentChat = null;
let pc = null;
let localStream = null;

// Înregistrare
function register() {
  const input = document.getElementById('myPhone');
  const phone = input.value.trim();
  if (!phone) return alert('Scrie numărul tău!');
  myPhone = phone;
  socket.emit('register', phone);
  input.value = '';
  alert('Înregistrat ca: ' + phone);
}

// Adaugă contact
function addContact() {
  const input = document.getElementById('contactPhone');
  const phone = input.value.trim();
  if (!phone) return;
  const contactsDiv = document.getElementById('contacts');
  const div = document.createElement('div');
  div.className = 'contact';
  div.innerText = phone;
  div.onclick = () => selectChat(phone);
  contactsDiv.appendChild(div);
  input.value = '';
}

// Select chat
function selectChat(phone) {
  currentChat = phone;
  document.getElementById('chatHeader').innerText = 'Chat cu ' + phone;
  document.getElementById('messages').innerHTML = '';
}

// Trimite mesaj
function sendMessage() {
  const input = document.getElementById('msgInput');
  const text = input.value.trim();
  if (!text || !currentChat) return;
  const msgDiv = document.createElement('div');
  msgDiv.className = 'msg me';
  msgDiv.innerText = text;
  document.getElementById('messages').appendChild(msgDiv);
  socket.emit('sendMessage', { to: currentChat, message: text });
  input.value = '';
}

// Primește mesaj
socket.on('receiveMessage', ({ from, message }) => {
  const msgDiv = document.createElement('div');
  msgDiv.className = 'msg them';
  msgDiv.innerText = message;
  document.getElementById('messages').appendChild(msgDiv);
});

// AUDIO CALL LIVE
async function callUser() {
  if (!currentChat) return alert('Selectează un contact!');
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  pc = new RTCPeerConnection();

  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

  pc.ontrack = (event) => {
    const audio = new Audio();
    audio.srcObject = event.streams[0];
    audio.play();
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) socket.emit('ice-candidate', { to: currentChat, candidate: event.candidate });
  };

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  socket.emit('offer', { to: currentChat, sdp: offer });
}

// Încheie apel
function endCall() {
  if (pc) { pc.close(); pc = null; }
  if (localStream) { localStream.getTracks().forEach(t => t.stop()); localStream = null; }
  alert('Apel încheiat');
}

// SIGNALING
socket.on('offer', async ({ from, sdp }) => {
  currentChat = from;
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  pc = new RTCPeerConnection();
  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

  pc.ontrack = (event) => {
    const audio = new Audio();
    audio.srcObject = event.streams[0];
    audio.play();
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) socket.emit('ice-candidate', { to: from, candidate: event.candidate });
  };

  await pc.setRemoteDescription(sdp);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  socket.emit('answer', { to: from, sdp: answer });
});

socket.on('answer', async ({ sdp }) => { await pc.setRemoteDescription(sdp); });
socket.on('ice-candidate', async ({ candidate }) => { if(candidate) await pc.addIceCandidate(candidate); });
