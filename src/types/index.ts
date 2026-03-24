export type ErrorCode = 'FILE_TOO_LARGE' | 'INVALID_FORMAT' | 'IMAGE_ERROR' | 'API_ERROR' | 'RATE_LIMIT';

export interface ApiSuccessResponse {
  success: true;
  result: string; // base64 data URL
}

export interface ApiErrorResponse {
  success: false;
  error: ErrorCode;
}

export type ApiResponse = ApiSuccessResponse | ApiErrorResponse;

export type ProcessingState = 'idle' | 'uploading' | 'processing' | 'done' | 'error';
