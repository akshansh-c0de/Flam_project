function generateId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function calculateDelay(base, attempts) {
  return Math.pow(base, attempts) * 1000; // in milliseconds
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  generateId,
  calculateDelay,
  delay
};
