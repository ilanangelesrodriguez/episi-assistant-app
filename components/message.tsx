"use client";
import { useState } from "react";
import { Button, Chip } from "@heroui/react";
import { motion, useReducedMotion } from "framer-motion";
import { FiCheck, FiCopy, FiFileText, FiBookOpen } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message as MessageType } from "@/lib/chat-types";

export function Message({ message }: { message: MessageType }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const reduce = useReducedMotion();
  const assistant = message.role === "assistant";
  const docs = Array.from(
    new Set((message.sources || []).map((s) => s.document)),
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`message-row ${assistant ? "assistant" : "user"}`}
      aria-label={assistant ? "Respuesta del asistente" : "Tu consulta"}
    >
      {assistant && (
        <div className="assistant-avatar" aria-hidden="true">
          <FiBookOpen size={17} />
        </div>
      )}
      <div className="message-content">
        <div className="message-label">
          {assistant ? "EPISI Assistant" : "Tú"}
        </div>
        {assistant ? (
          <div className="markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
              components={{
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ),
                img: ({ alt }) => (
                  <span>[Imagen omitida: {alt || "sin descripción"}]</span>
                ),
                table: ({ children }) => (
                  <div className="table-scroll">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        ) : (
          <div className="user-bubble">{message.content}</div>
        )}
        {assistant && (
          <>
            <div className="source-area">
              {docs.length > 0 ? (
                <>
                  <p className="source-label">
                    <FiFileText /> Documentos recuperados
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {docs.map((doc) => (
                      <Chip
                        key={doc}
                        size="sm"
                        variant="secondary"
                        className="source-chip"
                      >
                        <FiFileText size={12} />
                        <Chip.Label>{doc}</Chip.Label>
                      </Chip>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs muted">
                  No se recibieron referencias documentales para esta respuesta.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onPress={() => void copy()}
                aria-label="Copiar respuesta"
                className="copy-button"
              >
                {copied ? <FiCheck /> : <FiCopy />}
                {copied ? "Copiado" : "Copiar"}
              </Button>
              {copyError && (
                <span role="status" className="text-xs muted">
                  Selecciona el texto para copiarlo.
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </motion.article>
  );
}
