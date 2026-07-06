export function cloudinaryResize(url: string, transform: string) {
  return url.replace("/upload/", `/upload/${transform}/`);
}
