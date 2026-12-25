export interface ErrorResponseDto {
  errorcode: string;
  error: string;
  /** Error code per rejected field (`invalid_parameters`). */
  fields?: Record<string, string>;
  devmessage?: {
    class?: string;
    code: number;
    message?: string;
    location?: string;
    line?: number;
  };
}
