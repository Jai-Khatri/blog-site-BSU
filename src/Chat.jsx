import { useEffect,useRef,useState } from "react"
import { io } from "socket.io-client"

function Chat({token,apiUrl}) {
  const [messages,setMessages] = useState([])
  const [text,setText] = useState("")
  const [connected,setConnected] = useState(false)
  const [error,setError] = useState("")

  const socketRef = useRef(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    const socket = io(apiUrl || window.location.origin,{
      auth: {token},
      autoConnect: false
    })

    socketRef.current = socket

    socket.on("connect",() => {
      setConnected(true)
      setError("")
    })

    socket.on("disconnect",() => {
      setConnected(false)
    })

    socket.on("connect_error",err => {
      setConnected(false)
      setError(err.message)
    })

    socket.on("chatHistory",data => {
      setMessages(data)
    })

    socket.on("receiveMessage",message => {
      setMessages(current => [...current,message].slice(-50))
    })

    socket.connect()

    return () => {
      socket.removeAllListeners()
      socket.disconnect()
      socketRef.current = null
    }
  },[token,apiUrl])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    })
  },[messages])

  function sendMessage(e) {
    e.preventDefault()

    if (!text.trim() || !socketRef.current?.connected) return

    socketRef.current.emit("sendMessage",text.trim())
    setText("")
  }

  return (
    <section className="chat">
      <h2>Chat Room</h2>

      <p className="chatStatus">
        {connected ? "Connected" : "Disconnected"}
      </p>

      {error && <p>{error}</p>}

      <div className="chatMessages">
        {messages.length === 0 && (
          <p>No messages yet.</p>
        )}

        {messages.map(message => (
          <div className="chatMessage" key={message.id}>
            <strong>{message.username}</strong>

            <small>
              {new Date(message.time).toLocaleTimeString()}
            </small>

            <p>{message.text}</p>
          </div>
        ))}

        <div ref={bottomRef}></div>
      </div>

      <form className="chatForm" onSubmit={sendMessage}>
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type a message..."
          maxLength={500}
          required
        />

        <button disabled={!connected}>
          Send
        </button>
      </form>
    </section>
  )
}

export default Chat