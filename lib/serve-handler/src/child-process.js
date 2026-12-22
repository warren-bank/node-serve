const child_process = require('child_process')

const process_exec = (command, options, shell) => {
  command = command.trim()

  if (typeof shell === 'string') {
    if (shell.length) options.shell = shell
    shell = true
  }
  if (typeof shell !== 'boolean') {
    shell = (process.platform === 'win32')
  }

  let resolve, reject

  const promise = new Promise((_resolve, _reject) => {
    resolve = _resolve
    reject  = _reject
  })

  const callback = (error, stdout, stderr) => {
    if (error)
      reject(error)
    else
      resolve({stdout, stderr})
  }

  let subprocess
  if (shell) {
    subprocess = child_process.exec(command, options, callback)
  }
  else {
    const [file, ...args] = parse_command(command)
    if (file) {
      subprocess = child_process.execFile(file, args, options, callback)
    }
    else {
      reject(new Error('failed to parse command'))
    }
  }

  if (subprocess) {
    subprocess.on('error', reject)

    subprocess.stdin.on('error', (error) => {
      if (error.code !== 'EPIPE') reject(error)
    })
  }

  return {subprocess, promise}
}

const parse_command = (command) => {
  const matches = command.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s]+/g)

  return (matches === null)
    ? [null]
    : matches.map(arg => {
        // remove outer quotes and unescape inner quotes
        if ((arg.length >= 2) && (arg[0] === '"') && (arg[arg.length -1] === '"')) {
          return arg.substring(1, arg.length - 1).replace(/\\"/g, '"')
        }
        if ((arg.length >= 2) && (arg[0] === "'") && (arg[arg.length -1] === "'")) {
          return arg.substring(1, arg.length - 1).replace(/\\'/g, "'")
        }
        // unmodified
        return arg
      })
}

module.exports = {process_exec}
