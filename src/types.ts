// Types declaration for AI Cover Letter Master

export interface Experience {
  id: string;        // Unique identifier
  title: string;     // Experience/Project title
  period: string;    // Duration (e.g. 2024.01 - 04)
  description: string; // Detailed description focusing on achievements
}

export interface GenerationRequest {
  companyName: string;
  jobRole: string;
  experiences: Experience[];
  customInstructions: string;
}

export interface CoverLetterDraft {
  id: string;
  companyName: string;
  jobRole: string;
  customInstructions: string;
  experiences: Experience[];
  generatedContent: string;
  updatedAt: string;
}
