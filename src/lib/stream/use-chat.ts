import { useEffect, useState } from "react";
import { demoMessages, parseMessage, type Message } from "./model";
export function useChat(channel: string, enabled: boolean) {
  const [messages, setMessages] = useState<Message[]>(demoMessages);
  const [status, setStatus] = useState("Demo");
  useEffect(() => {
    if (!enabled) {
      setMessages(demoMessages);
      setStatus("Demo");
      return;
    }
    const login = channel.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,25}$/.test(login)) {
      setStatus("Canal no válido");
      return;
    }
    setMessages([]);
    setStatus("Conectando");
    const ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443");
    ws.onopen = () => {
      ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
      ws.send(`NICK justinfan${Math.floor(Math.random() * 100000)}`);
      ws.send(`JOIN #${login}`);
    };
    ws.onmessage = (e) => {
      for (const line of String(e.data).split("\r\n")) {
        if (line.startsWith("PING")) ws.send(line.replace("PING", "PONG"));
        if (line.includes(" 366 ")) setStatus("Conectado");
        const m = parseMessage(line);
        if (m) setMessages((prev) => [...prev, m].slice(-100));
      }
    };
    ws.onerror = () => setStatus("Error de conexión");
    ws.onclose = () => setStatus("Desconectado");
    return () => {
      ws.onclose = null;
      ws.close();
    };
  }, [channel, enabled]);
  return { messages, status };
}
