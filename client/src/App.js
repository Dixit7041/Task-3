import React, { useEffect, useState } from "react";
import { socket } from "./socket";
import Picker from "@emoji-mart/react";
import { motion, AnimatePresence } from "framer-motion";
import { useSwipeable } from "react-swipeable";

function App() {
  const [inputName, setInputName] = useState("");
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  useEffect(() => {
    socket.on("receive-message", ({ message, username: sender, timestamp }) => {
      const isYou = sender === username;
      setMessages((prev) => [
        ...prev,
        { text: `${sender}: ${message}`, isYou, timestamp }
      ]);
    });

    socket.on("user-joined", (name) => {
      setMessages((prev) => [
        ...prev,
        { text: `${name} joined the chat.`, system: true }
      ]);
    });

    socket.on("user-typing", (name) => {
      setTypingUsers((prev) => [...new Set([...prev, name])]);
      setTimeout(() => {
        setTypingUsers((prev) => prev.filter((n) => n !== name));
      }, 2000);
    });

    socket.on("user-left", (name) => {
      setMessages((prev) => [
        ...prev,
        { text: `${name} left the chat.`, system: true }
      ]);
    });

    socket.on("update-users", (userList) => setUsers(userList));

    return () => {
      socket.off("receive-message");
      socket.off("user-joined");
      socket.off("user-typing");
      socket.off("user-left");
      socket.off("update-users");
    };
  }, [username]);

  const joinRoom = () => {
    if (inputName) {
      setUsername(inputName);
      setJoined(true);
      socket.emit("join", { username: inputName });
    }
  };

  const sendMessage = () => {
    if (message.trim()) {
      socket.emit("send-message", {
        message,
        username,
        timestamp: Date.now()
      });
      setMessage("");
      setShowEmoji(false);
    }
  };

  const handleTyping = () => {
    if (username) {
      socket.emit("typing", { username });
    }
  };

  const handlers = useSwipeable({
    onSwipedRight: () => setShowSidebar(true),
    trackMouse: false,
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-purple-200 px-2 py-4">
      <div className="relative w-full max-w-lg aspect-square bg-white rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden">
        {!joined ? (
          <main className="w-full flex flex-col items-center justify-center p-8">
            {/* Minimalist Illustration */}
            <div className="mb-8">
              <svg width="120" height="120" viewBox="0 0 120 120" fill="none">
                <circle cx="60" cy="60" r="60" fill="#E9D5FF"/>
                <rect x="30" y="50" width="60" height="30" rx="15" fill="#A5B4FC"/>
                <circle cx="45" cy="65" r="5" fill="#6366F1"/>
                <circle cx="75" cy="65" r="5" fill="#6366F1"/>
                <rect x="50" y="80" width="20" height="5" rx="2.5" fill="#6366F1"/>
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-purple-700 mb-4">Welcome!</h2>
            <p className="text-lg text-gray-500 mb-6 text-center">Start chatting in real time. Enter your name below:</p>
            <input
              className="border border-purple-200 px-6 py-3 rounded-lg w-full max-w-sm focus:outline-none focus:ring-2 focus:ring-purple-300 text-lg transition-all mb-4 bg-purple-50 placeholder-purple-400"
              placeholder="Enter your name"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
            />
            <button
              onClick={joinRoom}
              className="bg-gradient-to-r from-purple-400 to-blue-400 text-white px-8 py-3 rounded-lg shadow-lg hover:from-purple-500 hover:to-blue-500 text-lg font-semibold transition-all"
            >
              Start Chatting
            </button>
          </main>
        ) : (
          <div className="flex w-full h-full relative">
            {/* Sidebar for online users (PC/Tablet) */}
            <aside className="hidden md:flex w-1/4 min-w-[120px] max-w-[220px] bg-gray-100 p-4 border-r border-purple-100 flex-col">
              <h3 className="font-bold mb-4 text-lg text-purple-700 flex items-center gap-2">
                Online Users
                <span className="bg-purple-500 text-white rounded-full px-2 py-1 text-xs">{users.length}</span>
              </h3>
              <ul className="space-y-2">
                <AnimatePresence>
                  {users.map((user) => (
                    <motion.li
                      key={user}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="flex items-center gap-2 text-sm py-2 cursor-pointer hover:bg-purple-50 transition"
                    >
                      <span className="relative">
                        <img
                          src={`https://ui-avatars.com/api/?name=${user}&background=random`}
                          alt={user}
                          className="w-7 h-7 rounded-full border"
                        />
                        {/* Green dot indicator */}
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></span>
                      </span>
                      <span className={`truncate ${user === username ? "font-bold text-purple-600" : ""}`}>{user}</span>
                      {user === username && (
                        <span className="ml-2 text-xs bg-purple-200 text-purple-700 px-2 py-1 rounded">You</span>
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </aside>

            {/* Sidebar overlay for mobile */}
            {showSidebar && (
              <div className="fixed inset-0 z-30 bg-black bg-opacity-40 flex md:hidden" onClick={() => setShowSidebar(false)}>
                <aside
                  className="w-3/4 max-w-xs bg-gray-100 p-4 border-r border-purple-100 flex flex-col h-full"
                  onClick={e => e.stopPropagation()}
                >
                  <h3 className="font-bold mb-4 text-lg text-purple-700 flex items-center gap-2">
                    Online Users
                    <span className="bg-purple-500 text-white rounded-full px-2 py-1 text-xs">{users.length}</span>
                  </h3>
                  <ul className="space-y-2">
                    <AnimatePresence>
                      {users.map((user) => (
                        <motion.li
                          key={user}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.3 }}
                          className="flex items-center gap-2 text-sm py-2 cursor-pointer hover:bg-purple-50 transition"
                        >
                          <span className="relative">
                            <img
                              src={`https://ui-avatars.com/api/?name=${user}&background=random`}
                              alt={user}
                              className="w-7 h-7 rounded-full border"
                            />
                            {/* Green dot indicator */}
                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></span>
                          </span>
                          <span className={`truncate ${user === username ? "font-bold text-purple-600" : ""}`}>{user}</span>
                          {user === username && (
                            <span className="ml-2 text-xs bg-purple-200 text-purple-700 px-2 py-1 rounded">You</span>
                          )}
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </aside>
              </div>
            )}

            {/* Main Chat Window */}
            <main className="flex-1 flex flex-col justify-between p-0 md:p-6 bg-white">
              {/* Sticky Top Bar for mobile */}
              <div className="sticky top-0 left-0 z-10 flex md:hidden items-center justify-between px-4 py-3 border-b bg-white">
                <button
                  className="text-2xl text-purple-600 min-w-[44px] min-h-[44px] active:bg-purple-100 rounded transition"
                  onClick={() => setShowSidebar(true)}
                  aria-label="Show online users"
                >
                  {/* People icon */}
                  <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path d="M17 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M9 21v-2a4 4 0 0 1 3-3.87" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </button>
                <span className="font-bold text-lg text-purple-700">Chat</span>
                <span className="w-8"></span>
              </div>

              <div {...handlers} className="flex-1 flex flex-col">
                <div className="messages flex-1 h-64 sm:h-80 overflow-y-auto border rounded-md bg-gray-50 p-3 mb-3 space-y-2">
                  <AnimatePresence>
                    {messages.map((msg, index) => (
                      <div className="relative flex flex-col items-end" key={index}>
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className={`px-5 py-3 rounded-xl max-w-xs break-words
                            ${msg.system
                              ? "bg-yellow-100 text-gray-700 text-sm mx-auto text-center border border-yellow-200"
                              : msg.isYou
                              ? "bg-blue-100 text-blue-900 border border-blue-300 ml-auto"
                              : "bg-white text-gray-700 border border-gray-300 mr-auto"
                            }`}
                          style={{
                            alignSelf: msg.isYou ? "flex-end" : "flex-start",
                            marginLeft: msg.isYou ? "auto" : undefined,
                            marginRight: msg.isYou ? undefined : "auto",
                            wordBreak: "break-word" // Ensures fluid wrapping
                          }}
                        >
                          <div>{msg.text}</div>
                        </motion.div>
                        {msg.timestamp && (
                          <div
                            className={`text-[10px] mt-1 select-none`}
                            style={{
                              color: "#a0aec0",
                              alignSelf: msg.isYou ? "flex-end" : "flex-start",
                              marginRight: msg.isYou ? "2px" : undefined,
                              marginLeft: msg.isYou ? undefined : "2px"
                            }}
                          >
                            {new Date(msg.timestamp).toLocaleTimeString()}
                            {/* Delivered/Read Checkmark for user's own messages */}
                            {msg.isYou && (
                              <svg width="12" height="12" viewBox="0 0 20 20" fill="none" className="inline-block ml-1 align-middle">
                                <path d="M7 13l3 3 7-7" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </AnimatePresence>
                </div>
                {typingUsers.length > 0 && (
                  <div className="text-sm italic text-gray-500 mb-2">
                    {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
                  </div>
                )}
                {/* Sticky Input Area */}
                <div className="sticky bottom-0 left-0 w-full bg-white pt-3 pb-2 px-2 md:px-0 z-10">
                  <div className="flex items-center gap-2">
                    {/* Emoji Icon */}
                    <button
                      onClick={() => setShowEmoji((s) => !s)}
                      className="text-2xl hover:bg-purple-100 active:bg-purple-200 rounded-full p-2 min-w-[44px] min-h-[44px] transition"
                      title="Add emoji"
                      type="button"
                    >
                      😊
                    </button>
                    {/* Input Field */}
                    <input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={handleTyping}
                      placeholder="Type a message"
                      className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:ring focus:border-purple-400 transition"
                    />
                    {/* Send Button */}
                    <button
                      onClick={sendMessage}
                      className={`ml-2 rounded-full p-2 min-w-[44px] min-h-[44px] transition
                        ${message.trim() ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}
                      disabled={!message.trim()}
                      type="button"
                      aria-label="Send"
                    >
                      <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M22 2L11 13" />
                        <path d="M22 2L15 22L11 13L2 9L22 2Z" />
                      </svg>
                    </button>
                  </div>
                  {/* Emoji Picker */}
                  {showEmoji && (
                    <div className="absolute z-10 bottom-16 left-1/2 transform -translate-x-1/2">
                      <Picker
                        onEmojiSelect={(emoji) => setMessage((m) => m + emoji.native)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </main>

            {/* Optional right sidebar (PC/Tablet only) */}
            {/* <aside className="hidden lg:flex w-1/4 bg-gray-50 p-4 border-l border-purple-100 flex-col">
              // Add user profile, shared media, etc. here
            </aside> */}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;