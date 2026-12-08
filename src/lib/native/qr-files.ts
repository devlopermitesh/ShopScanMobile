import { NativeModules, Platform } from 'react-native';

type NativeBinaryResponse = {
  status: number;
  contentType: string;
  contentDisposition?: string | null;
  body?: string;
  errorBody?: string;
};

type NativeQrFiles = {
  canSaveFiles: boolean;
  versionName?: string;
  versionCode?: string;
  copyText(value: string): Promise<void>;
  fetchFile(
    id: string,
    url: string,
    token: string,
    contentType: string,
    timeout: number,
    maxBytes: number,
  ): Promise<NativeBinaryResponse>;
  cancelFetch(id: string): void;
  saveFile(
    id: string,
    filename: string,
    contentType: string,
    body: string,
  ): Promise<void>;
  cancelSave(id: string): void;
};

export function qrFiles(): NativeQrFiles | undefined {
  return Platform.OS === 'android' ? NativeModules.StoreScanQrFiles : undefined;
}

let sequence = 0;
export function nativeFileRequestId() {
  sequence += 1;
  return String(sequence);
}
