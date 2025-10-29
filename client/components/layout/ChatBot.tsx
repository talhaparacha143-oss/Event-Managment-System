// src/components/ChatBot.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { Send, MessageCircle, X } from "lucide-react";
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY ="AIzaSyAm7HJYdEMyANfa9V0sChqSnb804ggQPn0";

const SYSTEM_PROMPT = `
You are **Festovate AI**, the intelligent assistant for the Festovate event-management platform.
Answer concisely, professionally and in a friendly tone. Focus on:
• Event planning & execution
• Ticketing, vendors, halls, equipment
• Dashboard features
If a user wants to create an event, guide them to **Dashboard → Create**.
Ask for clarification when needed. Stay within the event-management domain.
`;

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = (smooth = true) => {
    if (!autoScroll) return;
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      setAutoScroll(nearBottom);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user" as const, content: input.trim() };
    setMessages((p) => [...p, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const chat = model.startChat({
        history: [
          { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
          { role: "model", parts: [{ text: "Ready to help!" }] },
          ...messages.map((m) => ({
            role: m.role === "user" ? "user" : "model",
            parts: [{ text: m.content }],
          })),
        ],
        generationConfig: { maxOutputTokens: 500, temperature: 0.7 },
      });

      const result = await chat.sendMessage(userMsg.content);
      const assistantMsg = {
        role: "assistant" as const,
        content: result.response.text(),
      };
      setMessages((p) => [...p, assistantMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !loading) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open Festovate AI"
        onClick={() => setOpen((v) => !v)}
        className="festovate-chat-fab"
      >
        {open ? <X className="festovate-chat-icon" /> : <MessageCircle className="festovate-chat-icon" />}
      </button>

      <div
        className={`festovate-chat-panel ${open ? "festovate-chat-open" : "festovate-chat-closed"}`}
        role="dialog"
        aria-hidden={!open}
      >
        <div className="festovate-chat-glass">
          <div className="festovate-chat-header">
            <div className="festovate-chat-title">Festovate AI</div>
            <div className="festovate-chat-header-actions">
              <button
                type="button"
                className="festovate-chat-close"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
              >
                <X className="festovate-chat-icon-small" />
              </button>
            </div>
          </div>

          <div className="festovate-chat-messages-wrapper">
            <div className="festovate-chat-messages" ref={containerRef}>
              {messages.length === 0 && !loading && (
                <div className="festovate-chat-empty">
                  <MessageCircle className="festovate-chat-empty-icon" />
                  <p className="festovate-chat-empty-text">
                    Hi — I’m Festovate AI 👋
                    <br />
                    Ask me about event planning, vendors, halls, or tickets.
                  </p>
                </div>
              )}

              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`festovate-chat-message-row ${
                    m.role === "user" ? "festovate-chat-message-row--user" : "festovate-chat-message-row--assistant"
                  }`}
                >
                  <div
                    className={`festovate-chat-message ${
                      m.role === "user" ? "festovate-chat-message--user" : "festovate-chat-message--assistant"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="festovate-chat-message-row festovate-chat-message-row--assistant">
                  <div className="festovate-chat-message festovate-chat-message--assistant">Thinking...</div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className="festovate-chat-input-area" role="region" aria-label="Chat input">
            <input
              className="festovate-chat-input"
              placeholder="Ask about events, vendors, halls..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={loading}
              aria-disabled={loading}
            />
            <button
              type="button"
              className="festovate-chat-send"
              onClick={sendMessage}
              disabled={loading}
              aria-disabled={loading}
              title="Send message"
            >
              <Send className="festovate-chat-icon-send" />
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        /* Container / Panel */
        .festovate-chat-fab {
          position: fixed;
          left: 1rem;
          bottom: 1.25rem;
          z-index: 9999;
          width: 56px;
          height: 56px;
          border-radius: 999px;
          background: #40189eff;
          color: #f7f7f7ff;
          border: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 24px rgba(107, 70, 193, 0.18);
          cursor: pointer;
        }

        .festovate-chat-fab:focus {
          outline: 2px solid rgba(183, 13, 13, 0.08);
        }

        .festovate-chat-icon {
          width: 22px;
          height: 22px;
        }

        .festovate-chat-panel {
          position: fixed;
          left: 1rem;
          bottom: 6.5rem;
          z-index: 9998;
          width: min(90vw, 400px);
          transform-origin: left bottom;
          transition: transform 260ms ease, opacity 260ms ease;
        }

        .festovate-chat-closed {
          transform: translateX(-120%);
          opacity: 0;
          pointer-events: none;
        }

        .festovate-chat-open {
          transform: translateX(0);
          opacity: 1;
        }

        /* Glass card */
        .festovate-chat-glass {
          display: flex;
          flex-direction: column;
          height: 550px;
          border-radius: 12px;
          overflow: hidden;
          background: rgba(255, 255, 255, 0.6);
          border: 1px solid rgba(20, 20, 30, 0.06);
          box-shadow: 0 10px 30px rgba(10, 10, 15, 0.07);
          backdrop-filter: blur(8px);
        }

        /* Header */
        .festovate-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px;
          border-bottom: 1px solid rgba(20, 20, 30, 0.06);
          background: linear-gradient(180deg, rgba(255,255,255,0.72), rgba(250,250,250,0.6));
        }

        .festovate-chat-title {
          font-weight: 600;
          font-size: 16px;
          color: #111827;
        }

        .festovate-chat-header-actions {
          display: flex;
          gap: 8px;
        }

        .festovate-chat-close {
          border: none;
          background: transparent;
          cursor: pointer;
          padding: 6px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .festovate-chat-icon-small {
          width: 16px;
          height: 16px;
          color: #4b5563;
        }

        /* Messages wrapper ensures the input stays docked at bottom always */
        .festovate-chat-messages-wrapper {
          flex: 1 1 auto;
          position: relative;
          display: flex;
          flex-direction: column;
          min-height: 0; /* important for proper overflow behavior */
        }

        .festovate-chat-messages {
          padding: 16px;
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          display: flex;
          flex-direction: column;
          gap: 12px;
          flex: 1 1 auto;
        }

        /* Empty state centered but not pushing the input up */
        .festovate-chat-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          color: #6b7280;
          text-align: center;
        }

        .festovate-chat-empty-icon {
          width: 48px;
          height: 48px;
          margin-bottom: 10px;
          opacity: 0.7;
        }

        .festovate-chat-empty-text {
          font-size: 14px;
          line-height: 1.3;
        }

        /* Message rows */
        .festovate-chat-message-row {
          display: flex;
        }

        .festovate-chat-message-row--assistant {
          justify-content: flex-start;
        }

        .festovate-chat-message-row--user {
          justify-content: flex-end;
        }

        .festovate-chat-message {
          max-width: 80%;
          padding: 10px 12px;
          border-radius: 14px;
          font-size: 14px;
          line-height: 1.35;
          box-shadow: 0 4px 14px rgba(15, 15, 20, 0.04);
          word-break: break-word;
          white-space: pre-wrap;
        }

        .festovate-chat-message--assistant {
          background: rgba(248, 250, 252, 0.9);
          border: 1px solid rgba(20, 20, 30, 0.05);
          color: #111827;
          border-top-left-radius: 6px;
          border-top-right-radius: 14px;
          border-bottom-right-radius: 14px;
          border-bottom-left-radius: 14px;
        }

        .festovate-chat-message--user {
          background: #001287ff;
          color: white;
          border-radius: 14px 6px 14px 14px;
        }

        /* Input area fixed at bottom of card */
        .festovate-chat-input-area {
          display: flex;
          gap: 8px;
          align-items: center;
          padding: 12px;
          border-top: 1px solid rgba(20, 20, 30, 0.04);
          background: rgba(255, 255, 255, 0.72);
        }

        .festovate-chat-input {
          flex: 1 1 auto;
          min-height: 40px;
          padding: 8px 12px;
          border-radius: 999px;
          border: 1px solid rgba(20, 20, 30, 0.06);
          background: rgba(250, 250, 250, 0.9);
          font-size: 14px;
       color: #111827;
          outline: none;
        }

        .festovate-chat-input:focus {
          box-shadow: 0 0 0 4px rgba(107, 70, 193, 0.09);
        }

        .festovate-chat-send {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          border-radius: 999px;
          border: none;
          background:#001287ff ;
          color: white;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(107, 70, 193, 0.12);
        }

        .festovate-chat-send[disabled],
        .festovate-chat-send[aria-disabled="true"] {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .festovate-chat-icon-send {
          width: 18px;
          height: 18px;
        }

        /* Responsiveness - make sure panel doesn't overflow */
        @media (max-width: 480px) {
          .festovate-chat-panel {
            left: 0.75rem;
            bottom: 5.25rem;
            width: calc(100vw - 1.5rem);
          }
        }
      `}</style>
    </>
  );
}
