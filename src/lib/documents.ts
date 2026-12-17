/** Document types people may upload. The server picks the MIME type from the file extension, never from the browser. */
const BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
  rtf: "application/rtf",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odp: "application/vnd.oasis.opendocument.presentation",
};

export const DOCUMENT_ACCEPT = Object.keys(BY_EXT).map((e) => `.${e}`).join(",");
export const DOCUMENT_TYPES_LABEL = "PDF, Word, Excel, PowerPoint, text and CSV";

export const documentMime = (filename: string) => BY_EXT[filename.split(".").pop()?.toLowerCase() ?? ""] ?? null;
export const isDocumentMime = (mime: string) => Object.values(BY_EXT).includes(mime);
