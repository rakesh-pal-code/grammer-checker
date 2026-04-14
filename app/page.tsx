"use client";

import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputTextarea,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@/components/ui/alert";
import {
  AlertCircle,
  Box,
  BookOpen,
  ChevronRight,
  Command,
  Download,
  GraduationCap,
  PenTool,
  Plus,
  RotateCcw,
  SquareTerminal,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "Check this paragraph for grammatical errors",
  "Improve the flow and structure of my text",
  "Verify the academic tone of my abstract",
  "Help me paraphrase this sentence for clarity",
];

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  const { messages, sendMessage, status, setMessages } = useChat({
    onError: (err) => {
      console.error("Chat Error:", err);
      let message = "An error occurred while connecting to the AI provider.";
      try {
        const parsed = JSON.parse(err.message);
        if (typeof parsed.error === 'object' && parsed.error.message) {
          message = parsed.error.message;
        } else if (parsed.error) {
          message = parsed.error;
        }
      } catch (e) {
        if (err.message) message = err.message;
      }
      setError(message);
    },
    onFinish: () => {
      setError(null);
    }
  });
  
  const isLoading = status === "submitted" || status === "streaming";
  
  const visibleMessages = messages.filter((m, idx) => {
    if (m.role !== "assistant") return true;
    const hasText = m.parts && m.parts.some((p: any) => p.type === "text" && p.text.length > 0);
      
    if (idx === messages.length - 1 && isLoading && !hasText) {
      return false;
    }
    return true;
  });

  const modelId = process.env.NEXT_PUBLIC_MODEL_ID || "mistralai/mistral-7b-instruct:free";
  const modelDisplayName = modelId.split("/").pop()?.replace(":free", "") || "Assistant";

  const handleSubmit = (message: PromptInputMessage) => {
    if (message.text.trim()) {
      setError(null);
      sendMessage({ text: message.text });
      setInput("");
    }
  };

  const handleSuggestion = (q: string) => {
    setError(null);
    sendMessage({ text: q });
    setInput("");
  };

  const handleRetry = () => {
    setError(null);
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMessage) {
      const text = lastUserMessage.parts
        .filter(part => part.type === 'text')
        .map(part => (part as any).text)
        .join("");
      sendMessage({ text });
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setError(null);
    setInput("");
  };

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-hidden relative">
      {/* ── Header ──────────────────────────────────────── */}
      <header className="glass flex-shrink-0 flex items-center justify-between px-4 sm:px-6 h-14 z-20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center size-8 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <BookOpen className="size-4.5" />
            </div>
            <div className="flex flex-col -space-y-0.5">
              <h1 className="font-bold text-sm tracking-tight gradient-text">
                Academic Editor
              </h1>
              <p className="text-[10px] text-muted-foreground/70 font-medium">
                {modelDisplayName}
              </p>
            </div>
          </div>

          <div className="h-4 w-px bg-border/40 hidden sm:block" />

          <Button
            variant="ghost"
            size="sm"
            onClick={handleNewChat}
            className="hidden sm:flex gap-2 h-8 px-2.5 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-foreground transition-all"
          >
            <Plus className="size-3.5" />
            New Chat
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile Actions */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleNewChat}
            className="sm:hidden size-8 rounded-md"
          >
            <Plus className="size-4" />
          </Button>

          {/* Indicators */}
          {isLoading && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/5 text-[10px] text-emerald-400 font-medium border border-emerald-500/10">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {visibleMessages[visibleMessages.length - 1]?.role !== "assistant" ? "Thinking" : "Generating"}
            </div>
          )}

          <div className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-mono bg-muted/30 text-muted-foreground border border-border/40">
            <Zap className="size-3 text-amber-500/70" />
            {modelId}
          </div>

          {messages.length > 0 && (
            <ConversationDownload
              messages={messages}
              className="size-8 rounded-md hover:bg-accent/50 transition-colors"
              title="Export conversation"
            >
              <Download className="size-4 text-muted-foreground" />
            </ConversationDownload>
          )}
        </div>
      </header>

      {/* ── Chat Canvas ─────────────────────────────────── */}
      <div className="flex-1 overflow-hidden relative">
        <Conversation className="h-full">
          <ConversationContent className="max-w-4xl mx-auto w-full px-4 sm:px-8 py-10 gap-10">
            {messages.length === 0 ? (
              /* ── Empty State ── */
              <ConversationEmptyState className="gap-12 py-20 flex flex-col items-center justify-center text-center">
                <div className="relative">
                  <div className="size-20 rounded-3xl bg-primary/5 flex items-center justify-center border border-primary/10 shadow-[0_0_40px_rgba(var(--primary-rgb),0.1)]">
                    <GraduationCap className="size-10 text-primary/80" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 size-8 rounded-xl bg-background border border-border flex items-center justify-center shadow-lg">
                    <PenTool className="size-4 text-amber-500" />
                  </div>
                </div>

                <div className="space-y-3 max-w-sm">
                  <h2 className="text-3xl font-bold tracking-tight text-foreground/90">
                    Ready to refine your writing?
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Paste your text below or type a query to get instant feedback on grammar, structure, and academic tone. Let's elevate your scholarly work.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl mt-4">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSuggestion(q)}
                      className="group flex items-center justify-between px-5 py-4 rounded-2xl text-left bg-muted/20 border border-border/40 hover:border-primary/30 hover:bg-muted/40 transition-all duration-300"
                    >
                      <span className="text-[13px] font-medium text-muted-foreground group-hover:text-foreground transition-colors leading-tight">
                        {q}
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground/0 group-hover:text-primary transition-all translate-x-[-4px] group-hover:translate-x-0" />
                    </button>
                  ))}
                </div>
              </ConversationEmptyState>
            ) : (
              <div className="space-y-10 w-full animate-fade-in">
                {visibleMessages.map((message, idx) => (
                  <Message
                    from={message.role}
                    key={message.id}
                    className="flex flex-col gap-3 group"
                  >
                    {message.role === "user" ? (
                      /* ── User Row ── */
                      <div className="flex justify-end gap-3 transition-all">
                        <div className="max-w-[85%] sm:max-w-[75%] px-5 py-3.5 rounded-3xl bg-muted/40 border border-border/40 text-[14px] leading-relaxed text-foreground/90 shadow-sm">
                          <MessageContent>
                            {message.parts.map((part, i) =>
                              part.type === "text" ? (
                                <span key={`${message.id}-${i}`}>{part.text}</span>
                              ) : null
                            )}
                          </MessageContent>
                        </div>
                      </div>
                    ) : (
                      /* ── Assistant Row ── */
                      <div className="flex gap-5 w-full items-start px-1">
                        <div className="flex-shrink-0 size-9 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary/80 mt-1 shadow-sm">
                          <Box className="size-5" />
                        </div>

                        <div className="flex-1 min-w-0 pt-2">
                          <MessageContent className="text-[15px] leading-relaxed prose-headings:font-bold prose-p:mb-5 prose-pre:bg-muted/30 prose-pre:border-border/50 prose-code:text-primary/90 text-foreground/80">
                            {message.parts.map((part, i) =>
                              part.type === "text" ? (
                                <MessageResponse key={`${message.id}-${i}`}>
                                  {part.text}
                                </MessageResponse>
                              ) : null
                            )}
                          </MessageContent>
                        </div>
                      </div>
                    )}
                  </Message>
                ))}

                {/* ── Generation Skeleton ── */}
                {isLoading && visibleMessages[visibleMessages.length - 1]?.role !== "assistant" && (
                  <div className="flex gap-5 px-1 animate-fade-in">
                    <div className="flex-shrink-0 size-9 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center">
                      <Box className="size-5 text-primary animate-pulse" />
                    </div>
                    <div className="flex-1 pt-2 flex items-center gap-2">
                      <div className="flex bg-muted/40 rounded-2xl px-5 py-3.5 items-center gap-2.5 border border-border/40 shadow-sm mt-1">
                        <div className="flex gap-1.5">
                          <span className="size-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="size-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="size-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                        <span className="text-[14px] font-medium text-foreground/80 ml-1">Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ConversationContent>

          <ConversationScrollButton className="bottom-32 right-8" />
        </Conversation>
      </div>

      {/* ── Professional Input Context ──────────────────── */}
      <div className="relative flex-shrink-0 w-full px-4 pb-8 pt-2">
        <div className="max-w-3xl mx-auto relative">
          {/* Error Banner */}
          {error && (
            <div className="absolute bottom-full left-0 right-0 mb-4 animate-fade-in">
              <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5 shadow-xl backdrop-blur-xl">
                <AlertCircle className="size-4" />
                <div className="flex items-center justify-between w-full gap-4">
                  <div className="flex flex-col gap-0.5">
                    <AlertTitle className="text-xs font-bold uppercase tracking-wider">System Exception</AlertTitle>
                    <AlertDescription className="text-xs opacity-90">{error}</AlertDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={handleRetry} className="h-7 text-[10px] hover:bg-destructive/10">
                      Retry
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setError(null)} className="size-7 rounded-lg">
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </Alert>
            </div>
          )}

          {/* Floating Input Area */}
          <div className="relative group transition-all duration-300">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/10 to-primary/5 rounded-[2rem] blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
            
            <div className="relative bg-card/60 backdrop-blur-3xl border border-border/80 rounded-[2rem] shadow-2xl p-1.5 transition-all">
              <PromptInput
                onSubmit={handleSubmit}
                className="w-full flex items-end gap-2"
              >
                <div className="flex-1 min-w-0 pl-3.5 pb-2.5">
                  <PromptInputTextarea
                    value={input}
                    placeholder="Paste your text or ask for writing advice..."
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.currentTarget.value)}
                    className="w-full bg-transparent border-0 ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 py-2.5 min-h-[48px] max-h-56 text-[15px] placeholder:text-muted-foreground/50 resize-none leading-relaxed"
                  />
                </div>
                
                <div className="flex items-center pr-1.5 pb-1.5">
                  <PromptInputSubmit
                    status={isLoading ? "streaming" : "ready"}
                    disabled={!input.trim() && !isLoading}
                    className={cn(
                      "size-10 rounded-2xl transition-all shadow-lg",
                      input.trim() ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground/30"
                    )}
                  />
                </div>
              </PromptInput>
            </div>
          </div>

          {/* Footer Metadata */}
          <div className="mt-4 flex items-center justify-center gap-4 text-[10px] font-medium text-muted-foreground/40 sm:text-[11px]">
             <span>Academic Editor can make mistakes. Always review the final text.</span>
             <div className="size-1 rounded-full bg-border" />
             <div className="flex items-center gap-1">
               <kbd className="px-1.5 py-0.5 rounded-md border border-border/50 bg-muted/10 font-sans tracking-tight">Enter</kbd>
               <span>to submit</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}