/**
 * Node.js interview question bank. Answers are short, written for revision.
 */
import type { InterviewQA } from "./interview-qa";

export const NODE_QA: readonly InterviewQA[] = [
  {
    section: "Basics",
    q: "What is Node.js?",
    a: "A JavaScript runtime built on Chrome's V8 engine that runs JavaScript outside the browser, mainly for servers and tools. It uses an event-driven, non-blocking I/O model.",
  },
  {
    section: "Basics",
    q: "Is Node.js single-threaded?",
    a: "The JavaScript code runs on one main thread. I/O work is handed to the operating system or to the libuv thread pool, and the results return to the event loop as callbacks.",
  },
  {
    section: "Basics",
    q: "What is the difference between Node.js and the browser JavaScript runtime?",
    a: "Node.js has no DOM or window. It adds modules for files, networking, processes and streams, and uses CommonJS or ES modules instead of script tags.",
  },
  {
    section: "Basics",
    q: "What is V8?",
    a: "Google's JavaScript engine, written in C++. It compiles JavaScript to machine code. Node.js embeds V8 to run JavaScript.",
  },
  {
    section: "Basics",
    q: "What is libuv?",
    a: "A C library that gives Node.js its event loop, asynchronous file and network I/O, timers, and a thread pool for blocking tasks.",
  },
  {
    section: "Basics",
    q: "What is npm?",
    a: "The default package manager for Node.js. It installs packages listed in package.json and runs project scripts.",
  },
  {
    section: "Basics",
    q: "What is package.json used for?",
    a: "It holds the project's name, version, dependencies, scripts and entry point. package-lock.json records the exact installed versions.",
  },
  {
    section: "Basics",
    q: "What is the difference between dependencies and devDependencies?",
    a: "dependencies are needed to run the app in production. devDependencies are only needed for development and testing, such as test runners.",
  },
  {
    section: "Modules",
    q: "What is the difference between CommonJS and ES modules?",
    a: "CommonJS uses require() and module.exports and loads synchronously. ES modules use import and export and are loaded statically, usually marked with type: module or the .mjs extension.",
  },
  {
    section: "Modules",
    q: "What are the global objects in Node.js?",
    a: "global, process, Buffer, __dirname, __filename, console, setTimeout and related timers. Use globalThis to refer to the global object.",
  },
  {
    section: "Modules",
    q: "What is the process object?",
    a: "It gives information about and control over the running program: process.env, process.argv, process.exit(), process.memoryUsage() and process.nextTick().",
  },
  {
    section: "Modules",
    q: "What is module.exports vs exports?",
    a: "exports is a reference to module.exports. Reassigning exports breaks the link, so add properties to exports or assign module.exports directly.",
  },
  {
    section: "Modules",
    q: "How does require() find a module?",
    a: "It checks core modules first, then relative or absolute paths, then node_modules folders walking up the directory tree. Results are cached after the first load.",
  },
  {
    section: "Async",
    q: "Explain the event loop.",
    a: "A loop that runs queued callbacks. It processes timers, pending I/O callbacks, polling for new I/O, setImmediate callbacks and close handlers. process.nextTick and promise microtasks run between phases.",
  },
  {
    section: "Async",
    q: "What is the difference between process.nextTick and setImmediate?",
    a: "process.nextTick callbacks run right after the current operation, before the event loop continues. setImmediate callbacks run in the check phase of the next loop iteration.",
  },
  {
    section: "Async",
    q: "What is the difference between setTimeout and setImmediate?",
    a: "setTimeout(fn, 0) runs in the timers phase after a minimum delay of about 1 ms. setImmediate runs in the check phase after I/O. Their order from the main module is not guaranteed.",
  },
  {
    section: "Async",
    q: "What is a callback?",
    a: "A function passed to another function to be called later, usually when an asynchronous operation finishes. The Node convention is an error-first callback: (err, result) => {}.",
  },
  {
    section: "Async",
    q: "What is callback hell?",
    a: "Deeply nested callbacks that are hard to read and handle errors in. Promises and async/await are the usual fix.",
  },
  {
    section: "Async",
    q: "What is a Promise?",
    a: "An object that represents a value that will be available later. It is pending, then fulfilled or rejected. Use .then, .catch, .finally or await.",
  },
  {
    section: "Async",
    q: "What is async/await?",
    a: "Syntax that lets you write promise-based code as if it were synchronous. await pauses the async function until the promise settles. Errors are caught with try/catch.",
  },
  {
    section: "Async",
    q: "What is the difference between Promise.all and Promise.allSettled?",
    a: "Promise.all rejects as soon as one promise rejects. Promise.allSettled waits for all of them and reports each result as fulfilled or rejected.",
  },
  {
    section: "Async",
    q: "What is the difference between blocking and non-blocking code?",
    a: "Blocking code holds the thread until the operation finishes. Non-blocking code starts the operation and continues, receiving the result through a callback, promise or event.",
  },
  {
    section: "Async",
    q: "Why should you avoid synchronous calls like readFileSync on a server?",
    a: "They block the single thread, so no other request can be handled until they finish.",
  },
  {
    section: "Streams and buffers",
    q: "What is a Buffer?",
    a: "A fixed-size chunk of raw binary memory outside the JavaScript heap, used for handling binary data such as files and network packets.",
  },
  {
    section: "Streams and buffers",
    q: "What is a stream?",
    a: "An object for reading or writing data piece by piece. Streams are efficient for large data because they do not load everything into memory at once.",
  },
  {
    section: "Streams and buffers",
    q: "What are the four types of streams?",
    a: "Readable, Writable, Duplex (both ways) and Transform (a duplex that changes the data as it passes through).",
  },
  {
    section: "Streams and buffers",
    q: "What is backpressure?",
    a: "When a writable stream cannot keep up with the readable stream. Node pauses the producer until the consumer drains. pipe() and pipeline() handle this.",
  },
  {
    section: "Streams and buffers",
    q: "Why use pipeline() instead of pipe()?",
    a: "pipeline() forwards errors and cleans up all streams when one fails. pipe() does not.",
  },
  {
    section: "HTTP and Express",
    q: "How do you create a basic HTTP server in Node.js?",
    a: "Call http.createServer with a request handler and call listen(port). The handler receives the request and response objects.",
  },
  {
    section: "HTTP and Express",
    q: "What is Express?",
    a: "A minimal web framework for Node.js. It adds routing, middleware and helpers for requests and responses on top of the http module.",
  },
  {
    section: "HTTP and Express",
    q: "What is middleware in Express?",
    a: "A function with access to the request, response and next. It can change the request, end the response or call next() to pass control to the next middleware.",
  },
  {
    section: "HTTP and Express",
    q: "What is the difference between app.use and app.get?",
    a: "app.use matches every HTTP method for a path prefix and is used for middleware. app.get matches only GET requests for an exact route.",
  },
  {
    section: "HTTP and Express",
    q: "How do you handle errors in Express?",
    a: "Use an error-handling middleware with four arguments (err, req, res, next). Call next(err) from routes, or pass errors from async handlers to next.",
  },
  {
    section: "HTTP and Express",
    q: "What is REST?",
    a: "An architectural style for APIs: resources identified by URLs, standard HTTP methods, stateless requests and standard status codes.",
  },
  {
    section: "HTTP and Express",
    q: "How do you serve static files in Express?",
    a: "Use express.static('public'), which serves files from that folder directly.",
  },
  {
    section: "HTTP and Express",
    q: "What is CORS?",
    a: "A browser security rule that blocks requests to a different origin unless the server allows it with headers such as Access-Control-Allow-Origin. The cors middleware sets these headers.",
  },
  {
    section: "Security and config",
    q: "How do you store secrets in a Node.js app?",
    a: "Keep them in environment variables or a secret manager, never in source code. Load a .env file only in development and keep it out of version control.",
  },
  {
    section: "Security and config",
    q: "What is NODE_ENV used for?",
    a: "It tells libraries and your code whether they run in development or production. Express, for example, caches views and gives less detailed errors in production.",
  },
  {
    section: "Security and config",
    q: "What is the difference between authentication and authorization?",
    a: "Authentication checks who the user is, such as with a password or token. Authorization checks what that user is allowed to do.",
  },
  {
    section: "Security and config",
    q: "How do you protect passwords in Node.js?",
    a: "Hash them with a slow algorithm such as bcrypt or argon2 with a salt. Never store plain text, and never log passwords.",
  },
  {
    section: "Security and config",
    q: "What is JWT?",
    a: "JSON Web Token: a signed token that holds claims such as the user id. The server verifies the signature instead of storing a session.",
  },
  {
    section: "Errors and testing",
    q: "What is the difference between operational and programmer errors?",
    a: "Operational errors are expected failures, such as a network timeout or a missing file. Programmer errors are bugs, such as reading an undefined property. Handle operational errors; fix programmer errors.",
  },
  {
    section: "Errors and testing",
    q: "What happens when an uncaught exception is thrown?",
    a: "If no handler catches it, Node prints the error and exits. Log it and close resources, because the process may be in an unknown state.",
  },
  {
    section: "Errors and testing",
    q: "What is an unhandled promise rejection?",
    a: "A rejected promise with no catch handler. Newer Node versions exit on it by default. Always add a catch or try/catch around await.",
  },
  {
    section: "Errors and testing",
    q: "What test tools are common for Node.js?",
    a: "Node's built-in node:test runner, Jest, Mocha with Chai, and Supertest for testing HTTP endpoints.",
  },
  {
    section: "Errors and testing",
    q: "What is the difference between unit and integration tests?",
    a: "Unit tests check one function or module in isolation, often with mocks. Integration tests check several parts together, such as an API with a real database.",
  },
  {
    section: "Performance and deployment",
    q: "How can you make a Node.js app faster?",
    a: "Avoid blocking the event loop, use async I/O, cache results, use streams for large data, use connection pools, and run more processes with the cluster module or a process manager such as PM2.",
  },
  {
    section: "Performance and deployment",
    q: "What is the cluster module?",
    a: "A way to start several Node processes that share one port, so the app can use every CPU core.",
  },
  {
    section: "Performance and deployment",
    q: "What is worker_threads for?",
    a: "Running CPU-heavy JavaScript in separate threads, so it does not block the main event loop.",
  },
  {
    section: "Performance and deployment",
    q: "How do you find a memory leak in Node.js?",
    a: "Watch process.memoryUsage() over time, take heap snapshots with the inspector or Chrome DevTools, and look for objects that keep growing, such as listeners or caches that never clear.",
  },
  {
    section: "Performance and deployment",
    q: "What is PM2?",
    a: "A process manager that keeps Node apps running, restarts them after a crash, runs them in cluster mode and manages logs.",
  },
  {
    section: "Performance and deployment",
    q: "What is the difference between a microservice and a monolith?",
    a: "A monolith is one deployable app. Microservices split features into small services that talk over HTTP or messages and deploy separately.",
  },
];
