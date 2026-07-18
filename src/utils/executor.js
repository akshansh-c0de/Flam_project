const { exec } = require('child_process');

function executeCommand(command, timeout) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const options = {};
    if (timeout) {
      options.timeout = timeout;
    }
    exec(command, options, (error, stdout, stderr) => {
      const executionTime = Date.now() - startTime;
      if (error) {
        reject({
          error: error.message,
          stderr,
          stdout,
          code: error.code,
          executionTime
        });
        return;
      }
      resolve({
        stdout,
        stderr,
        executionTime
      });
    });
  });
}

module.exports = { executeCommand };
