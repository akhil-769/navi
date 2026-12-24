/** Font files are bundled by Metro and referred to by number. */
declare module '*.ttf' {
  const font: number;
  export default font;
}
