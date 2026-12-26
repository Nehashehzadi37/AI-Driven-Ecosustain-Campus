// Abhi model add nahi hua, is liye hamesha "duplicate nahi" wapas karta hai.
// Jab model ready ho to sirf is ek function ko badalna hai, baqi kuch nahi.
export async function checkDuplicate(report) {
  return { isDuplicate: false, duplicateOf: null, score: null };
}