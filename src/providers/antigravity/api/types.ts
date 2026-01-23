import type { AspectRatio } from "../../../core/provider-types.js";

export interface InlineDataPart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

export interface TextPart {
  text: string;
}

export type Part = InlineDataPart | TextPart;

export interface Content {
  role: "user" | "model";
  parts: Part[];
}

export interface ImageConfig {
  aspectRatio?: AspectRatio;
  numberOfImages?: number;
}

export interface GenerationConfig {
  responseModalities: string[];
  imageConfig?: ImageConfig;
  candidateCount?: number;
}

export interface SafetySetting {
  category: string;
  threshold: string;
}

export interface SystemInstruction {
  parts: Array<{ text: string }>;
}

export interface GenerateContentRequest {
  contents: Content[];
  generationConfig: GenerationConfig;
  safetySettings?: SafetySetting[];
  systemInstruction?: SystemInstruction;
}

export interface CandidatePart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface Candidate {
  content: {
    parts: CandidatePart[];
    role: string;
  };
  finishReason: string;
  safetyRatings?: Array<{
    category: string;
    probability: string;
  }>;
}

export interface GenerateContentResponse {
  candidates?: Candidate[];
  promptFeedback?: {
    blockReason?: string;
    safetyRatings?: Array<{
      category: string;
      probability: string;
    }>;
  };
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

export interface ExtractedImage {
  mimeType: string;
  data: string;
}
