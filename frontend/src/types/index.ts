
export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

export type ToolActivity = {
  tool: string;
  status: "started" | "completed";
};
