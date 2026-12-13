import { Server } from 'node:http';
const listen = Server.prototype.listen;
Server.prototype.listen = function (port, ...args) {
  if (Number(port) === 3001) {
    return listen.call(this, Number(port), 'localhost', ...args.filter(a => typeof a === 'function'));
  }
  return listen.call(this, port, ...args);
};
await import('./node_modules/json-server/lib/bin.js');

