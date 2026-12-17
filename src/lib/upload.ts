/** Sends one file straight to S3 using a signed form, reporting progress (0-1) as it goes. */
export function sendToS3(file: File, form: { url: string; fields: Record<string, string> }, onProgress: (fraction: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const body = new FormData();
    Object.entries(form.fields).forEach(([k, v]) => body.append(k, v));
    body.append("file", file); // must be the last field
    const xhr = new XMLHttpRequest();
    xhr.open("POST", form.url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error("Couldn't reach storage. Check your connection."));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Storage rejected the file.")));
    xhr.send(body);
  });
}
