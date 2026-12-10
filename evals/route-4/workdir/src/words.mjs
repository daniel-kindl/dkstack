// Count the words in a text.
export function countWords(text) {
  if (text === "") return 0;
  return text.split(" ").length;
}
