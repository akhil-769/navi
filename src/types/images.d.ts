/** Pictures bundled by Metro. In components for the website, read `.uri`. */
declare module '*.webp' {
  const source: import('react-native').ImageSourcePropType & { uri: string };
  export default source;
}
